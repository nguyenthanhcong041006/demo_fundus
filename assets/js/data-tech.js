/* =========================================================================
   FUNDUS AI — dữ liệu dự án (trích từ README.md, src/training/*.py,
   outputs/benchmark_all, outputs/clinical_report, outputs/myopia_analysis)
   ========================================================================= */

window.PIPELINE_STEPS = [
  {
    n: 1, key: "load", title: "Nạp & kiểm tra ảnh", en: "Image Ingestion",
    code: "src/preprocessing/loader.py",
    desc: "Đọc ảnh JPG/PNG/TIF/BMP, kiểm tra tính toàn vẹn, bảo đảm ảnh 3 kênh RGB và đủ kích thước tối thiểu để phân tích.",
    bullets: ["Định dạng: JPG · PNG · TIF · BMP", "Bắt buộc 3 kênh RGB", "Chuẩn hóa về 512×512 (letterbox giữ tỷ lệ)"],
  },
  {
    n: 2, key: "quality", title: "Đánh giá chất lượng", en: "Quality & Gradability",
    code: "src/preprocessing/quality_assessment.py",
    desc: "Đo độ nét bằng phương sai Laplacian, độ sáng trung bình, độ tương phản RMS và tỷ lệ phủ FOV. Ảnh không đạt sẽ bị gắn cờ, hệ thống không đưa ra kết luận giả.",
    bullets: ["Blur < 40 (½ ngưỡng 80) → ungradable", "Blur < 80 → cảnh báo mờ vừa", "Thiếu/thừa sáng, FOV quá nhỏ → ungradable"],
  },
  {
    n: 3, key: "fov", title: "Tách khẩu độ võng mạc", en: "Retinal FOV",
    code: "src/preprocessing/fov_detection.py",
    desc: "Otsu threshold + phép đóng hình thái (morphologyEx CLOSE) + giữ đường bao lồi lớn nhất để tách lòng mắt khỏi viền đen của camera.",
    bullets: ["Otsu thresholding", "MORPH_CLOSE lấp lỗ", "findContours → contour lớn nhất"],
  },
  {
    n: 4, key: "clahe", title: "Kênh Green + CLAHE", en: "Contrast Enhancement",
    code: "src/preprocessing/enhancement.py",
    desc: "Hemoglobin hấp thụ mạnh ánh sáng xanh lá nên kênh G có tương phản mạch máu cao nhất. CLAHE (clipLimit=2.0, tile 8×8) làm nổi vi mạch mà không khuếch đại nhiễu.",
    bullets: ["Trích kênh Green", "CLAHE clipLimit 2.0, grid 8×8", "M4: Ben Graham 4·I − 4·Gσ(I) + 128"],
  },
  {
    n: 5, key: "anat", title: "Phân đoạn giải phẫu", en: "Anatomical Segmentation",
    code: "src/anatomical/*.py",
    desc: "U-Net 2 kênh cho Đĩa thị/Lõm gai (M1), U-Net nhị phân cho mạch máu (M2), U-Net 3 lớp cho động/tĩnh mạch (M3), định vị hoàng điểm theo giải phẫu.",
    bullets: ["Giữ 1 thành phần liên thông lớn nhất trong FOV co", "Ràng buộc Cup ⊆ Disc (bitwise_and)", "Fovea: cách tâm đĩa 2.0–2.5 DD, điểm tối nhất kênh G"],
  },
  {
    n: 6, key: "lesion", title: "Phân đoạn vi tổn thương", en: "Lesion Segmentation",
    code: "src/lesions/*.py · src/training/train_patch_lesions.py",
    desc: "Attention U-Net 4 kênh (MA, HE, EX, SE) chạy theo patch 512 trên ảnh 2048px, ghép bằng cửa sổ Gauss. Loại tổn thương giả nằm đè lên mạch máu, đĩa thị hoặc rìa FOV.",
    bullets: ["MA p≥0.65 · HE p≥0.70 · EX p≥0.50 · SE p≥0.50", "ValidRetina = ErodedFOV ∩ ¬(Vessel ∪ OD)", "Ảnh mẫu DRIVE không có tổn thương → minh họa bằng IDRiD_55"],
  },
  {
    n: 7, key: "measure", title: "Trích xuất chỉ số", en: "Quantitative Biomarkers",
    code: "src/measurements/*.py",
    desc: "vCDR, hCDR, tỷ lệ diện tích Cup/Disc, kích thước đĩa (mm), mật độ & chiều dài mạch máu, độ rộng mạch trung bình, phân bố tổn thương theo vùng quanh hoàng điểm.",
    bullets: ["vCDR = H_cup / H_disc", "Mật độ mạch = pixel mạch / pixel FOV", "Quy đổi ~0.0281 mm/px"],
  },
  {
    n: 8, key: "screen", title: "Sàng lọc & phân cấp", en: "Disease Screening",
    code: "src/classification/*.py",
    desc: "DR theo thang ICDR 0–4 (EfficientNet-B0), nguy cơ Glaucoma theo vCDR, tăng huyết áp theo tỷ lệ A/V, AMD, 8 bệnh ODIR (DenseNet-121) và tiên lượng cận thị (GPR).",
    bullets: ["vCDR < 0.5 thấp · 0.5–0.65 nghi ngờ · ≥ 0.65 cao", "A/V < 0.67 → cảnh báo co hẹp tiểu động mạch", "M7: Δ-SE (D/năm) + khoảng tin cậy 95%"],
  },
  {
    n: 9, key: "viz", title: "Trực quan hóa đa tầng", en: "Multi-layer Visualization",
    code: "src/visualization/report_visualizer.py",
    desc: "Bảng 6 khung hình (report_panel.png), ảnh phủ tổng hợp annotated.png và các mask nhị phân riêng trong masks/*.png.",
    bullets: ["Đĩa thị · Lõm gai · Mạch máu · Fovea", "Vector nối gai thị – hoàng điểm", "Mỗi tổn thương một màu"],
  },
  {
    n: 10, key: "report", title: "Xuất báo cáo", en: "Clinical Report",
    code: "main.py · scripts/generate_clinical_report.py",
    desc: "report.json (sẵn sàng tích hợp HIS/PACS), measurements.csv, batch_summary.csv; chế độ 1-click xuất CLINICAL_REPORT PDF/HTML/MD và Excel tiên lượng cận thị.",
    bullets: ["report.json · measurements.csv", "CLINICAL_REPORT.pdf (Edge/Chrome headless)", "myopia_progression_forecast.xlsx"],
  },
];

