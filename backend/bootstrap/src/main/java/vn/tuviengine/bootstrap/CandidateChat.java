package vn.tuviengine.bootstrap;

import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.servlet.ServletContext;
import jakarta.servlet.http.HttpSession;
import jakarta.websocket.CloseReason;
import jakarta.websocket.Endpoint;
import jakarta.websocket.EndpointConfig;
import jakarta.websocket.HandshakeResponse;
import jakarta.websocket.Session;
import jakarta.websocket.server.HandshakeRequest;
import jakarta.websocket.server.ServerContainer;
import jakarta.websocket.server.ServerEndpointConfig;

import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Configuration(proxyBeanMethods = false)
@Profile("storage")
class CandidateChat {
    static final PasswordEncoder PASSWORDS = new BCryptPasswordEncoder(10);
    private static final String SOCKET_PATH = "/api/v1/chat/socket";
    private static final String SESSION_KEY =
            HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY;
    private final JdbcClient db;
    private final ObjectMapper json;
    private final Map<Session, Connection> connections = new ConcurrentHashMap<>();

    CandidateChat(JdbcClient db, ObjectMapper json) {
        this.db = db;
        this.json = json;
    }

    @Bean
    ApplicationRunner registerChatSocket(ServletContext servlet) {
        return args -> {
            var container = (ServerContainer) servlet.getAttribute(ServerContainer.class.getName());
            container.addEndpoint(
                    ServerEndpointConfig.Builder.create(ChatSocket.class, SOCKET_PATH)
                            .configurator(
                                    new ServerEndpointConfig.Configurator() {
                                        @Override
                                        public <T> T getEndpointInstance(Class<T> type) {
                                            return type.cast(new ChatSocket());
                                        }

                                        @Override
                                        public void modifyHandshake(
                                                ServerEndpointConfig config,
                                                HandshakeRequest request,
                                                HandshakeResponse response) {
                                            if (request.getHttpSession()
                                                    instanceof HttpSession session) {
                                                config.getUserProperties().put("session", session);
                                            }
                                        }
                                    })
                            .build());
        };
    }

