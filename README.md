# Sự Thật hay Thử Thách

Web chơi Truth or Dare tiếng Việt, chạy tĩnh trên GitHub Pages. Câu hỏi lấy từ Google Sheet, nếu không có sheet thì dùng `questions.csv` đi kèm.

## Tính năng

- Thêm/xoá người chơi, tự xoay lượt hoặc chọn ngẫu nhiên. Danh sách được lưu trên trình duyệt.
- Vòng quay kiểu mở hòm: bấm Sự thật / Thử thách, dải hộp quà (đã ẩn câu hỏi) chạy ngang rồi dừng ở một hộp. Chạm vào hộp để mở, câu hỏi hiện ra. Chạm vào vòng khi đang quay để quay nhanh.
- 3 mức độ theo màu độ hiếm: xanh lá = Nhẹ nhàng, tím = Vừa, vàng = Cay. Mức độ do vòng quay quyết định theo tỉ lệ trong `config.js` (`rarityWeights`, mặc định 60 / 30 / 10). Tắt mức nào thì mức đó không ra, tỉ lệ được chia lại cho các mức còn lại.
- Có âm thanh tick khi quay, tắt/bật bằng nút 🔊.
- Chế độ **🍺 Drinking**: chơi kiểu bộ bài mèo. Bấm Rút bài (hoặc chạm vào bộ bài) để tráo, chia ra một lá úp, chạm để lật. Mặt bài có 3 con mèo theo mức độ: Mèo Ngủ Gật (xanh lá), Mèo Mắt Ướt (tím), Mèo Thần Tài (vàng). Mỗi lá là một thử thách troll, không dám làm thì uống phạt. Câu cho chế độ này có cột `loai` là `Uống`.
- Cả hai chế độ đều có số ly phạt riêng cho từng câu ở cột `so_ly` (0 đến 10). Để trống thì theo mức độ (Nhẹ 1, Vừa 2, Cay 3; sửa ở `drinkPenalty` trong `config.js`), ghi 0 thì câu đó không phạt.
- Không lặp câu cho đến khi dùng hết bộ câu hỏi của loại đó.
- Biến trong nội dung: `{ten}` (người đang chơi), `{nguoi_khac}` (một người chơi khác ngẫu nhiên).

## Chơi trên điện thoại

Mở link web bằng điện thoại rồi cài lên màn hình chính để chơi như app (toàn màn hình, có icon riêng):

- **Android (Chrome):** bấm nút **Cài đặt** ở thanh dưới cùng của web, hoặc menu ⋮ > **Thêm vào màn hình chính**.
- **iPhone (Safari):** bấm nút **Chia sẻ** > **Thêm vào MH chính**.

Sau lần mở đầu tiên, web chơi được cả khi không có mạng. Nếu dùng Google Sheet thì lúc mất mạng web dùng bản sheet tải lần gần nhất. Màn hình được giữ sáng trong lúc chơi.

## Tạo Google Sheet nhập câu hỏi

1. Tải `template/cau-hoi-truth-or-dare.xlsx` lên Google Drive, mở bằng Google Sheets rồi chọn Tệp > Lưu dưới dạng Google Trang tính. File có sẵn toàn bộ câu hỏi hiện tại.
2. Sheet có 2 tab, giữ nguyên tên tab và dòng tiêu đề:

   Tab `ToD` (Sự thật và Thử thách):

   | loai | muc_do | noi_dung | so_ly |
   |---|---|---|---|
   | Sự thật | Nhẹ | Điều bạn sợ nhất hồi nhỏ là gì? | 1 |
   | Thử thách | Cay | Cho {nguoi_khac} lướt điện thoại của bạn trong 1 phút. | 3 |

   Tab `Drinking` (không có cột `loai`):

   | muc_do | noi_dung | so_ly |
   |---|---|---|
   | Nhẹ | Đeo tất vào hai tay làm găng, giữ đến hết 2 lượt. | 1 |

3. Chia sẻ > Quyền truy cập chung: **Bất kỳ ai có đường liên kết – Người xem**.
4. Kết nối với web theo một trong hai cách:
   - Dán link sheet vào `sheetUrl` trong `config.js` rồi commit — mọi người truy cập đều dùng sheet này.
   - Hoặc trên web bấm ⚙️, dán link, bấm “Lưu & tải lại” — chỉ áp dụng cho trình duyệt đó.

Sửa sheet xong chỉ cần tải lại trang. Thiếu tab nào thì chế độ đó dùng `questions.csv`. Dùng link sheet thường (`.../spreadsheets/d/<id>/edit`); link “Xuất bản lên web” chỉ đọc được một tab.

## Deploy lên GitHub Pages

1. Push repo lên GitHub (nhánh `main`).
2. Settings > Pages > Build and deployment: Source = **Deploy from a branch**, Branch = `main`, thư mục `/ (root)`.
3. Sau khoảng 1 phút web chạy tại `https://<username>.github.io/<tên-repo>/`.

## Chạy thử trên máy

```bash
python3 -m http.server 8000
```

Mở http://localhost:8000 (mở trực tiếp file `index.html` sẽ không tải được CSV do trình duyệt chặn `file://`).
