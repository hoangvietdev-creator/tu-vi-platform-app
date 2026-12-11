package vn.tuviengine.bootstrap;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import vn.tuviengine.bone.BoneWeightEngine;
import vn.tuviengine.calendar.VietnameseCalendar;

import java.time.LocalDate;
import java.time.LocalTime;

@RestController
@RequestMapping("/api/v1/bone-weight")
class BoneWeightController {
    private final VietnameseCalendar calendar;

    BoneWeightController(VietnameseCalendar calendar) {
        this.calendar = calendar;
    }

    @GetMapping("/tables")
    BoneWeightEngine.Tables tables() {
        return BoneWeightEngine.tables();
    }

    @PostMapping
    ResponseEntity<BoneWeightEngine.Weights> calculate(@Valid @RequestBody Query input) {
        var day = calendar.lookup(input.date());
        int hour = calendar.intervalAt(day, input.time()).hourCanChi().branch();
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(BoneWeightEngine.weigh(day.lunarDate(), hour, input.repeatLeapMonth()));
    }

    record Query(@NotNull LocalDate date, @NotNull LocalTime time, boolean repeatLeapMonth) {}
}
