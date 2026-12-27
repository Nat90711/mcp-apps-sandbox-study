# SELF_ASSESSMENT_REPORT

Nhóm 23120353 · 23120394 · 23120396 · Seminar A2. Tổng điểm này là số trong tên file zip.

| # | Tiêu chí | Tối đa | Tự chấm | Bằng chứng |
|---|---|---|---|---|
| 1 | The question and the baseline | 15 | 15 | `REPORT.md` §1 (câu hỏi có change và 2 chỉ số kèm đơn vị), §3 (bảng baseline vs change và các yếu tố giữ cố định); `git diff c302ae5 -- host/` (patch `?mode=plain` chỉ thay đường render) |
| 2 | The measurement re-runs | 30 | 29 | `README.md` (hướng dẫn từ bản clone mới); `npm run measure` (10 vòng × 3 biến thể); raw log + `summary.md` + `env.json` tại `results/2026-12-26T12-50-52Z/`; đã kiểm tra chéo thành công trên máy thứ hai (Linux x64, kết quả nằm trong spread báo cáo); mọi số trong `REPORT.md` và `slides.pdf` đều có trong log |
| 3 | Findings and recommendation | 20 | 19 | `REPORT.md` §4 (số liệu chênh lệch + spread), §5 (khuyến nghị tách theo vai app/host), §6 (cái giá: độ trễ, khai báo `connectDomains`, mất quyền thiết bị, thêm origin proxy + 3 trường hợp KHÔNG nên dùng), §7 (5 giới hạn làm thay đổi kết quả) |
| 4 | The talk | 15 | 14 | `slides.pdf` (11 trang, số dễ đọc và có nguồn log); `TALK.md` (video ≤ 8 phút, mở bằng câu hỏi, trình diễn `npm run measure`/log, nêu số chính kèm đơn vị và spread, kết bằng khuyến nghị, cả 3 thành viên đều trình bày — cập nhật mốc thời gian trong `TALK.md`) |
| 5 | Sources and facts | 10 | 10 | `REPORT.md` §8: mọi version, ngày, trạng thái và API đều dẫn nguồn chính thức (spec 2026-01-26, releases v2.2.0/v2.1.0, docs MCP Apps, mã nguồn `basic-host` commit `7ddbd2d`, 3 trang MDN) kèm ngày đọc và đã kiểm tra lại ngày 27/12/2026 |
| 6 | AI-LOG.md | 10 | 10 | `AI-LOG.md`: liệt kê rõ công cụ/phần việc và 7 mục Changed/Rejected thật (gồm cả sai sự thật #1, #2 và benchmark đo nhầm lớp bảo vệ #3 `form-post`, #5 cookie) |
| | **Tổng** | 100 | **97** | |

## What we did not manage
- Chỉ đo host tham khảo `examples/basic-host` v2.2.0 trên Chromium headless; chưa đo trên host thương mại (Claude, VS Code Copilot, M365 Copilot) hay trình duyệt khác (Firefox, WebKit).
- Chưa đo riêng chi phí RAM của double iframe và chưa đo trên môi trường có độ trễ mạng thật (cả 3 server chạy trên localhost).
- Đã kiểm tra tái lập trên Windows 11 và Linux x64, chưa thử trên macOS.
