package vn.tuviengine.natal;

import vn.tuviengine.bone.BoneWeightEngine;
import vn.tuviengine.calendar.VietnameseCalendar;
import vn.tuviengine.natal.NatalEngine.LeapPolicy;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

public final class NatalAnalysis {
    public static final String SEARCH_SCOPE = "REGULAR_LUNAR_MONTHS";
    public static final String SCORE_MODEL = "user-defined-criteria@1.0.0";
    private static final int HOURS = 12;
    private static final int GENDERS = 2;

    private final VietnameseCalendar calendar;
    private final NatalEngine engine;

    public NatalAnalysis(VietnameseCalendar calendar, NatalEngine engine) {
        this.calendar = calendar;
        this.engine = engine;
    }

    public Page search(Query query) {
        return search(query, null, null);
    }

    public Page search(Query query, Integer dayStem, Integer dayBranch) {
        if ((dayStem != null && (dayStem < 0 || dayStem > 9))
                || (dayBranch != null && !validIndex(dayBranch))
                || (dayStem != null && dayBranch != null && dayStem % 2 != dayBranch % 2)) {
            throw invalid("Cặp Nhật Can và Nhật Chi không hợp lệ.");
        }
        VietnameseCalendar.requireSupported(query.from());
        VietnameseCalendar.requireSupported(query.through());
        if (query.through().isBefore(query.from())) throw invalid("Khoảng ngày không hợp lệ.");
        if (query.conditions() == null
                || (query.conditions().isEmpty() && query.weight() == null)
                || query.conditions().size() > 128
                || query.mode() == null
                || query.limit() < 1
                || query.limit() > 100) {
            throw invalid(
                    "Cần điều kiện tinh diệu hoặc Cân Xương, chế độ khớp và kích thước trang từ 1 đến 100.");
        }
        if (query.weight() != null) query.weight().validate();
        for (Condition condition : query.conditions()) {
            if (condition == null) throw invalid("Điều kiện không được để trống.");
            condition.validate();
        }
        if (query.hourBranch() != null && !validIndex(query.hourBranch()))
            throw invalid("Giờ truy xuất không hợp lệ.");
        Cursor after = query.after();
        if (after != null
                && (after.date() == null
                        || after.date().isBefore(query.from())
                        || after.date().isAfter(query.through())
                        || after.gender() == null
                        || !validIndex(after.hourBranch())
                        || (query.gender() != null && after.gender() != query.gender())
                        || (query.hourBranch() != null
                                && after.hourBranch() != query.hourBranch()))) {
            throw invalid("Mốc phân trang không hợp lệ.");
        }

        LeapPolicy policy = query.leapPolicy() == null ? LeapPolicy.EXCLUDE : query.leapPolicy();
        String domain =
                policy == LeapPolicy.EXCLUDE ? SEARCH_SCOPE : "LUNAR_MONTHS_" + policy.name();
        var compiled = query.conditions().stream().map(Compiled::new).toList();
        var required = query.required() == null ? List.<Integer>of() : query.required();
        if (required.size() > compiled.size()
                || required.stream()
                        .anyMatch(index -> index == null || index < 0 || index >= compiled.size())
                || new java.util.HashSet<>(required).size() != required.size()) {
            throw invalid("Điều kiện bắt buộc không hợp lệ.");
        }
        var groups = compileGroups(query.groups(), compiled);
        var mandatory = required.stream().map(compiled::get).toList();
        var optional =
                compiled.stream()
                        .filter(rule -> mandatory.stream().noneMatch(test -> test == rule))
                        .toList();
        var optionalGroups =
                groups.stream()
                        .map(
                                group ->
                                        group.stream()
                                                .filter(
                                                        rule ->
                                                                mandatory.stream()
                                                                        .noneMatch(
                                                                                test ->
                                                                                        test
                                                                                                == rule))
                                                .toList())
                        .filter(group -> !group.isEmpty())
                        .toList();
        ArrayList<Match> matches = new ArrayList<>(query.limit());
        Cursor last = null;
        int excludedLeapDays = 0;
        LocalDate start = after == null ? query.from() : after.date();
        for (LocalDate date = start; !date.isAfter(query.through()); date = date.plusDays(1)) {
            var day = calendar.lookup(date);
            if ((dayStem != null && dayStem != day.dayCanChi().stem())
                    || (dayBranch != null && dayBranch != day.dayCanChi().branch())) continue;
            if (day.lunarDate().leap() && policy == LeapPolicy.EXCLUDE) {
                excludedLeapDays++;
                continue;
            }
            int first =
                    after != null && date.equals(after.date())
                            ? after.hourBranch() * GENDERS + after.gender().ordinal() + 1
                            : 0;
            for (int key = first; key < HOURS * GENDERS; key++) {
                int hour = key / GENDERS;
                var gender =
                        key % GENDERS == 0 ? NatalEngine.Gender.MALE : NatalEngine.Gender.FEMALE;
                if ((query.hourBranch() != null && hour != query.hourBranch())
                        || (query.gender() != null && gender != query.gender())) continue;

                Integer weight =
                        query.weight() == null
                                ? null
                                : BoneWeightEngine.weigh(
                                                day.lunarDate(), hour, policy != LeapPolicy.EXCLUDE)
                                        .totalChi();
                if (weight != null && !query.weight().matches(weight)) continue;
                if (!mandatory.isEmpty()
                        && !matches(day, hour, gender, Mode.ALL, mandatory, policy)) continue;
                boolean accepted =
                        optionalGroups.isEmpty()
                                ? optional.isEmpty()
                                        || matches(
                                                day, hour, gender, query.mode(), optional, policy)
                                : matchGroups(
                                        day, hour, gender, query.mode(), optionalGroups, policy);
                if (!accepted) continue;
                if (matches.size() == query.limit()) {
                    return new Page(
                            NatalEngine.VERSION,
                            VietnameseCalendar.POLICY,
                            domain,
                            List.copyOf(matches),
                            last,
                            excludedLeapDays);
                }
                last = new Cursor(date, hour, gender);
                int monthBase = policy.month(day.lunarDate()) + 1;
                matches.add(
                        new Match(
                                last,
                                day.lunarDate(),
                                calendar.intervals(day, hour),
                                NatalEngine.branch(monthBase - hour),
                                NatalEngine.branch(monthBase + hour),
                                weight));
            }
        }
        return new Page(
                NatalEngine.VERSION,
                VietnameseCalendar.POLICY,
                domain,
                List.copyOf(matches),
                null,
                excludedLeapDays);
    }

