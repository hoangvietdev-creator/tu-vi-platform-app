package vn.tuviengine.natal;

import vn.tuviengine.calendar.VietnameseCalendar;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

import static java.lang.Math.floorMod;

public final class NatalEngine {
    public static final String VERSION = "vi-natal-reference@1.0.0";
    public static final String PLACEMENT_SOURCE = "LASOTUVI-012";
    public static final String LIFE_STAGE_SOURCE = "IZTRO-265";
    public static final List<String> PALACE_NAMES = List.of("Mệnh", "Phụ Mẫu", "Phúc Đức", "Điền Trạch",
            "Quan Lộc", "Nô Bộc", "Thiên Di", "Tật Ách", "Tài Bạch", "Tử Tức", "Phu Thê", "Huynh Đệ");

    private static final String[] LIFE_STAGES = {"Trường Sinh", "Mộc Dục", "Quan Đới", "Lâm Quan", "Đế Vượng",
            "Suy", "Bệnh", "Tử", "Mộ", "Tuyệt", "Thai", "Dưỡng"};
    private static final String[] BUREAUS = {"Thủy nhị cục", "Mộc tam cục", "Kim tứ cục", "Thổ ngũ cục", "Hỏa lục cục"};
    private static final String[] NAP_AM = {"Hải Trung Kim", "Lư Trung Hỏa", "Đại Lâm Mộc", "Lộ Bàng Thổ", "Kiếm Phong Kim",
            "Sơn Đầu Hỏa", "Giản Hạ Thủy", "Thành Đầu Thổ", "Bạch Lạp Kim", "Dương Liễu Mộc",
            "Tuyền Trung Thủy", "Ốc Thượng Thổ", "Tích Lịch Hỏa", "Tùng Bách Mộc", "Trường Lưu Thủy",
            "Sa Trung Kim", "Sơn Hạ Hỏa", "Bình Địa Mộc", "Bích Thượng Thổ", "Kim Bạch Kim",
            "Phú Đăng Hỏa", "Thiên Hà Thủy", "Đại Trạch Thổ", "Thoa Xuyến Kim", "Tang Đố Mộc",
            "Đại Khê Thủy", "Sa Trung Thổ", "Thiên Thượng Hỏa", "Thạch Lựu Mộc", "Đại Hải Thủy"};
    private static final int[] NAP_AM_BUREAUS = {4,6,3,5,4,6,2,5,4,3,2,5,6,3,2,4,6,3,5,4,6,2,5,4,3,2,5,6,3,2};
    private static final int[] LIFE_STAGE_START = {8,11,5,8,2};

    private final VietnameseCalendar calendar;

    public NatalEngine(VietnameseCalendar calendar) {
        this.calendar = calendar;
    }

    public Result calculate(LocalDate solar, LocalTime time, Gender gender) {
        var day = calendar.lookup(solar);
        var interval = calendar.intervalAt(day, time);
        return new Result(VERSION, VietnameseCalendar.POLICY, day, interval,
                day.lunarDate().leap() ? null : place(day, interval.hourCanChi().branch(), gender));
    }

    public Chart place(VietnameseCalendar.Day day, int hourBranch, Gender gender) {
        if (day.lunarDate().leap()) {
            throw new IllegalArgumentException("Quy ước an sao tháng nhuận chưa được xác minh.");
        }
        if (hourBranch < 0 || hourBranch > 11 || gender == null) {
            throw new IllegalArgumentException("Cần địa chi giờ sinh và giới tính hợp lệ.");
        }
        int month = day.lunarDate().month();
        int stem = day.yearCanChi().stem();
        int yearBranch = day.yearCanChi().branch();
        int monthBase = month + 1;
        int life = branch(monthBase - hourBranch);
        int body = branch(monthBase + hourBranch);
        int palaceStem = (2 * (stem % 5 + 1) + branch(life - 2)) % 10;
        int bureau = NAP_AM_BUREAUS[stemBranchIndex(palaceStem, life) / 2];
        int direction = ((stem % 2 == 0) == (gender == Gender.MALE)) ? 1 : -1;
        int sinhStart = LIFE_STAGE_START[bureau - 2];
        int tuan = branch(yearBranch - stem + 10);
        int triet = 8 - 2 * (stem % 5);
        var placements = NatalStars.place(day.lunarDate().day(), month, stem, yearBranch, hourBranch,
                life, body, bureau, direction);
        var palaces = new ArrayList<Palace>(12);
        for (int i = 0; i < 12; i++) {
            palaces.add(new Palace(i, branch(i - life), i == body,
                    LIFE_STAGES[branch((i - sinhStart) * direction)],
                    bureau + branch((i - life) * direction) * 10, placements.get(i)));
        }
        return new Chart(gender, life, body, bureau, BUREAUS[bureau - 2],
                NAP_AM[stemBranchIndex(stem, yearBranch) / 2],
                new Boundary(tuan, branch(tuan + 1)), new Boundary(triet, triet + 1), List.copyOf(palaces));
    }

    public static List<String> lifeStages() { return List.of(LIFE_STAGES); }

    static boolean hasLifeStage(String name) { return name != null && lifeStages().contains(name); }

    public static List<String> starNames() { return NatalStars.starNames(); }

    static int branch(int index) { return floorMod(index, 12); }

    private static int stemBranchIndex(int stem, int branch) {
        return stem + 10 * floorMod((stem - branch) / 2, 6);
    }

    public enum Gender { MALE, FEMALE }

    public record Boundary(int firstBranch, int secondBranch) {}
    public record Star(String name, String group, String dignity, Integer polarity, String transforms) {}
    public record Palace(int branch, int palaceIndex, boolean body, String lifeStage, int decadeStart, List<Star> stars) {}
    public record Chart(Gender gender, int lifeBranch, int bodyBranch, int bureau, String bureauName, String napAm,
                        Boundary tuan, Boundary triet, List<Palace> palaces) {}
    public record Result(String ruleVersion, String policyVersion, VietnameseCalendar.Day day,
                         VietnameseCalendar.BirthInterval interval, Chart chart) {}
}
