package vn.tuviengine.bootstrap;

import jakarta.annotation.PreDestroy;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

@Service
@Profile("storage")
class PasswordRecovery {
    private final JdbcClient db;
    private final JavaMailSender mail;
    private final String from;
    private final String origin;
    private final SecureRandom random = new SecureRandom();
    private final ThreadPoolExecutor delivery =
            new ThreadPoolExecutor(1, 1, 0, TimeUnit.SECONDS, new ArrayBlockingQueue<>(24));

    PasswordRecovery(
            JdbcClient db,
            ObjectProvider<JavaMailSender> mail,
            @Value("${TUVI_MAIL_FROM:}") String from,
            @Value("${TUVI_PUBLIC_ORIGIN:}") String origin) {
        this.db = db;
        this.mail = mail.getIfAvailable();
        this.from = from;
        this.origin = origin;
        if (this.mail != null && !from.isBlank()) {
            var uri = URI.create(origin);
            if (!"https".equals(uri.getScheme())
                    || uri.getHost() == null
                    || uri.getUserInfo() != null
                    || uri.getQuery() != null
                    || uri.getFragment() != null
                    || !uri.getPath().isEmpty()) {
                throw new IllegalArgumentException(
                        "TUVI_PUBLIC_ORIGIN requires an exact HTTPS origin");
            }
        }
    }

    boolean available() {
        return mail != null && !from.isBlank();
    }

    void requestReset(String address) {
        String email = cleanEmail(address);
        if (!available()) return;
        enqueue(
                () ->
                        db.sql(
                                        """
                select username from chat_account where enabled and recovery_email = :email and password_hash is not null
                """)
                                .param("email", email)
                                .query(String.class)
                                .optional()
                                .ifPresent(user -> issue(user, email, "RESET")));
    }

    void requestVerification(String user, String address, String password) {
        if (!available()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE, "Máy chủ chưa bật gửi thư.");
        }
        String email = cleanEmail(address);
        var hash =
                db.sql("select password_hash from chat_account where username = :user and enabled")
                        .param("user", user)
                        .query((row, i) -> row.getString(1))
                        .optional()
                        .orElse(null);
        if (!validPassword(password)
                || hash == null
                || !CandidateChat.PASSWORDS.matches(password, hash)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Mật khẩu hiện tại không đúng.");
        }
        enqueue(() -> issue(user, email, "VERIFY"));
    }

    private void enqueue(Runnable job) {
        try {
            delivery.execute(
                    () -> {
                        try {
                            job.run();
                        } catch (RuntimeException failure) {
                            // Mail exceptions can carry addresses and message bodies.
                            org.slf4j.LoggerFactory.getLogger(PasswordRecovery.class)
                                    .warn(
                                            "Account email delivery failed ({})",
                                            failure.getClass().getSimpleName());
                        }
                    });
        } catch (RejectedExecutionException busy) {
            // The public response is independent of account existence.
        }
    }

    private void issue(String user, String email, String purpose) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        var changed =
                db.sql(
                                """
                insert into account_ticket (digest, username, purpose, email, expires_at)
                values (:digest, :user, :purpose, :email, now() + interval '30 minutes')
                on conflict (username, purpose) do update set digest = excluded.digest,
                    email = excluded.email, expires_at = excluded.expires_at
                where account_ticket.expires_at < now() + interval '29 minutes'
                """)
                        .param("digest", digest(token))
                        .param("user", user)
                        .param("purpose", purpose)
                        .param("email", email)
                        .update();
        if (changed == 0) return;
        try {
            var message = new SimpleMailMessage();
            message.setTo(email);
            message.setFrom(from);
            message.setSubject(
                    purpose.equals("RESET") ? "Đặt lại mật khẩu Tử Vi" : "Xác minh email Tử Vi");
            message.setText(
                    "Liên kết có hiệu lực trong 30 phút.\n"
                            + origin
                            + "/dang-nhap?mode="
                            + (purpose.equals("RESET") ? "reset" : "verify")
                            + "#token="
                            + token);
            mail.send(message);
        } catch (RuntimeException failure) {
            db.sql("delete from account_ticket where digest = :digest")
                    .param("digest", digest(token))
                    .update();
            throw failure;
        }
    }

    @Transactional
    public void reset(String token, String password) {
        if (!validPassword(password))
            throw ProfileController.invalid("Mật khẩu cần dài 12–72 byte.");
        var ticket = consume(token, "RESET");
        var hash = CandidateChat.PASSWORDS.encode(password);
        int changed =
                db.sql(
                                """
                update chat_account set password_hash = :hash, session_version = session_version + 1
                where username = :user and enabled and password_hash is not null and recovery_email = :email
                """)
                        .param("hash", hash)
                        .param("user", ticket.username())
                        .param("email", ticket.email())
                        .update();
        if (changed != 1) throw invalidTicket();
        db.sql("delete from account_ticket where username = :user")
                .param("user", ticket.username())
                .update();
    }

    @Transactional
    public void verify(String token) {
        var ticket = consume(token, "VERIFY");
        try {
            if (db.sql(
                                    """
                    update chat_account set recovery_email = :email
                    where username = :user and enabled and password_hash is not null
                    """)
                            .param("email", ticket.email())
                            .param("user", ticket.username())
                            .update()
                    != 1) {
                throw invalidTicket();
            }
        } catch (DuplicateKeyException duplicate) {
            throw invalidTicket();
        }
    }

    private Ticket consume(String token, String purpose) {
        if (token == null || !token.matches("[A-Za-z0-9_-]{43}")) throw invalidTicket();
        return db.sql(
                        """
                delete from account_ticket where digest = :digest and purpose = :purpose
                    and expires_at > now() returning username, email
                """)
                .param("digest", digest(token))
                .param("purpose", purpose)
                .query(Ticket.class)
                .optional()
                .orElseThrow(PasswordRecovery::invalidTicket);
    }

    static boolean validPassword(String password) {
        int length = password == null ? 0 : password.getBytes(StandardCharsets.UTF_8).length;
        return length >= 12 && length <= 72;
    }

    private static String cleanEmail(String address) {
        String email = address == null ? "" : address.strip().toLowerCase(Locale.ROOT);
        if (email.length() > 254 || !email.matches("[^\\s@<>]+@[^\\s@<>]+\\.[^\\s@<>]+")) {
            throw ProfileController.invalid("Nhập địa chỉ email hợp lệ.");
        }
        return email;
    }

    private static String digest(String value) {
        try {
            return HexFormat.of()
                    .formatHex(
                            MessageDigest.getInstance("SHA-256")
                                    .digest(value.getBytes(StandardCharsets.US_ASCII)));
        } catch (NoSuchAlgorithmException unavailable) {
            throw new IllegalStateException(unavailable);
        }
    }

    private static ResponseStatusException invalidTicket() {
        return ProfileController.invalid("Liên kết đã hết hạn hoặc không còn hợp lệ.");
    }

    @PreDestroy
    void stop() {
        delivery.shutdownNow();
    }

    private record Ticket(String username, String email) {}
}
