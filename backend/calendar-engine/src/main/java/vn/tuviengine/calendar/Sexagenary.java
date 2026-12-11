package vn.tuviengine.calendar;

import static java.lang.Math.floorMod;

public final class Sexagenary {
    private static final String[] NAP_AM = {
        "Hải Trung Kim",
        "Lư Trung Hỏa",
        "Đại Lâm Mộc",
        "Lộ Bàng Thổ",
        "Kiếm Phong Kim",
        "Sơn Đầu Hỏa",
        "Giản Hạ Thủy",
        "Thành Đầu Thổ",
        "Bạch Lạp Kim",
        "Dương Liễu Mộc",
        "Tuyền Trung Thủy",
        "Ốc Thượng Thổ",
        "Tích Lịch Hỏa",
        "Tùng Bách Mộc",
        "Trường Lưu Thủy",
        "Sa Trung Kim",
        "Sơn Hạ Hỏa",
        "Bình Địa Mộc",
        "Bích Thượng Thổ",
        "Kim Bạch Kim",
        "Phú Đăng Hỏa",
        "Thiên Hà Thủy",
        "Đại Trạch Thổ",
        "Thoa Xuyến Kim",
        "Tang Đố Mộc",
        "Đại Khê Thủy",
        "Sa Trung Thổ",
        "Thiên Thượng Hỏa",
        "Thạch Lựu Mộc",
        "Đại Hải Thủy"
    };

    private Sexagenary() {}

    public static int index(int stem, int branch) {
        for (int i = branch; i < 60; i += 12) {
            if (i % 10 == stem) return i;
        }
        throw new IllegalArgumentException("Can Chi không hợp lệ.");
    }

    public static String napAm(int stem, int branch) {
        return NAP_AM[index(stem, branch) / 2];
    }

    public static String label(int cycleIndex) {
        return VietnameseCalendar.STEMS.get(floorMod(cycleIndex, 10))
                + " "
                + VietnameseCalendar.BRANCHES.get(floorMod(cycleIndex, 12));
    }
}
