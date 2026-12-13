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
    private final AccountState accounts;
    private final Map<Session, Connection> connections = new ConcurrentHashMap<>();

    CandidateChat(JdbcClient db, ObjectMapper json, AccountState accounts) {
        this.db = db;
        this.json = json;
        this.accounts = accounts;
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
                        "select password_hash from chat_account where username = :name and enabled and password_hash is not null")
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
                    select id, sender, recipient, body, sent_at, revoked, client_id, edited_at from chat_message
                    where id < :before and not exists (select 1 from chat_message_hidden h
                        where h.username = :self and h.message_id = chat_message.id) and ((sender = :self and recipient = :peer)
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

    List<Conversation> conversations(String self) {
        return db.sql(
                        """
                select recent.peer as username, account.display_name, account.avatar is not null and account.enabled as has_avatar,
                    recent.body, recent.revoked, recent.sent_at, recent.outgoing
                from (
                    select distinct on (peer) peer, id, body, revoked, sent_at, outgoing
                    from (
                        select sender as peer, id, body, revoked, sent_at, false as outgoing
                        from chat_message where recipient = :self and not exists (
                            select 1 from chat_message_hidden h where h.username = :self and h.message_id = chat_message.id)
                        union all
                        select recipient as peer, id, body, revoked, sent_at, true as outgoing
                        from chat_message where sender = :self and not exists (
                            select 1 from chat_message_hidden h where h.username = :self and h.message_id = chat_message.id)
                    ) messages order by peer, id desc
                ) recent join chat_account account on account.username = recent.peer
                order by recent.id desc limit 40
                """)
                .param("self", self)
                .query(Conversation.class)
                .list();
    }

    private Message send(String self, Packet packet) {
        String peer = packet.to();
        String body = packet.text() == null ? "" : packet.text().strip();
        if (!ChatController.validUsername(peer)
                || self.equals(peer)
                || packet.clientId() == null
                || body.isBlank()
                || body.length() > 1000) {
            throw new IllegalArgumentException("Chọn người nhận và nhập 1–1.000 ký tự.");
        }
        var stored =
                db.sql(
                                """
                insert into chat_message (sender, recipient, body, client_id)
                select :self, username, :body, :key from chat_account
                where enabled and username = :peer and contact_at is not null
                    and exists (select 1 from chat_account where username = :self and enabled and contact_at is not null)
                on conflict (sender, client_id) where client_id is not null do nothing
                returning id, sender, recipient, body, sent_at, revoked, client_id, edited_at
                """)
                        .param("self", self)
                        .param("peer", peer)
                        .param("body", body)
                        .param("key", packet.clientId())
                        .query(Message.class)
                        .optional();
        if (stored.isPresent()) return stored.get();
        return db.sql(
                        """
                select id, sender, recipient, body, sent_at, revoked, client_id, edited_at from chat_message
                where sender = :self and recipient = :peer and client_id = :key
                """)
                .param("self", self)
                .param("peer", peer)
                .param("key", packet.clientId())
                .query(Message.class)
                .optional()
                .filter(message -> message.revoked() || message.body().equals(body))
                .orElseThrow(
                        () ->
                                new IllegalArgumentException(
                                        "Tài khoản nhận chưa cho phép liên hệ hoặc yêu cầu đã được sử dụng."));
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

    List<ProfileView> directory(String self, String name) {
        return db.sql(
                        """
                select username, display_name, birth_date, birth_time, birth_gender, consent_at from chat_account
                where enabled and username <> :self and consent_at is not null and (strpos(lower(username), lower(:term)) > 0
                    or strpos(lower(coalesce(display_name, '')), lower(:term)) > 0)
                order by username limit 30
                """)
                .param("self", self)
                .param("term", name)
                .query(ProfileView.class)
                .list();
    }

    CandidatePage candidatePage(String self, String name, String after) {
        var rows =
                db.sql(
                                """
                select username, display_name, contact_at is not null as contactable,
                    avatar is not null and contact_at is not null as has_avatar,
                    case when consent_at is not null then birth_date end as birth_date,
                    case when consent_at is not null then birth_time end as birth_time,
                    case when consent_at is not null then birth_gender end as birth_gender, consent_at
                from chat_account
                where enabled and (consent_at is not null or contact_at is not null)
                    and username > :after and username <> :self
                    and (:empty or lower(username || ' ' || coalesce(display_name, '')) like lower(:pattern) escape '!')
                order by username limit 21
                """)
                        .param("self", self)
                        .param("empty", name.isEmpty())
                        .param(
                                "pattern",
                                "%"
                                        + name.replace("!", "!!")
                                                .replace("%", "!%")
                                                .replace("_", "!_")
                                        + "%")
                        .param("after", after)
                        .query(Candidate.class)
                        .list();
        return rows.size() > 20
                ? new CandidatePage(rows.subList(0, 20), rows.get(19).username())
                : new CandidatePage(rows, null);
    }

    Message edit(String user, long id, String text) {
        String body = text == null ? "" : text.strip();
        if (body.isBlank() || body.length() > 1000) {
            throw ProfileController.invalid("Nhập nội dung từ 1 đến 1.000 ký tự.");
        }
        var message =
                db.sql(
                                """
                update chat_message set body = :body, edited_at = clock_timestamp()
                where id = :id and sender = :user and not revoked and not exists (
                    select 1 from chat_message_hidden h where h.username = :user and h.message_id = :id)
                returning id, sender, recipient, body, sent_at, revoked, client_id, edited_at
                """)
                        .param("body", body)
                        .param("id", id)
                        .param("user", user)
                        .query(Message.class)
                        .optional()
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Không tìm thấy tin nhắn có thể sửa."));
        broadcast(message);
        return message;
    }

    void hide(String user, long id) {
        var peer =
                db.sql(
                                """
                select case when sender = :user then recipient else sender end
                from chat_message where id = :id and (sender = :user or recipient = :user)
                """)
                        .param("id", id)
                        .param("user", user)
                        .query(String.class)
                        .optional()
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Không tìm thấy tin nhắn."));
        db.sql(
                        """
                insert into chat_message_hidden (username, message_id) values (:user, :id)
                on conflict do nothing
                """)
                .param("user", user)
                .param("id", id)
                .update();
        connections.forEach(
                (socket, connection) -> {
                    if (user.equals(connection.username()) && connection.active()) {
                        deliver(socket, Map.of("hiddenId", id, "peer", peer));
                    }
                });
    }

    void retract(String user, long id) {
        var message =
                db.sql(
                                """
                update chat_message set body = '', revoked = true
                where id = :id and sender = :user and not revoked
                returning id, sender, recipient, body, sent_at, revoked, client_id, edited_at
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
        var hiddenFrom =
                db.sql("select username from chat_message_hidden where message_id = :id")
                        .param("id", message.id())
                        .query(String.class)
                        .list();
        connections.forEach(
                (target, recipient) -> {
                    if (!recipient.username().equals(message.sender())
                            && !recipient.username().equals(message.recipient())) return;
                    if (hiddenFrom.contains(recipient.username())) return;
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

    private record Connection(String username, HttpSession http, AccountState accounts) {
        boolean active() {
            try {
                return http.getAttribute(SESSION_KEY) instanceof SecurityContext context
                        && context.getAuthentication() != null
                        && username.equals(context.getAuthentication().getName())
                        && accounts.current(username, http);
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
            boolean revoked,
            UUID clientId,
            Timestamp editedAt) {}

    record Candidate(
            String username,
            String displayName,
            boolean contactable,
            boolean hasAvatar,
            LocalDate birthDate,
            LocalTime birthTime,
            String birthGender,
            Timestamp consentAt) {}

    record CandidatePage(List<Candidate> profiles, String nextAfter) {}

    record ProfileView(
            String username,
            String displayName,
            LocalDate birthDate,
            LocalTime birthTime,
            String birthGender,
            Timestamp consentAt) {}

    record Conversation(
            String username,
            String displayName,
            boolean hasAvatar,
            String body,
            boolean revoked,
            Timestamp sentAt,
            boolean outgoing) {}

    record Packet(String to, String text, UUID clientId) {}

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
            var connection = new Connection(socket.getUserPrincipal().getName(), http, accounts);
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
