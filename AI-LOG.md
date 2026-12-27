# AI-LOG

| Công cụ | Dùng cho phần nào |
|---|---|
| Claude Code (Claude Opus 5.5), trong VS Code | Đọc brief và rubric, lên kế hoạch, đọc mã ext-apps, viết code host patch, server, probe, bench, khung tài liệu |
| Claude Code (Claude Opus 5.6), trong app desktop | Chạy phép đo chính thức, viết REPORT §2 và §4, dựng slides bằng `slides/build.mjs`, viết lời thoại, ghép và lọc ồn video, đo lại trên Linux, rà và sửa tài liệu trước khi nộp |
| Antigravity (Gemini) | Rà soát repo theo rubric, kiểm chứng link nguồn & mã `basic-host`, soạn REPORT §5–§8, chạy thử `npm run measure` trên Linux (lần này không lưu log, xem #10) |

## Changed / Rejected / AI sai và cách nhóm phát hiện

| # | Ngày | AI đề xuất | Nhóm làm gì | Phát hiện bằng cách nào |
|---|---|---|---|---|
| 1 | 24/12 | Khi giải thích chủ đề, AI mô tả double iframe (proxy khác origin) như yêu cầu chung của MCP Apps | **Changed**: chỉ đúng với spec stable 2026-01-26; release notes v2.1.0 nói bản draft không còn bắt buộc. Đưa vào phần Giới hạn | Đọc release notes trên GitHub |
| 2 | 24/12 | AI dự đoán MCP App sẽ chặn `eval` (theo CSP mặc định trong spec) | **Changed**: lần chạy thử cho thấy `eval` vẫn chạy được. CSP của basic-host (`host/serve.ts`) có `'unsafe-eval'` | Lần chạy thử + đọc `serve.ts` |
| 3 | 24/12 | AI gắn nhãn probe `form-post` là bị chặn bởi "sandbox allow-forms / form-action" | **Changed**: console của Chromium ghi rõ bị chặn bởi `frame-src 'none'` (form gửi vào iframe ẩn). Đã sửa nhãn. Đây là trường hợp benchmark đo một thứ khác với thứ nhãn ghi | Đọc `consoleErrors` trong file run |
| 4 | 24/12 | AI cho host chạy cổng 8080 (mặc định của basic-host); lần chạy đầu bị treo vì 8080 đã có `AgentService` của Windows chiếm, và script vẫn đo nhầm vào server đó | **Changed**: cổng host mặc định 18080, chỉnh được bằng `HOST_PORT`, thêm bước kiểm tra cổng bận trước khi chạy | Log `server-host.log` báo `EADDRINUSE` |
| 5 | 24/12 | AI định đo probe đọc cookie bằng `document.cookie` của chính View | **Rejected**: cookie không tách theo cổng, nên ở localhost View :8081 vẫn thấy cookie của :18080, kết quả sẽ sai. Chuyển sang đọc qua `window.top` | Rà lại thiết kế trước khi chạy |
| 6 | 27/12 | Khung `REPORT.md` §8 (AI dựng sẵn) dùng link `/docs/extensions/apps` và bỏ trống các link MDN | **Changed**: kiểm tra HTTP trực tiếp từng URL, cập nhật đường dẫn đích `https://modelcontextprotocol.io/extensions/apps/overview` và thêm 3 link MDN chính thức (`<iframe>`, `CSP`, `Permissions Policy`) kèm ngày đọc `27/12/2026` | Kiểm tra HTTP (`curl -I -L`) từng nguồn trước khi chốt §8 |
| 7 | 27/12 | `README.md` (từ khung ban đầu) ghi `Node v22.21.1`, "Đã thử trên Windows 11" và còn placeholder `<repo-url>` | **Changed**: đối chiếu với `env.json` của lần đo chính thức (`v24.11.0`) và lần chạy kiểm tra chéo trên Linux x64 (`v24.20.0`), sửa lại cho khớp và điền URL repo công khai | Đối chiếu `README.md` với `results/2026-12-26T12-50-52Z/env.json` và rubric tiêu chí 2 & 5 |
| 8 | 26/12 | Khi rà kết quả, AI nói probe `base-uri` (#19) chưa đủ cơ sở để kết luận là bị chặn | **Rejected**: console của Chromium ghi rõ `<base>` bị chặn bởi `base-uri 'none'`, giữ nguyên kết quả "chặn" | Đọc `consoleErrors` trong file run |
| 9 | 27/12 | REPORT §6 ghi độ trễ là do double iframe và bắt tay `ui/initialize`; khi sửa, AI lại khẳng định nguyên nhân là tải sandbox proxy | **Changed**: iframe thường cũng có `ui/initialize`, và chưa có mốc đo riêng cho proxy, nên viết lại thành giả thuyết ("nhiều khả năng", "chưa đo riêng") | So hai đường render trong `host/src/implementation.ts`; thành viên khác rà lại các mốc đo |
| 10 | 27/12 | Tài liệu soạn cùng AI ghi "đã kiểm tra chéo trên Linux, kết quả nằm trong spread báo cáo" | **Changed**: `results/` không có log nào của lần đó. Đo lại 10 vòng trên Linux và lưu log: số hành vi bị chặn giống hệt, nhưng median script đầu tiên của iframe thường là 31,2 ms, nằm ngoài khoảng 15,4–28,6. Bỏ câu "nằm trong spread", ghi số thật | Thành viên khác rà tài liệu với thư mục `results/`; so hai file `summary.md` |
