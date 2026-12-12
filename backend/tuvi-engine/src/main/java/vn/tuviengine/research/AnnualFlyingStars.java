package vn.tuviengine.research;

import static java.lang.Math.floorMod;

import vn.tuviengine.bazi.BaziEngine;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.stream.IntStream;

public final class AnnualFlyingStars {
    public static final String VERSION = "xuan-khong-annual-flying-stars@1.0.0";
    public static final String REFERENCE =
            "https://www.fengshuiweb.co.uk/advice/flyingstars2026.htm";
    public static final String FLIGHT_ORDER_SOURCE =
            "https://en.wikipedia.org/wiki/Flying_Star_Feng_Shui";
    private static final int REFERENCE_YEAR_WITH_STAR_ONE = 2026;
    private static final String[] NAMES = {
        "Nhất Bạch",
        "Nhị Hắc",
        "Tam Bích",
        "Tứ Lục",
        "Ngũ Hoàng",
        "Lục Bạch",
        "Thất Xích",
        "Bát Bạch",
        "Cửu Tử"
    };
    private static final String[] PALACES = {
        "Đông Nam", "Nam", "Tây Nam", "Đông", "Trung cung", "Tây", "Đông Bắc", "Bắc", "Tây Bắc"
    };
    private static final int[] FLIGHT_DISTANCE = {8, 4, 6, 7, 0, 2, 3, 5, 1};

    private final BaziEngine solarTerms;

    public AnnualFlyingStars(BaziEngine solarTerms) {
        this.solarTerms = solarTerms;
    }

    public Result calculate(LocalDate date, LocalTime time) {
        var year = solarTerms.solarYear(date, time);
        int center = 1 + floorMod(REFERENCE_YEAR_WITH_STAR_ONE - year.year(), 9);
        List<Palace> palaces =
                IntStream.range(0, PALACES.length)
                        .mapToObj(
                                index -> {
                                    int number =
                                            1 + floorMod(center - 1 + FLIGHT_DISTANCE[index], 9);
                                    return new Palace(PALACES[index], number, NAMES[number - 1]);
                                })
                        .toList();
        return new Result(VERSION, year.year(), year.beginsAt(), center, palaces);
    }

    public record Result(
            String ruleVersion,
            int solarYear,
            Instant yearStarts,
            int centerStar,
            List<Palace> palaces) {}

    public record Palace(String direction, int star, String name) {}
}