    private static List<List<Compiled>> compileGroups(
            List<List<Integer>> groups, List<Compiled> tests) {
        if (groups == null || groups.isEmpty()) return List.of();
        if (groups.size() > tests.size()) throw invalid("Số nhóm điều kiện không hợp lệ.");
        boolean[] seen = new boolean[tests.size()];
        List<List<Compiled>> result = new ArrayList<>(groups.size());
        for (var group : groups) {
            if (group == null || group.isEmpty() || group.size() > tests.size())
                throw invalid("Nhóm điều kiện không hợp lệ.");
            List<Compiled> rules = new ArrayList<>(group.size());
            for (Integer index : group) {
                if (index == null || index < 0 || index >= tests.size() || seen[index]) {
                    throw invalid("Mỗi điều kiện phải thuộc đúng một nhóm.");
                }
                seen[index] = true;
                rules.add(tests.get(index));
            }
            result.add(rules);
        }
        for (boolean member : seen)
            if (!member) throw invalid("Còn điều kiện chưa được đưa vào nhóm.");
        return result;
    }

    private boolean matchGroups(
            VietnameseCalendar.Day day,
            int hour,
            NatalEngine.Gender gender,
            Mode mode,
            List<List<Compiled>> groups,
            LeapPolicy policy) {
        var layout = engine.layout(day, hour, gender, policy);
        int ziWei = NatalStars.ziWei(day.lunarDate().day(), layout.bureau());
        boolean outerAny = mode == Mode.ANY;
        boolean innerAny = !outerAny;
        NatalEngine.Chart chart = null;
        for (var group : groups) {
            boolean groupMatch = !innerAny;
            for (var rule : group) {
                Boolean match = rule.fastMatch(layout, ziWei);
                if (match == null) {
                    if (chart == null) chart = engine.place(day, hour, gender, layout);
                    match = rule.condition().matches(chart);
                }
                if (match == innerAny) {
                    groupMatch = innerAny;
                    break;
                }
            }
            if (groupMatch == outerAny) return outerAny;
        }
        return !outerAny;
    }

    private boolean matches(
            VietnameseCalendar.Day day,
            int hour,
            NatalEngine.Gender gender,
            Mode mode,
            List<Compiled> conditions,
            LeapPolicy policy) {
        NatalEngine.Layout layout = engine.layout(day, hour, gender, policy);
        int ziWei = NatalStars.ziWei(day.lunarDate().day(), layout.bureau());
        boolean any = mode == Mode.ANY;
        boolean needsStars = false;
        for (Compiled compiled : conditions) {
            Boolean match = compiled.fastMatch(layout, ziWei);
            if (match == null) needsStars = true;
            else if (match == any) return any;
        }
        if (!needsStars) return !any;
        var chart = engine.place(day, hour, gender, layout);
        return any
                ? conditions.stream().anyMatch(rule -> rule.condition().matches(chart))
                : conditions.stream().allMatch(rule -> rule.condition().matches(chart));
    }

