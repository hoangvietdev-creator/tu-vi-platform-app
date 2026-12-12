package vn.tuviengine.natal;

import static vn.tuviengine.natal.NatalEngine.branch;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

final class NatalStars {
    private static final String[] MAJOR = {
        "Tử Vi",
        "Liêm Trinh",
        "Thiên Đồng",
        "Vũ Khúc",
        "Thái Dương",
        "Thiên Cơ",
        "Thiên Phủ",
        "Thái Âm",
        "Tham Lang",
        "Cự Môn",
        "Thiên Tướng",
        "Thiên Lương",
        "Thất Sát",
        "Phá Quân"
    };
    private static final int[] MAJOR_OFFSETS = {0, 4, 7, 8, 9, 11, 0, 1, 2, 3, 4, 5, 6, 10};
    private static final int[] MAJOR_POLARITY = {1, 1, 1, -1, 1, -1, 1, -1, -1, -1, 1, -1, 1, -1};
    // Tý through Hợi. A dot denotes an unspecified dignity in the source.
    private static final String[] MAJOR_DIGNITY = {
        "BĐMBVMMĐMBVB", "VĐVHMHVĐVHMH", "VHMĐHĐHHMHHĐ", "VMVĐMHVMVĐMH",
        "HĐVVVMMĐHHHH", "ĐĐHMMVĐĐVMMH", "............", "VĐHHHHHĐVMMM",
        "HMĐHVHHMĐHVH", "VHVMHHVHĐMHĐ", "VĐMHVĐVĐMHVĐ", "VĐVVMHMĐVHMH",
        "MĐMHHVMĐMHHV", "MVHHĐHMVHHĐH"
    };

    private static final int[] LOC_TON = {2, 3, 5, 6, 5, 6, 8, 9, 11, 0};
    private static final int[] KHOI = {1, 0, 11, 9, 7, 0, 7, 6, 5, 3};
    private static final int[] HOA_START = {2, 10, 1, 9};
    private static final int[] LINH_START = {10, 3, 3, 10};
    private static final int[] THIEN_MA = {2, 11, 8, 5};
    private static final int[] THIEN_QUAN = {7, 4, 5, 2, 3, 9, 11, 9, 10, 6};
    private static final int[] THIEN_PHUC = {9, 8, 0, 11, 3, 2, 6, 5, 6, 5};
    private static final String[] LOC_CYCLE = {
        "Bác Sĩ",
        "Lực Sĩ",
        "Thanh Long",
        "Tiểu Hao",
        "Tướng Quân",
        "Tấu Thư",
        "Phi Liêm",
        "Hỷ Thần",
        "Bệnh Phù",
        "Đại Hao",
        "Phục Binh",
        "Quan Phủ"
    };
    private static final String[] TUE_CYCLE = {
        "Thái Tuế",
        "Thiếu Dương",
        "Tang Môn",
        "Thiếu Âm",
        "Quan Phù",
        "Tử Phù",
        "Tuế Phá",
        "Long Đức",
        "Bạch Hổ",
        "Phúc Đức",
        "Điếu Khách",
        "Trực Phù"
    };
    private static final String[] TRANSFORMATIONS = {"Hóa Lộc", "Hóa Quyền", "Hóa Khoa", "Hóa Kỵ"};
    private static final String[][] TARGETS = {
        {"Liêm Trinh", "Phá Quân", "Vũ Khúc", "Thái Dương"},
        {"Thiên Cơ", "Thiên Lương", "Tử Vi", "Thái Âm"},
        {"Thiên Đồng", "Thiên Cơ", "Văn Xương", "Liêm Trinh"},
        {"Thái Âm", "Thiên Đồng", "Thiên Cơ", "Cự Môn"},
        {"Tham Lang", "Thái Âm", "Hữu Bật", "Thiên Cơ"},
        {"Vũ Khúc", "Tham Lang", "Thiên Lương", "Văn Khúc"},
        {"Thái Dương", "Vũ Khúc", "Thiên Đồng", "Thái Âm"},
        {"Cự Môn", "Thái Dương", "Văn Khúc", "Văn Xương"},
        {"Thiên Lương", "Tử Vi", "Thiên Phủ", "Vũ Khúc"},
        {"Phá Quân", "Cự Môn", "Thái Âm", "Tham Lang"}
    };

    static String transformationName(int index) {
        return TRANSFORMATIONS[index];
    }

    static String transformationTarget(int stem, int index) {
        return TARGETS[stem][index];
    }

