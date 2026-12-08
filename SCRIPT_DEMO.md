# Kịch bản thuyết trình demo FUNDUS AI

**Thời lượng:** khoảng 6–7 phút
**Chuẩn bị:** mở `index.html` toàn màn hình, cuộn về đầu trang.

> Chữ thường là lời nói. Dòng *[trong ngoặc vuông, in nghiêng]* là thao tác trên màn hình.

---

## 1. Mở đầu (~30 giây)

*[Để trang ở phần đầu, ảnh mắt đang tự quét.]*

Xin chào mọi người. Đây là ảnh chụp đáy mắt, tức là ảnh chụp phần bên trong của mắt. Bác sĩ nhãn khoa xem loại ảnh này hằng ngày, vì rất nhiều bệnh để lại dấu vết trên đó: tiểu đường, Glôcôm, tăng huyết áp, cận thị nặng.

Dự án của chúng tôi, **FUNDUS AI**, dạy máy tính đọc loại ảnh này. Như mọi người thấy, AI đang tự động tìm ra mạch máu, gai thị và hoàng điểm trên ảnh.

Hệ thống có **7 mô-đun AI**, học từ **6 bộ dữ liệu y khoa**, sàng lọc được **8 nhóm bệnh** và cuối cùng xuất ra một báo cáo.

---

## 2. Dự án làm gì (~40 giây)

*[Bấm "Dự án làm gì" trên thanh menu.]*

Toàn bộ dự án gói gọn trong ba chữ: **Nhìn, Đo, Cảnh báo.**

- **Nhìn:** AI khoanh vùng các cấu trúc quan trọng và các tổn thương trên ảnh.
- **Đo:** từ các vùng đó, hệ thống tính ra những con số bác sĩ hay dùng.
- **Cảnh báo:** hệ thống ước tính nguy cơ của từng bệnh rồi lập báo cáo.

*[Rê chuột lên ô "Gai thị & lõm gai" trong sơ đồ.]*

Mỗi việc do một AI riêng phụ trách. Ví dụ AI này học từ 1.200 ảnh đã được chuyên gia gán nhãn, và kết quả của nó được dùng cho cả phần đo đạc lẫn phần cảnh báo bệnh.

---

## 3. Hành trình của một ảnh (~1 phút 30 giây)

*[Bấm "Hành trình một ảnh". Bấm **▶ Chạy** rồi để trang tự chạy, nói theo từng bước.]*

Giờ hãy xem một ảnh thật đi qua hệ thống, gồm 6 bước.

**Bước 1 — Kiểm tra chất lượng.** Trước khi phân tích, hệ thống xem ảnh có đủ nét, đủ sáng không. Ảnh mẫu này bị đánh giá *hơi mờ*, nên hệ thống gắn cờ **"cần chụp lại"**. Đây là điểm chúng tôi cố ý thiết kế: ảnh không đạt chuẩn thì hệ thống không cố đoán. Trong demo, chúng tôi vẫn cho chạy tiếp để mọi người xem các bước sau.

**Bước 2 — Làm rõ ảnh.** Hệ thống tách phần võng mạc ra khỏi viền đen, rồi tăng độ tương phản để mạch máu nhỏ hiện rõ.

**Bước 3 — Tìm cấu trúc.** AI khoanh mạch máu (xanh), gai thị (tím), lõm gai (xanh lá) và đánh dấu hoàng điểm (vàng).

*[Có thể bấm "Xem động mạch / tĩnh mạch".]* AI còn phân biệt được động mạch với tĩnh mạch, điều này có ích khi đánh giá tăng huyết áp.

**Bước 4 — Tìm tổn thương.** Ảnh mẫu không có tổn thương, nên ở bước này chúng tôi dùng một ảnh của bệnh nhân tiểu đường. Các chấm vàng, cam là xuất tiết và xuất huyết do AI tìm thấy.

**Bước 5 — Đo và đánh giá.** Hệ thống tính tỷ lệ lõm gai so với gai thị, mật độ mạch máu, rồi ước tính nguy cơ từng bệnh.

**Bước 6 — Báo cáo.** Mọi thứ được tổng hợp thành ảnh đánh dấu và báo cáo PDF cho bác sĩ.

---

## 4. AI nhìn ảnh như thế nào (~1 phút 30 giây)

*[Bấm "AI nhìn ra sao".]*

Phần này giải thích bên trong AI làm gì, không cần kiến thức chuyên môn.

**Làm rõ ảnh.** *[Kéo thanh chia qua lại trên ảnh.]* Bên trái là ảnh gốc, bên phải là ảnh đã xử lý, mạch máu rõ hơn hẳn.
*[Bấm "Kiểm tra độ nét", kéo thanh "Làm mờ ảnh".]* Khi ảnh mờ dần, hệ thống nhận ra và chuyển từ "đủ nét" sang "yêu cầu chụp lại".

**Thu nhỏ để hiểu, phóng to để vẽ.** *[Cuộn xuống, bấm **▶ Chạy**.]* Đây là cách AI khoanh vùng. Đầu tiên AI thu nhỏ ảnh dần để hiểu tổng thể: "chỗ này là mạch máu". Sau đó nó phóng to trở lại để vẽ chính xác từng đường. Mọi người để ý các ô bên phải: ảnh sắc nét dần từ bản phác thảo đến kết quả cuối.

