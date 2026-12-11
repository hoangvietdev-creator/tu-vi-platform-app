package vn.tuviengine.bootstrap;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.ServletContext;
import jakarta.servlet.http.HttpSession;
import jakarta.websocket.CloseReason;
import jakarta.websocket.Endpoint;
import jakarta.websocket.EndpointConfig;
import jakarta.websocket.Session;
import jakarta.websocket.server.HandshakeRequest;
import jakarta.websocket.server.ServerContainer;
import jakarta.websocket.server.ServerEndpointConfig;
import jakarta.websocket.HandshakeResponse;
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
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Configuration(proxyBeanMethods = false)
@Profile("storage")
class CandidateChat {
    static final PasswordEncoder PASSWORDS = new BCryptPasswordEncoder(10);
    private static final String SOCKET_PATH = "/api/v1/chat/socket";
    private static final String SESSION_KEY = HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY;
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
            container.addEndpoint(ServerEndpointConfig.Builder.create(ChatSocket.class, SOCKET_PATH)
                    .configurator(new ServerEndpointConfig.Configurator() {
                        @Override
                        public <T> T getEndpointInstance(Class<T> type) {
                            return type.cast(new ChatSocket());
                        }
                        @Override
                        public void modifyHandshake(ServerEndpointConfig config, HandshakeRequest request, HandshakeResponse response) {
                            if (request.getHttpSession() instanceof HttpSession session) {
                                config.getUserProperties().put("session", session);
                            }
                        }
                    }).build());
        };
    }

    void register(String username, String password) {
        try {
            db.sql("insert into chat_account (username, password_hash) values (:name, :hash)")
                    .param("name", username).param("hash", PASSWORDS.encode(password)).update();
        } catch (DuplicateKeyException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Tên tài khoản đã được sử dụng.");
        }
    }

    String password(String username) {
        return db.sql("select password_hash from chat_account where username = :name")
                .param("name", username).query(String.class).optional().orElse(null);
    }

    List<Message> history(String self, String peer, long before) {
        return db.sql("""
                select * from (
                    select id, sender, recipient, body, sent_at from chat_message
                    where id < :before and ((sender = :self and recipient = :peer)
                        or (sender = :peer and recipient = :self))
                    order by id desc limit 50
                ) recent order by id
                """).param("self", self).param("peer", peer).param("before", before)
                .query(Message.class).list();
    }

    List<String> contacts(String self) {
        return db.sql("""
                select peer from (
                    select sender as peer, max(id) as recent from chat_message where recipient = :self group by sender
                    union all
                    select recipient as peer, max(id) as recent from chat_message where sender = :self group by recipient
                ) conversation group by peer order by max(recent) desc limit 40
                """).param("self", self).query(String.class).list();
    }

    private Message send(String self, Packet packet) {
        String peer = packet.to();
        String body = packet.text() == null ? "" : packet.text().strip();
        if (peer == null || !ChatController.validUsername(peer) || self.equals(peer) || body.isBlank() || body.length() > 1000) {
            throw new IllegalArgumentException("Chọn người nhận khác tài khoản của bạn và nhập 1–1.000 ký tự.");
        }
        if (password(peer) == null) throw new IllegalArgumentException("Không tìm thấy tài khoản nhận.");
        return db.sql("""
                insert into chat_message (sender, recipient, body) values (:self, :peer, :body)
                returning id, sender, recipient, body, sent_at
                """).param("self", self).param("peer", peer).param("body", body).query(Message.class).single();
    }

    private void close(Session socket, CloseReason.CloseCode code) {
        connections.remove(socket);
        try { socket.close(new CloseReason(code, "")); } catch (IOException ignored) { /* Already closed */ }
    }

    private void deliver(Session socket, Object payload) {
        try {
            var data = json.writeValueAsString(payload);
            synchronized (socket) {
                if (socket.isOpen()) socket.getAsyncRemote().sendText(data, result -> {
                    if (!result.isOK()) close(socket, CloseReason.CloseCodes.UNEXPECTED_CONDITION);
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
                        && context.getAuthentication() != null && username.equals(context.getAuthentication().getName());
            } catch (IllegalStateException revoked) {
                return false;
            }
        }
    }

    record Message(long id, String sender, String recipient, String body, Timestamp sentAt) {}
    record Packet(String to, String text) {}

    public class ChatSocket extends Endpoint {
        private long lastMessage;
        @Override
        public void onOpen(Session socket, EndpointConfig config) {
            if (socket.getUserPrincipal() == null || !(config.getUserProperties().get("session") instanceof HttpSession http)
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
            try { packet = json.readValue(input, Packet.class); }
            catch (IOException exception) {
                deliver(socket, Map.of("error", "Tin nhắn không hợp lệ."));
                return;
            }
            try {
                if (packet == null) throw new IllegalArgumentException("Tin nhắn không hợp lệ.");
                var message = send(connection.username(), packet);
                connections.forEach((target, recipient) -> {
                    if (!recipient.username().equals(message.sender()) && !recipient.username().equals(message.recipient())) return;
                    if (recipient.active()) deliver(target, message);
                    else close(target, CloseReason.CloseCodes.VIOLATED_POLICY);
                });
            } catch (IllegalArgumentException exception) {
                deliver(socket, Map.of("error", exception.getMessage()));
            } catch (RuntimeException exception) {
                deliver(socket, Map.of("error", "Chưa gửi được tin nhắn. Hãy thử lại."));
            }
        }

        @Override public void onClose(Session socket, CloseReason reason) { connections.remove(socket); }
        @Override public void onError(Session socket, Throwable error) { close(socket, CloseReason.CloseCodes.UNEXPECTED_CONDITION); }
    }
}
