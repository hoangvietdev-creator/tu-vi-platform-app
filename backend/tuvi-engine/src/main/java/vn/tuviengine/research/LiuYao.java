package vn.tuviengine.research;

import static java.lang.Math.floorMod;

import vn.tuviengine.calendar.VietnameseCalendar;

import java.util.ArrayList;
import java.util.List;

public final class LiuYao {
    public static final String VERSION = "liu-yao-nap-giap-bat-cung@1.0.0";
    public static final String SOURCE = "https://ctext.org/book-of-changes";
    public static final String REFERENCE =
            "https://github.com/TaoracleHQ/najia/tree/108d13a5a2c374376718d2df710c3711275a3c49";
    private static final int[] KING_WEN_ORDER = {
        63, 0, 17, 34, 23, 58, 2, 16, 55, 59, 7, 56, 61, 47, 4, 8, 25, 38, 3, 48, 41, 37, 32, 1, 57,
        39, 33, 30, 18, 45, 28, 14, 60, 15, 40, 5, 53, 43, 20, 10, 35, 49, 31, 62, 24, 6, 26, 22,
        29, 46, 9, 36, 52, 11, 13, 44, 54, 27, 50, 19, 51, 12, 21, 42
    };
    private static final String[] NAMES = {
        "Càn", "Khôn", "Truân", "Mông", "Nhu", "Tụng", "Sư", "Tỷ",
        "Tiểu Súc", "Lý", "Thái", "Bĩ", "Đồng Nhân", "Đại Hữu", "Khiêm", "Dự",
        "Tùy", "Cổ", "Lâm", "Quan", "Phệ Hạp", "Bí", "Bác", "Phục",
        "Vô Vọng", "Đại Súc", "Di", "Đại Quá", "Khảm", "Ly", "Hàm", "Hằng",
        "Độn", "Đại Tráng", "Tấn", "Minh Di", "Gia Nhân", "Khuê", "Kiển", "Giải",
        "Tổn", "Ích", "Quải", "Cấu", "Tụy", "Thăng", "Khốn", "Tỉnh",
        "Cách", "Đỉnh", "Chấn", "Cấn", "Tiệm", "Quy Muội", "Phong", "Lữ",
        "Tốn", "Đoài", "Hoán", "Tiết", "Trung Phu", "Tiểu Quá", "Ký Tế", "Vị Tế"
    };
    private static final String[] HAN_NAMES =
            ("乾 坤 屯 蒙 需 訟 師 比 小畜 履 泰 否 同人 大有 謙 豫 隨 蠱 臨 觀 噬嗑 賁 剝 復 無妄 大畜 頤 大過 坎 離 咸 恆 "
                            + "遯 大壯 晉 明夷 家人 睽 蹇 解 損 益 夬 姤 萃 升 困 井 革 鼎 震 艮 漸 歸妹 豐 旅 巽 兌 渙 節 中孚 小過 既濟 未濟")
                    .split(" ");
    private static final String[] ELEMENTS = {"Mộc", "Hỏa", "Thổ", "Kim", "Thủy"};
    private static final int[] BRANCH_ELEMENT = {4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4};
    private static final String[] RELATIVES = {
        "Huynh đệ", "Tử tôn", "Thê tài", "Quan quỷ", "Phụ mẫu"
    };

    // Values are three bits read bottom first. Assignments contain one stem and three branches.
    private static final Trigram[] TRIGRAMS = {
        new Trigram("Khôn", 2, new Assignment(1, 7, -2), new Assignment(9, 1, -2)),
        new Trigram("Chấn", 0, new Assignment(6, 0, 2), new Assignment(6, 6, 2)),
        new Trigram("Khảm", 4, new Assignment(4, 2, 2), new Assignment(4, 8, 2)),
        new Trigram("Đoài", 3, new Assignment(3, 5, -2), new Assignment(3, 11, -2)),
        new Trigram("Cấn", 2, new Assignment(2, 4, 2), new Assignment(2, 10, 2)),
        new Trigram("Ly", 1, new Assignment(5, 3, -2), new Assignment(5, 9, -2)),
        new Trigram("Tốn", 0, new Assignment(7, 1, -2), new Assignment(7, 7, -2)),
        new Trigram("Càn", 3, new Assignment(0, 0, 2), new Assignment(8, 6, 2))
    };
    private static final int[] PALACE_MASKS = {0, 1, 3, 7, 15, 31, 23, 16};
    private static final int[] WORLD_LINES = {6, 1, 2, 3, 4, 5, 4, 3};
    private static final String[] RANK = {
        "Bản cung", "Nhất thế", "Nhị thế", "Tam thế", "Tứ thế", "Ngũ thế", "Du hồn", "Quy hồn"
    };
    private static final PalaceRank[] PALACES = buildPalaces();
    private static final int[] NUMBERS = buildNumbers();

