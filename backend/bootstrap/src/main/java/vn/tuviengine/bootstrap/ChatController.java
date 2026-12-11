package vn.tuviengine.bootstrap;

import org.springframework.context.annotation.Profile;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.Principal;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

@RestController
@Profile("storage")
@RequestMapping("/api/v1/chat")
class ChatController {
    private static final Pattern USERNAME = Pattern.compile("[a-z0-9_]{3,32}");
    private final CandidateChat chat;

    ChatController(CandidateChat chat) {
        this.chat = chat;
    }

    static boolean validUsername(String username) { return username != null && USERNAME.matcher(username).matches(); }

    @GetMapping("/csrf")
    ResponseEntity<Map<String, String>> csrf(CsrfToken token) {
        return noStore(Map.of("token", token.getToken()));
    }

    @PostMapping("/register")
    ResponseEntity<Void> register(@RequestBody Credentials input) {
        int bytes = input.password() == null ? 0 : input.password().getBytes(StandardCharsets.UTF_8).length;
        if (!validUsername(input.username()) || bytes < 12 || bytes > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tên tài khoản 3–32 ký tự và mật khẩu dài 12–72 byte.");
        }
        chat.register(input.username(), input.password());
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @GetMapping("/me")
    ResponseEntity<Map<String, String>> me(Principal user) {
        return noStore(Map.of("username", user.getName()));
    }

    @GetMapping("/contacts")
    ResponseEntity<List<String>> contacts(Principal user) { return noStore(chat.contacts(user.getName())); }

    @GetMapping("/messages")
    ResponseEntity<List<CandidateChat.Message>> history(Principal user, @RequestParam String peer,
                                                        @RequestParam(defaultValue = "9223372036854775807") long before) {
        if (!validUsername(peer) || user.getName().equals(peer) || before <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Người nhận hoặc mốc tin nhắn không hợp lệ.");
        }
        return noStore(chat.history(user.getName(), peer, before));
    }

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<ProblemDetail> failed(ResponseStatusException error) {
        return ResponseEntity.status(error.getStatusCode()).cacheControl(CacheControl.noStore()).body(error.getBody());
    }

    private static <T> ResponseEntity<T> noStore(T data) { return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(data); }
    record Credentials(String username, String password) {}
}
