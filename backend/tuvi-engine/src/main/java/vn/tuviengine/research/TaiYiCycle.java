package vn.tuviengine.research;

import static java.lang.Math.floorMod;

import vn.tuviengine.calendar.VietnameseCalendar;

import java.util.List;
import java.util.Map;

public final class TaiYiCycle {
    private TaiYiCycle() {}

    public enum Profile {
        TONG_ZONG(10_153_917),
        JIN_JING(1_936_557),
        TAO_JIN_GE(10_154_193);

        private final int yearOffset;

        Profile(int yearOffset) {
            this.yearOffset = yearOffset;
        }
    }

    public static MethodResult calculate(
            Profile profile, boolean monthly, VietnameseCalendar.LunarDate date) {
        if (monthly && date.leap()) {
            throw new IllegalArgumentException(
                    "Nguyệt kế chưa có quy tắc tháng nhuận được đối chiếu.");
        }
        long accumulatedYears = (long) profile.yearOffset + date.year();
        long accumulated =
                monthly ? (accumulatedYears - 1) * 12 + 2 + date.month() : accumulatedYears;
        int bureau = 1 + floorMod(accumulated - 1, 72);
        String governance = List.of("Lý Thiên", "Lý Địa", "Lý Nhân").get((bureau - 1) % 3);
        return new MethodResult(
                List.of(
                        new MethodResult.Section(
                                "Tích số và cục",
                                List.of(
                                        new MethodResult.Cell(
                                                "accumulated",
                                                monthly ? "Tích nguyệt" : "Tích niên",
                                                Long.toString(accumulated)),
                                        new MethodResult.Cell(
                                                "bureau", "Cục", Integer.toString(bureau)),
                                        new MethodResult.Cell(
                                                "governance", "Tam tài", governance)))),
                List.of(
                        "Tích niên = "
                                + profile.yearOffset
                                + " + năm âm lịch "
                                + date.year()
                                + " = "
                                + accumulatedYears
                                + ".",
                        monthly
                                ? "Tích nguyệt = (tích niên − 1) × 12 + 2 + tháng âm "
                                        + date.month()
                                        + "."
                                : "Niên kế dùng trực tiếp tích niên.",
                        "Lấy số dư theo chu kỳ 72 cục. Dư 0 quy về cục 72."),
                Map.of("bureau", Integer.toString(bureau), "governance", governance));
    }
}
