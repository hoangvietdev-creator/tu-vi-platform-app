package vn.tuviengine.research;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

import static vn.tuviengine.research.ResearchLab.Method.*;

import org.junit.jupiter.api.Test;

import vn.tuviengine.bazi.BaziEngine;
import vn.tuviengine.calendar.SolarTerms;
import vn.tuviengine.calendar.VietnameseCalendar;
import vn.tuviengine.natal.NatalEngine;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

class ResearchLabTest {
    private final VietnameseCalendar calendar = new VietnameseCalendar();
    private final SolarTerms terms = new SolarTerms();
    private final ResearchLab lab = new ResearchLab(calendar, new BaziEngine(calendar), terms);
    private final ResearchLab.Input newYear =
            new ResearchLab.Input(LocalDate.of(2025, 1, 29), LocalTime.NOON, null);

    @Test
    void selectsTheChaibuBureauAndReversesTheEarthPlateAtSummerSolstice() {
        // kinqimen 44eff63, jingqicode_jq, findyuen_dict and pan_earth.
        var january = calculate(QI_MEN, newYear);
        assertThat(january.facts())
                .containsEntry("term", "Đại Hàn")
                .containsEntry("direction", "Dương độn")
                .containsEntry("bureau", "3");
        assertThat(january.sections().getFirst().cells())
                .contains(
                        new MethodResult.Cell("3", "Chấn", "Mậu"),
                        new MethodResult.Cell("4", "Tốn", "Kỷ"));
        var summer =
                QiMenEarthPlate.calculate(
                        terms.at(LocalDate.of(2026, 6, 25), LocalTime.NOON),
                        new VietnameseCalendar.CanChi(0, 0, "Giáp Tý"));
        assertThat(summer.facts())
                .containsEntry("direction", "Âm độn")
                .containsEntry("bureau", "9");
        assertThat(summer.sections().getFirst().cells())
                .contains(
                        new MethodResult.Cell("9", "Ly", "Mậu"),
                        new MethodResult.Cell("8", "Cấn", "Kỷ"));
    }

    @Test
    void keepsTheExactSolarTermBoundarySeparateFromItsTwoSides() {
        var after = terms.at(LocalDate.of(2026, 2, 5), LocalTime.NOON);
        var transition = after.startsAt().atOffset(VietnameseCalendar.UTC_PLUS_SEVEN);
        assertThat(after.name()).isEqualTo("Lập Xuân");
        assertThat(
                        terms.at(
                                        transition.toLocalDate(),
                                        transition.toLocalTime().minusSeconds(61))
                                .name())
                .isEqualTo("Đại Hàn");
        assertThatIllegalArgumentException()
                .isThrownBy(() -> terms.at(transition.toLocalDate(), transition.toLocalTime()));
        assertThat(terms.at(transition.toLocalDate(), transition.toLocalTime().plusSeconds(61)))
                .isEqualTo(after);
    }

    @Test
    void calculatesFourLessonsFromTheTenStemLodgesAndMonthGeneral() {
        // kinliuren 557a9ad, Nguyet Tuong Ty above Ngo, day Mau Tuat.
        var result = calculate(DA_LIU_REN, newYear);
        assertThat(result.facts())
                .containsEntry("day", "Mậu Tuất")
                .containsEntry("monthGeneral", "Tý");
        assertThat(result.sections().get(1).cells())
                .containsExactly(
                        new MethodResult.Cell("1", "Mậu", "Hợi"),
                        new MethodResult.Cell("2", "Hợi", "Tỵ"),
                        new MethodResult.Cell("3", "Tuất", "Thìn"),
                        new MethodResult.Cell("4", "Thìn", "Tuất"));
    }

    @Test
    void differentiatesTheThreeTaiYiAccumulationsAndTwoCountingModes() {
        // kintaiyi 11f7855, accnum and kook with lunar 2025, month 1.
        assertAccumulation(TAKE_TONG_ZONG_YEAR, "10155942", "54");
        assertAccumulation(TAKE_JIN_JING_YEAR, "1938582", "54");
        assertAccumulation(TAKE_TAO_JIN_YEAR, "10156218", "42");
        assertAccumulation(TAKE_TONG_ZONG_MONTH, "121871295", "63");
        assertAccumulation(TAKE_JIN_JING_MONTH, "23262975", "63");
        assertAccumulation(TAKE_TAO_JIN_MONTH, "121874607", "63");
    }

