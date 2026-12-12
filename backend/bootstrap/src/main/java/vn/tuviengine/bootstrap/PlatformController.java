package vn.tuviengine.bootstrap;

import org.springframework.context.annotation.Profile;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;
import java.sql.Timestamp;
import java.util.List;
import java.util.UUID;

@RestController
@Profile("storage")
@RequestMapping("/api/v1/chat")
class PlatformController {
    private final WalletService wallet;
    private final AccountState accounts;
    private final JdbcClient db;

    PlatformController(WalletService wallet, AccountState accounts, JdbcClient db) {
        this.wallet = wallet;
        this.accounts = accounts;
        this.db = db;
    }

    @GetMapping("/wallet")
    ResponseEntity<WalletService.Wallet> wallet(Principal user) {
        return noStore(wallet.snapshot(user.getName()));
    }

    @PostMapping("/wallet/orders")
    ResponseEntity<WalletService.Order> create(
            Principal user, @RequestBody WalletService.OrderInput input) {
        return noStore(wallet.create(user.getName(), input));
    }

    @GetMapping("/admin/accounts")
    ResponseEntity<List<AccountRow>> users(
            Principal user, @RequestParam(defaultValue = "") String name) {
        requireAdmin(user);
        if (name.length() > 80) throw ProfileController.invalid("Từ khóa tối đa 80 ký tự.");
        return noStore(
                db.sql(
                                """
                select username, display_name, enabled, platform_admin, contact_at is not null as contactable
                from chat_account where strpos(lower(username), lower(:name)) > 0
                    or strpos(lower(coalesce(display_name, '')), lower(:name)) > 0
                order by username limit 100
                """)
                        .param("name", name.strip())
                        .query(AccountRow.class)
                        .list());
    }

    @PostMapping("/admin/accounts/{username}")
    ResponseEntity<Void> changeAccess(
            Principal user, @PathVariable String username, @RequestBody AccessInput input) {
        requireAdmin(user);
        if (input.enabled() == null || !ChatController.validUsername(username)) {
            throw ProfileController.invalid("Tài khoản hoặc trạng thái không hợp lệ.");
        }
        int count =
                db.sql(
                                """
                update chat_account set enabled = :enabled, session_version = session_version + 1
                where username = :target and not platform_admin and enabled <> :enabled
                """)
                        .param("target", username)
                        .param("enabled", input.enabled())
                        .update();
        if (count == 0)
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Tài khoản không thể thay đổi hoặc đã ở trạng thái yêu cầu.");
        return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build();
    }

    @GetMapping("/admin/orders")
    ResponseEntity<List<WalletService.Order>> orders(Principal user) {
        requireAdmin(user);
        return noStore(wallet.orders());
    }

    @PostMapping("/admin/orders/{id}")
    ResponseEntity<WalletService.Order> decide(
            Principal user, @PathVariable UUID id, @RequestBody WalletService.Decision input) {
        requireAdmin(user);
        return noStore(wallet.decide(user.getName(), id, input));
    }

    @GetMapping("/admin/knowledge")
    ResponseEntity<List<Article>> knowledge(Principal user) {
        requireAdmin(user);
        return noStore(
                db.sql("select * from knowledge_article order by updated_at desc limit 100")
                        .query(Article.class)
                        .list());
    }

    @PostMapping("/admin/knowledge")
    ResponseEntity<Article> save(Principal user, @RequestBody ArticleInput input) {
        requireAdmin(user);
        if (input.module() == null) throw ProfileController.invalid("Chọn phân hệ.");
        String title = bounded(input.title(), 120);
        String source = bounded(input.source(), 240);
        String content = bounded(input.content(), 6000);
        if (input.id() == null) {
            return noStore(
                    db.sql(
                                    """
                    insert into knowledge_article (module, title, source, content, updated_by)
                    values (:module, :title, :source, :content, :admin) returning *
                    """)
                            .param("module", input.module().name())
                            .param("title", title)
                            .param("source", source)
                            .param("content", content)
                            .param("admin", user.getName())
                            .query(Article.class)
                            .single());
        }
        return noStore(
                db.sql(
                                """
                update knowledge_article set module = :module, title = :title, source = :source, content = :content,
                    version = version + 1, updated_at = now(), updated_by = :admin
                where id = :id and version = :version returning *
                """)
                        .param("module", input.module().name())
                        .param("title", title)
                        .param("source", source)
                        .param("content", content)
                        .param("admin", user.getName())
                        .param("id", input.id())
                        .param("version", input.version())
                        .query(Article.class)
                        .optional()
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.CONFLICT,
                                                "Bài viết đã đổi. Tải lại bản mới.")));
    }

    private void requireAdmin(Principal user) {
        var access = accounts.access(user.getName());
        if (access == null || !access.enabled() || !access.platformAdmin()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cần quyền quản trị.");
        }
    }

    private static String bounded(String text, int limit) {
        String value = text == null ? "" : text.strip();
        if (value.isEmpty() || value.length() > limit)
            throw ProfileController.invalid("Kiểm tra lại các trường tri thức.");
        return value;
    }

    private static <T> ResponseEntity<T> noStore(T value) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(value);
    }

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<ProblemDetail> error(ResponseStatusException failure) {
        return ResponseEntity.status(failure.getStatusCode())
                .cacheControl(CacheControl.noStore())
                .body(failure.getBody());
    }

    enum Module {
        TU_VI,
        BAT_TU,
        CAN_XUONG,
        SAO_HAN,
        DAI_TIEU_HAN
    }

    record AccountRow(
            String username,
            String displayName,
            boolean enabled,
            boolean platformAdmin,
            boolean contactable) {}

    record AccessInput(Boolean enabled) {}

    record ArticleInput(
            Long id, Integer version, Module module, String title, String source, String content) {}

    record Article(
            long id,
            int version,
            Module module,
            String title,
            String source,
            String content,
            String updatedBy,
            Timestamp updatedAt) {}
}
