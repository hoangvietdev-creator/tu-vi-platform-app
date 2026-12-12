package vn.tuviengine.research;

import static java.lang.Math.floorMod;

import vn.tuviengine.calendar.Sexagenary;
import vn.tuviengine.calendar.SolarTerms;
import vn.tuviengine.calendar.VietnameseCalendar;

import java.util.Arrays;
import java.util.List;
import java.util.Map;

public final class QiMenEarthPlate {
    public static final String VERSION = "qi-men-hourly-chaibu-earth@1.0.0";
    // Upper, middle and lower bureau numbers from Minor Cold through Winter Solstice.
    private static final int[] BUREAUS = {
        285, 396, 852, 963, 174, 396, 417, 528, 417, 528, 639, 936, 825, 714, 258, 147, 936, 714,
        693, 582, 693, 582, 471, 174
    };
    private static final int[] DIVISORS = {100, 10, 1};
    private static final String[] YUAN_NAMES = {"Thượng nguyên", "Trung nguyên", "Hạ nguyên"};
    private static final int[] STEMS = {4, 5, 6, 7, 8, 9, 3, 2, 1};
    private static final int[] SOUTH_UP = {4, 9, 2, 3, 5, 7, 8, 1, 6};
    private static final String[] PALACES = {
        "Khảm", "Khôn", "Chấn", "Tốn", "Trung cung", "Càn", "Đoài", "Cấn", "Ly"
    };

    private QiMenEarthPlate() {}

    public static MethodResult calculate(SolarTerms.Term term, VietnameseCalendar.CanChi day) {
        int dayIndex = Sexagenary.index(day.stem(), day.branch());
        int head = dayIndex - dayIndex % 5;
        int yuan = (dayIndex / 5) % 3;
        int bureau = BUREAUS[term.index()] / DIVISORS[yuan] % 10;
        boolean yang = term.index() < 11 || term.index() == 23;
        var cells =
                Arrays.stream(SOUTH_UP)
                        .mapToObj(
                                palace -> {
                                    int step = floorMod((palace - bureau) * (yang ? 1 : -1), 9);
                                    return new MethodResult.Cell(
                                            Integer.toString(palace),
                                            PALACES[palace - 1],
                                            VietnameseCalendar.STEMS.get(STEMS[step]));
                                })
                        .toList();
        return new MethodResult(
                List.of(new MethodResult.Section("Địa bàn", cells)),
                List.of(
                        "Tiết khí " + term.name() + " bắt đầu " + term.startsAt() + " (UTC).",
                        "Ngày "
                                + day.label()
                                + " lấy phù đầu "
                                + Sexagenary.label(head)
                                + ", thuộc "
                                + YUAN_NAMES[yuan].toLowerCase(java.util.Locale.ROOT)
                                + ".",
                        (yang ? "Dương" : "Âm")
                                + " độn cục "
                                + bureau
                                + ", đặt Mậu rồi an 8 can còn lại."),
                Map.of(
                        "term",
                        term.name(),
                        "yuan",
                        YUAN_NAMES[yuan],
                        "bureau",
                        Integer.toString(bureau),
                        "direction",
                        yang ? "Dương độn" : "Âm độn"));
    }
}