    @Test
    void verifiesSpringPhaseStrengthAndTheCurrentPeriodPlate() {
        var spring = new ResearchLab.Input(LocalDate.of(2026, 2, 5), LocalTime.NOON, null);
        assertThat(calculate(BAZI_SEASON, spring).sections().getFirst().cells())
                .extracting(MethodResult.Cell::value)
                .containsExactly("Vượng", "Tướng", "Tử", "Tù", "Hưu");
        var period = calculate(XUAN_KONG_PERIOD, spring);
        assertThat(period.facts())
                .containsEntry("period", "9")
                .containsEntry("from", "2024")
                .containsEntry("through", "2043");
        assertThat(period.sections().getFirst().cells())
                .extracting(MethodResult.Cell::value)
                .allSatisfy(cell -> assertThat(cell).isNotBlank())
                .hasSize(9);
    }

    @Test
    void checksPublishedVariantsAndAllBaseStarDestinations() {
        var input = new ResearchLab.Input(newYear.date(), LocalTime.NOON, NatalEngine.Gender.MALE);
        var vietnam = calculate(ZI_WEI_VI, input);
        var iztro = calculate(ZI_WEI_IZTRO, input);
        assertThat(vietnam.sections()).hasSize(12);
        assertThat(iztro.sections()).hasSize(12);
        for (int index = 0; index < 12; index++) {
            var first = vietnam.sections().get(index);
            var second = iztro.sections().get(index);
            assertThat(second.title()).isEqualTo(first.title());
            assertThat(second.cells())
                    .hasSize(4)
                    .allSatisfy(cell -> assertThat(cell.value()).doesNotContain("null"));
            if (first.title().endsWith("can Canh")) {
                assertThat(first.cells().get(2).value()).startsWith("Thiên Đồng");
                assertThat(second.cells().get(2).value()).startsWith("Thái Âm");
            } else if (first.title().endsWith("can Nhâm")) {
                assertThat(first.cells().get(2).value()).startsWith("Thiên Phủ");
                assertThat(second.cells().get(2).value()).startsWith("Tả Phù");
            } else {
                assertThat(second).isEqualTo(first);
            }
        }
    }

    @Test
    void batchesInOrderWithDeterministicResultsAndRowLevelErrors() {
        var invalid = new ResearchLab.Input(LocalDate.of(1989, 1, 29), LocalTime.NOON, null);
        var inputs = List.of(newYear, invalid, newYear);
        var batch = lab.calculate(QI_MEN, QI_MEN.spec().version(), inputs);
        assertThat(batch).isEqualTo(lab.calculate(QI_MEN, QI_MEN.spec().version(), inputs));
        assertThat(batch.uniqueInputs()).isEqualTo(2);
        assertThat(batch.rows())
                .extracting(ResearchLab.Row::input)
                .containsExactlyElementsOf(inputs);
        assertThat(batch.rows().get(1).error()).isNotBlank();
        assertThat(batch.rows().get(0).result()).isSameAs(batch.rows().get(2).result());
        assertThatIllegalArgumentException().isThrownBy(() -> lab.calculate(QI_MEN, "old", inputs));
    }

    private void assertAccumulation(ResearchLab.Method method, String accumulated, String bureau) {
        var result = calculate(method, newYear);
        assertThat(result.sections().getFirst().cells().getFirst().value()).isEqualTo(accumulated);
        assertThat(result.facts()).containsEntry("bureau", bureau);
    }

    private MethodResult calculate(ResearchLab.Method method, ResearchLab.Input input) {
        var row = lab.calculate(method, method.spec().version(), List.of(input)).rows().getFirst();
        assertThat(row.error()).isNull();
        return row.result();
    }
}
