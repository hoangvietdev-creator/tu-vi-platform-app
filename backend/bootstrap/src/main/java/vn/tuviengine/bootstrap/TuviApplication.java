package vn.tuviengine.bootstrap;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.scheduling.annotation.EnableScheduling;

import vn.tuviengine.bazi.BaziEngine;
import vn.tuviengine.calendar.CalendarSearch;
import vn.tuviengine.calendar.VietnameseCalendar;

@SpringBootApplication
@EnableScheduling
public class TuviApplication {
    public static void main(String[] args) {
        SpringApplication.run(TuviApplication.class, args);
    }

    @Bean
    VietnameseCalendar vietnameseCalendar() {
        return new VietnameseCalendar();
    }

    @Bean
    CalendarSearch calendarSearch(VietnameseCalendar calendar) {
        return new CalendarSearch(calendar);
    }

    @Bean
    BaziEngine baziEngine(VietnameseCalendar calendar) {
        return new BaziEngine(calendar);
    }
}
