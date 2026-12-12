package vn.tuviengine.natal;

import vn.tuviengine.calendar.VietnameseCalendar;
import vn.tuviengine.research.MethodResult;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.IntStream;

public final class PalaceTransformations {
    public static final String VI_VERSION = "zi-wei-palace-flight-lasotuvi@1.0.0";
    public static final String IZTRO_VERSION = "zi-wei-palace-flight-iztro@1.0.0";

    private PalaceTransformations() {}

    public static MethodResult calculate(NatalEngine.Result natal, boolean iztroTable) {
        if (natal.chart() == null) {
            throw new IllegalArgumentException(
                    "Lá số tháng nhuận chưa được an theo hồ sơ đang chọn.");
        }
        int yearStem = natal.day().yearCanChi().stem();
        var palaces = natal.chart().palaces();
        Map<String, String> destinations = new HashMap<>();
        for (var palace : palaces) {
            String name = label(palace);
            palace.stars().forEach(star -> destinations.put(star.name(), name));
        }
        var sections =
                palaces.stream()
                        .map(
                                palace -> {
                                    int stem = NatalEngine.palaceStem(yearStem, palace.branch());
                                    return new MethodResult.Section(
                                            label(palace)
                                                    + " · can "
                                                    + VietnameseCalendar.STEMS.get(stem),
                                            IntStream.range(0, 4)
                                                    .mapToObj(
                                                            index -> {
                                                                String star =
                                                                        target(
                                                                                stem,
                                                                                index,
                                                                                iztroTable);
                                                                return new MethodResult.Cell(
                                                                        Integer.toString(index),
                                                                        NatalStars
                                                                                .transformationName(
                                                                                        index),
                                                                        star
                                                                                + " → "
                                                                                + destinations.get(
                                                                                        star));
                                                            })
                                                    .toList());
                                })
                        .toList();
        return new MethodResult(
                sections,
                List.of(
                        "Dùng vị trí sao từ " + natal.ruleVersion() + ".",
                        "An can từng cung theo can năm sinh bằng Ngũ Hổ Độn.",
                        "Tra bốn sao theo can cung trong bảng "
                                + (iztroTable ? "iztro 2.6.5" : "lasotuvi 0.1.2")
                                + ", rồi định cung có sao gốc."),
                Map.of("yearStem", VietnameseCalendar.STEMS.get(yearStem)));
    }

    static String target(int stem, int index, boolean iztroTable) {
        if (iztroTable && index == 2) {
            if (stem == 6) return "Thái Âm";
            if (stem == 8) return "Tả Phù";
        }
        return NatalStars.transformationTarget(stem, index);
    }

    private static String label(NatalEngine.Palace palace) {
        return NatalEngine.PALACE_NAMES.get(palace.palaceIndex())
                + " · "
                + VietnameseCalendar.BRANCHES.get(palace.branch());
    }
}
