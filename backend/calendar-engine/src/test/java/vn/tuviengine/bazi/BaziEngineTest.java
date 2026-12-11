package vn.tuviengine.bazi;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

import org.junit.jupiter.api.Test;

import vn.tuviengine.calendar.VietnameseCalendar;

import java.time.LocalDate;
import java.time.LocalTime;

class BaziEngineTest {
    private final BaziEngine engine = new BaziEngine(new VietnameseCalendar());

    @Test
    void matchesLunarJavascriptFourPillarsForDemoDate() {
        var result = engine.calculate(LocalDate.of(1998, 6, 15), LocalTime.of(12, 30));
        assertThat(result.pillars())
                .extracting(p -> p.stem() + " " + p.branch())
                .containsExactly("Mậu Dần", "Mậu Ngọ", "Quý Tỵ", "Mậu Ngọ");
        assertThat(result.pillars())
                .extracting(BaziEngine.Pillar::tenGod)
                .containsExactly("Chính Quan", "Chính Quan", "Nhật chủ", "Chính Quan");
        assertThat(result.pillars().get(2).hidden())
                .extracting(BaziEngine.Hidden::stem)
                .containsExactly("Bính", "Canh", "Mậu");
    }

    @Test
    void addsVerifiedGrowthVoidAndLuckWithoutChangingTheFourPillars() {
        var result = engine.calculate(LocalDate.of(1998, 6, 15), LocalTime.of(12, 30), true);
        assertThat(result.pillars())
                .extracting(BaziEngine.Pillar::napAm)
                .containsExactly(
                        "Thành Đầu Thổ", "Thiên Thượng Hỏa", "Trường Lưu Thủy", "Thiên Thượng Hỏa");
        assertThat(result.pillars())
                .extracting(BaziEngine.Pillar::lifeStage)
                .containsExactly("Mộc Dục", "Tuyệt", "Thai", "Tuyệt");
        assertThat(result.pillars().get(0).voidBranches()).containsExactly("Thân", "Dậu");
        assertThat(result.luck().starts().toLocalDate()).isEqualTo(LocalDate.of(2005, 10, 25));
        assertThat(result.luck().periods().getFirst().canChi()).isEqualTo("Kỷ Mùi");
    }

    @Test
    void switchesBothYearAndMonthAtLapXuan() {
        LocalDate date = LocalDate.of(2025, 2, 3);
        var before = engine.calculate(date, LocalTime.of(20, 0));
        var after = engine.calculate(date, LocalTime.of(22, 0));
        assertThat(before.pillars())
                .extracting(p -> p.stem() + " " + p.branch())
                .containsExactly("Giáp Thìn", "Đinh Sửu", "Quý Mão", "Nhâm Tuất");
        assertThat(after.pillars())
                .extracting(p -> p.stem() + " " + p.branch())
                .containsExactly("Ất Tỵ", "Mậu Dần", "Quý Mão", "Quý Hợi");
        assertThatIllegalArgumentException()
                .isThrownBy(() -> engine.calculate(date, LocalTime.of(21, 10)));
    }
}
