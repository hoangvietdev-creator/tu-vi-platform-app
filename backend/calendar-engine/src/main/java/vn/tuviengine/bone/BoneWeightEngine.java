package vn.tuviengine.bone;

import static java.lang.Math.floorMod;

import vn.tuviengine.calendar.VietnameseCalendar;

public final class BoneWeightEngine {
    public static final String VERSION = "chenggu-dsh@1.0.0";
    // Integer chỉ. Source and comparison details are in BONE_WEIGHT_SPEC.md.
    private static final int[] YEARS = {
        12, 9, 6, 7, 12, 5, 9, 8, 7, 8, 15, 9, 16, 8, 8, 19, 12, 6, 8, 7, 5, 15, 6, 16, 15, 7, 9,
                12, 10, 7,
        15, 6, 5, 14, 14, 9, 7, 7, 9, 12, 8, 7, 13, 5, 14, 5, 9, 17, 5, 7, 12, 8, 8, 6, 19, 6, 8,
                16, 10, 7
    };
    private static final int[] MONTHS = {6, 7, 18, 9, 5, 16, 9, 15, 18, 8, 9, 5};
    private static final int[] DAYS = {
        5, 10, 8, 15, 16, 15, 8, 16, 8, 16, 9, 17, 8, 17, 10, 8, 9, 18, 5, 15, 10, 9, 8, 9, 15, 18,
        7, 8, 16, 6
    };
    private static final int[] HOURS = {16, 6, 7, 10, 9, 16, 10, 8, 8, 9, 6, 6};

    private BoneWeightEngine() {}

    public static Weights weigh(VietnameseCalendar.LunarDate date, int hourBranch) {
        return weigh(date, hourBranch, false);
    }

    public static Weights weigh(
            VietnameseCalendar.LunarDate date, int hourBranch, boolean repeatLeapMonth) {
        if (date.leap() && !repeatLeapMonth)
            throw new IllegalArgumentException(
                    "Quy ước Cân Xương cho tháng nhuận chưa được xác minh.");
        if (date.month() < 1
                || date.month() > 12
                || date.day() < 1
                || date.day() > 30
                || hourBranch < 0
                || hourBranch >= HOURS.length) {
            throw new IllegalArgumentException("Ngày âm hoặc giờ Cân Xương không hợp lệ.");
        }
        int year = YEARS[floorMod(date.year() - 4, 60)];
        int month = MONTHS[date.month() - 1];
        int day = DAYS[date.day() - 1];
        int hour = HOURS[hourBranch];
        return new Weights(
                VERSION, year, month, day, hour, year + month + day + hour, repeatLeapMonth);
    }

    public static Tables tables() {
        return new Tables(VERSION, YEARS.clone(), MONTHS.clone(), DAYS.clone(), HOURS.clone());
    }

    public record Tables(String ruleVersion, int[] years, int[] months, int[] days, int[] hours) {}

    public record Weights(
            String ruleVersion,
            int year,
            int month,
            int day,
            int hour,
            int totalChi,
            boolean repeatLeapMonth) {}
}
