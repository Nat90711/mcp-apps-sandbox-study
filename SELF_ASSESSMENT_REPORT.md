# SELF_ASSESSMENT_REPORT

Nhóm 23120353 · 23120394 · 23120396 · Seminar A2. Tổng điểm này là số trong tên file zip.

| # | Tiêu chí | Tối đa | Tự chấm | Bằng chứng |
|---|---|---|---|---|
| 1 | The question and the baseline | 15 | 15 | `REPORT.md` §1 (câu hỏi có change và 2 chỉ số kèm đơn vị), §3 (bảng baseline vs change và các yếu tố giữ cố định); `git diff c302ae5 -- host/` (patch `?mode=plain` chỉ thay đường render) |
| 2 | The measurement re-runs | 30 | 27 | `README.md` (hướng dẫn từ bản clone mới); `npm run measure` (10 vòng × 3 biến thể); raw log + `summary.md` + `env.json` tại `results/2026-12-26T12-50-52Z/`; kiểm tra chéo từ bản clone mới trên Linux tại `results/2026-12-27T10-05-40Z/` (số hành vi bị chặn giống hệt, thời gian chậm hơn). Trừ điểm vì chạy trên cùng laptop, chưa có log từ máy thứ hai; mọi số trong `REPORT.md` và `slides.pdf` đều có trong log |
| 3 | Findings and recommendation | 20 | 18 | `REPORT.md` §4 (số liệu chênh lệch + spread), §5 (khuyến nghị tách theo vai app/host), §6 (cái giá: độ trễ, khai báo `connectDomains`, mất quyền thiết bị, thêm origin proxy + 3 trường hợp KHÔNG nên dùng), §7 (5 giới hạn làm thay đổi kết quả). Trừ điểm vì nguyên nhân gây trễ mới là giả thuyết, chưa đo riêng từng bước |
| 4 | The talk | 15 | 10 | `slides.pdf` (11 trang, số dễ đọc và có nguồn log); `TALK.md` (video 6:11, mở bằng câu hỏi 0:00, chạy `npm run measure` 2:47, số chính kèm đơn vị và spread 3:21, kết bằng khuyến nghị 5:39). Trừ điểm vì chỉ 23120396 trình bày, không đủ cả 3 thành viên |
| 5 | Sources and facts | 10 | 10 | `REPORT.md` §8: mọi version, ngày, trạng thái và API đều dẫn nguồn chính thức (spec 2026-01-26, releases v2.2.0/v2.1.0, docs MCP Apps, mã nguồn `basic-host` commit `7ddbd2d`, 3 trang MDN) kèm ngày đọc và đã kiểm tra lại ngày 27/12/2026 |
| 6 | AI-LOG.md | 10 | 10 | `AI-LOG.md`: liệt kê rõ công cụ/phần việc và 10 mục Changed/Rejected thật (gồm cả sai sự thật #1, #2, benchmark đo nhầm lớp bảo vệ #3 `form-post`, #5 cookie, và kết luận không có log #10) |
| | **Tổng** | 100 | **90** | |

## What we did not manage
- Chỉ đo host tham khảo `examples/basic-host` v2.2.0 trên Chromium headless; chưa đo trên host thương mại (Claude, VS Code Copilot, M365 Copilot) hay trình duyệt khác (Firefox, WebKit).
- Chưa đo riêng chi phí RAM của double iframe và chưa đo trên môi trường có độ trễ mạng thật (cả 3 server chạy trên localhost).
- Video chỉ có một thành viên trình bày, trong khi rubric yêu cầu mỗi thành viên nói một phần.
- Đã chạy lại trên Windows 11 và Linux (container trên cùng laptop); chưa có log từ một máy vật lý khác, chưa thử macOS.
- Chưa đo riêng từng bước (tải sandbox proxy, bắt tay) để xác nhận vì sao MCP App chậm hơn.
