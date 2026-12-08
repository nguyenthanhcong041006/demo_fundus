/* =========================================================================
   FUNDUS AI — nội dung bản tổng quan (ngôn ngữ phổ thông)
   Số liệu gốc: README.md, outputs/benchmark_all, outputs/clinical_report,
   outputs/myopia_analysis của dự án eyes/
   ========================================================================= */

window.PIPELINE_STEPS = [
  {
    key: "quality", title: "Nhận ảnh & kiểm tra chất lượng",
    desc: "Trước khi phân tích, hệ thống kiểm tra ảnh có đủ nét và đủ sáng không. Nếu ảnh quá mờ hoặc lóa, hệ thống sẽ yêu cầu chụp lại chứ không cố đoán.",
  },
  {
    key: "enhance", title: "Làm rõ ảnh",
    desc: "Hệ thống tách phần võng mạc khỏi viền đen của máy chụp, rồi tăng độ tương phản để các mạch máu nhỏ hiện rõ hơn.",
  },
  {
    key: "anat", title: "Tìm các cấu trúc của mắt",
    desc: "AI khoanh vùng gai thị (nơi dây thần kinh thị giác đi vào mắt), lõm gai ở giữa gai thị, toàn bộ mạng mạch máu, và xác định vị trí hoàng điểm, vùng nhìn rõ nhất của mắt.",
  },
  {
    key: "lesion", title: "Tìm tổn thương",
    desc: "AI tìm các tổn thương nhỏ do tiểu đường gây ra: chấm xuất huyết, vi phình mạch và các mảng xuất tiết. Ảnh mẫu ở bước này là một ảnh khác, vì ảnh đang dùng không có tổn thương.",
  },
  {
    key: "measure", title: "Đo đạc & đánh giá nguy cơ",
    desc: "Từ các vùng đã khoanh, hệ thống tính ra những con số bác sĩ thường dùng, ví dụ tỷ lệ lõm gai so với gai thị, rồi ước tính nguy cơ của từng bệnh.",
  },
  {
    key: "report", title: "Xuất báo cáo",
    desc: "Kết quả được tổng hợp thành ảnh đánh dấu và một báo cáo (PDF, bảng tính, hoặc dữ liệu để đưa vào hệ thống bệnh viện).",
  },
];

