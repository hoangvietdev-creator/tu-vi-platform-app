package vn.tuviengine.bootstrap;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import vn.tuviengine.bazi.BaziEngine;
import vn.tuviengine.calendar.VietnameseCalendar;

import java.time.LocalDate;
import java.time.LocalTime;

@RestController
@RequestMapping("/api/v1/bazi")
class BaziController {
    private final BaziEngine engine;

    BaziController(VietnameseCalendar calendar) {
        engine = new BaziEngine(calendar);
    }

    @PostMapping
    ResponseEntity<BaziEngine.Result> calculate(@Valid @RequestBody Query input) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(engine.calculate(input.date(), input.time(), input.male()));
    }

    record Query(@NotNull LocalDate date, @NotNull LocalTime time, Boolean male) {}
}
