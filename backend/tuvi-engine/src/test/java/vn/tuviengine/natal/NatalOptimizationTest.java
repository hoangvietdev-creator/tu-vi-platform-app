package vn.tuviengine.natal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

import static vn.tuviengine.natal.NatalEngine.Gender.MALE;
import static vn.tuviengine.natal.NatalEngine.LeapPolicy.SPLIT_AFTER_15;
import static vn.tuviengine.natal.NatalOptimization.Priority.NORMAL;

import org.junit.jupiter.api.Test;

import vn.tuviengine.bone.BoneWeightEngine;
import vn.tuviengine.calendar.VietnameseCalendar;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

class NatalOptimizationTest {
    private final VietnameseCalendar calendar = new VietnameseCalendar();
    private final NatalEngine engine = new NatalEngine(calendar);
    private final NatalOptimization search = new NatalOptimization(calendar, engine);
    private final LocalDate day = LocalDate.of(2023, 4, 6); // Day 16 of the leap month.

    @Test
    void agreesWithAnIndependentForwardEnumerationAcrossTheLeapBoundary() {
        var date = day.minusDays(1);
        var config = config(NatalOptimization.Ranking.WEIGHTED, List.of());
        var result =
                search.search(
                        new NatalOptimization.Query(
                                date,
                                day,
                                null,
                                null,
                                SPLIT_AFTER_15,
                                true,
                                null,
                                List.of(),
                                List.of(config)),
                        "fixture");
        var expected = new ArrayList<Map.Entry<String, Double>>();
        for (var solar : List.of(date, day)) {
            var civil = calendar.lookup(solar);
            for (int hour = 0; hour < 12; hour++) {
                var windows = calendar.intervals(civil, hour);
                for (var gender : NatalEngine.Gender.values()) {
                    var birth =
                            engine.calculate(
                                    solar,
                                    windows.getFirst().startInclusive().toLocalTime(),
                                    gender,
                                    SPLIT_AFTER_15);
                    var match =
                            result.candidates().stream()
                                    .filter(
                                            candidate ->
                                                    candidate.day().solarDate().equals(solar)
                                                            && candidate.intervals().equals(windows)
                                                            && candidate.gender() == gender)
                                    .findFirst()
                                    .orElseThrow();
                    assertThat(match.menh()).isEqualTo(birth.chart().lifeBranch());
                    assertThat(match.than()).isEqualTo(birth.chart().bodyBranch());
                    assertThat(match.weight())
                            .isEqualTo(
                                    BoneWeightEngine.weigh(civil.lunarDate(), hour, true)
                                            .totalChi());
                    assertThat(match.majors().stream().mapToInt(List::size).sum()).isEqualTo(14);
                    for (var window : windows) {
                        assertThat(
                                        engine.calculate(
                                                        solar,
                                                        window.startInclusive().toLocalTime(),
                                                        gender,
                                                        SPLIT_AFTER_15)
                                                .chart())
                                .isEqualTo(birth.chart());
                    }
                    expected.add(Map.entry(match.id(), independentScore(birth.chart(), 0)));
                    assertThat(match.palaces()[0]).isEqualTo(independentScore(birth.chart(), 0));
                }
            }
        }
        expected.sort(
                Map.Entry.<String, Double>comparingByValue(Comparator.reverseOrder())
                        .thenComparing(Map.Entry.comparingByKey()));
        assertThat(result.surveyed()).isEqualTo(48);
        assertThat(result.candidates())
                .filteredOn(candidate -> candidate.hourBranch() == 0)
                .allSatisfy(candidate -> assertThat(candidate.intervals()).hasSize(2));
        assertThat(result.rankings().getFirst().candidates())
                .extracting(NatalOptimization.RankedCandidate::id)
                .containsExactlyElementsOf(expected.stream().map(Map.Entry::getKey).toList());
    }

