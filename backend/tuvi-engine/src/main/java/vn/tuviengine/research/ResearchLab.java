package vn.tuviengine.research;

import static java.lang.Math.floorMod;

import vn.tuviengine.bazi.BaziEngine;
import vn.tuviengine.calendar.SolarTerms;
import vn.tuviengine.calendar.VietnameseCalendar;
import vn.tuviengine.natal.NatalEngine;
import vn.tuviengine.natal.PalaceTransformations;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public final class ResearchLab {
    public static final int BATCH_LIMIT = 64;
    private static final String QIMEN =
            "https://github.com/kentang2017/kinqimen/tree/44eff63fd18e5f42b558de5c674e853fb5da6618";
    private static final String LIUREN =
            "https://github.com/kentang2017/kinliuren/tree/557a9ad3ced7b0551b4e623a63dc74536a190a7e";
    private static final String TAIYI =
            "https://github.com/kentang2017/kintaiyi/tree/11f78555d5e77c81ac8af69d243a981c22934733";
    private static final String LASOTUVI = "https://pypi.org/project/lasotuvi/0.1.2/";
    private static final String IZTRO =
            "https://github.com/SylarLong/iztro/blob/v2.6.5/src/data/heavenlyStems.ts";
    private final VietnameseCalendar calendar;
    private final BaziEngine bazi;
    private final SolarTerms solarTerms;
    private final NatalEngine natal;

    public ResearchLab(VietnameseCalendar calendar, BaziEngine bazi, SolarTerms solarTerms) {
        this.calendar = calendar;
        this.bazi = bazi;
        this.solarTerms = solarTerms;
        natal = new NatalEngine(calendar);
    }

    public enum Method {
        QI_MEN("Kỳ Môn · Thời Gia Sách Bổ, địa bàn", QiMenEarthPlate.VERSION, QIMEN, false),
        DA_LIU_REN("Đại Lục Nhâm · Nguyệt tướng và Tứ Khóa", LiuRenLessons.VERSION, LIUREN, false),
        TAKE_TONG_ZONG_YEAR(
                "Thái Ất · Niên Kế, Thống Tông", "tai-yi-tong-zong-year@1.0.0", TAIYI, false),
        TAKE_JIN_JING_YEAR(
                "Thái Ất · Niên Kế, Kim Kính", "tai-yi-jin-jing-year@1.0.0", TAIYI, false),
        TAKE_TAO_JIN_YEAR(
                "Thái Ất · Niên Kế, Đào Kim Ca", "tai-yi-tao-jin-year@1.0.0", TAIYI, false),
        TAKE_TONG_ZONG_MONTH(
                "Thái Ất · Nguyệt Kế, Thống Tông", "tai-yi-tong-zong-month@1.0.0", TAIYI, false),
        TAKE_JIN_JING_MONTH(
                "Thái Ất · Nguyệt Kế, Kim Kính", "tai-yi-jin-jing-month@1.0.0", TAIYI, false),
        TAKE_TAO_JIN_MONTH(
                "Thái Ất · Nguyệt Kế, Đào Kim Ca", "tai-yi-tao-jin-month@1.0.0", TAIYI, false),
        BAZI_SEASON(
                "Bát Tự · Vượng Tướng Hưu Tù Tử",
                SeasonalStrength.VERSION,
                "https://zh.wikisource.org/wiki/三命通會/卷二",
                false),
        ZI_WEI_VI(
                "Tử Vi · Phi cung Tứ Hóa, bảng lasotuvi",
                PalaceTransformations.VI_VERSION,
                LASOTUVI,
                true),
        ZI_WEI_IZTRO(
                "Tử Vi · Phi cung Tứ Hóa, bảng iztro",
                PalaceTransformations.IZTRO_VERSION,
                IZTRO,
                true),
        XUAN_KONG_PERIOD(
                "Huyền Không · Vận bàn Tam Nguyên",
                "xuan-kong-period-flight@1.0.0",
                AnnualFlyingStars.FLIGHT_ORDER_SOURCE,
                false);

        private final MethodSpec spec;

        Method(String label, String version, String source, boolean requiresGender) {
            spec = new MethodSpec(name(), label, version, source, requiresGender);
        }

        public MethodSpec spec() {
            return spec;
        }
    }

    public static List<MethodSpec> methods() {
        return java.util.Arrays.stream(Method.values()).map(Method::spec).toList();
    }

    public Batch calculate(Method method, String version, List<Input> inputs) {
        if (method == null || !method.spec.version().equals(version)) {
            throw new IllegalArgumentException(
                    "Phương pháp hoặc phiên bản quy tắc chưa được hỗ trợ.");
        }
        if (inputs == null || inputs.isEmpty() || inputs.size() > BATCH_LIMIT) {
            throw new IllegalArgumentException("Nhập từ 1 đến " + BATCH_LIMIT + " dòng.");
        }
        Map<Input, Outcome> computed = new HashMap<>();
        List<Row> rows = new ArrayList<>(inputs.size());
        for (int index = 0; index < inputs.size(); index++) {
            Input input = inputs.get(index);
            Outcome outcome = computed.computeIfAbsent(input, key -> run(method, key));
            rows.add(new Row(index + 1, input, outcome.result(), outcome.error()));
        }
        return new Batch(
                method.spec,
                VietnameseCalendar.POLICY,
                SolarTerms.VERSION,
                List.copyOf(rows),
                computed.size());
    }

    private Outcome run(Method method, Input input) {
        if (input == null
                || input.date() == null
                || input.time() == null
                || (method.spec.requiresGender() && input.gender() == null)) {
            return new Outcome(null, "Thiếu ngày, giờ hoặc giới tính cần cho phương pháp đã chọn.");
        }
        try {
            var day = calendar.lookup(input.date());
            var result =
                    switch (method) {
                        case QI_MEN ->
                                QiMenEarthPlate.calculate(
                                        solarTerms.at(input.date(), input.time()), day.dayCanChi());
                        case DA_LIU_REN ->
                                LiuRenLessons.calculate(
                                        solarTerms.at(input.date(), input.time()),
                                        day.dayCanChi(),
                                        calendar.intervalAt(day, input.time()).hourCanChi());
                        case TAKE_TONG_ZONG_YEAR ->
                                TaiYiCycle.calculate(
                                        TaiYiCycle.Profile.TONG_ZONG, false, day.lunarDate());
                        case TAKE_JIN_JING_YEAR ->
                                TaiYiCycle.calculate(
                                        TaiYiCycle.Profile.JIN_JING, false, day.lunarDate());
                        case TAKE_TAO_JIN_YEAR ->
                                TaiYiCycle.calculate(
                                        TaiYiCycle.Profile.TAO_JIN_GE, false, day.lunarDate());
                        case TAKE_TONG_ZONG_MONTH ->
                                TaiYiCycle.calculate(
                                        TaiYiCycle.Profile.TONG_ZONG, true, day.lunarDate());
                        case TAKE_JIN_JING_MONTH ->
                                TaiYiCycle.calculate(
                                        TaiYiCycle.Profile.JIN_JING, true, day.lunarDate());
                        case TAKE_TAO_JIN_MONTH ->
                                TaiYiCycle.calculate(
                                        TaiYiCycle.Profile.TAO_JIN_GE, true, day.lunarDate());
                        case BAZI_SEASON ->
                                SeasonalStrength.calculate(
                                        bazi.calculate(input.date(), input.time()));
                        case ZI_WEI_VI, ZI_WEI_IZTRO ->
                                PalaceTransformations.calculate(
                                        natal.calculate(input.date(), input.time(), input.gender()),
                                        method == Method.ZI_WEI_IZTRO);
                        case XUAN_KONG_PERIOD -> period(input);
                    };
            return new Outcome(result, null);
        } catch (IllegalArgumentException invalid) {
            return new Outcome(null, invalid.getMessage());
        }
    }

    private MethodResult period(Input input) {
        var year = bazi.solarYear(input.date(), input.time());
        int block = Math.floorDiv(year.year() - 1864, 20);
        int number = 1 + floorMod(block, 9);
        int starts = 1864 + block * 20;
        var cells =
                AnnualFlyingStars.flight(number).stream()
                        .map(
                                palace ->
                                        new MethodResult.Cell(
                                                palace.direction(),
                                                palace.direction(),
                                                palace.star() + " · " + palace.name()))
                        .toList();
        return new MethodResult(
                List.of(new MethodResult.Section("Vận bàn, Nam ở trên", cells)),
                List.of(
                        "Năm tính theo Lập Xuân: " + year.year() + ".",
                        "Từ mốc 1864, cứ 20 năm đổi vận một lần. Vận hiện tại bắt đầu "
                                + starts
                                + ".",
                        "Đặt số vận " + number + " tại trung cung rồi phi thuận theo Lạc Thư."),
                Map.of(
                        "period",
                        Integer.toString(number),
                        "from",
                        Integer.toString(starts),
                        "through",
                        Integer.toString(starts + 19)));
    }

    private record Outcome(MethodResult result, String error) {}

    public record Input(LocalDate date, LocalTime time, NatalEngine.Gender gender) {}

    public record MethodSpec(
            String id, String label, String version, String source, boolean requiresGender) {}

    public record Row(int index, Input input, MethodResult result, String error) {}

    public record Batch(
            MethodSpec method,
            String calendarVersion,
            String solarTermsVersion,
            List<Row> rows,
            int uniqueInputs) {}
}
