# Tìm lá số tối ưu theo tổ hợp cung

## Phạm vi và giao diện

Trong **Truy xuất**, mở **Tìm lá số tối ưu** để khảo sát một khoảng ngày, lọc theo địa chi giờ và giới tính, kết hợp điều kiện trên lá số hoặc Cân Xương. Một lượt chạy tối đa 93 ngày và 4 cấu hình. Mỗi cấu hình chọn bất kỳ tập con khác rỗng của 12 cung và có thể sắp thứ tự bằng kéo thả hoặc nút lên, xuống. Ứng dụng dùng cùng quy ước ngày dân sự UTC+07:00 và quy ước tháng nhuận như chức năng lập lá số.

Kết quả có bảng xếp hạng ứng viên, cấu trúc, các mục tiêu đã chọn, độ cân bằng, Cân Xương và nhóm Pareto. Có thể lọc, phân trang, xuất CSV, tải JSON truy vấn và so sánh vị trí của ứng viên giữa các cấu hình. Liên kết mở đúng ngày giờ và quy ước tháng nhuận đã dùng, kiểm tra phiên bản an sao và lịch pháp trước khi hiển thị. Giờ Tý hiển thị cả hai khoảng trong ngày dân sự, dù chỉ cần lập một lá số cho tổ hợp ngày, chi giờ và giới tính.

## Quy ước điểm thử nghiệm

- Điểm cung lấy trung bình độ sáng của các chính tinh có dữ liệu theo thang M 10, V 8, Đ 6, B 4, H 2. Vô Chính Diệu dùng chính tinh đối cung với hệ số 0,7. Thiếu độ sáng đánh giá được cho 0. Bộ an sao và tư liệu gốc giữ phiên bản của engine.
- Điểm toàn lá số là trung bình 12 cung. Điểm nhóm cung là trung bình gia quyền theo trọng số người dùng nhân với hệ số 4, 3, 2 hoặc 1 tùy mức ưu tiên. Mức chỉ kiểm tra ngưỡng và bỏ qua điểm cung có hệ số 0. Điểm sàn là điều kiện độc lập với trọng số.
- Các mục tiêu có 39 bộ phân bố trọng số khởi tạo theo đặc tả nghiên cứu, có thể sửa trọng số từng cung. Điểm đa mục tiêu là trung bình gia quyền theo trọng số mục tiêu. Mục tiêu Cân bằng 12 cung lấy trung bình giữa điểm theo ánh xạ cung và độ cân bằng.
- Độ cân bằng bằng 10 trừ khoảng cách giữa cung cao nhất và thấp nhất. Điểm Cân Xương chuẩn hóa 21–71 chỉ thành 0–10 và chặn ở hai đầu. Với tháng nhuận được đưa vào khảo sát, Cân Xương dùng cùng số tháng gốc.
- Điểm tổng hợp lấy bình quân theo các hệ số đã chọn. Các hệ số mặc định cho nhóm cung, toàn lá số, cung thấp nhất trong nhóm và cân bằng lần lượt là 50, 25, 15, 10. Khi thêm mục tiêu hoặc bật Cân Xương, giao diện đề xuất hệ số 30 hoặc 10 tương ứng trước khi chuẩn hóa.
- Xếp hạng hỗ trợ tổng hợp gia quyền, điểm nhóm cung, cân bằng, tối đa hóa cung yếu nhất, so lần lượt theo thứ tự cung, Pareto và kết hợp. Chế độ Pareto đặt nhóm không bị trội lên trước rồi sắp theo điểm gia quyền trong từng phần. Các trường hợp bằng điểm dùng mã ứng viên để ổn định thứ tự. Điểm chỉ làm tròn khi hiển thị.
- Mặc định bắt đầu ở 10/10. Ngưỡng giảm theo bước 0,05 và đúng thứ tự đã chọn. Ứng dụng ghi bước đầu tiên mỗi ứng viên đủ điều kiện. Ngưỡng khóa, điểm sàn và điều kiện bắt buộc được áp dụng xuyên suốt.

Mô hình điểm mang mã `vi-palace-objectives-experimental@1.0.0`. Trọng số cung và mục tiêu là quy ước nghiên cứu, chưa được xác minh bằng dữ liệu thực nghiệm.

## API, dữ liệu và kiểm thử

