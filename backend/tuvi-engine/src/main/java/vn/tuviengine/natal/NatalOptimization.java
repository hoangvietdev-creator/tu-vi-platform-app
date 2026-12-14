package vn.tuviengine.natal;

import vn.tuviengine.bone.BoneWeightEngine;
import vn.tuviengine.calendar.VietnameseCalendar;
import vn.tuviengine.natal.NatalAnalysis.Condition;
import vn.tuviengine.natal.NatalAnalysis.WeightFilter;
import vn.tuviengine.natal.NatalEngine.Chart;
import vn.tuviengine.natal.NatalEngine.Gender;
import vn.tuviengine.natal.NatalEngine.LeapPolicy;
import vn.tuviengine.natal.NatalEngine.Star;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.function.ToDoubleFunction;

/** Exhaustive bounded research search. Every accepted candidate comes from the forward engine. */
public final class NatalOptimization {
    public static final String MODEL = "vi-palace-objectives-experimental@1.0.0";
    public static final int MAX_DAYS = 93;
    public static final int MAX_CONFIGS = 4;
    private static final int PALACES = 12;
    private static final double EPSILON = 1e-10;
    private final VietnameseCalendar calendar;
    private final NatalEngine engine;

    public NatalOptimization(VietnameseCalendar calendar, NatalEngine engine) {
        this.calendar = calendar;
        this.engine = engine;
    }

    public Result search(Query query, String searchId) {
        validate(query);
        LeapPolicy policy = query.leapPolicy() == null ? LeapPolicy.EXCLUDE : query.leapPolicy();
        var rules = query.criteria() == null ? List.<Criterion>of() : query.criteria();
        var rankings = query.configs().stream().map(ScoringRun::new).toList();
        var candidates = new LinkedHashMap<String, Candidate>();
        int surveyed = 0;
        int valid = 0;
        int excludedLeapDays = 0;
        int excludedWeight = 0;
        int[] misses = new int[rules.size()];
        for (var date = query.from(); !date.isAfter(query.through()); date = date.plusDays(1)) {
            var day = calendar.lookup(date);
            if (day.lunarDate().leap() && policy == LeapPolicy.EXCLUDE) {
                excludedLeapDays++;
                continue;
            }
            for (int hour = 0; hour < PALACES; hour++) {
                if (query.hourBranch() != null && hour != query.hourBranch()) continue;
                Integer weight =
                        query.includeBone() || query.weight() != null
                                ? BoneWeightEngine.weigh(
                                                day.lunarDate(), hour, policy != LeapPolicy.EXCLUDE)
                                        .totalChi()
                                : null;
                for (var gender : Gender.values()) {
                    if (query.gender() != null && gender != query.gender()) continue;
                    surveyed++;
                    if (query.weight() != null && !query.weight().matches(weight)) {
                        excludedWeight++;
                        continue;
                    }
                    var layout = engine.layout(day, hour, gender, policy);
                    var chart = engine.place(day, hour, gender, layout);
                    var criteria = match(chart, rules, misses);
                    if (!criteria.qualified()) continue;
                    valid++;
                    var scores = palaceScores(chart);
                    var id =
                            date
                                    + "/"
                                    + hour
                                    + "/"
                                    + gender
                                    + "/"
                                    + policy
                                    + "/"
                                    + NatalEngine.VERSION
                                    + "/"
                                    + VietnameseCalendar.POLICY;
                    boolean accepted = false;
                    for (var ranking : rankings)
                        accepted |= ranking.add(id, scores, weight, criteria.score());
                    if (accepted)
                        candidates.put(
                                id,
                                candidate(
                                        id,
                                        day,
                                        hour,
                                        gender,
                                        chart,
                                        layout.direction(),
                                        weight,
                                        scores,
                                        criteria));
                }
            }
        }
        return new Result(
                searchId,
                MODEL,
                NatalEngine.VERSION,
                VietnameseCalendar.POLICY,
                BoneWeightEngine.VERSION,
                policy,
                surveyed,
                valid,
                excludedLeapDays,
                excludedWeight,
                misses,
                List.copyOf(candidates.values()),
                rankings.stream().map(ScoringRun::finish).toList());
    }

