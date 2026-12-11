package vn.tuviengine.calendar;

import static vn.tuviengine.calendar.VietnameseCalendar.requireSupported;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

public final class CalendarSearch {
    private final VietnameseCalendar calendar;

    public CalendarSearch(VietnameseCalendar calendar) {
        this.calendar = calendar;
    }

    public Page find(Query query) {
        requireSupported(query.from());
        requireSupported(query.through());
        if (query.from().isAfter(query.through())) {
            throw new IllegalArgumentException("Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.");
        }
        if (query.after() != null
                && (query.after().isBefore(query.from())
                        || query.after().isAfter(query.through()))) {
            throw new IllegalArgumentException("Mốc phân trang nằm ngoài khoảng truy xuất.");
        }
        if (query.limit() < 1 || query.limit() > 100) {
            throw new IllegalArgumentException("Kích thước trang phải từ 1 đến 100.");
        }
        checkRange(query.lunarMonth(), 1, 12);
        checkRange(query.lunarDay(), 1, 30);
        checkRange(query.yearBranch(), 0, 11);
        checkRange(query.dayBranch(), 0, 11);
        checkRange(query.hourBranch(), 0, 11);
        List<Match> matches = new ArrayList<>(query.limit());
        LocalDate first = query.after() == null ? query.from() : query.after().plusDays(1);
        for (LocalDate date = first; !date.isAfter(query.through()); date = date.plusDays(1)) {
            var day = calendar.lookup(date);
            if (!matches(query, day)) continue;
            if (matches.size() == query.limit()) {
                return new Page(List.copyOf(matches), matches.getLast().day().solarDate(), false);
            }
            var intervals =
                    query.hourBranch() == null
                            ? List.<VietnameseCalendar.BirthInterval>of()
                            : calendar.intervals(day, query.hourBranch());
            matches.add(new Match(day, intervals));
        }
        return new Page(List.copyOf(matches), null, true);
    }

    private static boolean matches(Query query, VietnameseCalendar.Day day) {
        return (query.lunarMonth() == null || query.lunarMonth() == day.lunarDate().month())
                && (query.lunarDay() == null || query.lunarDay() == day.lunarDate().day())
                && (query.leap() == null || query.leap() == day.lunarDate().leap())
                && (query.yearBranch() == null || query.yearBranch() == day.yearCanChi().branch())
                && (query.dayBranch() == null || query.dayBranch() == day.dayCanChi().branch());
    }

    private static void checkRange(Integer value, int min, int max) {
        if (value != null && (value < min || value > max)) {
            throw new IllegalArgumentException("Điều kiện truy xuất nằm ngoài phạm vi hợp lệ.");
        }
    }

    public record Query(
            LocalDate from,
            LocalDate through,
            Integer lunarMonth,
            Integer lunarDay,
            Boolean leap,
            Integer yearBranch,
            Integer dayBranch,
            Integer hourBranch,
            LocalDate after,
            int limit) {}

    public record Match(
            VietnameseCalendar.Day day, List<VietnameseCalendar.BirthInterval> intervals) {}

    public record Page(List<Match> matches, LocalDate nextAfter, boolean complete) {}
}
