package vn.tuviengine.research;

import static java.lang.Math.floorMod;

import vn.tuviengine.calendar.SolarTerms;
import vn.tuviengine.calendar.VietnameseCalendar;

import java.util.List;
import java.util.Map;
import java.util.stream.IntStream;

public final class LiuRenLessons {
    public static final String VERSION = "da-liu-ren-four-lessons@1.0.0";
    // Tý through Hợi.
    private static final String[] GENERALS = {
        "Thần Hậu",
        "Đại Cát",
        "Công Tào",
        "Thái Xung",
        "Thiên Cương",
        "Thái Ất",
        "Thắng Quang",
        "Tiểu Cát",
        "Truyền Tống",
        "Tòng Khôi",
        "Hà Khôi",
        "Đăng Minh"
    };
    // Giáp through Quý.
    private static final int[] LODGES = {2, 4, 5, 7, 5, 7, 8, 10, 11, 1};

    private LiuRenLessons() {}

    public static MethodResult calculate(
            SolarTerms.Term term, VietnameseCalendar.CanChi day, VietnameseCalendar.CanChi hour) {
        int general = floorMod(1 - (term.index() + 1) / 2, 12);
        int offset = general - hour.branch();
        var plate =
                IntStream.range(0, 12)
                        .mapToObj(
                                branch ->
                                        new MethodResult.Cell(
                                                Integer.toString(branch),
                                                name(branch),
                                                name(above(branch, offset))))
                        .toList();
        int lodge = LODGES[day.stem()];
        int first = above(lodge, offset);
        int third = above(day.branch(), offset);
        var lessons =
                List.of(
                        new MethodResult.Cell(
                                "1", VietnameseCalendar.STEMS.get(day.stem()), name(first)),
                        new MethodResult.Cell("2", name(first), name(above(first, offset))),
                        new MethodResult.Cell("3", name(day.branch()), name(third)),
                        new MethodResult.Cell("4", name(third), name(above(third, offset))));
        return new MethodResult(
                List.of(
                        new MethodResult.Section("Địa chi và thiên bàn", plate),
                        new MethodResult.Section("Tứ Khóa, hạ thần và thượng thần", lessons)),
                List.of(
                        "Tiết khí "
                                + term.name()
                                + " dùng Nguyệt tướng "
                                + GENERALS[general]
                                + " tại "
                                + name(general)
                                + ".",
                        "Đặt Nguyệt tướng lên địa chi giờ "
                                + name(hour.branch())
                                + " rồi xoay thiên bàn.",
                        "Can ngày ký cung "
                                + name(lodge)
                                + ". Lấy thượng thần tuần tự trên can và chi ngày."),
                Map.of(
                        "term",
                        term.name(),
                        "monthGeneral",
                        name(general),
                        "day",
                        day.label(),
                        "hour",
                        hour.label()));
    }

    private static int above(int branch, int offset) {
        return floorMod(branch + offset, 12);
    }

    private static String name(int branch) {
        return VietnameseCalendar.BRANCHES.get(branch);
    }
}
