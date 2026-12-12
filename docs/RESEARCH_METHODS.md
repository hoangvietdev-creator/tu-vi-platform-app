# Phương pháp nghiên cứu thuật số

Danh mục 85 hạng mục mô tả phạm vi nghiên cứu. Phòng nghiên cứu trong ứng dụng liệt kê tám môn và đường dẫn tới các phép đang chạy. Mỗi phép tính dùng đầu vào xác định, một mã phiên bản và bộ đối chứng. Lịch dân sự của các phép có ngày giờ dùng UTC+07:00.

| Môn | Phạm vi chạy được | Phần cần xác minh thêm |
| --- | --- | --- |
| Tử Vi Đẩu Số | Tam Hợp và truy xuất theo cung. Phi cung Tứ Hóa theo hai bảng tham chiếu lasotuvi và iztro. | Bộ quy tắc đầy đủ của Phi Tinh, Tứ Hóa, Trung Châu và Khâm Thiên. |
| Bát Tự | Tử Bình với Tứ Trụ, Tàng Can, Thập Thần, Đại vận. Vượng Tướng Hưu Tù Tử theo nguyệt lệnh. | Cách Cục, Điều Hậu, Manh phái và đánh giá cường nhược tổng thể. |
| Kỳ Môn Độn Giáp | Thời Gia Sách Bổ, định cục và an địa bàn. | Thiên, nhân, thần bàn. Phi Bàn, Nhật Gia, Nguyệt Gia, Niên Gia và Trí Nhuận. |
| Đại Lục Nhâm | Nguyệt tướng, thiên bàn và Tứ Khóa. | Tam Truyền và lựa chọn phép trong Cửu Tông Môn. |
| Thái Ất Thần Số | Tích số và cục của Niên Kế, Nguyệt Kế theo Thống Tông, Kim Kính và Đào Kim Ca. | Bàn tinh, Nhật Kế, Thời Kế và Nguyệt Kế trong tháng nhuận. |
| Lục Hào | Nạp Giáp, Bát Cung, Thế Ứng, Lục Thân và quẻ biến. | Nguyệt Nhật, Lục Thần và thần sát. |
| Huyền Không | Phi Tinh năm theo Lập Xuân và vận bàn Tam Nguyên. | Sơn tinh, hướng tinh, Đại Quái và Lục Pháp. |
| Thất Chính Tứ Dư | Kinh độ và vĩ độ hoàng đạo biểu kiến của Thất Chính. | Định nghĩa và tính Tứ Dư, bàn tinh mệnh và Quả Lão. |

## Tính theo phương pháp và truy xuất

Phòng nghiên cứu tải danh sách phương pháp và phiên bản từ `GET /api/v1/charts/research/methods`. `POST /api/v1/charts/research/batch` nhận cùng mã phương pháp, một phiên bản cụ thể và từ 1 đến 64 thời điểm. Phản hồi theo thứ tự đầu vào và trả kết quả hoặc lỗi lịch pháp cho mỗi dòng. Các dòng giống hệt dùng chung một lần tính trong yêu cầu đó. Phản hồi có phiên bản lịch, phiên bản tiết khí, các ô kết quả và các bước tính.

Ở Truy xuất lá số, có thể kết hợp cấu hình trên 12 cung, nhóm bắt buộc, cân lượng, Nhật Can và Nhật Chi Bát Tự. Ngày Bát Tự đổi lúc 00:00 theo ngày dân sự UTC+07:00. Cặp Can Chi sai chẵn lẻ được báo lỗi. Bước lọc Nhật Can và Nhật Chi chạy trước bước an sao. Lịch sử truy xuất lưu cả hai bộ lọc cùng cấu hình cung.

## Phi cung Tứ Hóa