    void register(String username, String password, String displayName) {
        try {
            db.sql(
                            "insert into chat_account (username, password_hash, display_name) values (:name, :hash, :display)")
                    .param("name", username)
                    .param("hash", PASSWORDS.encode(password))
                    .param("display", displayName)
                    .update();
        } catch (DuplicateKeyException exception) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Tên tài khoản đã được sử dụng.");
        }
    }

    String password(String username) {
        return db.sql(
                        "select password_hash from chat_account where username = :name and password_hash is not null")
                .param("name", username)
                .query(String.class)
                .optional()
                .orElse(null);
    }

    String socialAccount(String issuer, String subject, String displayName) {
        String localName = "id_" + UUID.randomUUID().toString().replace("-", "").substring(0, 26);
        String cleanName = displayName == null ? null : displayName.strip();
        if (cleanName != null
                && (cleanName.length() > 80 || cleanName.chars().anyMatch(Character::isISOControl)))
            cleanName = null;
        return db.sql(
                        """
                insert into chat_account (username, display_name, oidc_issuer, oidc_subject)
                values (:name, :display, :issuer, :subject)
                on conflict (oidc_issuer, oidc_subject) do update set oidc_subject = excluded.oidc_subject
                returning username
                """)
                .param("name", localName)
                .param("display", cleanName)
                .param("issuer", issuer)
                .param("subject", subject)
                .query(String.class)
                .single();
    }

    List<Message> history(String self, String peer, long before) {
        return db.sql(
                        """
                select * from (
                    select id, sender, recipient, body, sent_at, revoked from chat_message
                    where id < :before and ((sender = :self and recipient = :peer)
                        or (sender = :peer and recipient = :self))
                    order by id desc limit 50
                ) recent order by id
                """)
                .param("self", self)
                .param("peer", peer)
                .param("before", before)
                .query(Message.class)
                .list();
    }

    List<String> contacts(String self) {
        return db.sql(
                        """
                select peer from (
                    select sender as peer, max(id) as recent from chat_message where recipient = :self group by sender
                    union all
                    select recipient as peer, max(id) as recent from chat_message where sender = :self group by recipient
                ) conversation group by peer order by max(recent) desc limit 40
                """)
                .param("self", self)
                .query(String.class)
                .list();
    }

    private Message send(String self, Packet packet) {
        String peer = packet.to();
        String body = packet.text() == null ? "" : packet.text().strip();
        if (peer == null
                || !ChatController.validUsername(peer)
                || self.equals(peer)
                || body.isBlank()
                || body.length() > 1000) {
            throw new IllegalArgumentException(
                    "Chọn người nhận khác tài khoản của bạn và nhập 1–1.000 ký tự.");
        }
        boolean exists =
                db.sql("select exists (select 1 from chat_account where username = :name)")
                        .param("name", peer)
                        .query(Boolean.class)
                        .single();
        if (!exists) throw new IllegalArgumentException("Không tìm thấy tài khoản nhận.");
        return db.sql(
                        """
                insert into chat_message (sender, recipient, body) values (:self, :peer, :body)
                returning id, sender, recipient, body, sent_at, revoked
                """)
                .param("self", self)
                .param("peer", peer)
                .param("body", body)
                .query(Message.class)
                .single();
    }

    ProfileView profile(String user) {
        return db.sql(
                        """
                select username, display_name, birth_date, birth_time, birth_gender, consent_at from chat_account
                where username = :user
                """)
                .param("user", user)
                .query(ProfileView.class)
                .optional()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    ProfileView updateProfile(
            String user,
            String displayName,
            LocalDate birthDate,
            LocalTime birthTime,
            String gender,
            boolean searchable) {
        return db.sql(
                        """
                update chat_account set display_name = :name, birth_date = :birthDate,
                    birth_time = :birthTime, birth_gender = :gender, consent_at = case
                        when :searchable then coalesce(consent_at, now())
                        else null end
                where username = :user
                returning username, display_name, birth_date, birth_time, birth_gender, consent_at
                """)
                .param("user", user)
                .param("name", displayName)
                .param("birthDate", birthDate)
                .param("birthTime", birthTime)
                .param("gender", gender)
                .param("searchable", searchable)
                .query(ProfileView.class)
                .single();
    }

    ProfileView withdraw(String user) {
        return db.sql(
                        """
                update chat_account set consent_at = null where username = :user
                returning username, display_name, birth_date, birth_time, birth_gender, consent_at
                """)
                .param("user", user)
                .query(ProfileView.class)
                .single();
    }

    List<ProfileView> directory(String name) {
        return db.sql(
                        """
                select username, display_name, birth_date, birth_time, birth_gender, consent_at from chat_account
                where consent_at is not null and (strpos(lower(username), lower(:term)) > 0
                    or strpos(lower(coalesce(display_name, '')), lower(:term)) > 0)
                order by username limit 30
                """)
                .param("term", name)
                .query(ProfileView.class)
                .list();
    }

    void retract(String user, long id) {
        var message =
                db.sql(
                                """
                update chat_message set body = '', revoked = true
                where id = :id and sender = :user and not revoked
                returning id, sender, recipient, body, sent_at, revoked
                """)
                        .param("id", id)
                        .param("user", user)
                        .query(Message.class)
                        .optional();
        if (message.isEmpty())
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Không tìm thấy tin nhắn có thể thu hồi.");
        broadcast(message.get());
    }

    private void broadcast(Message message) {
        connections.forEach(
                (target, recipient) -> {
                    if (!recipient.username().equals(message.sender())
                            && !recipient.username().equals(message.recipient())) return;
                    if (recipient.active()) deliver(target, message);
                    else close(target, CloseReason.CloseCodes.VIOLATED_POLICY);
                });
    }

    private void close(Session socket, CloseReason.CloseCode code) {
        connections.remove(socket);
        try {
            socket.close(new CloseReason(code, ""));
        } catch (IOException ignored) {
            /* Already closed */
        }
    }

    private void deliver(Session socket, Object payload) {
        try {
            var data = json.writeValueAsString(payload);
            synchronized (socket) {
                if (socket.isOpen())
                    socket.getAsyncRemote()
                            .sendText(
                                    data,
                                    result -> {
                                        if (!result.isOK())
                                            close(
                                                    socket,
                                                    CloseReason.CloseCodes.UNEXPECTED_CONDITION);
                                    });
            }
        } catch (IOException | IllegalStateException exception) {
            close(socket, CloseReason.CloseCodes.UNEXPECTED_CONDITION);
        }
    }

    private record Connection(String username, HttpSession http) {
        boolean active() {
            try {
                return http.getAttribute(SESSION_KEY) instanceof SecurityContext context
                        && context.getAuthentication() != null
                        && username.equals(context.getAuthentication().getName());
            } catch (IllegalStateException revoked) {
                return false;
            }
        }
    }

    record Message(
            long id,
            String sender,
            String recipient,
            String body,
            Timestamp sentAt,
            boolean revoked) {}

    record ProfileView(
            String username,
            String displayName,
            LocalDate birthDate,
            LocalTime birthTime,
            String birthGender,
            Timestamp consentAt) {}

    record Packet(String to, String text) {}

    public class ChatSocket extends Endpoint {
        private long lastMessage;

        @Override
        public void onOpen(Session socket, EndpointConfig config) {
            if (socket.getUserPrincipal() == null
                    || !(config.getUserProperties().get("session") instanceof HttpSession http)
                    || connections.size() >= 120) {
                close(socket, CloseReason.CloseCodes.VIOLATED_POLICY);
                return;
            }
            var connection = new Connection(socket.getUserPrincipal().getName(), http);
            if (!connection.active()) {
                close(socket, CloseReason.CloseCodes.VIOLATED_POLICY);
                return;
            }
            socket.setMaxIdleTimeout(10 * 60 * 1000L);
            socket.setMaxTextMessageBufferSize(8192);
            socket.getAsyncRemote().setSendTimeout(2500);
            connections.put(socket, connection);
            socket.addMessageHandler(String.class, input -> receive(socket, connection, input));
        }

        private void receive(Session socket, Connection connection, String input) {
            if (!connection.active()) {
                close(socket, CloseReason.CloseCodes.VIOLATED_POLICY);
                return;
            }
            long now = System.nanoTime();
            if (now - lastMessage < 250_000_000L && lastMessage != 0) {
                deliver(socket, Map.of("error", "Bạn đang gửi quá nhanh."));
                return;
            }
            lastMessage = now;
            final Packet packet;
            try {
                packet = json.readValue(input, Packet.class);
            } catch (IOException exception) {
                deliver(socket, Map.of("error", "Tin nhắn không hợp lệ."));
                return;
            }
            try {
                if (packet == null) throw new IllegalArgumentException("Tin nhắn không hợp lệ.");
                broadcast(send(connection.username(), packet));
            } catch (IllegalArgumentException exception) {
                deliver(socket, Map.of("error", exception.getMessage()));
            } catch (RuntimeException exception) {
                deliver(socket, Map.of("error", "Chưa gửi được tin nhắn. Hãy thử lại."));
            }
        }

        @Override
        public void onClose(Session socket, CloseReason reason) {
            connections.remove(socket);
        }

        @Override
        public void onError(Session socket, Throwable error) {
            close(socket, CloseReason.CloseCodes.UNEXPECTED_CONDITION);
        }
    }
}
