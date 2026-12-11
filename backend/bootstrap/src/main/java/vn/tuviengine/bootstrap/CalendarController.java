package vn.tuviengine.bootstrap;

import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import vn.tuviengine.calendar.CalendarSearch;
import vn.tuviengine.calendar.VietnameseCalendar;

import java.io.IOException;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.concurrent.Semaphore;

@RestController
@RequestMapping("/api/v1/calendar")
class CalendarController {
    private final VietnameseCalendar calendar;
    private final CalendarSearch search;
    private final ObjectMapper mapper;
    private final Semaphore exportSlots = new Semaphore(2);

    CalendarController(VietnameseCalendar calendar, CalendarSearch search, ObjectMapper mapper) {
        this.calendar = calendar;
        this.search = search;
        this.mapper = mapper;
    }

    @GetMapping("/policy")
    Policy policy() {
        return new Policy(
                VietnameseCalendar.POLICY,
                VietnameseCalendar.FIRST_DATE,
                VietnameseCalendar.LAST_DATE,
                VietnameseCalendar.UTC_PLUS_SEVEN.toString());
    }

    @PostMapping("/lookup")
    ResponseEntity<LookupResult> lookup(@Valid @RequestBody LookupInput input) {
        var day = calendar.lookup(input.date());
        var interval = input.time() == null ? null : calendar.intervalAt(day, input.time());
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(new LookupResult(VietnameseCalendar.POLICY, day, interval));
    }

    @PostMapping("/solar")
    ResponseEntity<LookupResult> solar(@Valid @RequestBody SolarInput input) {
        var fields = input.lunarDate();
        var lunar =
                new VietnameseCalendar.LunarDate(
                        fields.year(), fields.month(), fields.day(), fields.leap());
        return lookup(new LookupInput(calendar.toSolar(lunar), input.time()));
    }

    @PostMapping("/search")
    ResponseEntity<SearchResult> search(@Valid @RequestBody SearchInput input) {
        int limit = input.limit() == null ? 25 : input.limit();
        var page = find(input, input.after(), limit);
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(new SearchResult(VietnameseCalendar.POLICY, page));
    }

    @PostMapping(value = "/search/export", consumes = "application/x-www-form-urlencoded")
    void export(@RequestParam("query") String query, HttpServletResponse response)
            throws IOException {
        var input = SearchCsv.readQuery(query, mapper, SearchInput.class);
        if (!exportSlots.tryAcquire()) {
            response.sendError(429, "Các lượt xuất lịch đang bận.");
            return;
        }
        try {
            var page = find(input, null, 100);
            var writer =
                    SearchCsv.open(
                            response,
                            "tuvi-lich.csv",
                            "Ngày dương",
                            "Ngày âm",
                            "Tháng nhuận",
                            "Can Chi năm",
                            "Can Chi tháng",
                            "Can Chi ngày",
                            "Can Chi giờ",
                            "Bắt đầu",
                            "Kết thúc (loại trừ)",
                            "Chính sách lịch");
            while (true) {
                for (var match : page.matches()) {
                    var day = match.day();
                    if (match.intervals().isEmpty()) {
                        calendarRow(writer, day, null);
                    } else {
                        for (var interval : match.intervals()) calendarRow(writer, day, interval);
                    }
                }
                if (writer.checkError() || page.nextAfter() == null) return;
                page = find(input, page.nextAfter(), 100);
            }
        } finally {
            exportSlots.release();
        }
    }

    private CalendarSearch.Page find(SearchInput input, LocalDate after, int limit) {
        if (input.from() == null || input.through() == null)
            throw new IllegalArgumentException("Cần nhập khoảng ngày.");
        return search.find(
                new CalendarSearch.Query(
                        input.from(),
                        input.through(),
                        input.lunarMonth(),
                        input.lunarDay(),
                        input.leap(),
                        input.yearBranch(),
                        input.dayBranch(),
                        input.hourBranch(),
                        after,
                        limit));
    }

    private static void calendarRow(
            java.io.PrintWriter writer,
            VietnameseCalendar.Day day,
            VietnameseCalendar.BirthInterval interval) {
        SearchCsv.row(
                writer,
                day.solarDate(),
                SearchCsv.lunar(day.lunarDate()),
                day.lunarDate().leap(),
                day.yearCanChi().label(),
                day.monthCanChi().label(),
                day.dayCanChi().label(),
                interval == null ? null : interval.hourCanChi().label(),
                interval == null ? null : interval.startInclusive(),
                interval == null ? null : interval.endExclusive(),
                VietnameseCalendar.POLICY);
    }

    record Policy(String policyVersion, LocalDate firstDate, LocalDate lastDate, String offset) {}

    record LookupInput(@NotNull LocalDate date, LocalTime time) {}

    record SolarInput(@Valid @NotNull LunarInput lunarDate, LocalTime time) {}

    record LunarInput(
            @NotNull Integer year,
            @NotNull Integer month,
            @NotNull Integer day,
            @NotNull Boolean leap) {}

    record LookupResult(
            String policyVersion,
            VietnameseCalendar.Day day,
            VietnameseCalendar.BirthInterval interval) {}

    record SearchInput(
            @NotNull LocalDate from,
            @NotNull LocalDate through,
            Integer lunarMonth,
            Integer lunarDay,
            Boolean leap,
            Integer yearBranch,
            Integer dayBranch,
            Integer hourBranch,
            LocalDate after,
            Integer limit) {}

    record SearchResult(String policyVersion, CalendarSearch.Page page) {}
}
