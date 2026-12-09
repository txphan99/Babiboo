/*
 * Dữ liệu thai kỳ theo tuần và lịch khám thai mốc quan trọng.
 * Kích thước, cân nặng là giá trị trung bình tham khảo (tuần 4–19: dài đầu–mông; từ tuần 20: dài đầu–gót).
 */
window.WEEKS = {
  4: { size: "hạt vừng", emoji: "🌱", len: 0.1, wt: 0, baby: "Phôi vừa làm tổ trong tử cung, nhau thai bắt đầu hình thành.", mom: "Có thể trễ kinh, căng ngực. Bắt đầu uống axit folic nếu chưa uống." },
  5: { size: "hạt đậu đen nhỏ", emoji: "🌱", len: 0.2, wt: 0, baby: "Ống thần kinh (sau này là não, tuỷ sống) và tim bắt đầu hình thành.", mom: "Có thể buồn nôn, mệt mỏi, đi tiểu nhiều. Tránh rượu bia, thuốc lá tuyệt đối." },
  6: { size: "hạt đậu lăng", emoji: "🫘", len: 0.5, wt: 0, baby: "Tim thai bắt đầu đập, có thể thấy trên siêu âm đầu dò.", mom: "Ốm nghén rõ hơn: chia nhỏ bữa ăn, ăn bánh quy nhạt buổi sáng, uống trà gừng loãng." },
  7: { size: "quả việt quất", emoji: "🫐", len: 1.3, wt: 1, baby: "Não phát triển nhanh, mầm tay chân xuất hiện.", mom: "Nên đi khám thai lần đầu để xác định thai trong tử cung và tim thai." },
  8: { size: "quả mâm xôi", emoji: "🍓", len: 1.6, wt: 1, baby: "Ngón tay, ngón chân bắt đầu tách ra; thai bắt đầu cử động nhẹ.", mom: "Ngực to và nhạy cảm hơn. Chọn áo ngực thoải mái." },
  9: { size: "quả nho", emoji: "🍇", len: 2.3, wt: 2, baby: "Các cơ quan chính đã hình thành; phôi chính thức gọi là thai.", mom: "Hay mệt và buồn ngủ — hãy nghỉ ngơi nhiều hơn." },
  10: { size: "quả quất", emoji: "🍊", len: 3.1, wt: 4, baby: "Móng tay, chân bắt đầu mọc; các khớp gối, khuỷu tay đã cử động được.", mom: "Có thể làm xét nghiệm NIPT từ tuần này." },
  11: { size: "quả sung", emoji: "🍐", len: 4.1, wt: 7, baby: "Thai có thể nấc cụt, mở nắm bàn tay.", mom: "Đến lịch siêu âm đo độ mờ da gáy (tuần 11–13)." },
  12: { size: "quả chanh", emoji: "🍋", len: 5.4, wt: 14, baby: "Phản xạ mút xuất hiện, thận bắt đầu tạo nước tiểu.", mom: "Ốm nghén thường giảm dần. Nguy cơ sảy thai giảm đáng kể sau tuần 12." },
  13: { size: "quả chanh vàng", emoji: "🍋", len: 7.4, wt: 23, baby: "Dây thanh âm hình thành, vân tay bắt đầu xuất hiện.", mom: "Kết thúc tam cá nguyệt thứ nhất. Có thể cảm thấy khoẻ hơn." },
  14: { size: "quả đào", emoji: "🍑", len: 8.7, wt: 43, baby: "Thai có thể nhăn mặt, nheo mắt; lông tơ mọc phủ cơ thể.", mom: "Bụng bắt đầu nhô lên. Tăng thêm khoảng 300 kcal/ngày từ quý 2." },
  15: { size: "quả táo", emoji: "🍎", len: 10.1, wt: 70, baby: "Xương cứng dần, thai cảm nhận được ánh sáng qua mí mắt.", mom: "Có thể làm Triple test nếu chưa sàng lọc trước đó (tuần 15–20)." },
  16: { size: "quả bơ", emoji: "🥑", len: 11.6, wt: 100, baby: "Cơ lưng, cổ khoẻ hơn; thai có thể ngẩng đầu.", mom: "Một số mẹ bắt đầu cảm thấy thai máy nhẹ như cánh bướm." },
  17: { size: "củ hành tây", emoji: "🧅", len: 13, wt: 140, baby: "Mỡ dưới da bắt đầu tích luỹ, dây rốn dày và chắc hơn.", mom: "Có thể bị nghẹt mũi, chảy máu chân răng — đánh răng nhẹ nhàng, khám răng nếu cần." },
  18: { size: "quả ớt chuông", emoji: "🫑", len: 14.2, wt: 190, baby: "Tai đã ở đúng vị trí, thai bắt đầu nghe được âm thanh.", mom: "Nằm nghiêng trái khi ngủ giúp máu lưu thông tốt hơn." },
  19: { size: "quả xoài", emoji: "🥭", len: 15.3, wt: 240, baby: "Lớp sáp (chất gây) bao phủ da để bảo vệ thai.", mom: "Có thể đau dây chằng hai bên bụng khi đổi tư thế đột ngột." },
  20: { size: "quả chuối", emoji: "🍌", len: 25.6, wt: 300, baby: "Đã đi được nửa chặng đường! Thai nuốt nước ối, tập tiêu hoá.", mom: "Siêu âm hình thái học (tuần 20–24) để tầm soát dị tật." },
  21: { size: "củ cà rốt", emoji: "🥕", len: 26.7, wt: 360, baby: "Thai máy rõ hơn, có chu kỳ thức ngủ.", mom: "Tiêm phòng uốn ván nếu chưa tiêm đủ (theo tư vấn)." },
  22: { size: "quả đu đủ nhỏ", emoji: "🥭", len: 27.8, wt: 430, baby: "Môi, lông mày rõ nét; nụ răng hình thành dưới nướu.", mom: "Có thể xuất hiện rạn da — dưỡng ẩm da bụng." },
  23: { size: "quả bưởi nhỏ", emoji: "🍈", len: 28.9, wt: 500, baby: "Phổi phát triển các mạch máu để chuẩn bị thở.", mom: "Có thể phù nhẹ chân, kê cao chân khi nghỉ." },
  24: { size: "bắp ngô", emoji: "🌽", len: 30, wt: 600, baby: "Da còn mỏng, đỏ; phổi bắt đầu tiết chất surfactant.", mom: "Đến lịch nghiệm pháp dung nạp đường (tuần 24–28)." },
  25: { size: "súp lơ", emoji: "🥦", len: 34.6, wt: 660, baby: "Thai phản ứng với giọng nói quen thuộc của mẹ.", mom: "Có thể bị ợ nóng — ăn chậm, không nằm ngay sau ăn." },
  26: { size: "quả bí ngòi", emoji: "🥒", len: 35.6, wt: 760, baby: "Mắt bắt đầu mở, chớp mắt được.", mom: "Theo dõi huyết áp, phù, đau đầu (dấu hiệu tiền sản giật)." },
  27: { size: "bắp cải", emoji: "🥬", len: 36.6, wt: 875, baby: "Não phát triển rất nhanh, thai có thể mơ.", mom: "Kết thúc quý 2. Có thể tiêm vắc xin ho gà (Tdap) từ tuần 27." },
  28: { size: "quả cà tím", emoji: "🍆", len: 37.6, wt: 1000, baby: "Thai mở mắt, có lông mi; khả năng sống tốt nếu sinh non có chăm sóc đặc biệt.", mom: "Bắt đầu đếm cử động thai mỗi ngày. Khám thai 2 tuần/lần." },
  29: { size: "quả bí đỏ nhỏ", emoji: "🎃", len: 38.6, wt: 1150, baby: "Cơ và phổi tiếp tục trưởng thành, xương hấp thu nhiều canxi.", mom: "Bổ sung đủ canxi (sữa, cá nhỏ, rau xanh)." },
  30: { size: "bắp cải lớn", emoji: "🥬", len: 39.9, wt: 1300, baby: "Tuỷ xương bắt đầu tạo hồng cầu.", mom: "Có thể mất ngủ, khó thở nhẹ — kê thêm gối khi nằm." },
  31: { size: "quả dừa", emoji: "🥥", len: 41.1, wt: 1500, baby: "Thai quay đầu, cử động mạnh, ngủ nhiều.", mom: "Có thể có cơn gò sinh lý (Braxton Hicks) — không đều, không đau." },
  32: { size: "quả dứa", emoji: "🍍", len: 42.4, wt: 1700, baby: "Móng tay mọc dài tới đầu ngón, da bớt nhăn.", mom: "Siêu âm quý 3 kiểm tra ngôi thai, nước ối, nhau thai." },
  33: { size: "quả su hào", emoji: "🥬", len: 43.7, wt: 1900, baby: "Hệ miễn dịch phát triển, nhận kháng thể từ mẹ.", mom: "Chuẩn bị đồ đi sinh, giấy tờ cần thiết." },
  34: { size: "quả dưa lưới", emoji: "🍈", len: 45, wt: 2150, baby: "Hệ thần kinh trung ương và phổi gần trưởng thành.", mom: "Đi lại nhẹ nhàng, tránh đứng lâu." },
  35: { size: "quả dưa lê", emoji: "🍈", len: 46.2, wt: 2380, baby: "Thận đã phát triển đầy đủ, gan xử lý được một số chất thải.", mom: "Xét nghiệm liên cầu khuẩn nhóm B (tuần 35–37)." },
  36: { size: "quả đu đủ lớn", emoji: "🥭", len: 47.4, wt: 2620, baby: "Thai tụt xuống khung chậu (lọt) để chuẩn bị chào đời.", mom: "Khám thai mỗi tuần. Nhận biết dấu hiệu chuyển dạ: ra nhớt hồng, gò đều, vỡ ối." },
  37: { size: "quả bí xanh lớn", emoji: "🥒", len: 48.6, wt: 2860, baby: "Thai đủ tháng sớm — các cơ quan đã sẵn sàng.", mom: "Có thể đo monitor tim thai (NST) khi khám." },
  38: { size: "quả bí ngô", emoji: "🎃", len: 49.8, wt: 3080, baby: "Lông tơ rụng dần, thai tích mỡ để giữ ấm sau sinh.", mom: "Nghỉ ngơi, giữ điện thoại bên mình, túi đồ sẵn sàng." },
  39: { size: "quả dưa hấu nhỏ", emoji: "🍉", len: 50.7, wt: 3290, baby: "Thai đủ tháng hoàn toàn, não vẫn tiếp tục phát triển.", mom: "Đến viện ngay khi vỡ ối, ra máu, gò đều 5 phút/lần hoặc thai máy giảm." },
  40: { size: "quả dưa hấu", emoji: "🍉", len: 51.2, wt: 3460, baby: "Ngày dự sinh! Chỉ khoảng 5% em bé chào đời đúng ngày này.", mom: "Nếu chưa chuyển dạ, khám theo hẹn; bác sĩ có thể cân nhắc khởi phát từ 41 tuần." },
};

