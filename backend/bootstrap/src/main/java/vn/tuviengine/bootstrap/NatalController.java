package vn.tuviengine.bootstrap;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import vn.tuviengine.calendar.VietnameseCalendar;
import vn.tuviengine.natal.FortuneEngine;
import vn.tuviengine.natal.NatalAnalysis;
import vn.tuviengine.natal.NatalEngine;
import vn.tuviengine.natal.NatalObjectives;
import vn.tuviengine.natal.NatalOptimization;

import java.io.IOException;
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
    private final NatalOptimization optimization;
    private final ObjectMapper mapper;
    private final Semaphore searchSlots = new Semaphore(2);

    NatalController(VietnameseCalendar calendar, ObjectMapper mapper) {
        this.calendar = calendar;
        this.mapper = mapper;
        this.engine = new NatalEngine(calendar);
        this.analysis = new NatalAnalysis(calendar, engine);
        this.optimization = new NatalOptimization(calendar, engine);
    }

    @GetMapping("/rules")
    Metadata metadata() {
        return new Metadata(
                NatalEngine.VERSION,
                List.of(NatalEngine.PLACEMENT_SOURCE, NatalEngine.LIFE_STAGE_SOURCE),
                NatalEngine.PALACE_NAMES,
                NatalEngine.starNames(),
                NatalEngine.lifeStages(),
                NatalEngine.lifeStageStarts(),
                NatalAnalysis.SEARCH_SCOPE,
                NatalEngine.majorLayouts(),
                NatalEngine.majorDignities());
    }

    @GetMapping("/optimize")
    OptimizationMetadata optimizationMetadata() {
        return new OptimizationMetadata(
                NatalOptimization.MODEL,
                NatalOptimization.MAX_DAYS,
                NatalOptimization.MAX_CONFIGS,
                NatalObjectives.PRESETS);
    }

    @PostMapping("/optimize")
    ResponseEntity<NatalOptimization.Result> optimize(@RequestBody NatalOptimization.Query input)
            throws JsonProcessingException {
        if (!searchSlots.tryAcquire()) {
            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS, "Đang có truy xuất khác. Vui lòng thử lại.");
        }
        try {
            var queryBytes =
                    mapper.writer(SerializationFeature.ORDER_MAP_ENTRIES_BY_KEYS)
                            .writeValueAsBytes(input);
            String searchId =
                    NatalOptimization.MODEL
                            + "/"
                            + NatalEngine.VERSION
                            + "/"
                            + VietnameseCalendar.POLICY
                            + "/"
                            + NatalOptimization.fingerprint(queryBytes);
            return noStore(optimization.search(input, searchId));
        } finally {
            searchSlots.release();
        }
    }

    @PostMapping("/natal")
    ResponseEntity<NatalEngine.Result> natal(@Valid @RequestBody Birth input) {
        return noStore(calculate(input));
    }

    @PostMapping("/search")
    ResponseEntity<NatalAnalysis.Page> search(@Valid @RequestBody Search input) {
        if (!searchSlots.tryAcquire()) {
            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS, "Đang có truy xuất khác. Vui lòng thử lại.");
        }
        try {
            return noStore(find(input, input.after(), input.limit() == null ? 25 : input.limit()));
        } finally {
            searchSlots.release();
        }
    }

    @PostMapping(value = "/search/export", consumes = "application/x-www-form-urlencoded")
    void export(@RequestParam("query") String query, HttpServletResponse response)
            throws IOException {
        var input = SearchCsv.readQuery(query, mapper, Search.class);
        if (!searchSlots.tryAcquire()) {
            response.sendError(429, "Các lượt truy xuất đang bận.");
            return;
        }
        try {
            var page = find(input, null, 100);
            var writer =
                    SearchCsv.open(
                            response,
                            "tuvi-truy-xuat.csv",
                            "Ngày dương",
                            "Ngày âm",
                            "Giới tính",
                            "Can Chi giờ",
                            "Bắt đầu",
                            "Kết thúc (loại trừ)",
                            "Mệnh",
                            "Thân",
                            "Cân lượng (chỉ)",
                            "Bộ quy tắc",
                            "Chính sách lịch",
                            "Miền truy xuất");
            while (true) {
                for (var match : page.matches()) {
                    for (var interval : match.intervals()) {
                        SearchCsv.row(
                                writer,
                                match.cursor().date(),
                                SearchCsv.lunar(match.lunarDate()),
                                match.cursor().gender() == NatalEngine.Gender.MALE ? "Nam" : "Nữ",
                                interval.hourCanChi().label(),
                                interval.startInclusive(),
                                interval.endExclusive(),
                                VietnameseCalendar.BRANCHES.get(match.menh()),
                                VietnameseCalendar.BRANCHES.get(match.than()),
                                match.weight(),
                                page.ruleVersion(),
                                page.policyVersion(),
                                page.domain());
                    }
                }
                if (writer.checkError() || page.nextAfter() == null) return;
                page = find(input, page.nextAfter(), 100);
            }
        } finally {
            searchSlots.release();
        }
    }

    private NatalAnalysis.Page find(Search input, NatalAnalysis.Cursor after, int limit) {
        if (input.from() == null || input.through() == null)
            throw new IllegalArgumentException("Cần nhập khoảng ngày.");
        return analysis.search(
                new NatalAnalysis.Query(
                        input.from(),
                        input.through(),
                        input.hourBranch(),
                        input.gender(),
                        input.mode(),
                        input.conditions(),
                        input.weight(),
                        after,
                        limit,
                        input.leapPolicy(),
                        input.groups(),
                        input.required()),
                input.dayStem(),
                input.dayBranch());
    }

    @PostMapping("/score")
    ResponseEntity<NatalAnalysis.Score> score(@Valid @RequestBody Score input) {
        return noStore(analysis.score(calculate(input.birth()).chart(), input.criteria()));
    }

    @PostMapping("/fortune")
    ResponseEntity<FortuneView> fortune(@Valid @RequestBody Fortune input) {
        var natal = calculate(input.birth());
        return noStore(
                new FortuneView(
                        natal, FortuneEngine.calculate(natal, input.year(), input.month())));
    }

    private NatalEngine.Result calculate(Birth input) {
        if ((input.date() == null) == (input.lunarDate() == null)) {
            throw new IllegalArgumentException("Chọn đúng một ngày dương hoặc âm lịch.");
        }
        LocalDate date = input.date();
        if (input.lunarDate() != null) {
            var lunar = input.lunarDate();
            date =
                    calendar.toSolar(
                            new VietnameseCalendar.LunarDate(
                                    lunar.year(), lunar.month(), lunar.day(), lunar.leap()));
        }
        return engine.calculate(
                date,
                input.time(),
                input.gender(),
                input.leapPolicy() == null ? NatalEngine.LeapPolicy.EXCLUDE : input.leapPolicy());
    }

    private static <T> ResponseEntity<T> noStore(T body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }

    record Birth(
            LocalDate date,
            @Valid CalendarController.LunarInput lunarDate,
            @NotNull LocalTime time,
            @NotNull NatalEngine.Gender gender,
            NatalEngine.LeapPolicy leapPolicy) {}

    record Search(
            @NotNull LocalDate from,
            @NotNull LocalDate through,
            Integer hourBranch,
            NatalEngine.Gender gender,
            @NotNull NatalAnalysis.Mode mode,
            @NotNull List<NatalAnalysis.Condition> conditions,
            NatalAnalysis.WeightFilter weight,
            NatalAnalysis.Cursor after,
            Integer limit,
            NatalEngine.LeapPolicy leapPolicy,
            List<List<Integer>> groups,
            List<Integer> required,
            Integer dayStem,
            Integer dayBranch) {}

    record FortuneView(NatalEngine.Result natal, FortuneEngine.Result fortune) {}

    record Fortune(@Valid @NotNull Birth birth, @NotNull Integer year, @NotNull Integer month) {}

    record Score(
            @Valid @NotNull Birth birth, @NotNull List<NatalAnalysis.WeightedCondition> criteria) {}

    record Metadata(
            String version,
            List<String> sources,
            List<String> palaces,
            List<String> stars,
            List<String> lifeStages,
            List<Integer> lifeStageStarts,
            String searchScope,
            java.util.Map<String, List<Integer>> majorLayouts,
            java.util.Map<String, String> majorDignities) {}

    record OptimizationMetadata(
            String modelVersion,
            int maxDays,
            int maxConfigs,
            List<NatalObjectives.Objective> objectives) {}
}
