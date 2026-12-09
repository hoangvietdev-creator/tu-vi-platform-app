package vn.tuviengine.bazi;

import vn.tuviengine.calendar.VietnameseCalendar;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Arrays;
import java.util.List;
import java.util.Objects;

import static java.lang.Math.floorMod;

public final class BaziEngine {
    public static final String RULE_VERSION = "vi-bazi-solar-terms@1.0.0";
    private static final String[] TERM_NAMES = {"Tiểu Hàn", "Lập Xuân", "Kinh Trập", "Thanh Minh", "Lập Hạ", "Mang Chủng",
            "Tiểu Thử", "Lập Thu", "Bạch Lộ", "Hàn Lộ", "Lập Đông", "Đại Tuyết"};
    private static final String[] ELEMENTS = {"Mộc", "Hỏa", "Thổ", "Kim", "Thủy"};
    private static final int[] BRANCH_ELEMENTS = {4,2,0,0,2,1,1,2,3,3,2,4};
    private static final int[][] HIDDEN = {{9},{5,9,7},{0,2,4},{1},{4,1,9},{2,6,4},{3,5},{5,3,1},{6,8,4},{7},{4,7,3},{8,0}};
    private static final String[][] TEN_GODS = {
        {"Tỷ Kiên", "Kiếp Tài"}, {"Thực Thần", "Thương Quan"}, {"Thiên Tài", "Chính Tài"},
        {"Thất Sát", "Chính Quan"}, {"Thiên Ấn", "Chính Ấn"}
    };
    private static final int BOUNDARY_SECONDS = 60;

    private final VietnameseCalendar calendar;
    private final List<Term> terms;
    private final long[] starts;

    public BaziEngine(VietnameseCalendar calendar) {
        this.calendar = calendar;
        var stream = Objects.requireNonNull(getClass().getResourceAsStream("/bazi-terms.csv"));
        try (var reader = new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8))) {
            terms = reader.lines().filter(line -> !line.startsWith("#")).map(BaziEngine::parse).toList();
        } catch (IOException exception) {
            throw new IllegalStateException("Cannot read solar term data", exception);
        }
        starts = terms.stream().mapToLong(term -> term.instant().getEpochSecond()).toArray();
        for (int index = 1; index < starts.length; index++) {
            if (starts[index] <= starts[index - 1]) throw new IllegalStateException("Unordered solar term data");
        }
    }

    public Result calculate(LocalDate date, LocalTime time) {
        var day = calendar.lookup(date);
        long moment = date.atTime(time).toEpochSecond(VietnameseCalendar.UTC_PLUS_SEVEN);
        int search = Arrays.binarySearch(starts, moment);
        int index = search >= 0 ? search : -search - 2;
        if (moment - starts[index] <= BOUNDARY_SECONDS
                || (index + 1 < starts.length && starts[index + 1] - moment <= BOUNDARY_SECONDS)) {
            throw new IllegalArgumentException("Giờ sinh nằm trong vùng sai số ±60 giây quanh ranh giới tiết khí.");
        }

        var term = terms.get(index);
        int year = term.year() - (term.month() == 0 ? 1 : 0);
        int yearStem = floorMod(year - 4, 10);
        int monthIndex = floorMod(term.month() - 1, 12);
        int monthStem = (yearStem % 5 * 2 + 2 + monthIndex) % 10;
        int dayStem = day.dayCanChi().stem();
        var hour = calendar.intervalAt(day, time).hourCanChi();

        return new Result(RULE_VERSION, VietnameseCalendar.POLICY, TERM_NAMES[term.month()], term.instant(),
                List.of(pillar("Năm", yearStem, floorMod(year - 4, 12), dayStem, false),
                        pillar("Tháng", monthStem, (monthIndex + 2) % 12, dayStem, false),
                        pillar("Ngày", dayStem, day.dayCanChi().branch(), dayStem, true),
                        pillar("Giờ", hour.stem(), hour.branch(), dayStem, false)));
    }

    private static Pillar pillar(String name, int stem, int branch, int dayStem, boolean self) {
        var hidden = Arrays.stream(HIDDEN[branch]).mapToObj(index ->
                new Hidden(VietnameseCalendar.STEMS.get(index), ELEMENTS[index / 2], tenGod(dayStem, index))).toList();
        return new Pillar(name, VietnameseCalendar.STEMS.get(stem), VietnameseCalendar.BRANCHES.get(branch),
                ELEMENTS[stem / 2], ELEMENTS[BRANCH_ELEMENTS[branch]], stem % 2 == 0,
                self ? "Nhật chủ" : tenGod(dayStem, stem), hidden);
    }

    private static String tenGod(int dayStem, int other) {
        int relationship = floorMod(other / 2 - dayStem / 2, 5);
        return TEN_GODS[relationship][(dayStem + other) % 2];
    }

    private static Term parse(String line) {
        String[] columns = line.split(",");
        return new Term(Instant.parse(columns[0]), Integer.parseInt(columns[1]), Integer.parseInt(columns[2]));
    }

    private record Term(Instant instant, int year, int month) {}
    public record Hidden(String stem, String element, String tenGod) {}
    public record Pillar(String name, String stem, String branch, String stemElement, String branchElement,
                         boolean yang, String tenGod, List<Hidden> hidden) {}
    public record Result(String ruleVersion, String policyVersion, String solarTerm, Instant termStart, List<Pillar> pillars) {}
}
