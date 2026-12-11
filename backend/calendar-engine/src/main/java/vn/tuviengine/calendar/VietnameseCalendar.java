package vn.tuviengine.calendar;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Arrays;
import java.util.List;
import java.util.Objects;

public final class VietnameseCalendar {
    public static final String POLICY = "vn-civil-utc7-midnight@1.1.0";
    public static final LocalDate FIRST_DATE = LocalDate.of(1990, 1, 1);
    public static final LocalDate LAST_DATE = LocalDate.of(2049, 12, 31);
    public static final ZoneOffset UTC_PLUS_SEVEN = ZoneOffset.ofHours(7);
    public static final List<String> STEMS =
            List.of("Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý");
    public static final List<String> BRANCHES =
            List.of(
                    "Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất",
                    "Hợi");

    private final List<LunarMonth> months;
    private final long[] monthStarts;

    public VietnameseCalendar() {
        var stream = Objects.requireNonNull(getClass().getResourceAsStream("/lunar-months.csv"));
        try (var reader =
                new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8))) {
            months =
                    reader.lines()
                            .filter(line -> !line.isBlank() && !line.startsWith("#"))
                            .map(VietnameseCalendar::parseMonth)
                            .toList();
        } catch (IOException exception) {
            throw new IllegalStateException("Cannot read lunar calendar", exception);
        }
        monthStarts = months.stream().mapToLong(month -> month.start().toEpochDay()).toArray();
        if (months.isEmpty()
                || months.getFirst().start().isAfter(FIRST_DATE)
                || !months.getLast().end().isAfter(LAST_DATE)) {
            throw new IllegalStateException("Lunar calendar does not cover the declared domain");
        }
        for (int i = 1; i < months.size(); i++) {
            if (!months.get(i - 1).end().equals(months.get(i).start())) {
                throw new IllegalStateException("Lunar month boundaries are inconsistent");
            }
        }
    }

    public LunarDate toLunar(LocalDate date) {
        requireSupported(date);
        int position = Arrays.binarySearch(monthStarts, date.toEpochDay());
        int index = position >= 0 ? position : -position - 2;
        LunarMonth month = months.get(index);
        return new LunarDate(
                month.year(),
                month.month(),
                (int) (date.toEpochDay() - monthStarts[index]) + 1,
                month.leap());
    }

    public LocalDate toSolar(LunarDate lunar) {
        for (LunarMonth month : months) {
            if (month.year() == lunar.year()
                    && month.month() == lunar.month()
                    && month.leap() == lunar.leap()) {
                if (lunar.day() < 1 || lunar.day() > month.days()) {
                    throw new IllegalArgumentException("Ngày âm lịch không tồn tại.");
                }
                LocalDate result = month.start().plusDays(lunar.day() - 1L);
                requireSupported(result);
                return result;
            }
        }
        throw new IllegalArgumentException("Tháng âm lịch không tồn tại trong phạm vi hỗ trợ.");
    }

    public Day lookup(LocalDate date) {
        LunarDate lunar = toLunar(date);
        CanChi year = cycle(lunar.year() - 4);
        int monthStem = Math.floorMod(year.stem() * 2 + lunar.month() + 1, 10);
        CanChi month = canChi(monthStem, (lunar.month() + 1) % 12);
        return new Day(date, lunar, year, month, cycle(date.toEpochDay() + 17));
    }

    public BirthInterval intervalAt(Day day, LocalTime time) {
        int branch = ((time.getHour() + 1) / 2) % 12;
        return intervals(day, branch).stream()
                .filter(
                        interval ->
                                time.atDate(day.solarDate())
                                        .atOffset(UTC_PLUS_SEVEN)
                                        .isBefore(interval.endExclusive()))
                .findFirst()
                .orElseThrow();
    }

    public List<BirthInterval> intervals(Day day, int branch) {
        if (branch < 0 || branch >= BRANCHES.size()) {
            throw new IllegalArgumentException("Địa chi giờ không hợp lệ.");
        }
        CanChi hour = canChi((day.dayCanChi().stem() * 2 + branch) % 10, branch);
        OffsetDateTime midnight = day.solarDate().atStartOfDay().atOffset(UTC_PLUS_SEVEN);
        if (branch == 0) {
            return List.of(
                    new BirthInterval(hour, midnight, midnight.plusHours(1)),
                    new BirthInterval(hour, midnight.plusHours(23), midnight.plusDays(1)));
        }
        return List.of(
                new BirthInterval(
                        hour,
                        midnight.plusHours(2L * branch - 1),
                        midnight.plusHours(2L * branch + 1)));
    }

    public static void requireSupported(LocalDate date) {
        if (date.isBefore(FIRST_DATE) || date.isAfter(LAST_DATE)) {
            throw new IllegalArgumentException(
                    "Chỉ hỗ trợ ngày dương lịch từ 01/01/1990 đến 31/12/2049.");
        }
    }

    private static CanChi cycle(long index) {
        return canChi(Math.floorMod(index, 10), Math.floorMod(index, 12));
    }

    private static CanChi canChi(int stem, int branch) {
        return new CanChi(stem, branch, STEMS.get(stem) + " " + BRANCHES.get(branch));
    }

    private static LunarMonth parseMonth(String line) {
        String[] fields = line.split(",");
        int days = Integer.parseInt(fields[1]);
        int month = Integer.parseInt(fields[3]);
        if ((days != 29 && days != 30)
                || month < 1
                || month > 12
                || (!fields[4].equals("0") && !fields[4].equals("1"))) {
            throw new IllegalStateException("Invalid lunar month");
        }
        return new LunarMonth(
                LocalDate.parse(fields[0]),
                days,
                Integer.parseInt(fields[2]),
                month,
                fields[4].equals("1"));
    }

    private record LunarMonth(LocalDate start, int days, int year, int month, boolean leap) {
        LocalDate end() {
            return start.plusDays(days);
        }
    }

    public record LunarDate(int year, int month, int day, boolean leap) {}

    public record CanChi(int stem, int branch, String label) {}

    public record Day(
            LocalDate solarDate,
            LunarDate lunarDate,
            CanChi yearCanChi,
            CanChi monthCanChi,
            CanChi dayCanChi) {}

    public record BirthInterval(
            CanChi hourCanChi, OffsetDateTime startInclusive, OffsetDateTime endExclusive) {}
}