Hai phiên bản `zi-wei-palace-flight-lasotuvi@1.0.0` và `zi-wei-palace-flight-iztro@1.0.0` lấy can cung theo Ngũ Hổ Độn. Với mỗi can, tra sao nhận Lộc, Quyền, Khoa và Kỵ rồi đọc cung chứa sao gốc từ lá số Tam Hợp. Theo bảng lasotuvi, Hóa Khoa của Canh vào Thiên Đồng, của Nhâm vào Thiên Phủ. Bảng iztro dùng Thái Âm và Tả Phù tương ứng. Các bảng đối chiếu được ghim theo phiên bản. [lasotuvi 0.1.2](https://pypi.org/project/lasotuvi/0.1.2/) · [iztro 2.6.5](https://github.com/SylarLong/iztro/blob/v2.6.5/src/data/heavenlyStems.ts)

## Vượng Tướng Hưu Tù Tử

Phiên bản `bazi-five-phases-month-command@1.0.0` lấy chính hành của chi tháng tiết khí làm hành chủ. Hành chủ Vượng, hành được chủ sinh Tướng, hành sinh chủ Hưu, hành khắc chủ Tù, hành bị chủ khắc Tử. Bốn tháng Thìn, Tuất, Sửu, Mùi quy về Thổ trong phiên bản này. Kết quả hiển thị cả trạng thái của Nhật Can theo quan hệ đó. [Tam Mệnh Thông Hội, quyển 2](https://zh.wikisource.org/wiki/三命通會/卷二)

## Kỳ Môn Thời Gia Sách Bổ

Phiên bản `qi-men-hourly-chaibu-earth@1.0.0` chọn cục theo tiết khí và nguyên của nhóm năm ngày Can Chi. Mỗi tiết có ba số cục cho Thượng, Trung và Hạ nguyên. Địa bàn đặt Mậu vào cung mang số cục rồi an Kỷ, Canh, Tân, Nhâm, Quý, Đinh, Bính, Ất thuận hoặc nghịch theo độn. [kinqimen 44eff63, bảng tiết khí và an địa bàn](https://github.com/kentang2017/kinqimen/tree/44eff63fd18e5f42b558de5c674e853fb5da6618)

## Đại Lục Nhâm

Phiên bản `da-liu-ren-four-lessons@1.0.0` đổi Nguyệt tướng tại mỗi trung khí và đặt Nguyệt tướng lên địa chi giờ. Tra ký cung của can ngày, lấy hai khóa từ can ngày và hai khóa từ chi ngày. Mẫu độc lập trong kiểm thử dùng ngày Mậu Tuất, giờ Ngọ và Nguyệt tướng Tý. [kinliuren 557a9ad, sky_pan_list và all_sike](https://github.com/kentang2017/kinliuren/tree/557a9ad3ced7b0551b4e623a63dc74536a190a7e)

## Thái Ất Niên Kế và Nguyệt Kế

Tích niên là năm âm lịch cộng 10.153.917 (Thống Tông), 1.936.557 (Kim Kính) hoặc 10.154.193 (Đào Kim Ca). Tích nguyệt bằng (tích niên − 1) × 12 + 2 + tháng âm. Chia tích số cho 72 lấy dư và dùng cục 72 khi dư 0. Sáu tổ hợp bản sách và kỳ tính có sáu mã phiên bản. [kintaiyi 11f7855, accnum và kook](https://github.com/kentang2017/kintaiyi/tree/11f78555d5e77c81ac8af69d243a981c22934733)

## Tiết khí và Thất Chính

Bảng `solar-terms-apparent-longitude@1.0.0` chứa đủ 24 tiết khí mỗi năm từ 1989 đến 2049, sinh từ kinh độ biểu kiến của Mặt Trời với Astronomy Engine 2.1.19. Công cụ sinh dữ liệu so 1.464 mốc với lunar-javascript 1.7.7 và lần kiểm chứng hiện tại có sai khác lớn nhất 55,8 giây. Kỳ Môn và Đại Lục Nhâm trả lỗi trong vùng ±60 giây quanh mốc. Ngày nhập hỗ trợ từ 1990 đến 2049. Quy tắc lịch hiện tại của Bát Tự giữ phiên bản riêng.

Màn hình Thất Chính dùng véc-tơ biểu kiến địa tâm và hệ tọa độ hoàng đạo theo ngày quan sát. Trình duyệt chỉ tải thư viện thiên văn khi người dùng tính. Mẫu kiểm thử đối chiếu Mặt Trời, Mặt Trăng và Thủy Tinh vào 05:00 UTC ngày 05/02/2026 với Horizons, tọa độ địa tâm, trường 31 `ObsEcLon`. Giới hạn sai khác của mẫu là 0,002° trên mỗi tọa độ. [Astronomy Engine 2.1.19](https://www.npmjs.com/package/astronomy-engine/v/2.1.19) · [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) · [lunar-javascript 1.7.7](https://www.npmjs.com/package/lunar-javascript/v/1.7.7)

## Lục Hào Nạp Giáp

Phiên bản `liu-yao-nap-giap-bat-cung@1.0.0` nhận sáu giá trị từ hào sơ đến hào thượng. Hào 6 và 9 động, hào 7 và 8 tĩnh. Quẻ chủ được xếp theo thứ tự Văn Vương. Bát Cung được xác định từ tám quẻ thuần và dãy biến hào. Thế và Ứng đối diện, cách ba vị trí. Nạp Can Chi dùng nội quái cho hào 1–3 và ngoại quái cho hào 4–6. Lục Thân của cả hai quẻ quy chiếu ngũ hành cung quẻ chủ, còn tên cung và vị Thế Ứng của mỗi quẻ hiển thị theo chính quẻ đó.

[Chu Dịch](https://ctext.org/book-of-changes) là nguồn thứ tự tên quẻ. [TaoracleHQ/najia 108d13a](https://github.com/TaoracleHQ/najia/tree/108d13a5a2c374376718d2df710c3711275a3c49) cung cấp dữ liệu tham chiếu Nạp Giáp và bộ đối chiếu độc lập từ Python najia. [woniu336/liuyao e95ff9d](https://github.com/woniu336/liuyao/blob/e95ff9d61c552d05c803763f70ec0b7b579e5e65/tests/liuyao-engine.test.ts) có mẫu Thiên Phong Cấu biến Càn, với Thế tại hào 1, Ứng tại hào 4 và Tân Sửu tại hào sơ.

## Phi Tinh năm

Phiên bản `xuan-khong-annual-flying-stars@1.0.0` chọn năm theo Lập Xuân từ bộ tiết khí hiện có. Mốc đối chiếu là Nhất Bạch nhập Trung cung năm 2026. Số trung cung lùi một đơn vị mỗi năm và quay từ 1 về 9. Cửu cung bay thuận theo [thứ tự Lạc Thư](https://en.wikipedia.org/wiki/Flying_Star_Feng_Shui), với Nam nằm phía trên. Các mẫu độc lập là [bảng năm 2025](https://www.fengshuiweb.co.uk/advice/flyingstars2025.htm) và [bảng năm 2026](https://www.fengshuiweb.co.uk/advice/flyingstars2026.htm). Thời điểm trong vùng ±60 giây quanh Lập Xuân nhận lỗi biên của bộ lịch.

Vận bàn Tam Nguyên `xuan-kong-period-flight@1.0.0` dùng cùng thứ tự phi thuận. Cứ 20 năm đổi vận, bắt đầu từ Vận 1 năm 1864 và lặp sau chín vận. Vận 9 từ năm 2024 đến 2043 có số 9 tại Trung cung. [Bảng các vận Tam Nguyên](https://en.wikipedia.org/wiki/Flying_Star_Feng_Shui)

## Mở rộng và kiểm thử

Đặt thuật toán xác định trong mô-đun tính thuần. Giữ hợp đồng HTTP trong bootstrap và cập nhật OpenAPI. Mỗi quy tắc cần ghi nguồn, quy ước đầu vào và phiên bản. Đối chiếu tối thiểu một ví dụ có thể kiểm tra độc lập, cộng với các điểm biên lịch pháp hoặc quan hệ cung liên quan. Chỉ công bố đúng phạm vi phép tính đã kiểm chứng.
