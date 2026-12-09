package vn.tuviengine.natal;

import org.junit.jupiter.api.Test;
import vn.tuviengine.calendar.VietnameseCalendar;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static vn.tuviengine.natal.NatalAnalysis.*;
import static vn.tuviengine.natal.NatalEngine.Gender.MALE;

class NatalAnalysisTest {
    private final VietnameseCalendar calendar = new VietnameseCalendar();
    private final NatalEngine engine = new NatalEngine(calendar);
    private final NatalAnalysis analysis = new NatalAnalysis(calendar, engine);

    @Test
    void pagesThroughAllHourAndGenderKeysWithoutDroppingRatWindows() {
        var date = LocalDate.of(2025, 1, 29);
        var wanted = new Condition(null, 0, Kind.TRIET, null, null, false);
        var first = analysis.search(new Query(date, date, null, null, Mode.ALL, List.of(wanted), null, null, 1));
        var results = new ArrayList<>(first.matches());
        for (Cursor after = first.nextAfter(); after != null; ) {
            var page = analysis.search(new Query(date, date, null, null, Mode.ALL, List.of(wanted), null, after, 1));
            results.addAll(page.matches());
            after = page.nextAfter();
        }
        assertThat(results).hasSize(4);
        assertThat(results.stream().map(match -> match.cursor().hourBranch())).containsExactly(7, 7, 8, 8);
        var weight = new WeightFilter(null, null, List.of(34));
        var weighted = analysis.search(new Query(date, date, 0, MALE, Mode.ALL, List.of(), weight, null, 25));
        assertThat(weighted.matches()).singleElement().satisfies(match -> {
            assertThat(match.weight()).isEqualTo(34);
            assertThat(match.intervals()).hasSize(2);
        });
    }

    @Test
    void reportsCustomScoreWithContributionsAndSignedBounds() {
        var chart = engine.calculate(LocalDate.of(2025, 1, 29), LocalTime.of(8, 30), MALE).chart();
        var rule = new Condition(6, null, Kind.STAR, "Tử Vi", "M", false);
        var absent = new Condition(6, null, Kind.EMPTY_MAJOR, null, null, false);
        var score = analysis.score(chart, List.of(new WeightedCondition(rule, 10), new WeightedCondition(absent, 10),
                new WeightedCondition(absent, -20)));
        assertThat(score.value()).isEqualByComparingTo(new BigDecimal("7.75"));
        assertThat(score.contributions()).extracting(Contribution::contribution).containsExactly(10, 0, 0);
    }

    @Test
    void matchesIztroAnnualPalacesAndTransitPositionsIndependently() {
        var birth = engine.calculate(LocalDate.of(1998, 6, 15), LocalTime.of(12, 30), MALE);
        var fortune = FortuneEngine.calculate(birth, 2026, 5);
        assertThat(fortune.nominalAge()).isEqualTo(29);
        assertThat(fortune.annualBranch()).isEqualTo(6);
        assertThat(fortune.decade()).isNotNull();
        assertThat(fortune.minorBranch()).isEqualTo(8);
        assertThat(fortune.annualStars()).contains(new FortuneEngine.Transit("L.Thiên Khôi", 11, "luc-cat"),
                new FortuneEngine.Transit("L.Lộc Tồn", 5, "loc-ton"), new FortuneEngine.Transit("L.Thiên Mã", 8, "auxiliary"),
                new FortuneEngine.Transit("L.Niên Giải", 4, "auxiliary"));
        assertThat(fortune.monthlyStars()).hasSize(10);
    }
}
