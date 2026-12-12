package vn.tuviengine.bootstrap;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import org.springframework.http.CacheControl;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import vn.tuviengine.bazi.BaziEngine;
import vn.tuviengine.calendar.SolarTerms;
import vn.tuviengine.calendar.VietnameseCalendar;
import vn.tuviengine.research.AnnualFlyingStars;
import vn.tuviengine.research.LiuYao;
import vn.tuviengine.research.ResearchLab;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

@RestController
@RequestMapping("/api/v1/charts/research")
class ResearchController {
    private final AnnualFlyingStars stars;
    private final ResearchLab lab;

    ResearchController(BaziEngine bazi, VietnameseCalendar calendar) {
        stars = new AnnualFlyingStars(bazi);
        lab = new ResearchLab(calendar, bazi, new SolarTerms());
    }

    @GetMapping("/methods")
    ResponseEntity<List<ResearchLab.MethodSpec>> methods() {
        return noStore(ResearchLab.methods());
    }

    @PostMapping("/batch")
    ResponseEntity<ResearchLab.Batch> batch(@Valid @RequestBody BatchQuery query) {
        return noStore(lab.calculate(query.method(), query.version(), query.inputs()));
    }

    @PostMapping("/liu-yao")
    ResponseEntity<LiuYao.Result> liuYao(@Valid @RequestBody LineQuery input) {
        return noStore(LiuYao.calculate(input.lines()));
    }

    @PostMapping("/annual-stars")
    ResponseEntity<AnnualFlyingStars.Result> annualStars(@Valid @RequestBody StarQuery input) {
        return noStore(stars.calculate(input.date(), input.time()));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    ResponseEntity<ProblemDetail> invalid(IllegalArgumentException error) {
        return ResponseEntity.badRequest()
                .cacheControl(CacheControl.noStore())
                .body(
                        ProblemDetail.forStatusAndDetail(
                                org.springframework.http.HttpStatus.BAD_REQUEST,
                                error.getMessage()));
    }

    private static <T> ResponseEntity<T> noStore(T result) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(result);
    }

    record BatchQuery(
            @NotNull ResearchLab.Method method,
            @NotBlank @Size(max = 100) String version,
            @NotNull @Size(min = 1, max = ResearchLab.BATCH_LIMIT)
                    List<ResearchLab.Input> inputs) {}

    record LineQuery(@NotNull @Size(min = 6, max = 6) List<Integer> lines) {}

    record StarQuery(@NotNull LocalDate date, @NotNull LocalTime time) {}
}
