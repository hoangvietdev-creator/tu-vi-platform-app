package vn.tuviengine.calendar;

import static org.assertj.core.api.Assertions.*;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvFileSource;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.IntStream;

class VietnameseCalendarTest {
    private final VietnameseCalendar calendar = new VietnameseCalendar();

    @ParameterizedTest
    @CsvFileSource(resources = "/vietnamese-calendar.csv", numLinesToSkip = 1)
    void agreesWithReferenceFixtures(
            LocalDate solar,
            int year,
            int month,
            int day,
            boolean leap,
            String yearName,
            String monthName,
            String dayName) {
        var result = calendar.lookup(solar);
        assertThat(result.lunarDate())
                .isEqualTo(new VietnameseCalendar.LunarDate(year, month, day, leap));
        assertThat(result.yearCanChi().label()).isEqualTo(yearName);
        assertThat(result.monthCanChi().label()).isEqualTo(monthName);
        assertThat(result.dayCanChi().label()).isEqualTo(dayName);
        assertThat(calendar.toSolar(result.lunarDate())).isEqualTo(solar);
    }

    @Test
    void roundTripsEverySupportedDay() {
        VietnameseCalendar.FIRST_DATE
                .datesUntil(VietnameseCalendar.LAST_DATE.plusDays(1))
                .forEach(
                        date ->
                                assertThat(calendar.toSolar(calendar.toLunar(date)))
                                        .isEqualTo(date));
    }

    @Test
    void rejectsUnsupportedDateAndNonexistentLeapMonth() {
        assertThatIllegalArgumentException()
                .isThrownBy(() -> calendar.toLunar(LocalDate.of(1989, 12, 31)));
        assertThatIllegalArgumentException()
                .isThrownBy(() -> calendar.toLunar(LocalDate.of(2050, 1, 1)));
        assertThatIllegalArgumentException()
                .isThrownBy(
                        () -> calendar.toSolar(new VietnameseCalendar.LunarDate(2024, 1, 1, true)));
    }

    @Test
    void ratHoursSplitAtCivilMidnight() {
        var january29 = calendar.lookup(LocalDate.of(2025, 1, 29));
        var january30 = calendar.lookup(LocalDate.of(2025, 1, 30));
        var early = calendar.intervalAt(january29, LocalTime.MIDNIGHT);
        var late = calendar.intervalAt(january29, LocalTime.of(23, 59));
        assertThat(early.startInclusive())
                .isEqualTo(OffsetDateTime.parse("2025-01-29T00:00+07:00"));
        assertThat(early.endExclusive()).isEqualTo(OffsetDateTime.parse("2025-01-29T01:00+07:00"));
        assertThat(late.startInclusive()).isEqualTo(OffsetDateTime.parse("2025-01-29T23:00+07:00"));
        var next = calendar.intervalAt(january30, LocalTime.MIDNIGHT);
        assertThat(late.endExclusive()).isEqualTo(next.startInclusive());
        assertThat(early.hourCanChi().label()).isEqualTo("Nhâm Tý");
        assertThat(late.hourCanChi()).isEqualTo(early.hourCanChi());
        assertThat(next.hourCanChi().label()).isEqualTo("Giáp Tý");
        assertThat(calendar.intervalAt(january29, LocalTime.of(1, 0)).hourCanChi().branch())
                .isEqualTo(1);
    }

    @Test
    void birthIntervalsPartitionEveryMinute() {
        var day = calendar.lookup(LocalDate.of(2025, 7, 25));
        var intervals =
                IntStream.range(0, 12)
                        .boxed()
                        .flatMap(branch -> calendar.intervals(day, branch).stream())
                        .toList();
        for (int minute = 0; minute < 1440; minute++) {
            LocalTime time = LocalTime.of(minute / 60, minute % 60);
            OffsetDateTime instant =
                    day.solarDate().atTime(time).atOffset(VietnameseCalendar.UTC_PLUS_SEVEN);
            assertThat(
                            intervals.stream()
                                    .filter(
                                            window ->
                                                    !instant.isBefore(window.startInclusive())
                                                            && instant.isBefore(
                                                                    window.endExclusive())))
                    .containsExactly(calendar.intervalAt(day, time));
        }
    }

    @Test
    void pagingReturnsExactlyAllMatchesAcrossLeapMonth() {
        var search = new CalendarSearch(calendar);
        LocalDate from = LocalDate.of(2023, 1, 1);
        LocalDate through = LocalDate.of(2023, 12, 31);
        List<LocalDate> dates = new ArrayList<>();
        LocalDate cursor = null;
        do {
            var page =
                    search.find(
                            new CalendarSearch.Query(
                                    from, through, 2, 1, null, 3, null, 0, cursor, 1));
            page.matches()
                    .forEach(
                            match -> {
                                dates.add(match.day().solarDate());
                                assertThat(match.intervals()).hasSize(2);
                            });
            assertThat(page.complete()).isEqualTo(page.nextAfter() == null);
            cursor = page.nextAfter();
        } while (cursor != null);
        assertThat(dates).containsExactly(LocalDate.of(2023, 2, 20), LocalDate.of(2023, 3, 22));
        var empty =
                search.find(
                        new CalendarSearch.Query(
                                from, through, 1, 1, true, null, null, null, null, 25));
        assertThat(empty.matches()).isEmpty();
        assertThat(empty.complete()).isTrue();
    }
}
