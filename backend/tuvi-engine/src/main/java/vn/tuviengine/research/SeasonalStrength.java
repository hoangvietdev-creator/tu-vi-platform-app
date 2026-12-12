package vn.tuviengine.research;

import static java.lang.Math.floorMod;

import vn.tuviengine.bazi.BaziEngine;

import java.util.List;
import java.util.Map;
import java.util.stream.IntStream;

public final class SeasonalStrength {
    public static final String VERSION = "bazi-five-phases-month-command@1.0.0";
    private static final List<String> ELEMENTS = List.of("Mộc", "Hỏa", "Thổ", "Kim", "Thủy");
    private static final List<String> STATES = List.of("Vượng", "Tướng", "Tử", "Tù", "Hưu");

    private SeasonalStrength() {}

    public static MethodResult calculate(BaziEngine.Result chart) {
        var month = chart.pillars().get(1);
        var day = chart.pillars().get(2);
        int dominant = ELEMENTS.indexOf(month.branchElement());
        int dayPhase = ELEMENTS.indexOf(day.stemElement());
        var cells =
                IntStream.range(0, 5)
                        .mapToObj(
                                index ->
                                        new MethodResult.Cell(
                                                Integer.toString(index),
                                                ELEMENTS.get(index),
                                                STATES.get(floorMod(index - dominant, 5))))
                        .toList();
        String dayState = STATES.get(floorMod(dayPhase - dominant, 5));
        return new MethodResult(
                List.of(new MethodResult.Section("Ngũ hành theo nguyệt lệnh", cells)),
                List.of(
                        "Trụ tháng tiết khí "
                                + month.stem()
                                + " "
                                + month.branch()
                                + " lấy "
                                + month.branchElement()
                                + " làm hành chủ.",
                        "Hành chủ ở Vượng, hành được sinh ở Tướng, hành bị khắc ở Tử, hành khắc chủ ở Tù và hành sinh chủ ở Hưu.",
                        "Nhật can "
                                + day.stem()
                                + " thuộc "
                                + day.stemElement()
                                + ", ở trạng thái "
                                + dayState
                                + "."),
                Map.of("dayStem", day.stem(), "monthBranch", month.branch(), "dayState", dayState));
    }
}