window.MODULES = [
  {
    id: "M1", name: "Đĩa thị & Lõm gai", en: "Optic Disc & Cup",
    dataset: "REFUGE2 (MICCAI) — 1.200 ảnh: train 400 · val 400 · test 400",
    arch: "U-Net (3 → 2 kênh sigmoid)", archKey: "unet2",
    loss: "MultiChannelDiceBCELoss (Dice 0.5 + BCE 0.5)",
    hp: { "Ảnh vào": "512×512", "Optimizer": "AdamW lr 3e-4, wd 1e-4", "Scheduler": "CosineAnnealing", "Epoch": "25 (patience 6)", "Batch": "4", "Norm": "BatchNorm / GroupNorm" },
    metrics: [["OD Dice (test 400)", "0.948"], ["Cup Dice (test 400)", "0.842"], ["vCDR MAE", "0.043"], ["Mẫu T0001", "OD 0.912 · Cup 0.915"]],
    post: "Giữ thành phần liên thông lớn nhất trong FOV co (xóa vệt lóa hình lưỡi liềm), ép Cup ⊆ Disc.",
    images: { orig: "assets/img/m1_orig.png", gt: "assets/img/ov/m1_gt.png", pred: "assets/img/ov/m1_pred.png" },
    extra: "assets/img/res/m1_report.jpg", extraCap: "Báo cáo lâm sàng: T0001 (bình thường, vCDR 0.54) vs T0010 (bệnh lý, vCDR 0.71, PPA 2.169 mm²)",
    ckpt: "checkpoints/optic_disc_cup/best_od_oc_model.pth",
  },
  {
    id: "M2", name: "Mạng lưới mạch máu", en: "Vessel Segmentation",
    dataset: "DRIVE — 40 ảnh: train 20 · test 20",
    arch: "U-Net (3 → 1 kênh sigmoid)", archKey: "unet1",
    loss: "DiceBCELoss (Dice 0.5 + BCE 0.5)",
    hp: { "Ảnh vào": "512×512", "Optimizer": "AdamW lr 3e-4, wd 1e-4", "Scheduler": "CosineAnnealing", "Epoch": "15–30 (patience 6)", "Batch": "2", "Hậu xử lý": "remove_small_objects(30)" },
    metrics: [["Dice (test)", "0.782"], ["IoU (test)", "0.642"], ["Mẫu 01_test", "Dice 0.755"], ["Sens / Spec", "0.862 / 0.961"]],
    post: "Lọc các hạt nhiễu rời rạc < 30 px; tính mật độ, chiều dài, độ rộng trung bình, điểm phân nhánh.",
    images: { orig: "assets/img/m2_orig.png", gt: "assets/img/ov/m2_gt.png", pred: "assets/img/ov/m2_pred.png" },
    extra: "assets/img/res/m2_report.jpg", extraCap: "DRIVE 01_test — mật độ mạch 16.46%, độ rộng trung bình 3.49 px",
    ckpt: "checkpoints/vessels/best_vessel_model.pth",
  },
  {
    id: "M3", name: "Động mạch / Tĩnh mạch", en: "Artery / Vein",
    dataset: "RITE — 40 ảnh: train 20 · test 20",
    arch: "U-Net (3 → 3 lớp softmax: nền · ĐM · TM)", archKey: "unet3",
    loss: "MultiClassDiceCrossEntropyLoss",
    hp: { "Ảnh vào": "512×512", "Optimizer": "AdamW lr 3e-4, wd 1e-4", "Scheduler": "CosineAnnealing", "Epoch": "15–20 (patience 6)", "Batch": "2", "Đo": "Tỷ lệ A/V Zone B [2–3]·R_OD" },
    metrics: [["Artery Dice (test)", "0.724"], ["Vein Dice (test)", "0.711"], ["Mẫu 01_test", "A 0.557 · V 0.619"], ["Vessel Dice", "0.745"]],
    post: "Tỷ lệ diện tích ĐM/TM là chỉ số thay thế; ngưỡng AVR lâm sàng áp dụng cho khẩu kính CRAE/CRVE.",
    images: { orig: "assets/img/m3_orig.png", gt: "assets/img/ov/m3_gt.png", pred: "assets/img/ov/m3_pred.png" },
    extra: "assets/img/res/m3_report.jpg", extraCap: "RITE 16_test — A/V area ratio 0.92, mật độ thân mạch 10.41%",
    ckpt: "checkpoints/artery_vein/best_av_model.pth",
  },
  {
    id: "M4", name: "Vi tổn thương ĐTĐ", en: "DR Lesions (MA·HE·EX·SE)",
    dataset: "IDRiD — 81 ảnh: train 54 · test 27 (2048px)",
    arch: "Attention U-Net (3 → 4 kênh) · patch 512 trên ảnh 2048", archKey: "att",
    loss: "MultiChannelFocalDiceLoss (focal 0.25 + dice 0.75, pos_weight 4, γ 2, α 0.8) | Focal-Tversky (α .7, β .3, γ 1.33)",
    hp: { "Ảnh gốc": "2048 letterbox · Ben Graham", "Patch": "512, 8 patch/ảnh, 70% quanh tổn thương", "Optimizer": "AdamW lr 2e-4", "Epoch": "35 (patience 12)", "Suy luận": "Sliding window + Gaussian blending", "Ngưỡng": "0.60 / 0.65 / 0.55 / 0.55" },
    metrics: [["Mean Dice (27 ảnh)", "0.411"], ["EX Dice", "0.644"], ["MA Dice", "0.392"], ["HE / SE Dice", "0.354 / 0.255"]],
    post: "Mặt nạ loại trừ giải phẫu xóa tổn thương giả trên mạch máu, đĩa thị, rìa FOV.",
    images: { orig: "assets/img/m4_orig.png", gt: "assets/img/ov/m4_gt.png", pred: "assets/img/ov/m4_pred.png" },
    extra: "assets/img/res/m4_idrid59.jpg", extraCap: "IDRiD_59 — mean Dice 0.579 (MA 0.48 · HE 0.38 · EX 0.74 · SE 0.72)",
    ckpt: "checkpoints/lesions/best_patch_lesion_model.pth",
  },
  {
    id: "M5", name: "Phân độ DR (ICDR)", en: "DR Severity Grading",
    dataset: "APTOS 2019 — 3.662 ảnh train",
    arch: "EfficientNet-B0 (ImageNet) → Dropout 0.3 → Linear(5)", archKey: "effnet",
    loss: "CategoricalFocalLoss (γ 2.0, label smoothing 0.1)",
    hp: { "Ảnh vào": "512×512", "Optimizer": "AdamW lr 3e-4, wd 1e-4", "Scheduler": "CosineAnnealing", "Epoch": "15–20 (patience 6)", "Batch": "12", "Đầu ra": "Softmax 5 lớp (0–4)" },
    metrics: [["Best QWK (val)", "0.9176"], ["Thang đo", "ICDR 0–4"], ["Mẫu benchmark", "Cấp 0 · p = 0.990"], ["Loss", "Focal + LS"]],
    post: "QWK (Quadratic Weighted Kappa) phạt nặng sai lệch xa giữa các cấp độ — phù hợp với nhãn có thứ tự.",
    images: null,
    extra: "assets/img/res/m5_report.jpg", extraCap: "Phân độ DR trên APTOS — xác suất softmax 5 cấp",
    ckpt: "checkpoints/classification/best_dr_classifier.pth",
  },
  {
    id: "M6", name: "Đa bệnh lý (8 lớp)", en: "ODIR-5K Multi-label",
    dataset: "ODIR-5K — 3.500 bệnh nhân (tách theo patient_id: 2.975 / 525)",
    arch: "DenseNet-121 (ImageNet) → Dropout 0.3 → Linear(8), sigmoid độc lập", archKey: "densenet",
    loss: "BCEWithLogitsLoss",
    hp: { "Ảnh vào": "512×512", "Optimizer": "AdamW lr 3e-4, wd 1e-4", "Scheduler": "CosineAnnealing", "Epoch": "15–30 (patience 6)", "Batch": "8", "Nhãn": "N D G C A H M O" },
    metrics: [["Best Macro F1 (val)", "0.5897"], ["Multilabel AUC", "0.884"], ["Myopia F1", "0.852"], ["1283_left · M", "95.21%"]],
    post: "Đa nhãn: một ảnh có thể đồng thời mang nhiều bệnh — mỗi bệnh một xác suất sigmoid riêng.",
    images: null,
    extra: "assets/img/res/m6_report.jpg", extraCap: "1283_left — xác suất Cận thị thoái hóa (M) 95.21%",
    ckpt: "checkpoints/classification/best_odir_classifier.pth",
  },
  {
    id: "M7", name: "Biomarker & tiên lượng cận thị", en: "Myopia Progression (GPR)",
    dataset: "Đặc trưng từ M1–M3 + PPA + FTD; GPR huấn luyện trên 120 mẫu mô phỏng",
    arch: "14 biomarkers → StandardScaler → Gaussian Process (C·Matern ν=2.5 + White)", archKey: "gpr",
    loss: "Log-marginal likelihood (n_restarts 5, normalize_y)",
    hp: { "Đặc trưng": "14 (Disc, PPA, AVR, mạch, FTD)", "Kernel": "Constant × Matern(2.5) + WhiteKernel", "So sánh": "SVR · HistGBM · Stacking", "Đầu ra": "Δ-SE (D/năm) + CI 95%", "Phân tầng": "<0.25 chậm · 0.25–1 TB · >1 nhanh", "Lưới": "ETDRS 1 / 3 / 6 mm" },
    metrics: [["MAE", "0.121 D"], ["R²", "0.801"], ["Phân tầng đúng", "87.5%"], ["1283_left", "0.58 D/năm [0.23, 0.94]"]],
    post: "Dữ liệu huấn luyện là mô phỏng — minh họa kỹ thuật, chưa phải hiệu năng lâm sàng.",
    images: null,
    extra: "assets/img/res/m7_report.jpg", extraCap: "1283_left — ETDRS, PPA 4.612 mm² (xanh lá), A/V Zone B 0.83, FTD 0.19%",
    ckpt: "outputs/myopia_analysis/models/best_myopia_regressor.joblib",
  },
];