    static List<String> starNames() {
        return SupportedStars.NAMES;
    }

    static boolean hasStar(String name) {
        return name != null && starNames().contains(name);
    }

    private static final class SupportedStars {
        // Every star is placed in every supported chart. Reuse the placement graph for the catalog.
        static final List<String> NAMES =
                place(1, 1, 0, 0, 0, 2, 2, 2, 1).stream()
                        .flatMap(List::stream)
                        .map(NatalEngine.Star::name)
                        .sorted()
                        .toList();
    }

    private final List<List<NatalEngine.Star>> positions = new ArrayList<>(12);
    private final Map<String, Integer> byName = new HashMap<>();

    private NatalStars() {
        for (int i = 0; i < 12; i++) positions.add(new ArrayList<>());
    }

    static List<List<NatalEngine.Star>> place(
            int day,
            int month,
            int stem,
            int yearBranch,
            int hour,
            int life,
            int body,
            int bureau,
            int direction) {
        var stars = new NatalStars();
        int ziWei = ziWei(day, bureau);
        for (int i = 0; i < MAJOR.length; i++) {
            int branch = majorBranch(ziWei, i);
            stars.add(
                    branch,
                    MAJOR[i],
                    "major",
                    MAJOR_DIGNITY[i].charAt(branch),
                    MAJOR_POLARITY[i],
                    null);
        }

        int loc = LOC_TON[stem];
        stars.add(loc, "Lộc Tồn", "loc-ton");
        for (int i = 0; i < 12; i++) {
            stars.add(loc + i * direction, LOC_CYCLE[i], "loc-ton");
            stars.add(yearBranch + i, TUE_CYCLE[i], "thai-tue");
        }

        int left = month + 3;
        int right = 11 - month;
        int writing = 10 - hour;
        int music = 4 + hour;
        stars.add(left, "Tả Phù", "luc-cat");
        stars.add(right, "Hữu Bật", "luc-cat");
        stars.add(writing, "Văn Xương", "luc-cat", "HĐHĐHĐHĐHHĐĐ", null);
        stars.add(music, "Văn Khúc", "luc-cat", "HĐHĐHĐHĐHHĐĐ", null);
        stars.add(KHOI[stem], "Thiên Khôi", "luc-cat");
        stars.add(8 - KHOI[stem], "Thiên Việt", "luc-cat");
        stars.add(loc + 1, "Kình Dương", "luc-sat", "HĐHHĐHHĐHHĐH", null);
        stars.add(loc - 1, "Đà La", "luc-sat", "HĐHHĐHHĐHHĐH", null);
        stars.add(11 - hour, "Địa Không", "luc-sat", "HHĐHHĐHHĐHHĐ", null);
        stars.add(11 + hour, "Địa Kiếp", "luc-sat", "HHĐHHĐHHĐHHĐ", null);
        stars.add(
                HOA_START[yearBranch % 4] + hour * direction,
                "Hỏa Tinh",
                "luc-sat",
                "HHĐĐĐĐĐHHHHH",
                null);
        stars.add(
                LINH_START[yearBranch % 4] - hour * direction,
                "Linh Tinh",
                "luc-sat",
                "HHĐĐĐĐĐHHHHH",
                null);

        int horse = THIEN_MA[yearBranch % 4];
        int solitary = 2 + 3 * (branch(yearBranch + 1) / 3);
        int red = 3 - yearBranch;
        stars.auxiliary(horse, "Thiên Mã");
        stars.auxiliary(horse + 2, "Hoa Cái");
        stars.auxiliary(horse + 3, "Kiếp Sát");
        stars.auxiliary(horse + 7, "Đào Hoa");
        stars.auxiliary(red, "Hồng Loan");
        stars.auxiliary(red + 6, "Thiên Hỷ");
        stars.auxiliary(solitary, "Cô Thần");
        stars.auxiliary(solitary - 4, "Quả Tú");
        stars.auxiliary(6 - yearBranch, "Thiên Khốc");
        stars.auxiliary(6 + yearBranch, "Thiên Hư");
        int platforms = left + day - 1;
        int grace = writing + day - 2;
        stars.auxiliary(platforms, "Tam Thai");
        stars.auxiliary(2 - platforms, "Bát Tọa");
        stars.auxiliary(grace, "Ân Quang");
        stars.auxiliary(2 - grace, "Thiên Quý");

        stars.auxiliary(THIEN_QUAN[stem], "Thiên Quan");
        stars.auxiliary(THIEN_PHUC[stem], "Thiên Phúc");
        stars.auxiliary(life + yearBranch, "Thiên Tài");
        stars.auxiliary(body + yearBranch, "Thiên Thọ");
        stars.auxiliary(month + 8, "Thiên Hình");
        stars.auxiliary(month, "Thiên Riêu");
        stars.auxiliary(month, "Thiên Y");
        stars.auxiliary(left + 3, "Địa Giải");
        stars.auxiliary(loc + 5, "Đường Phù");
        stars.auxiliary(loc + 8, "Quốc Ấn");
        stars.auxiliary(music - 2, "Phong Cáo");
        stars.auxiliary(music + 2, "Thai Phụ");
        stars.auxiliary(4 + yearBranch, "Long Trì");
        stars.auxiliary(10 - yearBranch, "Phượng Các");
        stars.auxiliary(10 - yearBranch, "Giải Thần");
        stars.auxiliary(4, "Thiên La");
        stars.auxiliary(10, "Địa Võng");
        stars.auxiliary(life + 5, "Thiên Thương");
        stars.auxiliary(life + 7, "Thiên Sứ");
        stars.auxiliary(yearBranch + 1, "Thiên Không");
        stars.auxiliary(yearBranch + 5, "Nguyệt Đức");
        stars.auxiliary(yearBranch + 9, "Thiên Đức");

        for (int i = 0; i < TRANSFORMATIONS.length; i++) {
            String target = TARGETS[stem][i];
            int branch = stars.byName.get(target);
            char dignity = i == 3 && branch % 3 == 1 ? 'Đ' : '.';
            stars.add(branch, TRANSFORMATIONS[i], "tu-hoa", dignity, null, target);
        }
        return stars.positions.stream().map(List::copyOf).toList();
    }

