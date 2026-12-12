package vn.tuviengine.natal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

import static vn.tuviengine.natal.NatalAnalysis.*;
import static vn.tuviengine.natal.NatalEngine.Gender.MALE;

import org.junit.jupiter.api.Test;

import vn.tuviengine.calendar.VietnameseCalendar;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

class NatalAnalysisTest {
    private final VietnameseCalendar calendar = new VietnameseCalendar();
    private final NatalEngine engine = new NatalEngine(calendar);
    private final NatalAnalysis analysis = new NatalAnalysis(calendar, engine);

    @Test
    void filtersFixedPalacesByTheIndependentCivilDayCanChi() {
        // lunar-javascript 1.7.7, Jan 29 is Mậu Tuất and Jan 30 is Kỷ Hợi.
        var date = LocalDate.of(2025, 1, 29);
        var query =
                new Query(
                        date,
                        date.plusDays(1),
                        4,
                        MALE,
                        Mode.ALL,
                        List.of(new Condition(10, null, Kind.PALACE, "Mệnh", null, false)),
                        null,
                        null,
                        10,
                        null);
        assertThat(analysis.search(query, 4, 10).matches())
                .extracting(match -> match.cursor().date())
                .containsExactly(date);
        assertThat(analysis.search(query, 5, 11).matches())
                .extracting(match -> match.cursor().date())
                .containsExactly(date.plusDays(1));
        assertThatIllegalArgumentException().isThrownBy(() -> analysis.search(query, 4, 11));
    }

    @Test
    void pagesThroughAllHourAndGenderKeysWithoutDroppingRatWindows() {
        var date = LocalDate.of(2025, 1, 29);
        var wanted = new Condition(null, 0, Kind.TRIET, null, null, false);
        var first =
                analysis.search(
                        new Query(
                                date,
                                date,
                                null,
                                null,
                                Mode.ALL,
                                List.of(wanted),
                                null,
                                null,
                                1,
                                null));
        var results = new ArrayList<>(first.matches());
        for (Cursor after = first.nextAfter(); after != null; ) {
            var page =
                    analysis.search(
                            new Query(
                                    date,
                                    date,
                                    null,
                                    null,
                                    Mode.ALL,
                                    List.of(wanted),
                                    null,
                                    after,
                                    1,
                                    null));
            results.addAll(page.matches());
            after = page.nextAfter();
        }
        assertThat(results).hasSize(4);
        assertThat(results.stream().map(match -> match.cursor().hourBranch()))
                .containsExactly(7, 7, 8, 8);
        var weight = new WeightFilter(null, null, List.of(34));
        var weighted =
                analysis.search(
                        new Query(
                                date, date, 0, MALE, Mode.ALL, List.of(), weight, null, 25, null));
        assertThat(weighted.matches())
                .singleElement()
                .satisfies(
                        match -> {
                            assertThat(match.weight()).isEqualTo(34);
                            assertThat(match.intervals()).hasSize(2);
                        });
    }

    @Test
    void requiresMandatoryCutBeforeAllowingEitherPalaceGroup() {
        var date = LocalDate.of(2025, 1, 29);
        var ty = new Condition(0, null, Kind.PALACE, "Mệnh", null, false);
        var suu = new Condition(1, null, Kind.PALACE, "Mệnh", null, false);
        var groups = List.of(List.of(0), List.of(1), List.of(2));
        for (int trietBranch : List.of(6, 0)) {
            var cutoff = new Condition(trietBranch, null, Kind.TRIET, null, null, false);
            var result =
                    analysis.search(
                            new Query(
                                    date,
                                    date,
                                    null,
                                    null,
                                    Mode.ANY,
                                    List.of(ty, suu, cutoff),
                                    null,
                                    null,
                                    25,
                                    null,
                                    groups,
                                    List.of(2)));
            if (trietBranch == 6) {
                assertThat(result.matches())
                        .extracting(match -> match.cursor().hourBranch())
                        .containsExactly(1, 1, 2, 2);
            } else {
                assertThat(result.matches()).isEmpty();
            }
        }
    }