    private record Compiled(Condition condition, int majorIndex) {
        Compiled(Condition condition) {
            this(condition, NatalStars.majorIndex(condition.value()));
        }

        Boolean fastMatch(NatalEngine.Layout layout, int ziWei) {
            var rule = condition;
            int target =
                    rule.branch() == null
                            ? NatalEngine.branch(layout.life() + rule.palaceIndex())
                            : rule.branch();
            Boolean matched =
                    switch (rule.kind()) {
                        case STAR ->
                                majorIndex < 0
                                        ? null
                                        : NatalStars.majorMatches(
                                                ziWei, majorIndex, target, rule.dignity());
                        case EMPTY_MAJOR -> NatalStars.emptyMajor(ziWei, target);
                        case TUAN ->
                                target == layout.tuan()
                                        || target == NatalEngine.branch(layout.tuan() + 1);
                        case TRIET -> target == layout.triet() || target == layout.triet() + 1;
                        case LIFE_STAGE -> layout.lifeStage(target).equals(rule.value());
                        case BODY -> target == layout.body();
                        case PALACE ->
                                NatalEngine.PALACE_NAMES
                                        .get(NatalEngine.branch(target - layout.life()))
                                        .equals(rule.value());
                    };
            return matched == null ? null : matched != rule.negate();
        }
    }

    public Score score(NatalEngine.Chart chart, List<WeightedCondition> criteria) {
        if (chart == null) throw invalid("Ngày sinh tháng nhuận chưa có lá số để đánh giá.");
        if (criteria == null || criteria.isEmpty() || criteria.size() > 24)
            throw invalid("Cần từ 1 đến 24 tiêu chí.");
        int earned = 0;
        int maximum = 0;
        int minimum = 0;
        var breakdown = new ArrayList<Contribution>();
        for (WeightedCondition criterion : criteria) {
            if (criterion == null
                    || criterion.condition() == null
                    || criterion.weight() == 0
                    || criterion.weight() < -100
                    || criterion.weight() > 100) {
                throw invalid("Trọng số phải từ −100 đến 100 và khác 0.");
            }
            criterion.condition().validate();
            int weight = criterion.weight();
            boolean matched = criterion.condition().matches(chart);
            int contribution = matched ? weight : 0;
            earned += contribution;
            maximum += Math.max(0, weight);
            minimum += Math.min(0, weight);
            breakdown.add(new Contribution(criterion.condition(), weight, matched, contribution));
        }
        var value =
                BigDecimal.valueOf((long) (earned - minimum) * 9)
                        .divide(BigDecimal.valueOf(maximum - minimum), 2, RoundingMode.HALF_UP)
                        .add(BigDecimal.ONE);
        return new Score(SCORE_MODEL, value, earned, minimum, maximum, List.copyOf(breakdown));
    }

    private static boolean validIndex(int index) {
        return index >= 0 && index < 12;
    }

    private static IllegalArgumentException invalid(String message) {
        return new IllegalArgumentException(message);
    }

    public enum Mode {
        ALL,
        ANY
    }

    public enum Kind {
        STAR,
        EMPTY_MAJOR,
        TUAN,
        TRIET,
        LIFE_STAGE,
        BODY,
        PALACE
    }

