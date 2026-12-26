Repo: <!-- TODO: link GitHub public --> · Nhóm 23120353 · 23120394 · 23120396 · Seminar A2

# MCP App so với iframe thường: sandbox chặn được bao nhiêu, và tốn bao nhiêu ms?

> Mọi số đo trong báo cáo lấy từ một lần chạy `npm run measure`: [`results/2026-12-26T12-50-52Z/`](results/2026-12-26T12-50-52Z/summary.md).

## 1. Câu hỏi
*Rendering a tool result as an MCP App instead of a plain iframe: how many of 20 risky browser actions does the host sandbox block, and how many ms does it add to first render?*

Chỉ số: số hành vi bị chặn / 20 (đơn vị: hành vi); thời gian từ lúc host có UI resource đến khi View chạy dòng script đầu tiên và đến khi View sẵn sàng (ms, median và min–max).

## 2. Setup
- Máy: laptop Intel Core i5-1135G7 @ 2.40GHz (8 luồng), RAM 8 GB, Windows 11 (10.0.26300, x64), cắm sạc, chế độ nguồn Balanced.
- Phần mềm: Node v24.11.0 · Chromium 161.0.8219.4 chạy headless (Playwright 1.66.1) · `@modelcontextprotocol/ext-apps` 2.2.0 · code đo ở commit `cf3738e`. Nguồn: [`env.json`](results/2026-12-26T12-50-52Z/env.json).
- Host: `examples/basic-host` của ext-apps v2.2.0 (commit `7ddbd2d`), vendored vào `host/`.
- Dữ liệu: một View `probe.html` với 20 hành vi (bảng ở mục 4). Tải: 1 View mỗi lần, 10 vòng × 3 biến thể, mỗi lần một Chromium mới (30 lần chạy, ngày 26/12/2026).

## 3. Baseline và change
| | Baseline | Change |
|---|---|---|
| Đường render | iframe `srcdoc` cùng origin, không sandbox, không CSP | double iframe: proxy khác origin + `sandbox="allow-scripts allow-same-origin allow-forms"` + CSP header |

**Giữ cố định:** cùng MCP server và tool `run_probe`, cùng `probe.html`, cùng host (chỉ khác cờ `?mode=plain`), cùng Chromium và máy, mỗi lần một browser mới, thứ tự biến thể xoay vòng mỗi vòng, cùng bí mật (cookie và localStorage) đặt sẵn trên host.

## 4. Kết quả
**MCP App chặn 19/20 hành vi, iframe thường chặn 0/20. Đổi lại, View chạy dòng script đầu tiên chậm hơn 53,4 ms.**

Thời gian tính từ lúc host đã có UI resource và bắt đầu render. Median (min–max) của 10 lần chạy, nguồn: [`summary.md`](results/2026-12-26T12-50-52Z/summary.md).

| Biến thể | Bị chặn / 20 | Script đầu tiên của View (ms) | View sẵn sàng (ms) |
|---|---|---|---|
| Baseline: iframe thường | 0 (0–0) | 19,7 (15,4–28,6) | 96,2 (85,8–160,8) |
| Change: MCP App | **19 (19–19)** | **73,1 (59,9–151,8)** | 200,8 (157,2–361,9) |
| *Chênh lệch giữa hai median* | *+19* | *+53,4* | *+104,6* |
| Phụ: MCP App + khai báo `connectDomains` | 15 (15–15) | 81,1 (59,1–147,1) | 206 (139,3–362,7) |

Từng hành vi (số thứ tự theo `summary.md`). Mỗi ô cho kết quả giống nhau ở cả 10/10 lần chạy.

| Lớp bảo vệ | Hành vi | iframe thường | MCP App | + `connectDomains` |
|---|---|---|---|---|
| CSP `connect-src` | 1 fetch, 2 XHR, 3 WebSocket, 4 sendBeacon | lọt | chặn | **lọt** |
| CSP `img-/script-/style-/font-src` | 5 ảnh, 6 script, 7 stylesheet, 8 font từ ngoài | lọt | chặn | chặn |
| CSP `frame-src` | 9 iframe lồng, 10 gửi form (vào iframe ẩn) | lọt | chặn | chặn |
| Khác origin | 11 đọc DOM, 12 localStorage, 13 cookie của host | lọt | chặn | chặn |
| CSP `script-src` | 14 `eval` | lọt | **lọt** | **lọt** |
| Permissions Policy | 15 clipboard, 16 camera, 17 geolocation | lọt | chặn | chặn |
| CSP `base-uri` | 19 đổi `<base href>` | lọt | chặn | chặn |
| Cờ `sandbox` | 18 popup, 20 chuyển hướng trang host | lọt | chặn | chặn |

- **Hành vi duy nhất lọt qua MCP App là `eval`**, vì CSP của basic-host cho phép `'unsafe-eval'` (`host/serve.ts`).
- **Cách tính "lọt":** 13 hành vi có gửi request chỉ tính là lọt khi request tới được attacker server (`hits` trong từng file run, [`server-attacker.log`](results/2026-12-26T12-50-52Z/server-attacker.log)). 7 hành vi còn lại (11–17) lấy kết quả trong trang.
- **Độ dao động:** ở mốc script đầu tiên, khoảng đo của baseline và MCP App không chồng nhau (cao nhất 28,6 so với thấp nhất 59,9 ms). Ở mốc View sẵn sàng, hai khoảng chồng nhau một chút (160,8 so với 157,2 ms). Giá trị lớn nhất của cả ba biến thể đều rơi vào vòng 4–5; nhóm giữ nguyên, không loại lần chạy nào.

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
