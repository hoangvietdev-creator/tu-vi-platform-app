package vn.tuviengine.bootstrap;

import org.springframework.context.annotation.Profile;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.security.Principal;
import java.util.Base64;
import java.util.List;

import javax.imageio.ImageIO;

@RestController
@Profile("storage")
@RequestMapping("/api/v1/chat")
class ProfileController {
    private final JdbcClient db;
    private final AccountState accounts;

    ProfileController(JdbcClient db, AccountState accounts) {
        this.db = db;
        this.accounts = accounts;
    }

    @GetMapping("/preferences")
    ResponseEntity<Preferences> preferences(Principal user) {
        return noStore(
                db.sql(
                                """
                select recovery_email, facebook, zalo, phone, contact_at is not null as contactable,
                    avatar is not null as has_avatar, platform_admin as admin
                from chat_account where username = :user
                """)
                        .param("user", user.getName())
                        .query(Preferences.class)
                        .single());
    }

    @PostMapping("/preferences")
    ResponseEntity<Preferences> save(Principal user, @RequestBody ContactInput input) {
        db.sql(
                        """
                update chat_account set facebook = :facebook, zalo = :zalo, phone = :phone,
                    contact_at = case when :contactable then coalesce(contact_at, now()) else null end
                where username = :user
                """)
                .param("facebook", facebook(input.facebook()))
                .param("zalo", number(input.zalo()))
                .param("phone", number(input.phone()))
                .param("contactable", input.contactable())
                .param("user", user.getName())
                .update();
        return preferences(user);
    }

    @GetMapping("/contact-directory")
    ResponseEntity<List<Contact>> contacts(
            Principal user, @RequestParam(defaultValue = "") String name) {
        if (name.length() > 80) throw invalid("Tên tìm kiếm tối đa 80 ký tự.");
        return noStore(
                db.sql(
                                """
                select username, display_name, avatar is not null as has_avatar
                from chat_account where enabled and contact_at is not null and username <> :self
                    and (strpos(lower(username), lower(:name)) > 0
                        or strpos(lower(coalesce(display_name, '')), lower(:name)) > 0)
                order by lower(coalesce(display_name, username)), username limit 40
                """)
                        .param("self", user.getName())
                        .param("name", name.strip())
                        .query(Contact.class)
                        .list());
    }

    @GetMapping("/contact/{username}")
    ResponseEntity<ContactDetails> contact(Principal user, @PathVariable String username) {
        return noStore(
                db.sql(
                                """
                select username, display_name, avatar is not null as has_avatar,
                    case when contact_at is not null then facebook end as facebook,
                    case when contact_at is not null then zalo end as zalo,
                    case when contact_at is not null then phone end as phone,
                    contact_at is not null as can_message
                from chat_account where enabled and username = :name and (username = :self
                    or contact_at is not null or exists (select 1 from chat_message
                        where (sender = :self and recipient = :name) or (sender = :name and recipient = :self)))
                """)
                        .param("name", username)
                        .param("self", user.getName())
                        .query(ContactDetails.class)
                        .optional()
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND)));
    }

    @PostMapping("/avatar")
    ResponseEntity<Void> upload(Principal user, @RequestBody AvatarInput input) {
        var avatar = input.image() == null ? null : normalizeImage(input.image());
        db.sql("update chat_account set avatar = :avatar where username = :user")
                .param("avatar", avatar, java.sql.Types.BINARY)
                .param("user", user.getName())
                .update();
        return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build();
    }

    @GetMapping("/avatar/{username}")
    ResponseEntity<byte[]> avatar(Principal user, @PathVariable String username) {
        contact(user, username);
        var image =
                db.sql("select avatar from chat_account where username = :name and enabled")
                        .param("name", username)
                        .query((row, index) -> row.getBytes(1))
                        .optional()
                        .orElse(null);
        if (image == null)
            return ResponseEntity.notFound().cacheControl(CacheControl.noStore()).build();
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .contentType(MediaType.IMAGE_PNG)
                .body(image);
    }

    private static byte[] normalizeImage(String encoded) {
        if (encoded.length() > 360_000) throw invalid("Ảnh tối đa 256 KB.");
        try (var stream =
                ImageIO.createImageInputStream(
                        new ByteArrayInputStream(Base64.getDecoder().decode(encoded)))) {
            var readers = ImageIO.getImageReaders(stream);
            if (!readers.hasNext()) throw invalid("Chọn ảnh PNG hoặc JPEG.");
            var reader = readers.next();
            try {
                if (!List.of("png", "jpeg")
                        .contains(reader.getFormatName().toLowerCase(java.util.Locale.ROOT))) {
                    throw invalid("Chọn ảnh PNG hoặc JPEG.");
                }
                reader.setInput(stream);
                int width = reader.getWidth(0), height = reader.getHeight(0);
                if (width <= 0 || height <= 0 || width > 1600 || height > 1600) {
                    throw invalid("Chiều rộng và chiều cao tối đa 1.600 px.");
                }
                var original = reader.read(0);
                var reencoded = new BufferedImage(160, 160, BufferedImage.TYPE_INT_RGB);
                int crop = Math.min(width, height);
                int x = (width - crop) / 2, y = (height - crop) / 2;
                Graphics2D graphics = reencoded.createGraphics();
                try {
                    graphics.setRenderingHint(
                            RenderingHints.KEY_INTERPOLATION,
                            RenderingHints.VALUE_INTERPOLATION_BILINEAR);
                    graphics.drawImage(original, 0, 0, 160, 160, x, y, x + crop, y + crop, null);
                } finally {
                    graphics.dispose();
                }
                var output = new ByteArrayOutputStream();
                ImageIO.write(reencoded, "png", output);
                return output.toByteArray();
            } finally {
                reader.dispose();
            }
        } catch (IOException | IllegalArgumentException failure) {
            throw invalid("Ảnh không hợp lệ.");
        }
    }

    private static String facebook(String value) {
        if (value == null || value.isBlank()) return null;
        try {
            var uri = URI.create(value.strip());
            if (value.length() <= 240
                    && "https".equals(uri.getScheme())
                    && uri.getUserInfo() == null
                    && uri.getPort() == -1
                    && List.of("facebook.com", "www.facebook.com", "m.facebook.com")
                            .contains(uri.getHost() == null ? "" : uri.getHost()))
                return uri.toASCIIString();
        } catch (IllegalArgumentException ignored) {
        }
        throw invalid("Nhập liên kết HTTPS từ facebook.com.");
    }

    private static String number(String value) {
        if (value == null || value.isBlank()) return null;
        String clean = value.strip();
        if (!clean.matches("[+0-9][0-9 .()-]{6,30}")) throw invalid("Số liên hệ chưa hợp lệ.");
        return clean;
    }

    static ResponseStatusException invalid(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private static <T> ResponseEntity<T> noStore(T data) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(data);
    }

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<org.springframework.http.ProblemDetail> failure(ResponseStatusException error) {
        return ResponseEntity.status(error.getStatusCode())
                .cacheControl(CacheControl.noStore())
                .body(error.getBody());
    }

    record ContactInput(String facebook, String zalo, String phone, boolean contactable) {}

    record AvatarInput(String image) {}

    record Contact(String username, String displayName, boolean hasAvatar) {}

    record ContactDetails(
            String username,
            String displayName,
            boolean hasAvatar,
            String facebook,
            String zalo,
            String phone,
            boolean canMessage) {}

    record Preferences(
            String recoveryEmail,
            String facebook,
            String zalo,
            String phone,
            boolean contactable,
            boolean hasAvatar,
            boolean admin) {}
}
