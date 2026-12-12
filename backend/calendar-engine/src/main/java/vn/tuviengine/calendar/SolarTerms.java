package vn.tuviengine.calendar;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Arrays;
import java.util.List;
import java.util.Objects;

public final class SolarTerms {
    public static final String VERSION = "solar-terms-apparent-longitude@1.0.0";
    private static final int BOUNDARY_SECONDS = 60;
    private static final List<String> NAMES =
            List.of(
                    "Tiểu Hàn",
                    "Đại Hàn",
                    "Lập Xuân",
                    "Vũ Thủy",
                    "Kinh Trập",
                    "Xuân Phân",
                    "Thanh Minh",
                    "Cốc Vũ",
                    "Lập Hạ",
                    "Tiểu Mãn",
                    "Mang Chủng",
                    "Hạ Chí",
                    "Tiểu Thử",
                    "Đại Thử",
                    "Lập Thu",
                    "Xử Thử",
                    "Bạch Lộ",
                    "Thu Phân",
                    "Hàn Lộ",
                    "Sương Giáng",
                    "Lập Đông",
                    "Tiểu Tuyết",
                    "Đại Tuyết",
                    "Đông Chí");
    private final List<Term> terms;
    private final long[] starts;

    public SolarTerms() {
        var stream = Objects.requireNonNull(getClass().getResourceAsStream("/solar-terms-24.csv"));
        try (var reader =
                new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8))) {
            terms =
                    reader.lines()
                            .filter(line -> !line.startsWith("#"))
                            .map(
                                    line -> {
                                        var cells = line.split(",");
                                        int index = Integer.parseInt(cells[1]);
                                        return new Term(
                                                index, NAMES.get(index), Instant.parse(cells[0]));
                                    })
                            .toList();
        } catch (IOException error) {
            throw new IllegalStateException("Could not load the solar term table", error);
        }
        starts = terms.stream().mapToLong(term -> term.startsAt().getEpochSecond()).toArray();
        for (int i = 0; i < terms.size(); i++) {
            if (terms.get(i).index() != i % NAMES.size() || (i > 0 && starts[i - 1] >= starts[i])) {
                throw new IllegalStateException("Invalid solar term sequence");
            }
        }
    }

    public Term at(LocalDate date, LocalTime time) {
        VietnameseCalendar.requireSupported(date);
        long moment = date.atTime(time).toEpochSecond(VietnameseCalendar.UTC_PLUS_SEVEN);
        int found = Arrays.binarySearch(starts, moment);
        int index = found >= 0 ? found : -found - 2;
        if (moment - starts[index] <= BOUNDARY_SECONDS
                || (index + 1 < starts.length && starts[index + 1] - moment <= BOUNDARY_SECONDS)) {
            throw new IllegalArgumentException(
                    "Thời điểm nằm trong vùng sai số ±60 giây quanh tiết khí.");
        }
        return terms.get(index);
    }

    public record Term(int index, String name, Instant startsAt) {}
}