    private LiuYao() {}

    public static Result calculate(List<Integer> bottomFirst) {
        if (bottomFirst == null
                || bottomFirst.size() != 6
                || bottomFirst.stream()
                        .anyMatch(value -> value == null || value < 6 || value > 9)) {
            throw new IllegalArgumentException("Nhập đủ sáu hào (6, 7, 8 hoặc 9), từ dưới lên.");
        }
        int base = 0;
        int moving = 0;
        for (int index = 0; index < 6; index++) {
            int value = bottomFirst.get(index);
            if (value % 2 != 0) base |= 1 << index;
            if (value == 6 || value == 9) moving |= 1 << index;
        }
        int element = TRIGRAMS[PALACES[base].trigram()].element();
        return new Result(
                VERSION,
                List.copyOf(bottomFirst),
                board(base, element),
                moving == 0 ? null : board(base ^ moving, element));
    }

    private static Board board(int mask, int relationshipElement) {
        int number = NUMBERS[mask];
        Trigram lower = TRIGRAMS[mask & 7];
        Trigram upper = TRIGRAMS[mask >> 3];
        PalaceRank classification = PALACES[mask];
        Trigram palace = TRIGRAMS[classification.trigram()];
        int world = WORLD_LINES[classification.rank()];
        int response = (world + 2) % 6 + 1;
        List<Line> lines = new ArrayList<>(6);
        StringBuilder marks = new StringBuilder(6);
        for (int index = 0; index < 6; index++) {
            Assignment table = index < 3 ? lower.inner() : upper.outer();
            int branch = floorMod(table.firstBranch() + index % 3 * table.stride(), 12);
            int element = BRANCH_ELEMENT[branch];
            boolean yang = (mask & (1 << index)) != 0;
            marks.append(yang ? '1' : '0');
            lines.add(
                    new Line(
                            index + 1,
                            yang,
                            VietnameseCalendar.STEMS.get(table.stem()),
                            VietnameseCalendar.BRANCHES.get(branch),
                            ELEMENTS[element],
                            RELATIVES[floorMod(element - relationshipElement, 5)]));
        }
        return new Board(
                number,
                NAMES[number - 1],
                HAN_NAMES[number - 1],
                upper.name(),
                lower.name(),
                palace.name(),
                ELEMENTS[palace.element()],
                RANK[classification.rank()],
                world,
                response,
                marks.toString(),
                List.copyOf(lines));
    }

    private static PalaceRank[] buildPalaces() {
        PalaceRank[] result = new PalaceRank[64];
        for (int trigram = 0; trigram < TRIGRAMS.length; trigram++) {
            int pure = trigram | (trigram << 3);
            for (int rank = 0; rank < PALACE_MASKS.length; rank++) {
                int mask = pure ^ PALACE_MASKS[rank];
                if (result[mask] != null)
                    throw new IllegalStateException("Duplicate Eight Palace hexagram");
                result[mask] = new PalaceRank(trigram, rank);
            }
        }
        return result;
    }

    private static int[] buildNumbers() {
        int[] numbers = new int[64];
        for (int index = 0; index < KING_WEN_ORDER.length; index++)
            numbers[KING_WEN_ORDER[index]] = index + 1;
        return numbers;
    }

    private record Trigram(String name, int element, Assignment inner, Assignment outer) {}

    private record Assignment(int stem, int firstBranch, int stride) {}

    private record PalaceRank(int trigram, int rank) {}

    public record Line(
            int position,
            boolean yang,
            String stem,
            String branch,
            String element,
            String relative) {}

    public record Board(
            int number,
            String name,
            String han,
            String upper,
            String lower,
            String palace,
            String palaceElement,
            String rank,
            int worldLine,
            int responseLine,
            String code,
            List<Line> lines) {}

    public record Result(String ruleVersion, List<Integer> input, Board base, Board transformed) {}
}
