# Phương pháp nghiên cứu thuật số

Danh mục 85 hạng mục mô tả phạm vi nghiên cứu. Phòng nghiên cứu trong ứng dụng liệt kê tám môn và đường dẫn tới các phép đang chạy. Mỗi phép tính dùng đầu vào xác định, một mã phiên bản và bộ đối chứng. Lịch dân sự của các phép có ngày giờ dùng UTC+07:00.

| Môn | Phạm vi chạy được | Phần cần xác minh thêm |
| --- | --- | --- |
| Tử Vi Đẩu Số | Lập lá số và truy xuất theo quy tắc tham chiếu Tam Hợp | Phi Tinh phái, Tứ Hóa phái, Trung Châu và Khâm Thiên cần phân biệt bảng hóa, nguồn sao và phép phi hóa cho từng trường phái |
| Bát Tự | Tứ Trụ theo tiết khí, Tàng Can, Thập Thần, Đại vận | Cách Cục, Vượng Suy, Điều Hậu và Manh phái cần nguồn riêng cho cách phân loại và chọn dụng thần |
| Kỳ Môn Độn Giáp | Danh mục Chuyển Bàn, Phi Bàn, Thời Gia, Nhật Gia, Nguyệt Gia, Niên Gia, Trí Nhuận và Sách Bổ | Đối chiếu mốc tiết khí, cách định cục và lịch nhuận giữa [qimenpaipan](https://github.com/redrockhorse/qimenpaipan) và [qimen-go](https://github.com/deminzhang/qimen-go) |
| Đại Lục Nhâm | Danh mục Cửu Tông Môn | Kiểm chứng Nguyệt Tướng và thứ tự ưu tiên khi lập Tam Truyền. [kinliuren](https://github.com/kentang2017/kinliuren) là nguồn phần mềm để so sánh khóa |
| Thái Ất Thần Số | Danh mục Niên Kế, Nguyệt Kế, Nhật Kế và Thời Kế | Xác minh điểm gốc tích niên và phép lấy dư theo từng kế. [kintaiyi](https://github.com/kentang2017/kintaiyi) là nguồn so sánh |
| Lục Hào | Nạp Giáp, Bát Cung, Thế Ứng, Lục Thân và quẻ biến | Nguyệt Nhật, lục thần và thần sát là các lớp tính riêng |
| Huyền Không | Phi Tinh năm theo Lập Xuân | Vận bàn nhà, sơn tinh, hướng tinh, Đại Quái và Lục Pháp cần quy tắc độc lập |
| Thất Chính Tứ Dư | Danh mục tinh mệnh và Quả Lão | Xác minh hệ lịch thiên văn, tọa độ và định nghĩa từng dư tinh trước khi lập bàn |

## Lục Hào Nạp Giáp

Phiên bản `liu-yao-nap-giap-bat-cung@1.0.0` nhận sáu giá trị từ hào sơ đến hào thượng. Hào 6 và 9 động, hào 7 và 8 tĩnh. Quẻ chủ được xếp theo thứ tự Văn Vương. Bát Cung được xác định từ tám quẻ thuần và dãy biến hào. Thế và Ứng đối diện, cách ba vị trí. Nạp Can Chi dùng nội quái cho hào 1–3 và ngoại quái cho hào 4–6. Lục Thân của cả hai quẻ quy chiếu ngũ hành cung quẻ chủ, còn tên cung và vị Thế Ứng của mỗi quẻ hiển thị theo chính quẻ đó.

[Chu Dịch](https://ctext.org/book-of-changes) là nguồn thứ tự tên quẻ. [TaoracleHQ/najia 108d13a](https://github.com/TaoracleHQ/najia/tree/108d13a5a2c374376718d2df710c3711275a3c49) cung cấp dữ liệu tham chiếu Nạp Giáp và bộ đối chiếu độc lập từ Python najia. [woniu336/liuyao e95ff9d](https://github.com/woniu336/liuyao/blob/e95ff9d61c552d05c803763f70ec0b7b579e5e65/tests/liuyao-engine.test.ts) có mẫu Thiên Phong Cấu biến Càn, với Thế tại hào 1, Ứng tại hào 4 và Tân Sửu tại hào sơ.

## Phi Tinh năm

Phiên bản `xuan-khong-annual-flying-stars@1.0.0` chọn năm theo Lập Xuân từ bộ tiết khí hiện có. Mốc đối chiếu là Nhất Bạch nhập Trung cung năm 2026. Số trung cung lùi một đơn vị mỗi năm và quay từ 1 về 9. Cửu cung bay thuận theo [thứ tự Lạc Thư](https://en.wikipedia.org/wiki/Flying_Star_Feng_Shui), với Nam nằm phía trên. Các mẫu độc lập là [bảng năm 2025](https://www.fengshuiweb.co.uk/advice/flyingstars2025.htm) và [bảng năm 2026](https://www.fengshuiweb.co.uk/advice/flyingstars2026.htm). Thời điểm trong vùng ±60 giây quanh Lập Xuân nhận lỗi biên của bộ lịch.

## Mở rộng và kiểm thử

Đặt thuật toán xác định trong mô-đun tính thuần. Giữ hợp đồng HTTP trong bootstrap và cập nhật OpenAPI. Mỗi quy tắc cần ghi nguồn, quy ước đầu vào và phiên bản. Đối chiếu tối thiểu một ví dụ có thể kiểm tra độc lập, cộng với các điểm biên lịch pháp hoặc quan hệ cung liên quan. Chỉ công bố đúng phạm vi phép tính đã kiểm chứng.