/* Mốc khám thai quan trọng (tuần bắt đầu – tuần kết thúc). Dựa theo thực hành phổ biến tại các bệnh viện sản ở Việt Nam. */
window.MILESTONES = [
  { id: "m1", from: 6, to: 8, title: "Khám thai lần đầu", tag: "Siêu âm + xét nghiệm", items: ["Siêu âm xác định thai trong tử cung, tim thai, số lượng thai", "Tính tuổi thai và ngày dự sinh", "Xét nghiệm máu: công thức máu, nhóm máu, đường huyết, viêm gan B, HIV, giang mai, Rubella", "Tổng phân tích nước tiểu", "Tư vấn bổ sung axit folic, sắt"] },
  { id: "m2", from: 11, to: 13.86, title: "Đo độ mờ da gáy + sàng lọc trước sinh", tag: "Quan trọng", important: true, items: ["Siêu âm đo độ mờ da gáy (chỉ làm được từ 11 tuần đến 13 tuần 6 ngày)", "Double test hoặc NIPT (NIPT làm được từ tuần 10) để sàng lọc hội chứng Down, Edwards, Patau"] },
  { id: "m3", from: 15, to: 20, title: "Khám định kỳ quý 2", tag: "Xét nghiệm", items: ["Triple test nếu chưa làm sàng lọc quý 1", "Đo huyết áp, cân nặng, nước tiểu", "Siêu âm theo dõi phát triển thai"] },
  { id: "m4", from: 20, to: 24, title: "Siêu âm hình thái học", tag: "Quan trọng", important: true, items: ["Siêu âm 4D/2D chi tiết tầm soát dị tật tim, não, cột sống, chi, môi...", "Đo chiều dài cổ tử cung (đánh giá nguy cơ sinh non)", "Tiêm phòng uốn ván mũi 1 nếu chưa tiêm đủ (theo tư vấn của bác sĩ)"] },
  { id: "m5", from: 24, to: 28, title: "Tầm soát tiểu đường thai kỳ", tag: "Quan trọng", important: true, items: ["Nghiệm pháp dung nạp glucose 75 g (OGTT): nhịn ăn 8 giờ trước, lấy máu 3 lần", "Tiêm uốn ván mũi 2 (cách mũi 1 ít nhất 1 tháng) nếu cần", "Xét nghiệm công thức máu kiểm tra thiếu máu"] },
  { id: "m6", from: 27, to: 36, title: "Tiêm vắc xin ho gà (Tdap)", tag: "Tiêm chủng", items: ["Tiêm 1 mũi Tdap mỗi lần mang thai để truyền kháng thể cho bé", "Vắc xin cúm có thể tiêm ở bất kỳ thời điểm nào trong thai kỳ", "Mẹ nhóm máu Rh âm: tiêm anti-D theo chỉ định (khoảng tuần 28)"] },
  { id: "m7", from: 28, to: 32, title: "Siêu âm tăng trưởng quý 3", tag: "Siêu âm", items: ["Đánh giá cân nặng ước tính, nước ối, vị trí bánh nhau", "Siêu âm Doppler mạch máu nếu cần", "Theo dõi huyết áp, protein niệu (tiền sản giật)"] },
  { id: "m8", from: 32, to: 34, title: "Khám thai tháng thứ 8", tag: "Siêu âm", items: ["Xác định ngôi thai", "Theo dõi tăng trưởng, nước ối, dây rốn", "Tư vấn kế hoạch sinh (sinh thường hay sinh mổ)"] },
  { id: "m9", from: 35, to: 37, title: "Xét nghiệm liên cầu khuẩn nhóm B", tag: "Xét nghiệm", items: ["Lấy dịch âm đạo – trực tràng xét nghiệm GBS", "Nếu dương tính sẽ dùng kháng sinh khi chuyển dạ để bảo vệ bé"] },
  { id: "m10", from: 36, to: 40, title: "Khám hàng tuần + monitor tim thai", tag: "Hàng tuần", items: ["Khám mỗi tuần: huyết áp, tim thai, cơn gò, độ mở cổ tử cung", "Đo monitor tim thai (NST/CTG) từ tuần 37–38", "Chuẩn bị giấy tờ, túi đồ đi sinh"] },
  { id: "m11", from: 40, to: 41, title: "Đến ngày dự sinh", tag: "Theo dõi sát", important: true, items: ["Nếu chưa chuyển dạ, khám theo hẹn để kiểm tra nước ối, tim thai", "Bác sĩ có thể cân nhắc khởi phát chuyển dạ từ 41 tuần"] },
];

/* Khuyến nghị tăng cân theo BMI trước mang thai (IOM 2009). rate = kg/tuần trong quý 2 và quý 3. */
window.WEIGHT_GAIN = [
  { max: 18.5, label: "Thiếu cân", min: 12.5, maxGain: 18, rate: [0.44, 0.58] },
  { max: 25, label: "Bình thường", min: 11.5, maxGain: 16, rate: [0.35, 0.5] },
  { max: 30, label: "Thừa cân", min: 7, maxGain: 11.5, rate: [0.23, 0.33] },
  { max: 999, label: "Béo phì", min: 5, maxGain: 9, rate: [0.17, 0.27] },
];
