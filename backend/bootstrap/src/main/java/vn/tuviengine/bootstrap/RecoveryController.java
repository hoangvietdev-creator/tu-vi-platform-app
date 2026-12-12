package vn.tuviengine.bootstrap;

import org.springframework.context.annotation.Profile;
import org.springframework.http.CacheControl;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;
import java.util.Map;

@RestController
@Profile("storage")
@RequestMapping("/api/v1/chat")
class RecoveryController {
    private final PasswordRecovery recovery;

    RecoveryController(PasswordRecovery recovery) {
        this.recovery = recovery;
    }

    @GetMapping("/recovery/status")
    ResponseEntity<Map<String, Boolean>> status() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(Map.of("enabled", recovery.available()));
    }

    @PostMapping("/recovery/request")
    ResponseEntity<Void> request(@RequestBody Email input) {
        recovery.requestReset(input.email());
        return accepted();
    }

    @PostMapping("/recovery/reset")
    ResponseEntity<Void> reset(@RequestBody Reset input) {
        recovery.reset(input.token(), input.password());
        return accepted();
    }

    @PostMapping("/recovery/verify")
    ResponseEntity<Void> verify(@RequestBody Token input) {
        recovery.verify(input.token());
        return accepted();
    }

    @PostMapping("/verify-email")
    ResponseEntity<Void> enroll(Principal user, @RequestBody VerifyInput input) {
        recovery.requestVerification(user.getName(), input.email(), input.password());
        return accepted();
    }

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<ProblemDetail> error(ResponseStatusException error) {
        return ResponseEntity.status(error.getStatusCode())
                .cacheControl(CacheControl.noStore())
                .body(error.getBody());
    }

    private static ResponseEntity<Void> accepted() {
        return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build();
    }

    record Email(String email) {}

    record Reset(String token, String password) {}

    record Token(String token) {}

    record VerifyInput(String email, String password) {}
}