    public record Condition(
            Integer branch,
            Integer palaceIndex,
            Kind kind,
            String value,
            String dignity,
            boolean negate) {
        public void validate() {
            if ((branch == null) == (palaceIndex == null)
                    || kind == null
                    || !validIndex(branch == null ? palaceIndex : branch)) {
                throw invalid("Chọn đúng một địa chi hoặc tên cung cho mỗi điều kiện.");
            }
            switch (kind) {
                case STAR -> {
                    if (!NatalStars.hasStar(value)
                            || (dignity != null
                                    && !List.of("M", "V", "Đ", "B", "H").contains(dignity))) {
                        throw invalid("Tinh diệu hoặc trạng thái tinh diệu chưa được hỗ trợ.");
                    }
                }
                case PALACE -> {
                    if (branch == null
                            || value == null
                            || !NatalEngine.PALACE_NAMES.contains(value)
                            || dignity != null)
                        throw invalid("Chọn tên cung tại một địa chi cố định.");
                }
                case LIFE_STAGE -> {
                    if (!NatalEngine.hasLifeStage(value) || dignity != null)
                        throw invalid("Trạng thái Trường Sinh không hợp lệ.");
                }
                default -> {
                    if (value != null || dignity != null)
                        throw invalid("Điều kiện không nhận tên tinh diệu hoặc trạng thái.");
                }
            }
        }

        boolean matches(NatalEngine.Chart chart) {
            int index =
                    branch == null ? NatalEngine.branch(chart.lifeBranch() + palaceIndex) : branch;
            var palace = chart.palaces().get(index);
            boolean matches =
                    switch (kind) {
                        case STAR ->
                                palace.stars().stream()
                                        .anyMatch(
                                                s ->
                                                        s.name().equals(value)
                                                                && (dignity == null
                                                                        || Objects.equals(
                                                                                dignity,
                                                                                s.dignity())));
                        case EMPTY_MAJOR ->
                                palace.stars().stream().noneMatch(s -> s.group().equals("major"));
                        case TUAN -> contains(chart.tuan(), index);
                        case TRIET -> contains(chart.triet(), index);
                        case LIFE_STAGE -> palace.lifeStage().equals(value);
                        case BODY -> palace.body();
                        case PALACE ->
                                NatalEngine.PALACE_NAMES.get(palace.palaceIndex()).equals(value);
                    };
            return matches != negate;
        }

        private static boolean contains(NatalEngine.Boundary boundary, int index) {
            return boundary.firstBranch() == index || boundary.secondBranch() == index;
        }
    }

    public record WeightFilter(Integer min, Integer max, List<Integer> accepted) {
        void validate() {
            if ((min == null && max == null && (accepted == null || accepted.isEmpty()))
                    || (min != null && (min < 1 || min > 99))
                    || (max != null && (max < 1 || max > 99))
                    || (min != null && max != null && min > max)
                    || (accepted != null
                            && (accepted.size() > 99
                                    || accepted.stream()
                                            .anyMatch(v -> v == null || v < 1 || v > 99)))) {
                throw invalid("Điều kiện Cân Xương không hợp lệ. Đơn vị là chỉ, từ 1 đến 99.");
            }
        }

        boolean matches(int value) {
            return (min == null || value >= min)
                    && (max == null || value <= max)
                    && (accepted == null || accepted.isEmpty() || accepted.contains(value));
        }
    }

    public record Cursor(LocalDate date, int hourBranch, NatalEngine.Gender gender) {}

    public record Query(
            LocalDate from,
            LocalDate through,
            Integer hourBranch,
            NatalEngine.Gender gender,
            Mode mode,
            List<Condition> conditions,
            WeightFilter weight,
            Cursor after,
            int limit,
            LeapPolicy leapPolicy,
            List<List<Integer>> groups,
            List<Integer> required) {
        public Query(
                LocalDate from,
                LocalDate through,
                Integer hourBranch,
                NatalEngine.Gender gender,
                Mode mode,
                List<Condition> conditions,
                WeightFilter weight,
                Cursor after,
                int limit,
                LeapPolicy leapPolicy,
                List<List<Integer>> groups) {
            this(
                    from,
                    through,
                    hourBranch,
                    gender,
                    mode,
                    conditions,
                    weight,
                    after,
                    limit,
                    leapPolicy,
                    groups,
                    null);
        }

        public Query(
                LocalDate from,
                LocalDate through,
                Integer hourBranch,
                NatalEngine.Gender gender,
                Mode mode,
                List<Condition> conditions,
                WeightFilter weight,
                Cursor after,
                int limit,
                LeapPolicy leapPolicy) {
            this(
                    from,
                    through,
                    hourBranch,
                    gender,
                    mode,
                    conditions,
                    weight,
                    after,
                    limit,
                    leapPolicy,
                    null);
        }
    }

    public record Match(
            Cursor cursor,
            VietnameseCalendar.LunarDate lunarDate,
            List<VietnameseCalendar.BirthInterval> intervals,
            int menh,
            int than,
            Integer weight) {}

    public record Page(
            String ruleVersion,
            String policyVersion,
            String domain,
            List<Match> matches,
            Cursor nextAfter,
            int excludedLeapDays) {}

    public record WeightedCondition(Condition condition, int weight) {}

    public record Contribution(
            Condition condition, int weight, boolean matched, int contribution) {}

    public record Score(
            String modelVersion,
            BigDecimal value,
            int raw,
            int minimum,
            int maximum,
            List<Contribution> contributions) {}
}
