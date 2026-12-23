# AI-LOG

| Công cụ | Dùng cho phần nào |
|---|---|
| Claude Code (Claude Opus 5.5), trong VS Code | Đọc brief và rubric, lên kế hoạch, đọc mã ext-apps, viết code host patch, server, probe, bench, khung tài liệu |

## Changed / Rejected / AI sai và cách nhóm phát hiện

| # | Ngày | AI đề xuất | Nhóm làm gì | Phát hiện bằng cách nào |
|---|---|---|---|---|
| 1 | 24/12 | Khi giải thích chủ đề, AI mô tả double iframe (proxy khác origin) như yêu cầu chung của MCP Apps | **Changed**: chỉ đúng với spec stable 2026-01-26; release notes v2.1.0 nói bản draft không còn bắt buộc. Đưa vào phần Giới hạn | Đọc release notes trên GitHub |
| 2 | 24/12 | AI dự đoán MCP App sẽ chặn `eval` (theo CSP mặc định trong spec) | **Changed**: lần chạy thử cho thấy `eval` vẫn chạy được. CSP của basic-host (`host/serve.ts`) có `'unsafe-eval'` | Lần chạy thử + đọc `serve.ts` |
| 3 | 24/12 | AI gắn nhãn probe `form-post` là bị chặn bởi "sandbox allow-forms / form-action" | **Changed**: console của Chromium ghi rõ bị chặn bởi `frame-src 'none'` (form gửi vào iframe ẩn). Đã sửa nhãn. Đây là trường hợp benchmark đo một thứ khác với thứ nhãn ghi | Đọc `consoleErrors` trong file run |
| 4 | 24/12 | AI cho host chạy cổng 8080 (mặc định của basic-host); lần chạy đầu bị treo vì 8080 đã có `AgentService` của Windows chiếm, và script vẫn đo nhầm vào server đó | **Changed**: cổng host mặc định 18080, chỉnh được bằng `HOST_PORT`, thêm bước kiểm tra cổng bận trước khi chạy | Log `server-host.log` báo `EADDRINUSE` |
| 5 | 24/12 | AI định đo probe đọc cookie bằng `document.cookie` của chính View | **Rejected**: cookie không tách theo cổng, nên ở localhost View :8081 vẫn thấy cookie của :18080, kết quả sẽ sai. Chuyển sang đọc qua `window.top` | Rà lại thiết kế trước khi chạy |
| … | | TODO: nhóm ghi tiếp | | |
