package vn.tuviengine.bone;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

import org.junit.jupiter.api.Test;

import vn.tuviengine.calendar.VietnameseCalendar;

class BoneWeightEngineTest {
    @Test
    void usesExactIntegerComponentsFromSelectedVersion() {
        var weights =
                BoneWeightEngine.weigh(new VietnameseCalendar.LunarDate(2025, 1, 1, false), 0);
        assertThat(weights.year()).isEqualTo(7);
        assertThat(weights.month()).isEqualTo(6);
        assertThat(weights.day()).isEqualTo(5);
        assertThat(weights.hour()).isEqualTo(16);
        assertThat(weights.totalChi()).isEqualTo(34);
    }

    @Test
    void rejectsLeapMonthInsteadOfReusingRegularWeight() {
        assertThatIllegalArgumentException()
                .isThrownBy(
                        () ->
                                BoneWeightEngine.weigh(
                                        new VietnameseCalendar.LunarDate(2023, 2, 1, true), 0));
    }
}
