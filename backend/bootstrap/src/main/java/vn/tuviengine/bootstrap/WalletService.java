package vn.tuviengine.bootstrap;

import org.springframework.context.annotation.Profile;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.sql.Timestamp;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
@Profile("storage")
class WalletService {
    private final JdbcClient db;

    WalletService(JdbcClient db) {
        this.db = db;
    }

    @Transactional(
            readOnly = true,
            isolation = org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
    public Wallet snapshot(String user) {
        return db.sql(
                        """
                select coalesce((select available from wallet_balance where username = :user), 0) as available
                """)
                .param("user", user)
                .query(Long.class)
                .optional()
                .map(
                        balance ->
                                new Wallet(
                                        balance,
                                        db.sql(
                                                        """
                    select * from wallet_order where username = :user order by created_at desc, id desc limit 100
                    """)
                                                .param("user", user)
                                                .query(Order.class)
                                                .list()))
                .orElseThrow();
    }

    @Transactional
    public Order create(String user, OrderInput input) {
        if (input.requestKey() == null
                || input.direction() == null
                || input.channel() == null
                || input.amount() < 1000
                || input.amount() > 50_000_000L) {
            throw ProfileController.invalid("Số tiền từ 1.000 đến 50.000.000 đồng và kênh hợp lệ.");
        }
        var inserted =
                db.sql(
                                """
                insert into wallet_order (id, username, request_key, amount, direction, channel)
                values (:id, :user, :key, :amount, :direction, :channel)
                on conflict (username, request_key) do nothing returning *
                """)
                        .param("id", UUID.randomUUID())
                        .param("user", user)
                        .param("key", input.requestKey())
                        .param("amount", input.amount())
                        .param("direction", input.direction().name())
                        .param("channel", input.channel().name())
                        .query(Order.class)
                        .optional();
        if (inserted.isEmpty()) {
            var prior =
                    db.sql(
                                    "select * from wallet_order where username = :user and request_key = :key")
                            .param("user", user)
                            .param("key", input.requestKey())
                            .query(Order.class)
                            .single();
            if (prior.amount() != input.amount()
                    || prior.direction() != input.direction()
                    || prior.channel() != input.channel()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT, "Mã yêu cầu đã dùng cho giao dịch khác.");
            }
            return prior;
        }
        if (input.direction() == Direction.WITHDRAW) {
            int count =
                    db.sql(
                                    """
                    update wallet_balance set available = available - :amount
                    where username = :user and available >= :amount
                    """)
                            .param("user", user)
                            .param("amount", input.amount())
                            .update();
            if (count != 1)
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Số dư khả dụng không đủ.");
        }
        return inserted.get();
    }

    List<Order> orders() {
        return db.sql(
                        """
                select * from wallet_order order by (status = 'PENDING') desc, created_at desc, id desc limit 100
                """)
                .query(Order.class)
                .list();
    }

    @Transactional
    public Order decide(String admin, UUID id, Decision input) {
        if (input.status() == null || input.status() == Status.PENDING) {
            throw ProfileController.invalid("Chọn xác nhận hoặc từ chối.");
        }
        String reference =
                input.status() == Status.SETTLED && input.reference() != null
                        ? input.reference().strip().toUpperCase(Locale.ROOT)
                        : null;
        if (input.status() == Status.SETTLED
                && (reference == null || !reference.matches("[A-Z0-9_.\\-/]{3,100}"))) {
            throw ProfileController.invalid("Nhập mã biên nhận đã đối soát.");
        }
        Order prior =
                db.sql("select * from wallet_order where id = :id for update")
                        .param("id", id)
                        .query(Order.class)
                        .optional()
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (prior.username().equals(admin)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Giao dịch của quản trị viên cần người khác đối soát.");
        }
        if (prior.status() != Status.PENDING) {
            if (prior.status() == input.status()
                    && java.util.Objects.equals(prior.reference(), reference)) return prior;
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Giao dịch đã được xử lý.");
        }
        try {
            var decided =
                    db.sql(
                                    """
                    update wallet_order set status = :status, reference = :reference, admin = :admin, decided_at = now()
                    where id = :id returning *
                    """)
                            .param("id", id)
                            .param("status", input.status().name())
                            .param("admin", admin)
                            .param("reference", reference)
                            .query(Order.class)
                            .single();
            if ((prior.direction() == Direction.DEPOSIT && input.status() == Status.SETTLED)
                    || (prior.direction() == Direction.WITHDRAW
                            && input.status() == Status.REJECTED)) {
                db.sql(
                                """
                        insert into wallet_balance (username, available) values (:user, :amount)
                        on conflict (username) do update set available = wallet_balance.available + excluded.available
                        """)
                        .param("user", prior.username())
                        .param("amount", prior.amount())
                        .update();
            }
            return decided;
        } catch (DuplicateKeyException duplicate) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Mã biên nhận đã được dùng.");
        }
    }

    enum Direction {
        DEPOSIT,
        WITHDRAW
    }

    enum Channel {
        BANK,
        CASH
    }

    enum Status {
        PENDING,
        SETTLED,
        REJECTED
    }

    record OrderInput(UUID requestKey, long amount, Direction direction, Channel channel) {}

    record Decision(Status status, String reference) {}

    record Order(
            UUID id,
            String username,
            UUID requestKey,
            long amount,
            Direction direction,
            Channel channel,
            Status status,
            String reference,
            String admin,
            Timestamp createdAt,
            Timestamp decidedAt) {}

    record Wallet(long available, List<Order> orders) {}
}