    @Test
    void matchesAgainstDirectFullChartsWithAndOrNegationAndAuxiliaryFallback() {
        var from = LocalDate.of(2025, 1, 29);
        var through = from.plusDays(3);
        var rules =
                List.of(
                        new Condition(6, null, Kind.STAR, "Tử Vi", "M", false),
                        new Condition(null, 0, Kind.STAR, "Hồng Loan", null, false),
                        new Condition(6, null, Kind.TUAN, null, null, true));
        for (Mode mode : Mode.values()) {
            var expected = new ArrayList<Cursor>();
            from.datesUntil(through.plusDays(1))
                    .forEach(
                            date -> {
                                var day = calendar.lookup(date);
                                for (int hour = 0; hour < 12; hour++) {
                                    for (var gender : NatalEngine.Gender.values()) {
                                        var chart = engine.place(day, hour, gender);
                                        if (mode == Mode.ALL
                                                ? rules.stream()
                                                        .allMatch(rule -> rule.matches(chart))
                                                : rules.stream()
                                                        .anyMatch(rule -> rule.matches(chart))) {
                                            expected.add(new Cursor(date, hour, gender));
                                        }
                                    }
                                }
                            });
            var page =
                    analysis.search(
                            new Query(
                                    from, through, null, null, mode, rules, null, null, 100, null));
            assertThat(page.matches())
                    .extracting(Match::cursor)
                    .containsExactlyElementsOf(expected);
            assertThat(page.nextAfter()).isNull();
        }
    }

    @Test
    void matchesGroupsAgainstFullChartsWithDuplicateConditionsAndStablePageCursors() {
        var from = LocalDate.of(2025, 1, 29);
        var through = from.plusDays(2);
        var auxiliary = new Condition(null, 5, Kind.STAR, "Hồng Loan", null, false);
        var titular = new Condition(6, null, Kind.STAR, "Tử Vi", "M", false);
        var absent = new Condition(8, null, Kind.EMPTY_MAJOR, null, null, true);
        var tests = List.of(auxiliary, titular, absent, titular);
        var groups = List.of(List.of(0, 1), List.of(2), List.of(3));
        for (Mode mode : Mode.values()) {
            var expected = new ArrayList<Cursor>();
            for (var date = from; !date.isAfter(through); date = date.plusDays(1)) {
                var day = calendar.lookup(date);
                for (int hour = 0; hour < 12; hour++) {
                    for (var gender : NatalEngine.Gender.values()) {
                        var chart = engine.place(day, hour, gender);
                        boolean a = auxiliary.matches(chart);
                        boolean b = titular.matches(chart);
                        boolean c = absent.matches(chart);
                        if (mode == Mode.ALL ? (a || b) && c && b : (a && b) || c || b) {
                            expected.add(new Cursor(date, hour, gender));
                        }
                    }
                }
            }
            var results = new ArrayList<Cursor>();
            Cursor after = null;
            do {
                var page =
                        analysis.search(
                                new Query(
                                        from, through, null, null, mode, tests, null, after, 7,
                                        null, groups));
                page.matches().forEach(match -> results.add(match.cursor()));
                after = page.nextAfter();
            } while (after != null);
            assertThat(results).containsExactlyElementsOf(expected);
        }
        var duplicateIndexes = List.of(List.of(0, 1, 2), List.of(2, 3));
        assertThatIllegalArgumentException()
                .isThrownBy(
                        () ->
                                analysis.search(
                                        new Query(
                                                from,
                                                through,
                                                null,
                                                null,
                                                Mode.ALL,
                                                tests,
                                                null,
                                                null,
                                                25,
                                                null,
                                                duplicateIndexes)));
    }

    @Test
    void reportsCustomScoreWithContributionsAndSignedBounds() {
        var chart = engine.calculate(LocalDate.of(2025, 1, 29), LocalTime.of(8, 30), MALE).chart();
        var rule = new Condition(6, null, Kind.STAR, "Tử Vi", "M", false);
        var absent = new Condition(6, null, Kind.EMPTY_MAJOR, null, null, false);
        var score =
                analysis.score(
                        chart,
                        List.of(
                                new WeightedCondition(rule, 10),
                                new WeightedCondition(absent, 10),
                                new WeightedCondition(absent, -20)));
        assertThat(score.value()).isEqualByComparingTo(new BigDecimal("7.75"));
        assertThat(score.contributions())
                .extracting(Contribution::contribution)
                .containsExactly(10, 0, 0);
    }

    @Test
    void matchesIztroAnnualPalacesAndTransitPositionsIndependently() {
        var birth = engine.calculate(LocalDate.of(1998, 6, 15), LocalTime.of(12, 30), MALE);
        var fortune = FortuneEngine.calculate(birth, 2026, 5);
        assertThat(fortune.nominalAge()).isEqualTo(29);
        assertThat(fortune.annualBranch()).isEqualTo(6);
        assertThat(fortune.decade()).isNotNull();
        assertThat(fortune.minorBranch()).isEqualTo(8);
        assertThat(fortune.annualStars())
                .contains(
                        new FortuneEngine.Transit("L.Thiên Khôi", 11, "luc-cat"),
                        new FortuneEngine.Transit("L.Lộc Tồn", 5, "loc-ton"),
                        new FortuneEngine.Transit("L.Thiên Mã", 8, "auxiliary"),
                        new FortuneEngine.Transit("L.Niên Giải", 4, "auxiliary"));
        assertThat(fortune.monthlyStars()).hasSize(10);
    }
}