    @Test
    void recordsSequentialRelaxationWithoutWeakeningHardConditions() {
        var base = config(NatalOptimization.Ranking.WEIGHTED, List.of());
        var targets =
                List.of(
                        new NatalOptimization.Target("final", 10, 0, false),
                        new NatalOptimization.Target("balance", 10, 0, false),
                        new NatalOptimization.Target("p0", 0, 0, true));
        var relaxed = config(NatalOptimization.Ranking.WEIGHTED, targets);
        var blocked =
                new NatalOptimization.Config(
                        "Điểm sàn",
                        List.of(
                                new NatalOptimization.PalaceRule(0, NORMAL, 1, 0),
                                new NatalOptimization.PalaceRule(
                                        1, NatalOptimization.Priority.CONSTRAINT_ONLY, 0, 10)),
                        List.of(),
                        targets,
                        base.ranking(),
                        base.coefficients());
        var result =
                search.search(
                        new NatalOptimization.Query(
                                day,
                                day,
                                null,
                                MALE,
                                SPLIT_AFTER_15,
                                false,
                                null,
                                null,
                                List.of(base, relaxed, blocked)),
                        "fixture");
        assertThat(result.rankings().get(0).candidates())
                .hasSameSizeAs(result.rankings().get(1).candidates());
        for (var rank : result.rankings().get(1).candidates()) {
            int expected =
                    rank.scores().balance() == 10
                            ? (int) Math.ceil(20 * (10 - rank.scores().finalScore()) - 1e-9)
                            : 200 + (int) Math.ceil(20 * (10 - rank.scores().balance()) - 1e-9);
            assertThat(rank.relaxationStep()).isEqualTo(expected);
        }
        assertThat(result.rankings().get(2).minimumMisses()[1]).isPositive();
        assertThat(result.rankings().get(2).candidates())
                .allSatisfy(
                        rank -> {
                            var candidate =
                                    result.candidates().stream()
                                            .filter(item -> item.id().equals(rank.id()))
                                            .findFirst()
                                            .orElseThrow();
                            assertThat(candidate.palaces()[1]).isEqualTo(10);
                        });
    }

    @Test
    void matchesPairwiseParetoReferenceAndKeepsIdenticalScores() {
        var goals =
                List.of(
                        new NatalOptimization.Goal("finance", 50, Map.of(8, 1)),
                        new NatalOptimization.Goal("career", 50, Map.of(4, 1)));
        var config =
                new NatalOptimization.Config(
                        "Pareto",
                        List.of(new NatalOptimization.PalaceRule(0, NORMAL, 1, 0)),
                        goals,
                        List.of(),
                        NatalOptimization.Ranking.PARETO,
                        null);
        var first =
                search.search(
                        new NatalOptimization.Query(
                                day,
                                day.plusDays(2),
                                null,
                                MALE,
                                SPLIT_AFTER_15,
                                false,
                                null,
                                null,
                                List.of(config)),
                        "fixture");
        var ranks = first.rankings().getFirst().candidates();
        assertThat(ranks).hasSize(36);
        for (var row : ranks) {
            var scores = row.scores().objectives();
            boolean dominated =
                    ranks.stream()
                            .anyMatch(
                                    other -> {
                                        var alternative = other.scores().objectives();
                                        return alternative.get(0) >= scores.get(0)
                                                && alternative.get(1) >= scores.get(1)
                                                && !alternative.equals(scores);
                                    });
            assertThat(row.pareto()).isEqualTo(!dominated);
        }
        assertThat(ranks.getFirst().pareto()).isTrue();
    }

    @Test
    void rejectsUnavailableWeightsAndReportsSkippedLeapDays() {
        var config =
                config(
                        NatalOptimization.Ranking.WEIGHTED,
                        List.of(new NatalOptimization.Target("bone", 10, 0, false)));
        var query =
                new NatalOptimization.Query(
                        day, day, null, MALE, null, false, null, null, List.of(config));
        assertThatIllegalArgumentException().isThrownBy(() -> search.search(query, "fixture"));
        var skipped =
                search.search(
                        new NatalOptimization.Query(
                                day,
                                day,
                                null,
                                MALE,
                                null,
                                false,
                                null,
                                null,
                                List.of(config(NatalOptimization.Ranking.WEIGHTED, List.of()))),
                        "fixture");
        assertThat(skipped.surveyed()).isZero();
        assertThat(skipped.excludedLeapDays()).isEqualTo(1);
    }

    private NatalOptimization.Config config(
            NatalOptimization.Ranking ranking, List<NatalOptimization.Target> targets) {
        return new NatalOptimization.Config(
                "Cấu hình",
                List.of(new NatalOptimization.PalaceRule(0, NORMAL, 1, 0)),
                List.of(),
                targets,
                ranking,
                new NatalOptimization.Coefficients(1, 0, 0, 0, 0, 0, 0));
    }

    private double independentScore(NatalEngine.Chart chart, int index) {
        var lookup = Map.of("M", 10, "V", 8, "Đ", 6, "B", 4, "H", 2);
        var branch = (chart.lifeBranch() + index) % 12;
        var stars =
                chart.palaces().get(branch).stars().stream()
                        .filter(star -> star.group().equals("major"))
                        .toList();
        double scale = 1;
        if (stars.isEmpty()) {
            stars =
                    chart.palaces().get((branch + 6) % 12).stars().stream()
                            .filter(star -> star.group().equals("major"))
                            .toList();
            scale = 0.7;
        }
        return stars.stream()
                        .filter(star -> star.dignity() != null)
                        .mapToInt(star -> lookup.get(star.dignity()))
                        .average()
                        .orElse(0)
                * scale;
    }
}
