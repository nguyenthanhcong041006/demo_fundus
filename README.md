# FUNDUS AI — Trang demo

Trang web giới thiệu dự án **FUNDUS AI**: hệ thống AI phân tích ảnh chụp đáy mắt, từ lúc nhận ảnh đến lúc xuất báo cáo.

**Cách mở:** double-click `index.html`. Không cần cài đặt, không cần internet.

Ai cần thêm chi tiết kỹ thuật (kiến trúc mô hình, tham số huấn luyện, số liệu đầy đủ) thì mở `chi-tiet-ky-thuat.html`, hoặc bấm link ở cuối trang chính.

## Trang có gì

- **Tổng quan:** 6 bộ dữ liệu được dùng để huấn luyện 7 mô hình AI, kết quả cuối cùng là một báo cáo.
- **Pipeline:** xem một ảnh mắt đi qua 10 bước xử lý, từ kiểm tra chất lượng ảnh đến báo cáo cuối.
- **Tiền xử lý:** xem ảnh thay đổi thế nào khi làm rõ mạch máu, chỉnh độ sáng và kiểm tra độ nét.
- **Mô hình:** các hình động minh họa cách AI "nhìn" và khoanh vùng trên ảnh.
- **7 phân hệ:** mỗi phân hệ làm việc gì và đạt kết quả ra sao, có thanh kéo để so sánh với ảnh gốc.
- **Kết quả, huấn luyện, báo cáo:** biểu đồ hiệu năng, cách các mô hình được huấn luyện và mẫu báo cáo đầu ra.

## Lưu ý

- Hình ảnh và số liệu trên trang đều lấy từ kết quả thật của dự án. Riêng màn hình huấn luyện là phần mô phỏng để minh họa.
- Đây là nguyên mẫu nghiên cứu, không thay thế chẩn đoán của bác sĩ nhãn khoa.