- `GET /api/v1/charts/optimize` trả phiên bản, giới hạn và các mục tiêu khởi tạo. `POST /api/v1/charts/optimize` trả kết quả đầy đủ trong miền đã yêu cầu. Hai phương thức dùng chính sách phiên của các API lá số. `GET /api/v1/charts/rules` cung cấp danh sách địa chi có thể khởi Trường Sinh.
- Bộ truy xuất duyệt từng tổ hợp ngày, chi giờ và giới tính hợp lệ, tính lá số một lần rồi dùng chung cho cả bốn cấu hình, các mức ngưỡng và cách xếp hạng. Cân Xương lọc trước khi an sao. Điểm và dữ liệu ngày giờ được tách trong phản hồi để tránh lặp toàn bộ nội dung giữa các cấu hình. Nginx nén phản hồi JSON.
- Cấu trúc dùng dấu vân tay của Mệnh, Ngũ Hành Cục, chiều Trường Sinh và chính tinh theo địa chi. Có lựa chọn đưa cung Thân vào dấu vân tay. Nhóm lá số đầy đủ dùng dữ liệu của 12 cung, gồm tinh diệu và Tuần/Triệt. Mỗi nhóm giữ các ngày giờ riêng biệt.
- Không có migration cơ sở dữ liệu. Truy xuất chạy đồng bộ trong giới hạn của hệ thống. Kết quả nhóm được phân trang trong phiên kết quả. Việc lưu lá số dùng Kho lá số hiện có, còn cấu hình và bảng kết quả có thể xuất thành tệp.
- Đối chiếu tự động với phép lập lá số lần lượt qua mốc ngày 15/16 tháng nhuận, cả hai khoảng giờ Tý và thuật toán Pareto so từng cặp. Kiểm thử trình duyệt kiểm tra kết quả theo hai cấu hình, mở lá số ứng viên, vị trí khởi Trường Sinh và bố cục trang Nguồn tham khảo trên màn hình rộng và hẹp.

## Tệp thay đổi

| Phần | Tệp |
| --- | --- |
| An sao và chấm điểm | `NatalEngine.java`, `NatalObjectives.java`, `NatalOptimization.java` |
| Kết nối HTTP | `NatalController.java`, `SecurityConfiguration.java`, `infrastructure/nginx/default.conf`, `docs/openapi.yaml`, `calendar-api.generated.ts` |
| Giao diện | `OptimizationScreen.tsx`, `OptimizationSettings.tsx`, `OptimizationResults.tsx`, `optimization.ts`, `optimization.css`, `main.tsx`, `Annual.tsx`, `SheetSearchEditor.tsx`, `usability.css` |
| Kiểm thử | `NatalOptimizationTest.java`, `natal-optimization.spec.ts`, `expanded-workspace.spec.ts` |

## Kết quả xác minh

- Build web thành công. Maven chạy 94 kiểm thử và Playwright chạy 35 kiểm thử thành công trên bản Compose.
- Ba kiểm thử trình duyệt chạy lại sau khi thêm chân trang đã qua. Phép kiểm tra bao gồm hai chế độ truy xuất, vị trí khởi Trường Sinh, bố cục ngang của Nguồn tham khảo, liên kết chân trang ở màn hình 390 px và chế độ in.
- Phép đo qua HTTP trên Cloud dùng ngày 01/01–03/04/2025, cả hai giới tính, toàn bộ 12 chi giờ, 12 cung và 4 cấu hình. Mỗi cấu hình dùng ba mục tiêu Tài chính, Sự nghiệp và Gia đình, có Cân Xương và ngưỡng khởi đầu 10/10. Hệ thống duyệt 2.232 tổ hợp, giữ đủ 2.232 kết quả cho từng cấu hình với điểm sàn 0.
- Tám yêu cầu liên tiếp trả cùng nội dung JSON. Lượt đầu đo 626 ms. Bảy lượt tiếp theo có trung vị 334 ms và khoảng 286–633 ms. Kích thước phản hồi khoảng 478 kB sau nén gzip, so với 6,29 MB JSON gốc. Số đo gồm yêu cầu HTTP, tải và giải nén kết quả trên Cloud.

## Giới hạn

Điểm hiện dựa trên độ sáng, mượn sao xung chiếu, trọng số cung và điều kiện người dùng chọn. Phụ tinh, Tứ Hóa, Tuần/Triệt và Trường Sinh tham gia khi được đặt làm điều kiện. Chưa có bảng điểm riêng cho các cách cục hoặc tên cách cục đã được đối chiếu để tự gán vào kết quả. Kết quả khảo sát trên 93 ngày cần chia thành nhiều lượt. Ứng dụng chưa hợp nhất thứ hạng giữa các lượt, lưu tác vụ máy chủ giữa các phiên hoặc tự đề xuất tổ hợp cung thay thế.