**Soi từng ô nhỏ.** Tổn thương do tiểu đường có khi chỉ bằng vài điểm ảnh. Vì vậy AI không nhìn cả ảnh một lúc mà soi lần lượt từng ô rồi ghép lại, giống như dùng kính lúp.

**Chấm điểm bệnh.** Sau khi nhìn, AI chấm điểm từng khả năng. Ảnh này được chuyên gia xếp *không có bệnh võng mạc tiểu đường*, và AI cũng chọn đúng với **99%**.
*[Bấm "8 nhóm bệnh".]* Với sàng lọc nhiều bệnh, mỗi bệnh được chấm riêng. Ca này là đục thủy tinh thể, AI chấm **98%**.

**Dự báo cận thị.** *[Bấm 1–2 lần lên biểu đồ.]* Mô-đun thử nghiệm này dự báo độ cận tăng nhanh hay chậm mỗi năm. Điểm đặc biệt là nó cho biết cả **mức độ chắc chắn**: dải tím hẹp là AI tự tin, dải rộng là AI chưa chắc.

---

## 5. Bảy mô-đun AI (~45 giây)

*[Bấm "7 mô-đun AI". Kéo thanh chia trên ảnh, rồi bật "So với nhãn do chuyên gia vẽ".]*

Mỗi mô-đun có một chuyên môn riêng. Với mô-đun gai thị, bên trái là kết quả của AI, bên phải là nhãn do chuyên gia vẽ: hai bên gần như trùng nhau, khoảng **95%**.

*[Bấm lần lượt "Mạng mạch máu", "Tổn thương do tiểu đường".]*

Tương tự với mạch máu và tổn thương. Mọi người có thể bấm từng mô-đun để xem nó học từ đâu và đạt kết quả thế nào.

---

## 6. Đọc kết quả (~40 giây)

*[Bấm "Đọc kết quả". Kéo thanh "Độ rộng lõm gai" từ trái sang phải.]*

Đây là ví dụ hệ thống biến hình ảnh thành cảnh báo. Bệnh Glôcôm làm lõm gai rộng dần. Khi tỷ lệ lõm gai dưới 0.5 thì bình thường, từ 0.5 đến 0.65 là ranh giới cần theo dõi, trên 0.65 là nguy cơ cao.

*[Chỉ vào phiếu kết quả bên phải.]*

Còn đây là phiếu kết quả của ảnh mẫu lúc nãy: tỷ lệ lõm gai 0.5, ở mức ranh giới; không thấy tổn thương tiểu đường; huyết áp và hoàng điểm bình thường. Nhưng vì ảnh không đạt chất lượng, kết luận cuối của hệ thống vẫn là **"cần chụp lại"**, không đưa ra chẩn đoán.

---

## 7. Độ chính xác và kết thúc (~40 giây)

*[Bấm "Độ chính xác".]*

Cuối cùng là AI làm tốt đến đâu. Thang đo từ 0 đến 1, 1 là khớp hoàn toàn với chuyên gia.

- Khoanh gai thị, phân mức bệnh tiểu đường, sàng lọc nhiều bệnh: đều từ **0.88 trở lên**.
- Phần khó nhất là **tổn thương rất nhỏ**, mới đạt **0.41**. Đây là hướng chúng tôi tiếp tục cải thiện.
- Dự báo cận thị mới được thử trên dữ liệu mô phỏng, cần kiểm chứng thêm trên bệnh nhân thật.

Tóm lại, FUNDUS AI là một công cụ **hỗ trợ sàng lọc**: giúp bác sĩ xem nhanh hơn và không bỏ sót dấu hiệu, chứ **không thay thế bác sĩ**. Cảm ơn mọi người đã lắng nghe.

---

## Chuẩn bị cho phần hỏi đáp

**Sao ảnh mẫu lại bị đánh giá mờ?**
Ảnh mẫu là bản đã qua xử lý lại nên mất bớt độ nét. Điều này lại cho thấy cơ chế an toàn hoạt động đúng: ảnh không đạt chuẩn thì hệ thống yêu cầu chụp lại.

**Các con số 0.95, 0.84… nghĩa là gì?**
Đó là mức trùng khớp giữa vùng AI khoanh và vùng chuyên gia khoanh, đo trên ảnh mà AI chưa từng thấy khi học.

**Hệ thống có thay được bác sĩ không?**
Không. Ảnh đáy mắt chưa đủ để kết luận mọi bệnh; bác sĩ vẫn cần khám thêm như đo nhãn áp, chụp OCT, đo thị trường. AI chỉ giúp sàng lọc nhanh.

**Dữ liệu lấy từ đâu?**
Từ 6 bộ dữ liệu y khoa công khai: REFUGE2, DRIVE, RITE, IDRiD, APTOS và ODIR-5K, đều đã được chuyên gia gán nhãn.

**Muốn xem chi tiết kỹ thuật?**
Mở link "Xem bản chi tiết kỹ thuật" ở cuối trang.
