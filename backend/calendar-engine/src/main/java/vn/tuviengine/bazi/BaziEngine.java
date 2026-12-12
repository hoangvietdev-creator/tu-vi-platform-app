package vn.tuviengine.bazi;

import static java.lang.Math.floorMod;

import vn.tuviengine.calendar.Sexagenary;
import vn.tuviengine.calendar.VietnameseCalendar;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.IntStream;

public final class BaziEngine {
    public static final String RULE_VERSION = "vi-bazi-solar-terms@1.1.0";
    private static final String[] TERM_NAMES = {
        "Tiểu Hàn",
        "Lập Xuân",
        "Kinh Trập",
        "Thanh Minh",
        "Lập Hạ",
        "Mang Chủng",
        "Tiểu Thử",
        "Lập Thu",
        "Bạch Lộ",
        "Hàn Lộ",
        "Lập Đông",
        "Đại Tuyết"
    };
    private static final String[] ELEMENTS = {"Mộc", "Hỏa", "Thổ", "Kim", "Thủy"};
    private static final int[] BRANCH_ELEMENTS = {4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4};
    private static final int[][] HIDDEN = {
        {9}, {5, 9, 7}, {0, 2, 4}, {1}, {4, 1, 9}, {2, 6, 4}, {3, 5}, {5, 3, 1}, {6, 8, 4}, {7},
        {4, 7, 3}, {8, 0}
    };
    private static final String[][] TEN_GODS = {
        {"Tỷ Kiên", "Kiếp Tài"},
        {"Thực Thần", "Thương Quan"},
        {"Thiên Tài", "Chính Tài"},
        {"Thất Sát", "Chính Quan"},
        {"Thiên Ấn", "Chính Ấn"}
    };
    private static final int[] GROWTH_OFFSET = {1, 6, 10, 9, 10, 9, 7, 0, 4, 3};
    private static final String[] GROWTH = {
        "Trường Sinh",
        "Mộc Dục",
        "Quan Đới",
        "Lâm Quan",
        "Đế Vượng",
        "Suy",
        "Bệnh",
        "Tử",
        "Mộ",
        "Tuyệt",
        "Thai",
        "Dưỡng"
    };
    private static final int BOUNDARY_SECONDS = 60;

    private final VietnameseCalendar calendar;
    private final List<Term> terms;
    private final long[] starts;
    private final Map<Integer, Instant> startOfSpring;

