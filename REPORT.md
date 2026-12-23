Repo: <!-- TODO: link GitHub public --> · Nhóm 23120353 · 23120394 · 23120396 · Seminar A2

# MCP App so với iframe thường: sandbox chặn được bao nhiêu, và tốn bao nhiêu ms?

> TODO: mọi số dưới đây phải chép từ `results/<thư-mục-chính-thức>/summary.md`. Chưa có số nào ở đây.

## 1. Câu hỏi
*Rendering a tool result as an MCP App instead of a plain iframe: how many of 20 risky browser actions does the host sandbox block, and how many ms does it add to first render?*

Chỉ số: số hành vi bị chặn / 20 (đơn vị: hành vi); thời gian từ lúc host có UI resource đến khi View chạy dòng script đầu tiên và đến khi View sẵn sàng (ms, median và min–max).

## 2. Setup
- Máy: TODO (lấy từ `env.json`: CPU, RAM, OS) · Node TODO · Chromium TODO (Playwright TODO) · `@modelcontextprotocol/ext-apps` 2.2.0
- Host: `examples/basic-host` của ext-apps v2.2.0 (commit `7ddbd2d`), vendored vào `host/`.
- Dữ liệu: một View `probe.html` với 20 hành vi (bảng ở mục 4). Tải: 1 View mỗi lần, 10 vòng × 3 biến thể, mỗi lần một Chromium mới.

## 3. Baseline và change
| | Baseline | Change |
|---|---|---|
| Đường render | iframe `srcdoc` cùng origin, không sandbox, không CSP | double iframe: proxy khác origin + `sandbox="allow-scripts allow-same-origin allow-forms"` + CSP header |

**Giữ cố định:** cùng MCP server và tool `run_probe`, cùng `probe.html`, cùng host (chỉ khác cờ `?mode=plain`), cùng Chromium và máy, mỗi lần một browser mới, thứ tự biến thể xoay vòng mỗi vòng, cùng bí mật (cookie và localStorage) đặt sẵn trên host.

## 4. Kết quả
TODO: bảng chính (blocked/20, first script ms, ready ms) và bảng 20 probe, kèm đường dẫn `results/…`.

## 5. Khuyến nghị
TODO

## 6. Cái giá và khi nào KHÔNG nên dùng
TODO: độ trễ thêm (ms); app hợp lệ cần gọi API phải khai báo `connectDomains` (biến thể phụ); mất clipboard, camera, geolocation nếu không xin `permissions`; phải chạy thêm một origin cho sandbox proxy.

## 7. Giới hạn của phép đo
TODO, gồm ít nhất:
- Chỉ đo basic-host (host tham khảo) trên Chromium. Host thật (Claude, ChatGPT, VS Code) có thể dùng sandbox và CSP khác.
- CSP của basic-host (`host/serve.ts`) có `'unsafe-eval'` và `connect-src 'self'`, lỏng hơn CSP mặc định trong spec 2026-01-26 (`connect-src 'none'`, không có `unsafe-eval`).
- Release notes v2.1.0: bản draft không còn bắt buộc double iframe.
- Tất cả chạy trên localhost, không có độ trễ mạng; cookie không tách theo cổng.
- 20 probe không phải danh sách đầy đủ.

## 8. Nguồn (ngày đọc ghi trong ngoặc)
- MCP Apps spec, stable 2026-01-26 (SEP-1865): https://github.com/modelcontextprotocol/ext-apps/blob/main/specification/2026-01-26/apps.mdx (24/12/2026)
- ext-apps releases, v2.2.0 và ghi chú v2.1.0: https://github.com/modelcontextprotocol/ext-apps/releases (24/12/2026)
- Tài liệu MCP Apps, mục hỗ trợ client: https://modelcontextprotocol.io/docs/extensions/apps (24/12/2026)
- Mã nguồn basic-host tại commit 7ddbd2d: `host/serve.ts` (CSP), `host/src/sandbox.ts` và `host/src/implementation.ts` (thuộc tính sandbox) (24/12/2026)
- MDN: iframe `sandbox`, CSP, Permissions Policy. TODO: link + ngày đọc
