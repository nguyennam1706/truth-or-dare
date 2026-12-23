// Dán link Google Sheet vào sheetUrl để mọi người chơi đều dùng chung bộ câu hỏi.
// Sheet có 2 tab: "ToD" (loai, muc_do, noi_dung, so_ly) và "Drinking" (muc_do, noi_dung, so_ly).
// Sheet cần chia sẻ "Bất kỳ ai có đường liên kết - Người xem".
// Để trống thì web dùng file questions.csv đi kèm.
//
// rarityWeights: tỉ lệ ra từng mức độ khi quay (1 = xanh lá / Nhẹ nhàng, 2 = tím / Vừa, 3 = vàng / Cay).
// Chỉ cần tỉ lệ tương đối, không bắt buộc cộng lại bằng 100.
window.TOD_CONFIG = {
  sheetUrl: "",
  rarityWeights: { 1: 60, 2: 30, 3: 10 },

  // drinkPenalty: số ly phạt theo mức độ, dùng cho câu để trống cột so_ly (cả hai chế độ).
  drinkPenalty: { 1: 1, 2: 2, 3: 3 }
};