    static Map<String, List<Integer>> majorLayouts() {
        Map<String, List<Integer>> layouts = new java.util.LinkedHashMap<>();
        for (int index = 0; index < MAJOR.length; index++) {
            final int star = index;
            layouts.put(
                    MAJOR[index],
                    java.util.stream.IntStream.range(0, 12)
                            .map(ziWei -> majorBranch(ziWei, star))
                            .boxed()
                            .toList());
        }
        return java.util.Collections.unmodifiableMap(layouts);
    }

    static Map<String, String> majorDignities() {
        Map<String, String> values = new java.util.LinkedHashMap<>();
        for (int index = 0; index < MAJOR.length; index++) {
            values.put(MAJOR[index], MAJOR_DIGNITY[index]);
        }
        return java.util.Collections.unmodifiableMap(values);
    }

    static int majorIndex(String name) {
        for (int i = 0; i < MAJOR.length; i++) {
            if (MAJOR[i].equals(name)) return i;
        }
        return -1;
    }

    static int ziWei(int day, int bureau) {
        int quotient = (day + bureau - 1) / bureau;
        int rest = quotient * bureau - day;
        return branch(quotient + 1 + (rest % 2 == 0 ? rest : -rest));
    }

    static int majorBranch(int ziWei, int index) {
        return branch((index < 6 ? ziWei : branch(4 - ziWei)) + MAJOR_OFFSETS[index]);
    }

    static boolean majorMatches(int ziWei, int index, int branch, String dignity) {
        return majorBranch(ziWei, index) == branch
                && (dignity == null || MAJOR_DIGNITY[index].charAt(branch) == dignity.charAt(0));
    }

    static boolean emptyMajor(int ziWei, int branch) {
        for (int i = 0; i < MAJOR.length; i++) {
            if (majorBranch(ziWei, i) == branch) return false;
        }
        return true;
    }

    private void auxiliary(int branch, String name) {
        add(branch, name, "auxiliary");
    }

    private void add(int branch, String name, String group) {
        add(branch, name, group, '.', null, null);
    }

    private void add(int branch, String name, String group, String dignities, Integer polarity) {
        add(branch, name, group, dignities.charAt(branch(branch)), polarity, null);
    }

    private void add(
            int index, String name, String group, char dignity, Integer polarity, String target) {
        int branch = branch(index);
        if (byName.putIfAbsent(name, branch) != null)
            throw new IllegalStateException("Duplicate natal star: " + name);
        positions
                .get(branch)
                .add(
                        new NatalEngine.Star(
                                name,
                                group,
                                dignity == '.' ? null : String.valueOf(dignity),
                                polarity,
                                target));
    }
}
