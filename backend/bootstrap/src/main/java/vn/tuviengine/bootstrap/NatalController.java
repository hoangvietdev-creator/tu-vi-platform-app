package vn.tuviengine.bootstrap;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import vn.tuviengine.calendar.VietnameseCalendar;
import vn.tuviengine.natal.NatalAnalysis;
import vn.tuviengine.natal.FortuneEngine;
import vn.tuviengine.natal.NatalEngine;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.concurrent.Semaphore;

@RestController
@RequestMapping("/api/v1/charts")
class NatalController {
    private final VietnameseCalendar calendar;
    private final NatalEngine engine;
    private final NatalAnalysis analysis;
    private final Semaphore searchSlots = new Semaphore(2);

    NatalController(VietnameseCalendar calendar) {
        this.calendar = calendar;
        this.engine = new NatalEngine(calendar);
        this.analysis = new NatalAnalysis(calendar, engine);
    }

    @GetMapping("/rules")
    Metadata metadata() {
        return new Metadata(NatalEngine.VERSION, List.of(NatalEngine.PLACEMENT_SOURCE, NatalEngine.LIFE_STAGE_SOURCE),
                NatalEngine.PALACE_NAMES, NatalEngine.starNames(), NatalEngine.lifeStages(), NatalAnalysis.SEARCH_SCOPE);
    }

    @PostMapping("/natal")
    ResponseEntity<NatalEngine.Result> natal(@Valid @RequestBody Birth input) {
        return noStore(calculate(input));
    }

    @PostMapping("/search")
    ResponseEntity<NatalAnalysis.Page> search(@Valid @RequestBody Search input) {
        if (!searchSlots.tryAcquire()) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Đang có truy xuất khác. Vui lòng thử lại.");
        }
        try {
            return noStore(analysis.search(new NatalAnalysis.Query(input.from(), input.through(),
                    input.hourBranch(), input.gender(), input.mode(), input.conditions(), input.weight(), input.after(),
                    input.limit() == null ? 25 : input.limit())));
        } finally {
            searchSlots.release();
        }
    }

    @PostMapping("/score")
    ResponseEntity<NatalAnalysis.Score> score(@Valid @RequestBody Score input) {
        return noStore(analysis.score(calculate(input.birth()).chart(), input.criteria()));
    }

    @PostMapping("/fortune")
    ResponseEntity<FortuneView> fortune(@Valid @RequestBody Fortune input) {
        var natal = calculate(input.birth());
        return noStore(new FortuneView(natal, FortuneEngine.calculate(natal, input.year(), input.month())));
    }

    private NatalEngine.Result calculate(Birth input) {
        if ((input.date() == null) == (input.lunarDate() == null)) {
            throw new IllegalArgumentException("Chọn đúng một ngày dương hoặc âm lịch.");
        }
        LocalDate date = input.date();
        if (input.lunarDate() != null) {
            var lunar = input.lunarDate();
            date = calendar.toSolar(new VietnameseCalendar.LunarDate(lunar.year(), lunar.month(), lunar.day(), lunar.leap()));
        }
        return engine.calculate(date, input.time(), input.gender());
    }

    private static <T> ResponseEntity<T> noStore(T body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }

    record Birth(LocalDate date, @Valid CalendarController.LunarInput lunarDate,
                 @NotNull LocalTime time, @NotNull NatalEngine.Gender gender) {}
    record Search(@NotNull LocalDate from, @NotNull LocalDate through, Integer hourBranch, NatalEngine.Gender gender,
                  @NotNull NatalAnalysis.Mode mode, @NotNull List<NatalAnalysis.Condition> conditions,
                  NatalAnalysis.WeightFilter weight, NatalAnalysis.Cursor after, Integer limit) {}
    record FortuneView(NatalEngine.Result natal, FortuneEngine.Result fortune) {}
    record Fortune(@Valid @NotNull Birth birth, @NotNull Integer year, @NotNull Integer month) {}
    record Score(@Valid @NotNull Birth birth, @NotNull List<NatalAnalysis.WeightedCondition> criteria) {}
    record Metadata(String version, List<String> sources, List<String> palaces, List<String> stars,
                    List<String> lifeStages, String searchScope) {}
}
