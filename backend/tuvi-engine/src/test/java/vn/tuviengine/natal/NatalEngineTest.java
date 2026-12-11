package vn.tuviengine.natal;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvFileSource;

import vn.tuviengine.calendar.VietnameseCalendar;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Locale;
import java.util.stream.Collectors;
import java.util.stream.Stream;

class NatalEngineTest {
    private final NatalEngine engine = new NatalEngine(new VietnameseCalendar());

    @ParameterizedTest
    @CsvFileSource(resources = "/vi-natal-reference.csv", numLinesToSkip = 1)
    void matchesSourceOutputs(
            LocalDate date,
            int branch,
            NatalEngine.Gender gender,
            int life,
            int body,
            int bureau,
            String tuan,
            String triet,
            String majors,
            String lifeStages,
            String stars) {
        var result = engine.calculate(date, LocalTime.of(branch * 2, 0), gender);
        var chart = result.chart();
        assertThat(chart.lifeBranch()).isEqualTo(life);
        assertThat(chart.bodyBranch()).isEqualTo(body);
        assertThat(chart.bureau()).isEqualTo(bureau);
        assertThat(boundary(chart.tuan())).isEqualTo(tuan);
        assertThat(boundary(chart.triet())).isEqualTo(triet);
        assertThat(chart.palaces()).hasSize(12);
        assertThat(chart.palaces().stream().map(NatalEngine.Palace::palaceIndex))
                .doesNotHaveDuplicates();
        assertThat(chart.palaces().stream().map(NatalEngine.Palace::lifeStage))
                .containsExactly(lifeStages.split(";"));
        var majorList =
                chart.palaces().stream()
                        .flatMap(
                                p ->
                                        p.stars().stream()
                                                .filter(s -> s.group().equals("major"))
                                                .map(
                                                        s ->
                                                                s.name().toLowerCase(Locale.ROOT)
                                                                        + "="
                                                                        + p.branch()
                                                                        + ":"
                                                                        + (s.dignity() == null
                                                                                ? "-"
                                                                                : s.dignity())))
                        .sorted()
                        .toList();
        assertThat(majorList).containsExactly(majors.split(";"));
        var reference =
                Stream.of(stars.split(";"))
                        .map(pair -> pair.split("="))
                        .collect(
                                Collectors.toMap(
                                        pair -> pair[0], pair -> Integer.parseInt(pair[1])));
        for (var palace : chart.palaces()) {
            for (var star : palace.stars()) {
                assertThat(reference.get(star.name().toLowerCase(Locale.ROOT)))
                        .as("%s on %s at branch %d", star.name(), date, branch)
                        .isEqualTo(palace.branch());
                if (star.transforms() != null) {
                    assertThat(palace.stars().stream().map(NatalEngine.Star::name))
                            .contains(star.transforms());
                }
            }
        }
    }

    @Test
    void refusesToInventALeapMonthChart() {
        var result =
                engine.calculate(
                        LocalDate.of(2023, 3, 22), LocalTime.NOON, NatalEngine.Gender.FEMALE);
        assertThat(result.day().lunarDate().leap()).isTrue();
        assertThat(result.chart()).isNull();
    }

    @Test
    void supportsBothExplicitLeapConventionsAgainstIztro() {
        var hour = LocalTime.NOON;
        var day15 =
                new VietnameseCalendar()
                        .toSolar(new VietnameseCalendar.LunarDate(2023, 2, 15, true));
        var repeat =
                engine.calculate(
                        day15.plusDays(1),
                        hour,
                        NatalEngine.Gender.MALE,
                        NatalEngine.LeapPolicy.REPEAT_MONTH);
        var earlier =
                engine.calculate(
                        day15,
                        hour,
                        NatalEngine.Gender.MALE,
                        NatalEngine.LeapPolicy.SPLIT_AFTER_15);
        var split =
                engine.calculate(
                        day15.plusDays(1),
                        hour,
                        NatalEngine.Gender.MALE,
                        NatalEngine.LeapPolicy.SPLIT_AFTER_15);
        assertThat(earlier.chart().effectiveMonth()).isEqualTo(2);
        assertThat(earlier.chart().lifeBranch()).isEqualTo(9);
        assertThat(repeat.chart().lifeBranch()).isEqualTo(9);
        assertThat(repeat.chart().bodyBranch()).isEqualTo(9);
        assertThat(repeat.chart().bureau()).isEqualTo(3);
        assertThat(split.chart().effectiveMonth()).isEqualTo(3);
        assertThat(split.chart().lifeBranch()).isEqualTo(10);
        assertThat(split.chart().bodyBranch()).isEqualTo(10);
        assertThat(split.chart().bureau()).isEqualTo(2);
        for (var result : java.util.List.of(repeat, split)) {
            assertThat(result.chart().palaces().get(9).stars())
                    .extracting(NatalEngine.Star::name)
                    .contains("Tử Vi");
        }
    }

    private static String boundary(NatalEngine.Boundary pair) {
        return Math.min(pair.firstBranch(), pair.secondBranch())
                + ":"
                + Math.max(pair.firstBranch(), pair.secondBranch());
    }
}
