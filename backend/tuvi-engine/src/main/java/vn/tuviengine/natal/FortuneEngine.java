package vn.tuviengine.natal;

import static vn.tuviengine.natal.NatalEngine.branch;

import static java.lang.Math.floorMod;

import vn.tuviengine.calendar.VietnameseCalendar;

import java.util.ArrayList;
import java.util.List;

public final class FortuneEngine {
    public static final String VERSION = "vi-transit-iztro@1.0.0";
    private static final int[] LOC = {2, 3, 5, 6, 5, 6, 8, 9, 11, 0};
    private static final int[] HORSE = {2, 11, 8, 5};
    private static final int[] KHOI = {1, 0, 11, 11, 1, 0, 1, 6, 3, 3};
    private static final int[] VIET = {7, 8, 9, 9, 7, 8, 7, 2, 5, 5};
    private static final int[] CHANG = {5, 6, 8, 9, 8, 9, 11, 0, 2, 3};
    private static final int[] QU = {9, 8, 6, 5, 6, 5, 3, 2, 0, 11};
    private static final int[] MINOR_START = {10, 7, 4, 1};

    private FortuneEngine() {}

    public static Result calculate(NatalEngine.Result birth, int viewingYear, int month) {
        if (birth.chart() == null)
            throw new IllegalArgumentException("Lá số tháng nhuận chưa có quy ước vận hạn.");
        int birthYear = birth.day().lunarDate().year();
        if (viewingYear < birthYear
                || viewingYear > VietnameseCalendar.LAST_DATE.getYear()
                || month < 1
                || month > 12) {
            throw new IllegalArgumentException(
                    "Chọn năm âm lịch từ năm sinh đến 2049 và tháng từ 1 đến 12.");
        }
        var chart = birth.chart();
        int age = viewingYear - birthYear + 1;
        int stem = floorMod(viewingYear - 4, 10);
        int yearBranch = floorMod(viewingYear - 4, 12);
        var canChi =
                VietnameseCalendar.STEMS.get(stem)
                        + " "
                        + VietnameseCalendar.BRANCHES.get(yearBranch);
        var decade =
                chart.palaces().stream()
                        .filter(p -> age >= p.decadeStart() && age < p.decadeStart() + 10)
                        .findFirst()
                        .map(
                                p ->
                                        new Decade(
                                                p.branch(),
                                                p.palaceIndex(),
                                                p.decadeStart(),
                                                p.decadeStart() + 9))
                        .orElse(null);
        int smallDirection = chart.gender() == NatalEngine.Gender.MALE ? 1 : -1;
        int minor =
                branch(
                        MINOR_START[birth.day().yearCanChi().branch() % 4]
                                + (age - 1) * smallDirection);
        int monthBranch =
                branch(
                        yearBranch
                                - chart.effectiveMonth()
                                + birth.interval().hourCanChi().branch()
                                + month);
        int monthStem = (2 * (stem % 5 + 1) + month - 1) % 10;
        return new Result(
                VERSION,
                birth.ruleVersion(),
                viewingYear,
                canChi,
                age,
                yearBranch,
                minor,
                decade,
                month,
                monthBranch,
                layer(stem, yearBranch, "L.", true),
                layer(monthStem, branch(month + 1), "Th.", false));
    }

    private static List<Transit> layer(int stem, int branch, String prefix, boolean annual) {
        var stars = new ArrayList<Transit>();
        int loc = LOC[stem];
        add(stars, prefix, "Thiên Khôi", KHOI[stem], "luc-cat");
        add(stars, prefix, "Thiên Việt", VIET[stem], "luc-cat");
        add(stars, prefix, "Văn Xương", CHANG[stem], "luc-cat");
        add(stars, prefix, "Văn Khúc", QU[stem], "luc-cat");
        add(stars, prefix, "Lộc Tồn", loc, "loc-ton");
        add(stars, prefix, "Kình Dương", loc + 1, "luc-sat");
        add(stars, prefix, "Đà La", loc - 1, "luc-sat");
        add(stars, prefix, "Thiên Mã", HORSE[branch % 4], "auxiliary");
        add(stars, prefix, "Hồng Loan", 3 - branch, "auxiliary");
        add(stars, prefix, "Thiên Hỷ", 9 - branch, "auxiliary");
        if (annual) add(stars, prefix, "Niên Giải", 10 - branch, "auxiliary");
        return List.copyOf(stars);
    }

    private static void add(
            List<Transit> stars, String prefix, String name, int position, String group) {
        stars.add(new Transit(prefix + name, branch(position), group));
    }

    public record Transit(String name, int branch, String group) {}

    public record Decade(int branch, int palaceIndex, int fromAge, int throughAge) {}

    public record Result(
            String ruleVersion,
            String natalRuleVersion,
            int year,
            String canChi,
            int nominalAge,
            int annualBranch,
            int minorBranch,
            Decade decade,
            int month,
            int monthBranch,
            List<Transit> annualStars,
            List<Transit> monthlyStars) {}
}
