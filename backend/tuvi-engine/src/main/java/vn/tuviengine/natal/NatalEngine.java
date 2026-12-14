package vn.tuviengine.natal;

import static java.lang.Math.floorMod;

import vn.tuviengine.calendar.Sexagenary;
import vn.tuviengine.calendar.VietnameseCalendar;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

public final class NatalEngine {
    public static final String VERSION = "vi-natal-reference@1.0.0";
    public static final String PLACEMENT_SOURCE = "LASOTUVI-012";
    public static final String LIFE_STAGE_SOURCE = "IZTRO-265";
    public static final List<String> PALACE_NAMES =
            List.of(
                    "Mệnh",
                    "Phụ Mẫu",
                    "Phúc Đức",
                    "Điền Trạch",
                    "Quan Lộc",
                    "Nô Bộc",
                    "Thiên Di",
                    "Tật Ách",
                    "Tài Bạch",
                    "Tử Tức",
                    "Phu Thê",
                    "Huynh Đệ");

    private static final String[] LIFE_STAGES = {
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
    private static final String[] BUREAUS = {
        "Thủy nhị cục", "Mộc tam cục", "Kim tứ cục", "Thổ ngũ cục", "Hỏa lục cục"
    };
    private static final int[] NAP_AM_BUREAUS = {
        4, 6, 3, 5, 4, 6, 2, 5, 4, 3, 2, 5, 6, 3, 2, 4, 6, 3, 5, 4, 6, 2, 5, 4, 3, 2, 5, 6, 3, 2
    };
    private static final int[] LIFE_STAGE_START = {8, 11, 5, 8, 2};

    private final VietnameseCalendar calendar;

    public NatalEngine(VietnameseCalendar calendar) {
        this.calendar = calendar;
    }

    public Result calculate(LocalDate solar, LocalTime time, Gender gender) {
        return calculate(solar, time, gender, LeapPolicy.EXCLUDE);
    }

    public Result calculate(LocalDate solar, LocalTime time, Gender gender, LeapPolicy policy) {
        var day = calendar.lookup(solar);
        var interval = calendar.intervalAt(day, time);
        int hour = interval.hourCanChi().branch();
        return new Result(
                VERSION,
                VietnameseCalendar.POLICY,
                day,
                interval,
                day.lunarDate().leap() && policy == LeapPolicy.EXCLUDE
                        ? null
                        : place(day, hour, gender, layout(day, hour, gender, policy)),
                policy);
    }

    public Chart place(VietnameseCalendar.Day day, int hourBranch, Gender gender) {
        return place(day, hourBranch, gender, layout(day, hourBranch, gender, LeapPolicy.EXCLUDE));
    }

    Layout layout(VietnameseCalendar.Day day, int hourBranch, Gender gender, LeapPolicy policy) {
        if (day.lunarDate().leap() && policy == LeapPolicy.EXCLUDE) {
            throw new IllegalArgumentException("Quy ước an sao tháng nhuận chưa được xác minh.");
        }
        if (hourBranch < 0 || hourBranch > 11 || gender == null) {
            throw new IllegalArgumentException("Cần địa chi giờ sinh và giới tính hợp lệ.");
        }
        int month = policy.month(day.lunarDate());
        int stem = day.yearCanChi().stem();
        int yearBranch = day.yearCanChi().branch();
        int monthBase = month + 1;
        int life = branch(monthBase - hourBranch);
        int body = branch(monthBase + hourBranch);
        int palaceStem = palaceStem(stem, life);
        int bureau = NAP_AM_BUREAUS[Sexagenary.index(palaceStem, life) / 2];
        int direction = ((stem % 2 == 0) == (gender == Gender.MALE)) ? 1 : -1;
        int sinhStart = LIFE_STAGE_START[bureau - 2];
        int tuan = branch(yearBranch - stem + 10);
        int triet = 8 - 2 * (stem % 5);
        return new Layout(life, body, bureau, direction, sinhStart, tuan, triet, month);
    }

    Chart place(VietnameseCalendar.Day day, int hourBranch, Gender gender, Layout layout) {
        int stem = day.yearCanChi().stem();
        int yearBranch = day.yearCanChi().branch();
        var placements =
                NatalStars.place(
                        day.lunarDate().day(),
                        layout.month(),
                        stem,
                        yearBranch,
                        hourBranch,
                        layout.life(),
                        layout.body(),
                        layout.bureau(),
                        layout.direction());
        var palaces = new ArrayList<Palace>(12);
        for (int i = 0; i < 12; i++) {
            palaces.add(
                    new Palace(
                            i,
                            branch(i - layout.life()),
                            i == layout.body(),
                            layout.lifeStage(i),
                            layout.bureau() + branch((i - layout.life()) * layout.direction()) * 10,
                            placements.get(i)));
        }
        return new Chart(
                gender,
                layout.life(),
                layout.body(),
                layout.bureau(),
                BUREAUS[layout.bureau() - 2],
                Sexagenary.napAm(stem, yearBranch),
                new Boundary(layout.tuan(), branch(layout.tuan() + 1)),
                new Boundary(layout.triet(), layout.triet() + 1),
                List.copyOf(palaces),
                layout.month());
    }

    record Layout(
            int life,
            int body,
            int bureau,
            int direction,
            int sinhStart,
            int tuan,
            int triet,
            int month) {
        String lifeStage(int palaceBranch) {
            return LIFE_STAGES[branch((palaceBranch - sinhStart) * direction)];
        }
    }

    public static List<String> lifeStages() {
        return List.of(LIFE_STAGES);
    }

    public static List<Integer> lifeStageStarts() {
        return java.util.Arrays.stream(LIFE_STAGE_START).distinct().sorted().boxed().toList();
    }

    static boolean hasLifeStage(String name) {
        return name != null && lifeStages().contains(name);
    }

    public static java.util.Map<String, List<Integer>> majorLayouts() {
        return NatalStars.majorLayouts();
    }

    public static java.util.Map<String, String> majorDignities() {
        return NatalStars.majorDignities();
    }

    public static List<String> starNames() {
        return NatalStars.starNames();
    }

    static int palaceStem(int yearStem, int palaceBranch) {
        return (2 * (yearStem % 5 + 1) + branch(palaceBranch - 2)) % 10;
    }

    static int branch(int index) {
        return floorMod(index, 12);
    }

    public enum Gender {
        MALE,
        FEMALE
    }

    public enum LeapPolicy {
        EXCLUDE,
        REPEAT_MONTH,
        SPLIT_AFTER_15;

        int month(VietnameseCalendar.LunarDate date) {
            if (date.leap() && this == SPLIT_AFTER_15 && date.day() > 15)
                return date.month() % 12 + 1;
            return date.month();
        }
    }

    public record Boundary(int firstBranch, int secondBranch) {}

    public record Star(
            String name, String group, String dignity, Integer polarity, String transforms) {}

    public record Palace(
            int branch,
            int palaceIndex,
            boolean body,
            String lifeStage,
            int decadeStart,
            List<Star> stars) {}

    public record Chart(
            Gender gender,
            int lifeBranch,
            int bodyBranch,
            int bureau,
            String bureauName,
            String napAm,
            Boundary tuan,
            Boundary triet,
            List<Palace> palaces,
            int effectiveMonth) {}

    public record Result(
            String ruleVersion,
            String policyVersion,
            VietnameseCalendar.Day day,
            VietnameseCalendar.BirthInterval interval,
            Chart chart,
            LeapPolicy leapPolicy) {}
}
