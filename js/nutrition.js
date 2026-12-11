/*
 * Dinh dưỡng theo giai đoạn thai kỳ: nhu cầu, thực đơn mẫu 7 ngày, vi chất cần bổ sung.
 * Tổng hợp từ khuyến cáo WHO (2016, chăm sóc trước sinh), Viện Dinh dưỡng Quốc gia, Bộ Y tế, ACOG, NHS.
 * Chỉ để tham khảo — liều cụ thể theo chỉ định của bác sĩ.
 */
window.NUTRI = {
  stages: [
    {
      id: "t1", label: "3 tháng đầu", weeks: "Tuần 1–13", from: 0, to: 14,
      kcal: "Chưa cần ăn thêm — khoảng 1.800–2.000 kcal/ngày như trước khi mang thai.",
      protein: "~60 g đạm/ngày", water: "2 lít nước/ngày",
      focus: ["Axit folic phòng dị tật ống thần kinh", "I-ốt cho não bé", "Ăn được là tốt — ưu tiên giảm nghén, đủ nước"],
      tips: [
        "Chia 5–6 bữa nhỏ, đừng để bụng đói; để sẵn bánh quy nhạt đầu giường ăn trước khi ngồi dậy.",
        "Ăn đồ nguội, ít mùi nếu sợ mùi thức ăn nóng; uống nước giữa các bữa thay vì trong bữa.",
        "Gừng (trà gừng loãng, kẹo gừng) giúp đỡ buồn nôn.",
      ],
    },
    {
      id: "t2", label: "3 tháng giữa", weeks: "Tuần 14–27", from: 14, to: 28,
      kcal: "Ăn thêm khoảng 250–350 kcal/ngày (≈ 1 bát cơm + 1 quả trứng, hoặc 1 ly sữa + 1 quả chuối).",
      protein: "~70 g đạm/ngày", water: "2–2,5 lít nước/ngày",
      focus: ["Sắt phòng thiếu máu", "Canxi cho xương bé", "Đạm và DHA cho não, cơ"],
      tips: [
        "Mỗi bữa chính có đủ: tinh bột + đạm (thịt, cá, trứng, đậu) + rau xanh đậm + trái cây.",
        "Ăn cá ít thuỷ ngân 2–3 bữa/tuần (cá hồi, cá basa, cá rô phi, cá trích, cá nục).",
        "Uống viên sắt cách sữa, trà, cà phê, viên canxi ít nhất 2 giờ.",
      ],
    },
    {
      id: "t3", label: "3 tháng cuối", weeks: "Tuần 28–40", from: 28, to: 43,
      kcal: "Ăn thêm khoảng 450 kcal/ngày; chia nhiều bữa nhỏ vì dạ dày bị chèn ép.",
      protein: "~80 g đạm/ngày", water: "2,5 lít nước/ngày",
      focus: ["Canxi, vitamin D cho xương", "DHA cho não bé tăng tốc", "Giảm muối, theo dõi tăng cân và huyết áp"],
      tips: [
        "Bữa tối ăn sớm và nhẹ, tránh nằm ngay sau ăn để đỡ ợ nóng.",
        "Hạn chế đồ mặn (dưa muối, mắm, mì gói) để giảm phù, tốt cho huyết áp.",
        "Ăn nhiều rau, khoai lang, trái cây, uống đủ nước để phòng táo bón.",
      ],
    },
  ],

  // Thực đơn mẫu: mỗi ngày 6 bữa [sáng, phụ sáng, trưa, phụ chiều, tối, phụ tối]
  meals: [["sang", "Bữa sáng", "6:30–7:30"], ["phu1", "Bữa phụ", "9:30"], ["trua", "Bữa trưa", "11:30–12:30"], ["phu2", "Bữa phụ", "15:00"], ["toi", "Bữa tối", "18:00–19:00"], ["phu3", "Trước khi ngủ", "21:00"]],
  menus: {
    t1: [
      { sang: "Cháo yến mạch thịt bằm + 1 quả chuối", phu1: "Bánh quy nhạt + trà gừng loãng", trua: "Cơm + cá hồi áp chảo + canh cải bó xôi + 1 quả cam", phu2: "Sữa chua + vài lát lê", toi: "Cơm + đậu phụ sốt cà chua + rau muống luộc", phu3: "1 ly sữa ấm" },
      { sang: "Phở gà ít mỡ (nước dùng nấu kỹ)", phu1: "Bánh mì lát + bơ đậu phộng", trua: "Cơm + bò xào bông cải xanh + canh bí đỏ", phu2: "1 quả ổi + 5–7 hạt điều", toi: "Cơm + cá basa kho nhạt + canh rau dền", phu3: "1 ly sữa đậu nành" },
      { sang: "Bánh mì trứng ốp la chín kỹ + 1 ly sữa", phu1: "Khoai lang luộc", trua: "Cơm + gà luộc + canh bầu nấu tôm + vài miếng dưa hấu", phu2: "Sữa chua + 2–3 quả óc chó", toi: "Cơm + trứng hấp thịt + canh mồng tơi mướp", phu3: "1 quả chuối" },
      { sang: "Xôi đậu xanh + sữa đậu nành", phu1: "1 quả táo", trua: "Cơm + cá diêu hồng hấp gừng + canh cải ngọt + quýt", phu2: "Bánh quy + 1 ly sữa", toi: "Cơm + thịt heo luộc + đậu cô ve xào + canh chua cá ít me", phu3: "Sữa chua" },
      { sang: "Miến gà", phu1: "Bánh flan (hấp chín)", trua: "Cơm + tôm rim + canh bí xanh + thanh long", phu2: "Ngô luộc", toi: "Cơm + đậu phụ nhồi thịt + cải luộc", phu3: "1 ly sữa ấm" },
      { sang: "Cháo gà hạt sen", phu1: "Bánh mì nguyên cám + phô mai tiệt trùng", trua: "Cơm + bò kho cà rốt ít muối + rau luộc + chuối", phu2: "Sữa chua + dâu tây", toi: "Cơm + chả cá thác lác hấp + canh súp lơ", phu3: "Vài hạt hạnh nhân" },
      { sang: "Hủ tiếu thịt (không gan, nước dùng nóng)", phu1: "1 quả cam", trua: "Cơm + gà kho gừng + canh rau dền + đu đủ chín", phu2: "Bánh quy nhạt + trà gừng loãng", toi: "Cơm + cá rô phi chiên ít dầu + canh cà chua trứng", phu3: "1 ly sữa" },
    ],
    t2: [
      { sang: "Bún bò ít cay (thịt chín kỹ) + 1 ly nước cam", phu1: "Sữa chua + hạt chia", trua: "Cơm gạo lứt + bò xào cần tây + canh cua rau đay + chuối", phu2: "Bánh mì nguyên cám + 1 quả trứng luộc", toi: "Cơm + cá hồi nướng + bông cải luộc + canh bí đỏ", phu3: "1 ly sữa" },
      { sang: "Bánh cuốn chả (chả chín) + sữa đậu nành", phu1: "1 quả ổi", trua: "Cơm + thịt heo rim + đậu phụ luộc + canh mồng tơi nấu tôm", phu2: "Khoai lang luộc + sữa chua", toi: "Cơm + cá basa sốt cà chua + rau muống xào tỏi", phu3: "Vài hạt hạnh nhân + sữa ấm" },
      { sang: "Cháo cá hồi bí đỏ", phu1: "Sinh tố bơ chuối (sữa tiệt trùng)", trua: "Cơm + gà xào nấm + canh cải bó xôi + cam", phu2: "Ngô luộc", toi: "Cơm + tôm hấp + đậu cô ve xào + canh chua cá", phu3: "Sữa chua" },
      { sang: "Phở bò chín", phu1: "1 quả táo + 5 hạt điều", trua: "Cơm + cá thu Nhật kho cà chua + canh bí xanh + dưa hấu", phu2: "Bánh flan", toi: "Cơm + thịt bò hầm khoai tây cà rốt + rau cải luộc", phu3: "1 ly sữa" },
      { sang: "Bánh mì trứng chín + dưa leo, cà chua rửa kỹ", phu1: "Sữa chua + chuối", trua: "Cơm + đậu phụ sốt thịt + canh cua mồng tơi + thanh long", phu2: "Bánh mì nguyên cám + bơ đậu phộng", toi: "Cơm + cá trích chiên + canh rau dền + súp lơ luộc", phu3: "Sữa đậu nành" },
      { sang: "Xôi gà + 1 ly sữa", phu1: "1 quả cam", trua: "Cơm + sườn rim + canh bầu tôm + đu đủ chín", phu2: "Khoai môn hấp", toi: "Cơm + mực xào cần tỏi (chín kỹ) + canh cải ngọt", phu3: "Sữa chua" },
      { sang: "Bún cá rô đồng", phu1: "Sinh tố dâu (sữa tiệt trùng)", trua: "Cơm + gà luộc + nộm rau củ chín (không đu đủ xanh) + canh bí đỏ", phu2: "Trứng gà luộc + bánh quy", toi: "Cơm + cá hồi sốt cam + bông cải xanh", phu3: "1 ly sữa ấm" },
    ],
    t3: [
      { sang: "Cháo thịt bò cà rốt + 1 ly sữa", phu1: "Sữa chua + hạt óc chó", trua: "Cơm (lưng bát) + cá hồi áp chảo + canh cải bó xôi + cam", phu2: "Khoai lang luộc", toi: "Cơm + đậu phụ non hấp thịt + rau luộc (ăn trước 19 giờ)", phu3: "1 ly sữa ấm" },
      { sang: "Phở gà + nước cam", phu1: "1 quả lê + 5 hạt hạnh nhân", trua: "Cơm + tôm rim nhạt + canh cua rau đay + chuối", phu2: "Bánh mì nguyên cám + phô mai tiệt trùng", toi: "Cơm + cá basa hấp + bí xanh luộc", phu3: "Sữa đậu nành" },
      { sang: "Bánh mì trứng chín + sữa", phu1: "Thanh long", trua: "Cơm + thịt bò xào súp lơ + canh mồng tơi mướp", phu2: "Sữa chua + chuối", toi: "Cơm + cá trích sốt cà + canh rau dền", phu3: "Vài hạt điều + sữa ấm" },
      { sang: "Bún cá ít mắm", phu1: "1 quả ổi", trua: "Cơm + gà hấp lá chanh + canh bí đỏ đậu phộng + đu đủ chín", phu2: "Ngô luộc + sữa", toi: "Cơm + trứng chưng tôm + cải ngọt luộc", phu3: "Sữa chua" },
      { sang: "Xôi đậu đen + sữa đậu nành", phu1: "Sinh tố bơ (sữa tiệt trùng)", trua: "Cơm + cá diêu hồng kho nhạt + canh chua + dưa hấu", phu2: "Bánh quy + sữa", toi: "Cơm + thịt heo luộc + đậu bắp luộc + canh bầu", phu3: "1 quả chuối" },
      { sang: "Mì Quảng gà (ít cay)", phu1: "Sữa chua + dâu tây", trua: "Cơm + cá hồi kho tiêu nhạt + canh cải bó xôi", phu2: "Khoai môn hấp", toi: "Cơm + đậu phụ sốt cà + rau muống luộc", phu3: "1 ly sữa ấm" },
      { sang: "Cháo cá lóc hành gừng", phu1: "1 quả cam + hạt bí", trua: "Cơm + bò hầm cà rốt khoai tây + rau cải luộc + chuối", phu2: "Trứng luộc + bánh quy", toi: "Cơm + cá thu Nhật nướng + canh bí xanh", phu3: "Sữa chua" },
    ],
  },

  // Điều chỉnh thực đơn theo tình trạng
  flags: [
    { id: "nghen", label: "Đang nghén", tips: ["Ăn ngay khi thấy đói, mỗi lần một ít; ưu tiên đồ khô (bánh quy, bánh mì nướng) buổi sáng.", "Tránh đồ chiên nhiều dầu, mùi mạnh; ăn nguội nếu sợ mùi.", "Nôn nhiều, không ăn uống được, sụt cân, tiểu ít → đi khám ngay (nguy cơ nghén nặng)."] },
    { id: "duong", label: "Tiểu đường thai kỳ", tips: ["Thay cơm trắng bằng gạo lứt, nửa bát mỗi bữa; luôn ăn rau trước, cơm sau.", "Bỏ nước ngọt, nước ép, trà sữa, chè; trái cây ăn nguyên quả, mỗi lần 1 phần nhỏ (ổi, táo, cam, bưởi).", "Chia 6 bữa đều, bữa phụ có đạm (sữa không đường, trứng, hạt); đo đường huyết theo hẹn của bác sĩ."] },
    { id: "thieumau", label: "Thiếu máu", tips: ["Ăn thịt đỏ (bò), cá, trứng, đậu, rau xanh đậm hằng ngày; thêm nước cam hoặc ổi để hấp thu sắt tốt hơn.", "Uống viên sắt đều đặn lúc đói; không uống cùng sữa, trà, cà phê, viên canxi.", "Không tự ăn nhiều gan để bổ máu (thừa vitamin A); hỏi bác sĩ về liều sắt."] },
    { id: "taobon", label: "Táo bón", tips: ["Thêm rau, khoai lang, yến mạch, đu đủ chín, thanh long, mận; uống 2–2,5 lít nước/ngày.", "Đi bộ 20–30 phút mỗi ngày.", "Viên sắt gây táo bón: hỏi bác sĩ đổi loại, không tự uống thuốc nhuận tràng kích thích."] },
    { id: "huyetap", label: "Phù / huyết áp cao", tips: ["Ăn nhạt: bớt nước mắm, mì gói, đồ hộp, dưa muối; nêm bằng rau thơm, chanh.", "Đủ canxi (sữa, sữa chua, đậu phụ, tôm cua) giúp giảm nguy cơ tiền sản giật.", "Đau đầu nhiều, nhìn mờ, phù mặt tay đột ngột, huyết áp ≥ 140/90 → đi khám ngay."] },
    { id: "chay", label: "Ăn chay", tips: ["Mỗi bữa có đạm thực vật: đậu phụ, đậu các loại, sữa đậu nành, hạt; ăn thêm trứng sữa nếu được.", "Cần bổ sung vitamin B12, sắt, DHA từ tảo (hỏi bác sĩ).", "Thay thịt cá trong thực đơn mẫu bằng đậu phụ, nấm, tempeh, trứng."] },
  ],

  // Vi chất & thực phẩm chức năng. stages: pre = trước mang thai, t1–t3, post = sau sinh/cho con bú
  stageCols: [["pre", "Trước khi có thai"], ["t1", "3 tháng đầu"], ["t2", "3 tháng giữa"], ["t3", "3 tháng cuối"], ["post", "Sau sinh, cho bú"]],
  supplements: [
    { id: "folic", name: "Axit folic", emoji: "🟢", dose: "400 µg (0,4 mg)/ngày", stages: ["pre", "t1", "t2", "t3", "post"], core: true,
      why: "Giảm mạnh nguy cơ dị tật ống thần kinh (nứt đốt sống, vô sọ) — quan trọng nhất trong 12 tuần đầu.",
      how: "Bắt đầu từ ít nhất 1 tháng trước khi có thai; thường uống chung viên sắt–folic suốt thai kỳ đến sau sinh.",
      note: "Người từng có con bị dị tật ống thần kinh, đang dùng thuốc động kinh, tiểu đường, béo phì: bác sĩ có thể kê liều cao 4–5 mg." },
    { id: "iron", name: "Sắt", emoji: "🔴", dose: "30–60 mg sắt nguyên tố/ngày", stages: ["t1", "t2", "t3", "post"], core: true,
      why: "Phòng thiếu máu cho mẹ, giảm nguy cơ sinh non, bé nhẹ cân. Nhu cầu sắt tăng gần gấp đôi khi mang thai.",
      how: "Uống lúc bụng đói hoặc trước ăn 1 giờ, với nước lọc hoặc nước cam. Cách sữa, trà, cà phê, viên canxi ít nhất 2 giờ.",
      note: "Bộ Y tế khuyến cáo uống từ khi có thai đến 1 tháng sau sinh. Phân đen là bình thường; táo bón thì báo bác sĩ." },
    { id: "iodine", name: "I-ốt", emoji: "🧂", dose: "150 µg/ngày (nhu cầu cả ngày 220–250 µg)", stages: ["pre", "t1", "t2", "t3", "post"],
      why: "Cần cho tuyến giáp của mẹ và sự phát triển não bộ của bé.",
      how: "Dùng muối i-ốt khi nấu ăn; nhiều viên vitamin tổng hợp bà bầu đã có i-ốt.",
      note: "Người có bệnh tuyến giáp hỏi bác sĩ trước khi bổ sung." },
    { id: "calcium", name: "Canxi", emoji: "🦴", dose: "1.000–1.500 mg/ngày (tính cả từ thức ăn)", stages: ["t2", "t3", "post"], core: true,
      why: "Tạo xương, răng cho bé; WHO khuyến cáo bổ sung canxi để giảm nguy cơ tiền sản giật.",
      how: "Bắt đầu từ khoảng tuần 14–20. Chia 2 lần, uống sau ăn sáng và trưa. Không uống cùng lúc với viên sắt.",
      note: "Ưu tiên nguồn từ thức ăn: sữa, sữa chua, phô mai tiệt trùng, đậu phụ, tôm cua, cá nhỏ ăn cả xương." },
    { id: "dha", name: "DHA (omega-3)", emoji: "🐟", dose: "200–300 mg DHA/ngày", stages: ["t2", "t3", "post"],
      why: "Hỗ trợ phát triển não và mắt của bé, nhất là 3 tháng cuối.",
      how: "Cách tốt nhất: ăn cá ít thuỷ ngân 2–3 bữa/tuần. Không ăn được cá thì dùng viên dầu cá tinh khiết hoặc DHA từ tảo.",
      note: "Không dùng dầu gan cá (thừa vitamin A). Uống sau ăn để đỡ ợ tanh." },
    { id: "vitd", name: "Vitamin D", emoji: "☀️", dose: "600 IU (15 µg)/ngày", stages: ["pre", "t1", "t2", "t3", "post"],
      why: "Giúp hấp thu canxi, tốt cho xương mẹ và bé, miễn dịch.",
      how: "Thường đã có trong viên canxi hoặc vitamin tổng hợp. Phơi nắng sáng sớm 10–15 phút.",
      note: "Xét nghiệm thấy thiếu vitamin D thì bác sĩ sẽ kê liều cao hơn — không tự uống liều cao." },
    { id: "multi", name: "Vitamin tổng hợp cho bà bầu", emoji: "💊", dose: "1 viên/ngày", stages: ["pre", "t1", "t2", "t3", "post"],
      why: "Bù các vi chất khi ăn uống chưa đủ (nghén, ăn kiêng, ăn chay).",
      how: "Đọc kỹ thành phần để không uống trùng sắt, folic, canxi với các viên khác. Uống sau ăn.",
      note: "Tránh loại có vitamin A dạng retinol trên 3.000 µg (10.000 IU)." },
    { id: "b6", name: "Vitamin B6 (khi nghén)", emoji: "🤢", dose: "10–25 mg × 3 lần/ngày", stages: ["t1"],
      why: "Giúp giảm buồn nôn, nôn khi ốm nghén.",
      how: "Chỉ dùng khi nghén nhiều và theo hướng dẫn của bác sĩ.",
      note: "Không vượt quá 100 mg/ngày." },
    { id: "b12", name: "Vitamin B12 (người ăn chay)", emoji: "🌱", dose: "Theo chỉ định", stages: ["pre", "t1", "t2", "t3", "post"],
      why: "Người ăn chay trường dễ thiếu B12, gây thiếu máu và ảnh hưởng thần kinh của bé.",
      how: "Hỏi bác sĩ để xét nghiệm và kê liều phù hợp.",
      note: "Người ăn thịt cá trứng sữa thường đủ B12 từ thức ăn." },
  ],
  avoid: [
    "Vitamin A liều cao, dầu gan cá — thừa vitamin A gây dị tật thai.",
    "Thực phẩm chức năng giảm cân, detox, 'thải độc', trà giảm béo.",
    "Thuốc bắc, thuốc nam, cao 'an thai', 'bổ máu' không rõ thành phần.",
    "Uống cùng lúc nhiều loại vitamin tổng hợp (dễ thừa sắt, vitamin A).",
    "Sản phẩm xách tay không nhãn tiếng Việt, không rõ hàm lượng.",
  ],
};
