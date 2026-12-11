package vn.tuviengine.bootstrap;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import vn.tuviengine.bazi.BaziEngine;
import vn.tuviengine.bone.BoneWeightEngine;
import vn.tuviengine.calendar.VietnameseCalendar;
import vn.tuviengine.natal.NatalEngine;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.concurrent.TimeUnit;
import java.util.function.BooleanSupplier;

@Service
@Profile("storage")
class VerificationService {
    private static final LocalDate TET = LocalDate.of(2025, 1, 29);
    private static final LocalDate DEMO = LocalDate.of(1998, 6, 15);
    private static final String SELECT_SCHEDULE =
            "SELECT enabled, interval_minutes, next_run_at FROM verification_schedule WHERE id = 1";

    private final JdbcTemplate database;
    private final ObjectMapper mapper;
    private final TransactionTemplate transactions;
    private final VietnameseCalendar calendar;
    private final NatalEngine natal;
    private final BaziEngine bazi;

    VerificationService(
            JdbcTemplate database,
            ObjectMapper mapper,
            TransactionTemplate transactions,
            VietnameseCalendar calendar) {
        this.database = database;
        this.mapper = mapper;
        this.transactions = transactions;
        this.calendar = calendar;
        this.natal = new NatalEngine(calendar);
        this.bazi = new BaziEngine(calendar);
    }

    Overview overview() {
        var schedule = database.queryForObject(SELECT_SCHEDULE, VerificationService::readSchedule);
        var runs =
                database.query(
                        """
                SELECT id, started_at, trigger, duration_ms, checks
                FROM verification_run ORDER BY id DESC LIMIT 20
                """,
                        (row, index) ->
                                new Run(
                                        row.getLong("id"),
                                        row.getTimestamp("started_at").toInstant(),
                                        row.getString("trigger"),
                                        row.getLong("duration_ms"),
                                        deserialize(row.getString("checks"))));
        return new Overview(schedule, runs);
    }

    void configure(boolean enabled, int minutes) {
        database.update(
                "UPDATE verification_schedule SET enabled = ?, interval_minutes = ?, next_run_at = ? WHERE id = 1",
                enabled,
                minutes,
                enabled ? nextRun(Instant.now(), minutes) : null);
    }

    boolean manualRun() {
        return run("MANUAL");
    }

    @Scheduled(fixedDelayString = "${tuvi.verification.poll-ms:15000}")
    void runDue() {
        run("SCHEDULED");
    }

    private boolean run(String trigger) {
        return Boolean.TRUE.equals(
                transactions.execute(
                        status -> {
                            var rows =
                                    database.query(
                                            SELECT_SCHEDULE + " FOR UPDATE SKIP LOCKED",
                                            VerificationService::readSchedule);
                            if (rows.isEmpty()) return false;
                            Schedule schedule = rows.getFirst();
                            Instant started = Instant.now();
                            boolean scheduled = "SCHEDULED".equals(trigger);
                            if (scheduled
                                    && (!schedule.enabled()
                                            || schedule.nextRunAt().isAfter(started))) return false;
                            long timer = System.nanoTime();
                            var checks = runChecks();

                            database.update(
                                    """
                    INSERT INTO verification_run (started_at, trigger, duration_ms, checks)
                    VALUES (?, ?, ?, CAST(? AS jsonb))
                    """,
                                    Timestamp.from(started),
                                    trigger,
                                    TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - timer),
                                    serialize(checks));
                            database.update(
                                    """
                    DELETE FROM verification_run WHERE id IN
                    (SELECT id FROM verification_run ORDER BY id DESC OFFSET 100)
                    """);
                            if (scheduled) {
                                database.update(
                                        "UPDATE verification_schedule SET next_run_at = ? WHERE id = 1",
                                        nextRun(Instant.now(), schedule.intervalMinutes()));
                            }
                            return true;
                        }));
    }

    private List<Check> runChecks() {
        return List.of(
                check(
                        "calendar-tet-2025",
                        () ->
                                calendar.toLunar(TET)
                                        .equals(
                                                new VietnameseCalendar.LunarDate(
                                                        2025, 1, 1, false))),
                check(
                        "calendar-leap-month",
                        () ->
                                calendar.toLunar(LocalDate.of(2023, 3, 22))
                                        .equals(
                                                new VietnameseCalendar.LunarDate(
                                                        2023, 2, 1, true))),
                check(
                        "natal-demo",
                        () -> {
                            var chart =
                                    natal.calculate(
                                                    DEMO,
                                                    LocalTime.of(12, 30),
                                                    NatalEngine.Gender.MALE)
                                            .chart();
                            return chart.lifeBranch() == 0
                                    && chart.bodyBranch() == 0
                                    && chart.bureau() == 4
                                    && chart.napAm().equals("Thành Đầu Thổ")
                                    && chart.tuan().equals(new NatalEngine.Boundary(8, 9))
                                    && chart.triet().equals(new NatalEngine.Boundary(0, 1))
                                    && chart.palaces().stream()
                                                    .flatMap(palace -> palace.stars().stream())
                                                    .filter(star -> star.group().equals("major"))
                                                    .count()
                                            == 14;
                        }),
                check(
                        "bazi-demo",
                        () ->
                                bazi.calculate(DEMO, LocalTime.of(12, 30)).pillars().stream()
                                        .map(pillar -> pillar.stem() + " " + pillar.branch())
                                        .toList()
                                        .equals(
                                                List.of(
                                                        "Mậu Dần", "Mậu Ngọ", "Quý Tỵ",
                                                        "Mậu Ngọ"))),
                check(
                        "bone-tet-2025",
                        () -> BoneWeightEngine.weigh(calendar.toLunar(TET), 0).totalChi() == 34));
    }

    private static Check check(String id, BooleanSupplier assertion) {
        try {
            return new Check(id, assertion.getAsBoolean() ? "PASSED" : "FAILED");
        } catch (RuntimeException error) {
            return new Check(id, "ERROR");
        }
    }

    private static Schedule readSchedule(ResultSet row, int index) throws SQLException {
        var next = row.getTimestamp("next_run_at");
        return new Schedule(
                row.getBoolean("enabled"),
                row.getInt("interval_minutes"),
                next == null ? null : next.toInstant());
    }

    private static Timestamp nextRun(Instant now, int minutes) {
        return Timestamp.from(now.plusSeconds(minutes * 60L));
    }

    private String serialize(List<Check> values) {
        try {
            return mapper.writeValueAsString(values);
        } catch (JsonProcessingException error) {
            throw new IllegalStateException("Unable to persist verification checks", error);
        }
    }

    private List<Check> deserialize(String json) {
        try {
            return mapper.readValue(json, new TypeReference<>() {});
        } catch (JsonProcessingException error) {
            throw new IllegalStateException("Invalid verification history", error);
        }
    }

    record Schedule(boolean enabled, int intervalMinutes, Instant nextRunAt) {}

    record Check(String id, String status) {}

    record Run(long id, Instant startedAt, String trigger, long durationMs, List<Check> checks) {}

    record Overview(Schedule schedule, List<Run> runs) {}
}