/* Biểu đồ "chỉ số chính" — mỗi module một chỉ số đầu bảng (thang 0–1) */
window.HEADLINE = [
  { m: "M1", label: "OD Dice", v: 0.948, src: "REFUGE2 test 400 ảnh" },
  { m: "M1", label: "Cup Dice", v: 0.842, src: "REFUGE2 test 400 ảnh" },
  { m: "M2", label: "Vessel Dice", v: 0.782, src: "DRIVE test" },
  { m: "M3", label: "Artery Dice", v: 0.724, src: "RITE test" },
  { m: "M3", label: "Vein Dice", v: 0.711, src: "RITE test" },
  { m: "M4", label: "Lesion mean Dice", v: 0.411, src: "IDRiD test 27 ảnh" },
  { m: "M5", label: "QWK", v: 0.9176, src: "APTOS val (best)" },
  { m: "M6", label: "Macro F1", v: 0.5897, src: "ODIR-5K val (best)" },
  { m: "M6", label: "Multilabel AUC", v: 0.884, src: "ODIR-5K test" },
  { m: "M7", label: "R² (GPR)", v: 0.8007, src: "120 mẫu mô phỏng" },
];

window.REGRESSORS = [
  { name: "Gaussian Process (GPR)", mae: 0.1205, rmse: 0.1482, r2: 0.8007, acc: 87.5, best: true },
  { name: "Stacking Ensemble", mae: 0.1687, rmse: 0.2442, r2: 0.5328, acc: 77.5 },
  { name: "Gradient Boosting (HistGBM)", mae: 0.1714, rmse: 0.2593, r2: 0.482, acc: 76.67 },
  { name: "SVR (RBF)", mae: 0.1804, rmse: 0.254, r2: 0.4745, acc: 76.67 },
];