    private Candidate candidate(
            String id,
            VietnameseCalendar.Day day,
            int hour,
            Gender gender,
            Chart chart,
            int direction,
            Integer weight,
            double[] scores,
            Criteria criteria) {
        var majors =
                chart.palaces().stream()
                        .map(palace -> majorStars(palace).stream().map(Star::name).toList())
                        .toList();
        String structure =
                chart.lifeBranch() + "/" + chart.bureau() + "/" + direction + "/" + majors;
        return new Candidate(
                id,
                day,
                hour,
                gender,
                calendar.intervals(day, hour),
                chart.lifeBranch(),
                chart.bodyBranch(),
                chart.bureauName(),
                direction,
                majors,
                scores,
                weight,
                criteria.matched(),
                fingerprint(structure),
                fingerprint(structure + "/body=" + chart.bodyBranch()),
                fingerprint(chart.toString()));
    }

    private static String fingerprint(String value) {
        return fingerprint(value.getBytes(StandardCharsets.UTF_8));
    }

    public static String fingerprint(byte[] value) {
        try {
            var digest = MessageDigest.getInstance("SHA-256").digest(value);
            return HexFormat.of().formatHex(digest, 0, 16);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private static List<Star> majorStars(NatalEngine.Palace palace) {
        return palace.stars().stream().filter(star -> star.group().equals("major")).toList();
    }

    static double[] palaceScores(Chart chart) {
        var result = new double[PALACES];
        var majors = chart.palaces().stream().map(NatalOptimization::majorStars).toList();
        for (var palace : chart.palaces()) {
            var direct = majors.get(palace.branch());
            boolean borrowed = direct.isEmpty();
            var stars = borrowed ? majors.get(NatalEngine.branch(palace.branch() + 6)) : direct;
            result[palace.palaceIndex()] =
                    stars.stream()
                                    .filter(star -> star.dignity() != null)
                                    .mapToInt(
                                            star ->
                                                    switch (star.dignity()) {
                                                        case "M" -> 10;
                                                        case "V" -> 8;
                                                        case "Đ" -> 6;
                                                        case "B" -> 4;
                                                        case "H" -> 2;
                                                        default ->
                                                                throw new IllegalStateException(
                                                                        "Unrecognized major"
                                                                            + " dignity");
                                                    })
                                    .average()
                                    .orElse(0)
                            * (borrowed ? 0.7 : 1);
        }
        return result;
    }

    private static Criteria match(Chart chart, List<Criterion> rules, int[] misses) {
        var matched = new ArrayList<Integer>();
        int earned = 0;
        int total = 0;
        boolean qualified = true;
        for (int index = 0; index < rules.size(); index++) {
            var rule = rules.get(index);
            if (rule.condition().matches(chart)) {
                matched.add(index);
                earned += rule.weight();
            } else {
                misses[index]++;
                if (rule.required()) qualified = false;
            }
            total += rule.weight();
        }
        return new Criteria(
                qualified, total == 0 ? null : 10.0 * earned / total, List.copyOf(matched));
    }

    private record Criteria(boolean qualified, Double score, List<Integer> matched) {}

    private static final class ScoringRun {
        final Config config;
        final List<Entry> entries = new ArrayList<>();
        final List<Map<Integer, Integer>> objectivePalaces;
        final int[] minimumMisses;
        final int[] targetMisses;
        final Coefficients coefficients;
        final Comparator<Entry> order;
        Double best;

        ScoringRun(Config config) {
            this.config = config;
            this.minimumMisses = new int[config.palaces().size()];
            this.targetMisses = new int[config.targets().size()];
            this.objectivePalaces =
                    config.objectives().stream()
                            .map(goal -> (Map<Integer, Integer>) new TreeMap<>(goal.palaces()))
                            .toList();
            this.coefficients =
                    config.coefficients() == null
                            ? new Coefficients(
                                    50, 25, 15, 10, config.objectives().isEmpty() ? 0 : 30, 0, 0)
                            : config.coefficients();
            Comparator<Entry> weighted = descending(value -> value.scores().weighted());
            order =
                    switch (config.ranking()) {
                        case WEIGHTED, PARETO -> weighted;
                        case SELECTED ->
                                descending(value -> value.scores().selected())
                                        .thenComparing(weighted);
                        case BALANCED ->
                                descending(value -> value.scores().balanced())
                                        .thenComparing(weighted);
                        case MAX_MIN ->
                                descending(value -> value.scores().minimum())
                                        .thenComparing(weighted);
                        case HYBRID ->
                                descending(value -> value.scores().hybrid())
                                        .thenComparing(weighted);
                        case LEXICOGRAPHIC -> {
                            var ordered = Comparator.<Entry>comparingInt(entry -> 0);
                            for (var palace : config.palaces()) {
                                if (palace.priority().factor > 0 && palace.weight() > 0) {
                                    ordered =
                                            ordered.thenComparing(
                                                    descending(
                                                            entry ->
                                                                    entry.palaces()[
                                                                            palace.index()]));
                                }
                            }
                            yield ordered.thenComparing(weighted);
                        }
                    };
        }

        boolean add(String id, double[] palaces, Integer weight, Double criteria) {
            boolean qualified = true;
            double sum = 0;
            int total = 0;
            double selectedMinimum = 10;
            for (int i = 0; i < config.palaces().size(); i++) {
                var palace = config.palaces().get(i);
                double points = palaces[palace.index()];
                if (points + EPSILON < palace.minimum()) {
                    minimumMisses[i]++;
                    qualified = false;
                }
                int effective = palace.weight() * palace.priority().factor;
                if (effective == 0) continue;
                selectedMinimum = Math.min(selectedMinimum, points);
                sum += points * effective;
                total += effective;
            }
            double selected = sum / total;
            double overall = Arrays.stream(palaces).average().orElseThrow();
            double minimum = Arrays.stream(palaces).min().orElseThrow();
            double maximum = Arrays.stream(palaces).max().orElseThrow();
            double balance = 10 - (maximum - minimum);
            var goals = new ArrayList<Double>();
            double goalPoints = 0;
            int goalWeight = 0;
            for (int i = 0; i < objectivePalaces.size(); i++) {
                var mapping = objectivePalaces.get(i);
                double score = 0;
                int divisor = 0;
                for (var entry : mapping.entrySet()) {
                    score += palaces[entry.getKey()] * entry.getValue();
                    divisor += entry.getValue();
                }
                score /= divisor;
                if (config.objectives().get(i).id().equals("balance"))
                    score = (score + balance) / 2;
                goals.add(score);
                int factor = config.objectives().get(i).weight();
                goalWeight += factor;
                goalPoints += score * factor;
            }
            Double objective = goalWeight == 0 ? null : goalPoints / goalWeight;
            Double bone =
                    weight == null ? null : Math.clamp(10.0 * (weight - 21) / (71 - 21), 0, 10);
            double weighted =
                    coefficients.score(
                            selected, overall, selectedMinimum, balance, objective, bone, criteria);
            double balanced =
                    (50 * selected + 25 * overall + 15 * selectedMinimum + 10 * balance) / 100;
            double hybrid = (weighted + balanced + selectedMinimum) / 3;
            double ranking =
                    switch (config.ranking()) {
                        case SELECTED -> selected;
                        case BALANCED -> balanced;
                        case MAX_MIN -> minimum;
                        case HYBRID -> hybrid;
                        default -> weighted;
                    };
            var score =
                    new Scores(
                            overall,
                            selected,
                            objective,
                            List.copyOf(goals),
                            minimum,
                            selectedMinimum,
                            balance,
                            criteria,
                            bone,
                            weighted,
                            balanced,
                            hybrid,
                            ranking);
            if (qualified && (best == null || ranking > best)) best = ranking;
            int step = 0;
            int length = 0;
            for (int i = 0; i < config.targets().size(); i++) {
                var target = config.targets().get(i);
                double value = metric(target.metric(), score, palaces);
                if (value + EPSILON < target.minimum()
                        || (target.fixed() && value + EPSILON < target.start())) {
                    targetMisses[i]++;
                    qualified = false;
                }
                if (target.fixed()) continue;
                if (value + EPSILON < target.start()) {
                    double earned = Math.max(target.minimum(), value);
                    step = length + steps(target.start() - earned);
                }
                length += steps(target.start() - target.minimum());
            }
            if (!qualified) return false;
            entries.add(new Entry(id, palaces, score, step));
            return true;
        }

        RankingResult finish() {
            entries.sort(order.thenComparing(Entry::id));
            var front = pareto(entries);
            if (config.ranking() == Ranking.PARETO) {
                entries.sort(Comparator.comparing(entry -> !front.contains(entry.id())));
            }
            var rows =
                    entries.stream()
                            .map(
                                    entry ->
                                            new RankedCandidate(
                                                    entry.id(),
                                                    entry.scores(),
                                                    entry.step(),
                                                    front.contains(entry.id())))
                            .toList();
            return new RankingResult(config.name(), best, minimumMisses, targetMisses, rows);
        }

        private HashSet<String> pareto(List<Entry> candidates) {
            var axes = new ArrayList<Integer>();
            boolean useGoals = !config.objectives().isEmpty();
            if (useGoals) {
                for (int i = 0; i < config.objectives().size(); i++) {
                    if (config.objectives().get(i).weight() > 0) axes.add(i);
                }
            } else {
                for (var palace : config.palaces()) {
                    if (palace.priority().factor > 0 && palace.weight() > 0)
                        axes.add(palace.index());
                }
            }
            var vectors = new LinkedHashMap<List<Double>, List<String>>();
            for (var candidate : candidates) {
                var vector =
                        axes.stream()
                                .map(
                                        i ->
                                                useGoals
                                                        ? candidate.scores().objectives().get(i)
                                                        : candidate.palaces()[i])
                                .toList();
                vectors.computeIfAbsent(vector, ignored -> new ArrayList<>()).add(candidate.id());
            }
            var front = new ArrayList<List<Double>>();
            for (var vector : vectors.keySet()) {
                boolean dominated = false;
                for (var current : front) {
                    if (dominates(current, vector)) {
                        dominated = true;
                        break;
                    }
                }
                if (dominated) continue;
                front.removeIf(current -> dominates(vector, current));
                front.add(vector);
            }
            var ids = new HashSet<String>();
            front.forEach(vector -> ids.addAll(vectors.get(vector)));
            return ids;
        }

        private boolean dominates(List<Double> a, List<Double> b) {
            boolean better = false;
            for (int i = 0; i < a.size(); i++) {
                double delta = a.get(i) - b.get(i);
                if (delta < 0) return false;
                better |= delta > 0;
            }
            return better;
        }
    }

    private static int steps(double distance) {
        return (int) Math.ceil((distance - EPSILON) * 20);
    }

    private static Comparator<Entry> descending(ToDoubleFunction<Entry> getter) {
        return Comparator.comparingDouble(getter).reversed();
    }

    private static double metric(String id, Scores score, double[] palaces) {
        return switch (id) {
            case "final" -> score.finalScore();
            case "overall" -> score.overall();
            case "selected" -> score.selected();
            case "balance" -> score.balance();
            case "bone" -> score.bone();
            default ->
                    id.startsWith("p")
                            ? palaces[Integer.parseInt(id.substring(1))]
                            : score.objectives().get(Integer.parseInt(id.substring(1)));
        };
    }

    private static void validate(Query query) {
        require(
                query != null && query.from() != null && query.through() != null,
                "Cần chọn khoảng ngày sinh.");
        long days = ChronoUnit.DAYS.between(query.from(), query.through()) + 1;
        require(
                days >= 1
                        && days <= MAX_DAYS
                        && !query.from().isBefore(VietnameseCalendar.FIRST_DATE)
                        && !query.through().isAfter(VietnameseCalendar.LAST_DATE),
                "Khoảng ngày cần nằm trong miền lịch và dài từ 1 đến " + MAX_DAYS + " ngày.");
        require(
                query.hourBranch() == null || index(query.hourBranch()),
                "Địa chi giờ không hợp lệ.");
        require(
                query.configs() != null
                        && !query.configs().isEmpty()
                        && query.configs().size() <= MAX_CONFIGS,
                "Chọn từ 1 đến " + MAX_CONFIGS + " cấu hình.");
        if (query.weight() != null) query.weight().validate();
        if (query.criteria() != null) {
            require(query.criteria().size() <= 128, "Tối đa 128 điều kiện bổ sung.");
            for (var rule : query.criteria()) {
                require(
                        rule != null && rule.condition() != null && weight(rule.weight()),
                        "Điều kiện bổ sung không hợp lệ.");
                rule.condition().validate();
            }
        }
        for (var config : query.configs()) validateConfig(query, config);
    }

    private static void validateConfig(Query query, Config config) {
        require(
                config != null
                        && config.name() != null
                        && !config.name().isBlank()
                        && config.name().length() <= 60
                        && config.ranking() != null
                        && config.palaces() != null
                        && config.objectives() != null
                        && config.targets() != null,
                "Cấu hình xếp hạng không hợp lệ.");
        var seen = new HashSet<Integer>();
        boolean contributing = false;
        for (var palace : config.palaces()) {
            require(
                    palace != null
                            && index(palace.index())
                            && seen.add(palace.index())
                            && palace.priority() != null
                            && weight(palace.weight())
                            && threshold(palace.minimum()),
                    "Thiết lập cung không hợp lệ hoặc bị trùng.");
            contributing |= palace.weight() > 0 && palace.priority().factor > 0;
        }
        require(contributing, "Cần ít nhất một cung có trọng số xếp hạng.");
        require(
                config.objectives().size() <= NatalObjectives.PRESETS.size(),
                "Có quá nhiều mục tiêu.");
        var goals = new HashSet<String>();
        boolean activeGoal = false;
        for (var goal : config.objectives()) {
            require(
                    goal != null
                            && goal.id() != null
                            && NatalObjectives.PRESETS.stream()
                                    .anyMatch(preset -> preset.id().equals(goal.id()))
                            && goals.add(goal.id())
                            && weight(goal.weight())
                            && goal.palaces() != null
                            && goal.palaces().entrySet().stream()
                                    .allMatch(
                                            entry ->
                                                    entry.getKey() != null
                                                            && index(entry.getKey())
                                                            && entry.getValue() != null
                                                            && weight(entry.getValue()))
                            && goal.palaces().values().stream().anyMatch(value -> value > 0),
                    "Trọng số mục tiêu không hợp lệ.");
            activeGoal |= goal.weight() > 0;
        }
        require(goals.isEmpty() || activeGoal, "Cần ít nhất một mục tiêu có trọng số dương.");
        var validMetrics = new HashSet<>(List.of("final", "overall", "selected", "balance"));
        if (query.includeBone() || query.weight() != null) validMetrics.add("bone");
        for (int i = 0; i < PALACES; i++) validMetrics.add("p" + i);
        for (int i = 0; i < config.objectives().size(); i++) validMetrics.add("o" + i);
        for (var target : config.targets()) {
            require(
                    target != null
                            && validMetrics.remove(target.metric())
                            && threshold(target.start())
                            && threshold(target.minimum())
                            && target.start() >= target.minimum(),
                    "Ngưỡng mục tiêu không hợp lệ hoặc bị trùng.");
        }
        if (config.coefficients() != null) {
            var c = config.coefficients();
            var weights =
                    List.of(
                            c.selected(),
                            c.overall(),
                            c.minimum(),
                            c.balance(),
                            c.objective(),
                            c.bone(),
                            c.criteria());
            require(
                    weights.stream().allMatch(NatalOptimization::weight)
                            && weights.stream().anyMatch(value -> value > 0)
                            && (c.objective() == 0 || activeGoal)
                            && (c.bone() == 0 || query.includeBone() || query.weight() != null)
                            && (c.criteria() == 0
                                    || query.criteria() != null
                                            && query.criteria().stream()
                                                    .anyMatch(rule -> rule.weight() > 0)),
                    "Hệ số cần có dữ liệu tương ứng và ít nhất một hệ số dương.");
        }
    }

    private static boolean index(int index) {
        return index >= 0 && index < PALACES;
    }

    private static boolean weight(int weight) {
        return weight >= 0 && weight <= 100;
    }

    private static boolean threshold(double value) {
        return value >= 0 && value <= 10;
    }

    private static void require(boolean condition, String message) {
        if (!condition) throw new IllegalArgumentException(message);
    }

    public enum Ranking {
        WEIGHTED,
        SELECTED,
        BALANCED,
        MAX_MIN,
        LEXICOGRAPHIC,
        PARETO,
        HYBRID
    }

    public enum Priority {
        CRITICAL(4),
        PRIMARY(3),
        SECONDARY(2),
        NORMAL(1),
        CONSTRAINT_ONLY(0),
        IGNORE(0);

        final int factor;

        Priority(int factor) {
            this.factor = factor;
        }
    }

    public record Query(
            LocalDate from,
            LocalDate through,
            Integer hourBranch,
            Gender gender,
            LeapPolicy leapPolicy,
            boolean includeBone,
            WeightFilter weight,
            List<Criterion> criteria,
            List<Config> configs) {}

    public record Criterion(Condition condition, boolean required, int weight) {}

    public record Config(
            String name,
            List<PalaceRule> palaces,
            List<Goal> objectives,
            List<Target> targets,
            Ranking ranking,
            Coefficients coefficients) {}

    public record PalaceRule(int index, Priority priority, int weight, double minimum) {}

    public record Goal(String id, int weight, Map<Integer, Integer> palaces) {}

    public record Target(String metric, double start, double minimum, boolean fixed) {}

    public record Coefficients(
            int selected,
            int overall,
            int minimum,
            int balance,
            int objective,
            int bone,
            int criteria) {
        double score(
                double selectedScore,
                double overallScore,
                double minimumScore,
                double balanceScore,
                Double objectiveScore,
                Double boneScore,
                Double criteriaScore) {
            double total =
                    selected * selectedScore
                            + overall * overallScore
                            + minimum * minimumScore
                            + balance * balanceScore
                            + objective * (objectiveScore == null ? 0 : objectiveScore)
                            + bone * (boneScore == null ? 0 : boneScore)
                            + criteria * (criteriaScore == null ? 0 : criteriaScore);
            return total / (selected + overall + minimum + balance + objective + bone + criteria);
        }
    }

    private record Entry(String id, double[] palaces, Scores scores, int step) {}

    public record Candidate(
            String id,
            VietnameseCalendar.Day day,
            int hourBranch,
            Gender gender,
            List<VietnameseCalendar.BirthInterval> intervals,
            int menh,
            int than,
            String bureau,
            int direction,
            List<List<String>> majors,
            double[] palaces,
            Integer weight,
            List<Integer> matched,
            String structure,
            String structureWithBody,
            String fullChart) {}

    public record Scores(
            double overall,
            double selected,
            Double objective,
            List<Double> objectives,
            double minimum,
            double minimumSelected,
            double balance,
            Double criteria,
            Double bone,
            double weighted,
            double balanced,
            double hybrid,
            double finalScore) {}

    public record RankedCandidate(String id, Scores scores, int relaxationStep, boolean pareto) {}

    public record RankingResult(
            String name,
            Double bestBeforeTargets,
            int[] minimumMisses,
            int[] targetMisses,
            List<RankedCandidate> candidates) {}

    public record Result(
            String searchId,
            String modelVersion,
            String ruleVersion,
            String policyVersion,
            String boneVersion,
            LeapPolicy leapPolicy,
            int surveyed,
            int valid,
            int excludedLeapDays,
            int excludedWeight,
            int[] conditionMisses,
            List<Candidate> candidates,
            List<RankingResult> rankings) {}
}
