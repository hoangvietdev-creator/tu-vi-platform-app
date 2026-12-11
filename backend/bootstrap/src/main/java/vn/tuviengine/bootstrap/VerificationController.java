package vn.tuviengine.bootstrap;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import org.springframework.context.annotation.Profile;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@Profile("storage")
@RequestMapping("/api/v1/internal/diagnostics/checks")
class VerificationController {
    private final VerificationService checks;

    VerificationController(VerificationService checks) {
        this.checks = checks;
    }

    @GetMapping
    ResponseEntity<VerificationService.Overview> overview() {
        return noStore(checks.overview());
    }

    @GetMapping("/csrf")
    ResponseEntity<Token> csrf(CsrfToken token) {
        return noStore(new Token(token.getHeaderName(), token.getToken()));
    }

    @PostMapping("/schedule")
    ResponseEntity<VerificationService.Overview> schedule(@Valid @RequestBody ScheduleInput input) {
        checks.configure(input.enabled(), input.intervalMinutes());
        return noStore(checks.overview());
    }

    @PostMapping("/run")
    ResponseEntity<VerificationService.Overview> run() {
        if (!checks.manualRun())
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Một lượt kiểm thử đang chạy.");
        return noStore(checks.overview());
    }

    private static <T> ResponseEntity<T> noStore(T body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }

    record Token(String header, String token) {}

    record ScheduleInput(
            @NotNull Boolean enabled, @NotNull @Min(1) @Max(10080) Integer intervalMinutes) {}
}