window.BIOMARKERS = [
  ["Disc_Diameter_Mean_mm", "Đường kính đĩa TB"], ["Disc_Major_Axis_mm", "Trục lớn đĩa"], ["Disc_Minor_Axis_mm", "Trục nhỏ đĩa"],
  ["Disc_Ovality_Index", "Chỉ số dẹt (min/max)"], ["Disc_Torsion_Angle_deg", "Góc xoắn đĩa"], ["PPA_Area_mm2", "Diện tích liềm teo PPA"],
  ["PPA_Mean_Width_mm", "Bề rộng PPA TB"], ["PPA_Max_Width_mm", "Bề rộng PPA max"], ["PPA_to_Disc_Ratio", "Tỷ lệ PPA / Đĩa"],
  ["AV_Ratio_Zone_B", "Tỷ lệ A/V Zone B"], ["Vessel_Density_Percent", "Mật độ mạch (%)"], ["Vessel_Tortuosity_Index", "Độ xoắn mạch"],
  ["FTD_Density_Percent", "Mật độ lát đá FTD"], ["FTD_Severity_Grade", "Cấp độ FTD 0–4"],
];

/* Kết quả thật của benchmark (outputs/benchmark_all/*.csv) */
window.DR_PROBS = [0.98997, 0.00978, 0.00020, 0.00001, 0.00003]; // sample 0, target 0
window.ODIR_PROBS = { N: 0.0068, D: 0.1061, G: 0.0011, C: 0.9828, A: 0.0027, H: 0.0004, M: 0.0004, O: 0.0481 }; // sample 0, GT = Cataract
window.ODIR_NAMES = { N: "Bình thường", D: "Đái tháo đường", G: "Glôcôm", C: "Đục thủy tinh thể", A: "AMD", H: "Tăng huyết áp", M: "Cận thị", O: "Khác" };
