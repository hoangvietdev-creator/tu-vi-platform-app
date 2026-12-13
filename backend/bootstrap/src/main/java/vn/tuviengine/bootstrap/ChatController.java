package vn.tuviengine.bootstrap;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.annotation.Profile;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import vn.tuviengine.calendar.VietnameseCalendar;
import vn.tuviengine.natal.NatalEngine;

import java.nio.charset.StandardCharsets;
import java.security.Principal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

@RestController
@Profile("storage")
@RequestMapping("/api/v1/chat")
class ChatController {
    private static final Pattern USERNAME = Pattern.compile("[a-z0-9_]{3,32}");
    private final CandidateChat chat;

    private final ObjectProvider<SocialLogin> social;

    ChatController(CandidateChat chat, ObjectProvider<SocialLogin> social) {
        this.chat = chat;
        this.social = social;
    }

    static boolean validUsername(String username) {
        return username != null && USERNAME.matcher(username).matches();
    }

    @GetMapping("/providers")
    ResponseEntity<List<String>> providers() {
        return noStore(
                social.getIfAvailable() == null ? List.of() : social.getObject().providers());
    }

    @GetMapping("/csrf")
    ResponseEntity<Map<String, String>> csrf(CsrfToken token) {
        return noStore(Map.of("token", token.getToken()));
    }

    @PostMapping("/register")
    ResponseEntity<Void> register(@RequestBody Credentials input) {
        int bytes =
                input.password() == null
                        ? 0
                        : input.password().getBytes(StandardCharsets.UTF_8).length;
        if (!validUsername(input.username()) || bytes < 12 || bytes > 72) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Tên tài khoản 3–32 ký tự và mật khẩu dài 12–72 byte.");
        }
        chat.register(input.username(), input.password(), cleanName(input.displayName()));
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @GetMapping("/session")
    ResponseEntity<CandidateChat.ProfileView> session(Principal user) {
        return user == null
                ? ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build()
                : noStore(chat.profile(user.getName()));
    }

    @GetMapping("/me")
    ResponseEntity<CandidateChat.ProfileView> me(Principal user) {
        return noStore(chat.profile(user.getName()));
    }

    @PostMapping("/profile")
    ResponseEntity<CandidateChat.ProfileView> profile(
            Principal user, @RequestBody ProfileInput input) {
        boolean complete =
                input.birthDate() != null
                        && input.birthTime() != null
                        && input.birthGender() != null;
        boolean any =
                input.birthDate() != null
                        || input.birthTime() != null
                        || input.birthGender() != null;
        if ((any || input.searchable()) && !complete) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Nhập đủ ngày, giờ sinh và giới tính.");
        }
        if (complete) {
            try {
                VietnameseCalendar.requireSupported(input.birthDate());
            } catch (IllegalArgumentException invalid) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, invalid.getMessage());
            }
        }
        var gender = input.birthGender() == null ? null : input.birthGender().name();
        return noStore(
                chat.updateProfile(
                        user.getName(),
                        cleanName(input.displayName()),
                        input.birthDate(),
                        input.birthTime(),
                        gender,
                        input.searchable()));
    }

    @PostMapping("/withdraw-consent")
    ResponseEntity<CandidateChat.ProfileView> withdraw(Principal user) {
        return noStore(chat.withdraw(user.getName()));
    }

    @GetMapping("/directory")
    ResponseEntity<List<CandidateChat.ProfileView>> directory(
            Principal user, @RequestParam(defaultValue = "") String name) {
        if (name.length() > 80)
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Tên tìm kiếm tối đa 80 ký tự.");
        return noStore(chat.directory(user.getName(), name.strip()));
    }

    @GetMapping("/candidate-pages")
    ResponseEntity<CandidateChat.CandidatePage> candidatePage(
            Principal user,
            @RequestParam(defaultValue = "") String name,
            @RequestParam(defaultValue = "") String after) {
        if (name.length() > 80 || (!after.isEmpty() && !validUsername(after))) {
            throw ProfileController.invalid("Từ khóa hoặc mốc hồ sơ không hợp lệ.");
        }
        return noStore(chat.candidatePage(user.getName(), name.strip(), after));
    }

    @PostMapping("/edit")
    ResponseEntity<CandidateChat.Message> edit(Principal user, @RequestBody Edit input) {
        return noStore(chat.edit(user.getName(), input.id(), input.text()));
    }

    @PostMapping("/hide")
    ResponseEntity<Void> hide(Principal user, @RequestBody Retraction input) {
        chat.hide(user.getName(), input.id());
        return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build();
    }

    record Edit(long id, String text) {}

    @PostMapping("/retract")
    ResponseEntity<Void> retract(Principal user, @RequestBody Retraction input) {
        chat.retract(user.getName(), input.id());
        return ResponseEntity.noContent().build();
    }

    private static String cleanName(String value) {
        if (value == null) return null;
        String name = value.strip();
        if (name.length() > 80 || name.chars().anyMatch(Character::isISOControl)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Họ tên tối đa 80 ký tự và không có ký tự điều khiển.");
        }
        return name.isEmpty() ? null : name;
    }

    @GetMapping("/conversations")
    ResponseEntity<List<CandidateChat.Conversation>> conversations(Principal user) {
        return noStore(chat.conversations(user.getName()));
    }

    @GetMapping("/contacts")
    ResponseEntity<List<String>> contacts(Principal user) {
        return noStore(chat.contacts(user.getName()));
    }

    @GetMapping("/messages")
    ResponseEntity<List<CandidateChat.Message>> history(
            Principal user,
            @RequestParam String peer,
            @RequestParam(defaultValue = "9223372036854775807") long before) {
        if (!validUsername(peer) || user.getName().equals(peer) || before <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Người nhận hoặc mốc tin nhắn không hợp lệ.");
        }
        return noStore(chat.history(user.getName(), peer, before));
    }

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<ProblemDetail> failed(ResponseStatusException error) {
        return ResponseEntity.status(error.getStatusCode())
                .cacheControl(CacheControl.noStore())
                .body(error.getBody());
    }

    private static <T> ResponseEntity<T> noStore(T data) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(data);
    }

    record Credentials(String username, String password, String displayName) {}

    record ProfileInput(
            String displayName,
            LocalDate birthDate,
            LocalTime birthTime,
            NatalEngine.Gender birthGender,
            boolean searchable) {}

    record Retraction(long id) {}
}

@RestController
@Profile("!storage")
class StandaloneAccountSession {
    @GetMapping("/api/v1/chat/providers")
    List<String> providers() {
        return List.of();
    }

    @GetMapping("/api/v1/chat/session")
    ResponseEntity<Void> session() {
        return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build();
    }
}
