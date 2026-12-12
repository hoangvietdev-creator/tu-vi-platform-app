package vn.tuviengine.research;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

import org.junit.jupiter.api.Test;

import vn.tuviengine.bazi.BaziEngine;
import vn.tuviengine.calendar.VietnameseCalendar;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.stream.IntStream;

class ResearchRulesTest {
    @Test
    void castsHeavenWindIntoPureHeavenAndPlacesTheCorrespondingLines() {
        // woniu336/liuyao, e95ff9d, tests/liuyao-engine.test.ts
        var result = LiuYao.calculate(List.of(6, 7, 7, 7, 7, 7));
        assertThat(result.base().code()).isEqualTo("011111");
        assertThat(result.base().number()).isEqualTo(44);
        assertThat(result.base().palace()).isEqualTo("Càn");
        assertThat(result.base().worldLine()).isEqualTo(1);
        assertThat(result.base().responseLine()).isEqualTo(4);
        assertThat(result.base().lines().getFirst())
                .isEqualTo(new LiuYao.Line(1, false, "Tân", "Sửu", "Thổ", "Phụ mẫu"));
        assertThat(result.transformed().number()).isEqualTo(1);
        assertThat(result.transformed().worldLine()).isEqualTo(6);
    }

    @Test
    void reproducesThePureHeavenFixtureAndEveryHexagramHasOnePalaceAndOpposingRoles() {
        // TaoracleHQ/najia, 108d13a, najia 2.0.1 parity fixture, 111111@1949-10-1-15
        var result = LiuYao.calculate(List.of(7, 7, 7, 7, 7, 7));
        assertThat(result.transformed()).isNull();
        assertThat(result.base().lines())
                .extracting(LiuYao.Line::branch)
                .containsExactly("Tý", "Dần", "Thìn", "Ngọ", "Thân", "Tuất");
        assertThat(result.base().lines())
                .extracting(LiuYao.Line::relative)
                .containsExactly("Tử tôn", "Thê tài", "Phụ mẫu", "Quan quỷ", "Huynh đệ", "Phụ mẫu");
        var all =
                IntStream.range(0, 64)
                        .mapToObj(
                                mask ->
                                        LiuYao.calculate(
                                                        IntStream.range(0, 6)
                                                                .map(
                                                                        bit ->
                                                                                (mask & (1 << bit))
                                                                                                != 0
                                                                                        ? 7
                                                                                        : 8)
                                                                .boxed()
                                                                .toList())
                                                .base())
                        .toList();
        assertThat(all).extracting(LiuYao.Board::number).doesNotHaveDuplicates();
        assertThat(all)
                .allSatisfy(
                        board ->
                                assertThat(Math.abs(board.worldLine() - board.responseLine()))
                                        .isEqualTo(3));
        assertThat(
                        all.stream()
                                .collect(
                                        java.util.stream.Collectors.groupingBy(
                                                LiuYao.Board::palace,
                                                java.util.stream.Collectors.counting()))
                                .values())
                .containsOnly(8L)
                .hasSize(8);
        assertThatIllegalArgumentException()
                .isThrownBy(() -> LiuYao.calculate(List.of(0, 6, 7, 8, 9, 7)));
    }

    @Test
    void keepsThePriorFlyChartUntilTheVerifiedStartOfSpring() {
        var engine = new AnnualFlyingStars(new BaziEngine(new VietnameseCalendar()));
        var before = engine.calculate(LocalDate.of(2026, 2, 3), LocalTime.NOON);
        var after = engine.calculate(LocalDate.of(2026, 2, 5), LocalTime.NOON);
        // fengshuiweb.co.uk annual Flying Stars tables for 2025 and 2026.
        assertThat(before.solarYear()).isEqualTo(2025);
        assertThat(before.centerStar()).isEqualTo(2);
        assertThat(before.palaces())
                .extracting(AnnualFlyingStars.Palace::star)
                .containsExactly(1, 6, 8, 9, 2, 4, 5, 7, 3);
        assertThat(after.solarYear()).isEqualTo(2026);
        assertThat(after.centerStar()).isEqualTo(1);
        assertThat(after.palaces())
                .extracting(AnnualFlyingStars.Palace::star)
                .containsExactly(9, 5, 7, 8, 1, 3, 4, 6, 2);
        var localSpring = after.yearStarts().atOffset(VietnameseCalendar.UTC_PLUS_SEVEN);
        assertThat(localSpring.toLocalDate()).isEqualTo(LocalDate.of(2026, 2, 4));
        assertThatIllegalArgumentException()
                .isThrownBy(
                        () ->
                                engine.calculate(
                                        localSpring.toLocalDate(), localSpring.toLocalTime()));
        assertThat(after.yearStarts())
                .isBetween(
                        Instant.parse("2026-02-03T19:55:00Z"),
                        Instant.parse("2026-02-03T20:10:00Z"));
    }
}