    public BaziEngine(VietnameseCalendar calendar) {
        this.calendar = calendar;
        var stream = Objects.requireNonNull(getClass().getResourceAsStream("/bazi-terms.csv"));
        try (var reader =
                new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8))) {
            terms =
                    reader.lines()
                            .filter(line -> !line.startsWith("#"))
                            .map(BaziEngine::parse)
                            .toList();
        } catch (IOException exception) {
            throw new IllegalStateException("Cannot read solar term data", exception);
        }
        starts = terms.stream().mapToLong(term -> term.instant().getEpochSecond()).toArray();
        startOfSpring =
                terms.stream()
                        .filter(term -> term.month() == 1)
                        .collect(
                                java.util.stream.Collectors.toUnmodifiableMap(
                                        Term::year, Term::instant));
        for (int index = 1; index < starts.length; index++) {
            if (starts[index] <= starts[index - 1])
                throw new IllegalStateException("Unordered solar term data");
        }
    }

    public SpringYear solarYear(LocalDate date, LocalTime time) {
        VietnameseCalendar.requireSupported(date);
        int civilYear = date.getYear();
        Instant boundary = startOfSpring.get(civilYear);
        Instant moment = date.atTime(time).toInstant(VietnameseCalendar.UTC_PLUS_SEVEN);
        if (Math.abs(moment.getEpochSecond() - boundary.getEpochSecond()) <= BOUNDARY_SECONDS) {
            throw new IllegalArgumentException(
                    "Thời điểm nằm trong vùng sai số ±60 giây quanh Lập Xuân.");
        }
        return moment.isBefore(boundary)
                ? new SpringYear(civilYear - 1, startOfSpring.get(civilYear - 1))
                : new SpringYear(civilYear, boundary);
    }

    public record SpringYear(int year, Instant beginsAt) {}

    public Result calculate(LocalDate date, LocalTime time) {
        return calculate(date, time, null);
    }

    public Result calculate(LocalDate date, LocalTime time, Boolean male) {
        var day = calendar.lookup(date);
        long moment = date.atTime(time).toEpochSecond(VietnameseCalendar.UTC_PLUS_SEVEN);
        int search = Arrays.binarySearch(starts, moment);
        int index = search >= 0 ? search : -search - 2;
        if (moment - starts[index] <= BOUNDARY_SECONDS
                || (index + 1 < starts.length && starts[index + 1] - moment <= BOUNDARY_SECONDS)) {
            throw new IllegalArgumentException(
                    "Giờ sinh nằm trong vùng sai số ±60 giây quanh ranh giới tiết khí.");
        }

        var term = terms.get(index);
        int year = term.year() - (term.month() == 0 ? 1 : 0);
        int yearStem = floorMod(year - 4, 10);
        int monthIndex = floorMod(term.month() - 1, 12);
        int monthStem = (yearStem % 5 * 2 + 2 + monthIndex) % 10;
        int dayStem = day.dayCanChi().stem();
        var hour = calendar.intervalAt(day, time).hourCanChi();

        int monthBranch = (monthIndex + 2) % 12;
        Luck luck =
                male == null
                        ? null
                        : luck(
                                date.atTime(time),
                                moment,
                                index,
                                yearStem,
                                monthStem,
                                monthBranch,
                                male);
        return new Result(
                RULE_VERSION,
                VietnameseCalendar.POLICY,
                TERM_NAMES[term.month()],
                term.instant(),
                date,
                time,
                day.lunarDate(),
                luck,
                List.of(
                        pillar("Năm", yearStem, floorMod(year - 4, 12), dayStem, false),
                        pillar("Tháng", monthStem, monthBranch, dayStem, false),
                        pillar("Ngày", dayStem, day.dayCanChi().branch(), dayStem, true),
                        pillar("Giờ", hour.stem(), hour.branch(), dayStem, false)));
    }

    private static Pillar pillar(String name, int stem, int branch, int dayStem, boolean self) {
        var hidden =
                Arrays.stream(HIDDEN[branch])
                        .mapToObj(
                                index ->
                                        new Hidden(
                                                VietnameseCalendar.STEMS.get(index),
                                                ELEMENTS[index / 2],
                                                tenGod(dayStem, index)))
                        .toList();
        int growth = floorMod(GROWTH_OFFSET[dayStem] + (dayStem % 2 == 0 ? branch : -branch), 12);
        int voidFirst = floorMod(branch - stem + 10, 12);
        return new Pillar(
                name,
                VietnameseCalendar.STEMS.get(stem),
                VietnameseCalendar.BRANCHES.get(branch),
                ELEMENTS[stem / 2],
                ELEMENTS[BRANCH_ELEMENTS[branch]],
                stem % 2 == 0,
                branch % 2 == 0,
                self ? "Nhật chủ" : tenGod(dayStem, stem),
                Sexagenary.napAm(stem, branch),
                GROWTH[growth],
                List.of(
                        VietnameseCalendar.BRANCHES.get(voidFirst),
                        VietnameseCalendar.BRANCHES.get((voidFirst + 1) % 12)),
                hidden);
    }

    private Luck luck(
            LocalDateTime birth,
            long moment,
            int term,
            int yearStem,
            int monthStem,
            int monthBranch,
            boolean male) {
        boolean forward = (yearStem % 2 == 0) == male;
        if (forward && term + 1 >= starts.length) return null;
        long distance =
                Math.abs(wholeMinutes(starts[term + (forward ? 1 : 0)]) - wholeMinutes(moment));
        LocalDateTime start =
                birth.plusYears(distance / 4320)
                        .plusMonths(distance % 4320 / 360)
                        .plusDays(distance % 360 / 12)
                        .plusHours(distance % 12 * 2);
        int monthCycle = Sexagenary.index(monthStem, monthBranch);
        var periods =
                IntStream.range(1, 10)
                        .mapToObj(
                                i -> {
                                    int startYear = start.getYear() + (i - 1) * 10;
                                    int startAge = startYear - birth.getYear() + 1;
                                    return new Period(
                                            Sexagenary.label(monthCycle + (forward ? i : -i)),
                                            startYear,
                                            startYear + 9,
                                            startAge,
                                            startAge + 9);
                                })
                        .toList();
        return new Luck(start, forward, periods);
    }

    private static long wholeMinutes(long seconds) {
        return Math.floorDiv(seconds, 60);
    }

    private static String tenGod(int dayStem, int other) {
        int relationship = floorMod(other / 2 - dayStem / 2, 5);
        return TEN_GODS[relationship][(dayStem + other) % 2];
    }

    private static Term parse(String line) {
        String[] columns = line.split(",");
        return new Term(
                Instant.parse(columns[0]),
                Integer.parseInt(columns[1]),
                Integer.parseInt(columns[2]));
    }

    private record Term(Instant instant, int year, int month) {}

    public record Hidden(String stem, String element, String tenGod) {}

    public record Pillar(
            String name,
            String stem,
            String branch,
            String stemElement,
            String branchElement,
            boolean yang,
            boolean branchYang,
            String tenGod,
            String napAm,
            String lifeStage,
            List<String> voidBranches,
            List<Hidden> hidden) {}

    public record Period(
            String canChi, int fromYear, int throughYear, int fromAge, int throughAge) {}

    public record Luck(LocalDateTime starts, boolean forward, List<Period> periods) {}

    public record Result(
            String ruleVersion,
            String policyVersion,
            String solarTerm,
            Instant termStart,
            LocalDate date,
            LocalTime time,
            VietnameseCalendar.LunarDate lunarDate,
            Luck luck,
            List<Pillar> pillars) {}
}
