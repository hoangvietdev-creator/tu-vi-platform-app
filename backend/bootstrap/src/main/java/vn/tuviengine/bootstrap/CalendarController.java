package vn.tuviengine.bootstrap;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.tuviengine.calendar.CalendarSearch;
import vn.tuviengine.calendar.VietnameseCalendar;

import java.time.LocalDate;
import java.time.LocalTime;

@RestController
@RequestMapping("/api/v1/calendar")
class CalendarController {
    private final VietnameseCalendar calendar;
    private final CalendarSearch search;

    CalendarController(VietnameseCalendar calendar, CalendarSearch search) {
        this.calendar = calendar;
        this.search = search;
    }

    @GetMapping("/policy")
    Policy policy() {
        return new Policy(VietnameseCalendar.POLICY, VietnameseCalendar.FIRST_DATE, VietnameseCalendar.LAST_DATE,
                VietnameseCalendar.UTC_PLUS_SEVEN.toString());
    }

    @PostMapping("/lookup")
    ResponseEntity<LookupResult> lookup(@Valid @RequestBody LookupInput input) {
        var day = calendar.lookup(input.date());
        var interval = input.time() == null ? null : calendar.intervalAt(day, input.time());
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(new LookupResult(VietnameseCalendar.POLICY, day, interval));
    }

    @PostMapping("/solar")
    ResponseEntity<LookupResult> solar(@Valid @RequestBody SolarInput input) {
        var fields = input.lunarDate();
        var lunar = new VietnameseCalendar.LunarDate(fields.year(), fields.month(), fields.day(), fields.leap());
        return lookup(new LookupInput(calendar.toSolar(lunar), input.time()));
    }

    @PostMapping("/search")
    ResponseEntity<SearchResult> search(@Valid @RequestBody SearchInput input) {
        int limit = input.limit() == null ? 25 : input.limit();
        var page = search.find(new CalendarSearch.Query(input.from(), input.through(), input.lunarMonth(),
                input.lunarDay(), input.leap(), input.yearBranch(), input.dayBranch(), input.hourBranch(), input.after(), limit));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(new SearchResult(VietnameseCalendar.POLICY, page));
    }

    record Policy(String policyVersion, LocalDate firstDate, LocalDate lastDate, String offset) {}
    record LookupInput(@NotNull LocalDate date, LocalTime time) {}
    record SolarInput(@Valid @NotNull LunarInput lunarDate, LocalTime time) {}
    record LunarInput(@NotNull Integer year, @NotNull Integer month, @NotNull Integer day, @NotNull Boolean leap) {}
    record LookupResult(String policyVersion, VietnameseCalendar.Day day, VietnameseCalendar.BirthInterval interval) {}
    record SearchInput(@NotNull LocalDate from, @NotNull LocalDate through, Integer lunarMonth, Integer lunarDay,
                       Boolean leap, Integer yearBranch, Integer dayBranch, Integer hourBranch, LocalDate after, Integer limit) {}
    record SearchResult(String policyVersion, CalendarSearch.Page page) {}
}