window.MODULES = [
  {
    id: "M1", icon: "◎", name: "Gai thị & lõm gai",
    what: "Khoanh vùng gai thị và lõm gai. Lõm gai to bất thường là dấu hiệu cảnh báo bệnh Glôcôm (thiên đầu thống).",
    learned: "1.200 ảnh REFUGE2",
    result: "Vùng gai thị AI khoanh trùng 95% với vùng bác sĩ khoanh.",
    images: { orig: "assets/img/m1_orig.png", gt: "assets/img/ov/m1_gt.png", pred: "assets/img/ov/m1_pred.png" },
    extra: "assets/img/res/m1_report.jpg", extraCap: "Mắt bình thường (trên) và mắt có lõm gai rộng (dưới)",
  },
  {
    id: "M2", icon: "≋", name: "Mạng mạch máu",
    what: "Vẽ lại toàn bộ mạch máu trên võng mạc để đo mật độ và độ dày của mạch.",
    learned: "40 ảnh DRIVE (có nhãn vẽ tay chi tiết từng mạch)",
    result: "Mạng mạch AI vẽ trùng khoảng 78% với nhãn vẽ tay.",
    images: { orig: "assets/img/m2_orig.png", gt: "assets/img/ov/m2_gt.png", pred: "assets/img/ov/m2_pred.png" },
    extra: "assets/img/res/m2_report.jpg", extraCap: "Mạng mạch máu do AI tách ra",
  },
  {
    id: "M3", icon: "⇄", name: "Động mạch & tĩnh mạch",
    what: "Phân biệt động mạch (đỏ) với tĩnh mạch (xanh). Động mạch hẹp lại so với tĩnh mạch có thể là dấu hiệu tăng huyết áp.",
    learned: "40 ảnh RITE",
    result: "Kết quả trùng khoảng 71–72% với nhãn của chuyên gia.",
    images: { orig: "assets/img/m3_orig.png", gt: "assets/img/ov/m3_gt.png", pred: "assets/img/ov/m3_pred.png" },
    extra: "assets/img/res/m3_report.jpg", extraCap: "Động mạch (đỏ) và tĩnh mạch (xanh)",
  },
  {
    id: "M4", icon: "✶", name: "Tổn thương do tiểu đường",
    what: "Tìm các tổn thương rất nhỏ: chấm xuất huyết, vi phình mạch, xuất tiết cứng (vàng) và đốm bông (trắng).",
    learned: "81 ảnh IDRiD độ phân giải cao",
    result: "Tìm tốt nhất với xuất tiết cứng (trùng 64%). Các chấm rất nhỏ vẫn còn khó.",
    images: { orig: "assets/img/m4_orig.png", gt: "assets/img/ov/m4_gt.png", pred: "assets/img/ov/m4_pred.png" },
    extra: "assets/img/res/m4_idrid59.jpg", extraCap: "Tổn thương do AI tìm thấy, so với nhãn của bác sĩ",
  },
  {
    id: "M5", icon: "▤", name: "Mức độ bệnh võng mạc tiểu đường",
    what: "Xếp ảnh vào 1 trong 5 mức, từ 0 (không có bệnh) đến 4 (nặng, có tăng sinh mạch).",
    learned: "3.662 ảnh APTOS",
    result: "Độ đồng thuận với nhãn của chuyên gia đạt 0.92 (thang 0–1).",
    images: null, side: "assets/img/res/m5_bench.jpg", sideCap: "Ví dụ: AI xếp ảnh này ở mức 0, chắc chắn 99%",
    extra: "assets/img/res/m5_report.jpg", extraCap: "Kết quả phân độ trên ảnh thử nghiệm",
  },
  {
    id: "M6", icon: "◫", name: "Sàng lọc 8 nhóm bệnh",
    what: "Chấm điểm cùng lúc 8 nhóm: bình thường, tiểu đường, Glôcôm, đục thủy tinh thể, thoái hóa hoàng điểm, tăng huyết áp, cận thị bệnh lý và các bệnh khác.",
    learned: "Ảnh của 3.500 bệnh nhân ODIR-5K",
    result: "Khả năng phân biệt bệnh và không bệnh đạt 0.88 (thang 0–1).",
    images: null, side: "assets/img/res/m6_bench0.jpg", sideCap: "Ví dụ: ca đục thủy tinh thể, AI chấm 98%",
    extra: "assets/img/res/m6_report.jpg", extraCap: "Phát hiện cận thị bệnh lý với xác suất 95%",
  },
  {
    id: "M7", icon: "↗", name: "Dự báo tiến triển cận thị",
    what: "Dùng các đặc điểm đo được trên ảnh (hình dạng gai thị, vùng teo quanh gai, mạch máu…) để ước tính độ cận sẽ tăng nhanh hay chậm mỗi năm.",
    learned: "120 hồ sơ mô phỏng (giai đoạn thử nghiệm)",
    result: "Mới là thử nghiệm kỹ thuật, chưa được kiểm chứng trên bệnh nhân thật.",
    images: null, side: "assets/img/res/m7_radar.jpg", sideCap: "Hồ sơ các đặc điểm của một mắt cận thị",
    extra: "assets/img/res/m7_report.jpg", extraCap: "Gai thị, vùng teo quanh gai (xanh lá) và mạch máu trên mắt cận thị",
  },
];

/* Độ chính xác — tất cả quy về thang 0–1 */
window.HEADLINE = [
  { label: "Khoanh gai thị", v: 0.948, tip: "Mức trùng khớp với vùng bác sĩ khoanh (Dice), 400 ảnh thử" },
  { label: "Khoanh lõm gai", v: 0.842, tip: "Mức trùng khớp với vùng bác sĩ khoanh (Dice), 400 ảnh thử" },
  { label: "Vẽ mạch máu", v: 0.782, tip: "Mức trùng khớp với nhãn vẽ tay (Dice)" },
  { label: "Nhận diện động mạch", v: 0.724, tip: "Mức trùng khớp (Dice)" },
  { label: "Nhận diện tĩnh mạch", v: 0.711, tip: "Mức trùng khớp (Dice)" },
  { label: "Tìm tổn thương nhỏ", v: 0.411, tip: "Trung bình 4 loại tổn thương trên 27 ảnh thử (Dice). Tổn thương càng nhỏ càng khó." },
  { label: "Phân mức tiểu đường võng mạc", v: 0.918, tip: "Mức đồng thuận với chuyên gia (Quadratic Kappa)" },
  { label: "Sàng lọc 8 nhóm bệnh", v: 0.884, tip: "Khả năng phân biệt bệnh và không bệnh (AUC)" },
  { label: "Dự báo cận thị*", v: 0.801, tip: "R² trên dữ liệu mô phỏng, chưa phải bệnh nhân thật" },
];

window.DR_PROBS = [0.98997, 0.00978, 0.00020, 0.00001, 0.00003];
window.DR_LABELS = ["0 · Không bệnh", "1 · Nhẹ", "2 · Trung bình", "3 · Nặng", "4 · Tăng sinh"];
window.ODIR_PROBS = { N: 0.0068, D: 0.1061, G: 0.0011, C: 0.9828, A: 0.0027, H: 0.0004, M: 0.0004, O: 0.0481 };
window.ODIR_NAMES = { N: "Bình thường", D: "Tiểu đường", G: "Glôcôm", C: "Đục thủy tinh thể", A: "Thoái hóa hoàng điểm", H: "Tăng huyết áp", M: "Cận thị bệnh lý", O: "Bệnh khác" };
