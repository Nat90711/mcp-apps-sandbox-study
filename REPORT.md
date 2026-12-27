Repo: https://github.com/Nat90711/mcp-apps-sandbox-study · Nhóm 23120353 · 23120394 · 23120396 · Seminar A2

# MCP App so với iframe thường: sandbox chặn được bao nhiêu, và tốn bao nhiêu ms?

> Mọi số đo chính lấy từ một lần chạy `npm run measure`: [`results/2026-12-26T12-50-52Z/`](results/2026-12-26T12-50-52Z/summary.md). Lần kiểm tra chéo trên Linux: [`results/2026-12-27T10-05-40Z/`](results/2026-12-27T10-05-40Z/summary.md).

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
- **Kiểm tra chéo trên Linux** (clone mới, container Debian 12 trên cùng laptop, giới hạn 2 GB RAM; `env.json` ghi 4 GB là của máy ảo; 10 vòng, [`summary.md`](results/2026-12-27T10-05-40Z/summary.md)): số hành vi bị chặn giống hệt, 0 / 19 / 15. Thời gian thì chậm hơn: script đầu tiên `31,2` (22,8–70,3) so với `107,8` (84,8–410,9) ms, chênh `76,6` ms. Kết quả chặn lặp lại được; số ms phụ thuộc môi trường, chỉ có chiều chênh lệch là giữ nguyên.

## 5. Khuyến nghị
- **Dùng MCP App mặc định cho mọi tool UI có HTML không do chính nhóm kiểm soát** (server bên thứ ba hoặc plugin): sandbox chặn **19/20** hành vi rủi ro so với **0/20** ở iframe thường, chỉ tốn thêm **+53,4 ms** tới script đầu tiên (`73,1` vs `19,7` ms) và **+104,6 ms** tới lúc View sẵn sàng (`200,8` vs `96,2` ms) — mức trễ nhỏ trong ngữ cảnh giao diện chat so với nguy cơ rò rỉ dữ liệu trang host.
- **Người viết MCP App:** không khai báo CSP nếu View chỉ hiển thị kết quả tool; nếu cần gọi API ngoài, chỉ liệt kê đúng origin tối thiểu trong `_meta.ui.csp.connectDomains` và xin đúng quyền cần thiết trong `_meta.ui.permissions`.
- **Người xây dựng Host:** nếu tham khảo `examples/basic-host`, hãy **bỏ `'unsafe-eval'`** khỏi `script-src` trong `host/serve.ts` (và cân nhắc siết `default-src`/`connect-src` về `'none'` như spec 2026-01-26) khi app không cần `eval`; đồng thời rà soát hoặc yêu cầu người dùng xác nhận danh sách domain được xin trước khi cấp phép.

## 6. Cái giá và khi nào KHÔNG nên dùng
- **Độ trễ khởi tạo thêm:** kiến trúc double iframe (phải tải sandbox proxy và chờ `sandbox-proxy-ready` trước khi nạp HTML) làm chậm median thêm **+53,4 ms** tới dòng script đầu tiên (`73,1` [59,9–151,8] vs `19,7` [15,4–28,6] ms) và **+104,6 ms** tới View sẵn sàng (`200,8` [157,2–361,9] vs `96,2` [85,8–160,8] ms), với đuôi chậm lên tới `361,9 ms`.
- **Phải khai báo domain và bề mặt mở rộng theo cấu hình:** biến thể phụ `mcp-app-declared-csp` cho thấy app hợp lệ muốn gọi API bắt buộc khai báo `connectDomains`, nhưng ngay khi mở `connectDomains` cho `:9999`, số hành vi bị chặn giảm từ **19/20 xuống 15/20** (mở lại cả 4 kênh `fetch`, `XHR`, `WebSocket`, `sendBeacon` tới origin đó). Sandbox chỉ chặt bằng danh sách domain mà host chấp nhận.
- **Mất API nhạy cảm mặc định:** `clipboard-write`, `camera`, `geolocation` đều bị chặn (10/10 vòng) nếu resource không khai báo `_meta.ui.permissions` và host không cấp thuộc tính `allow`.
- **Chi phí hạ tầng:** phải triển khai và bảo trì thêm một **origin tách biệt** cho sandbox proxy (`:8081` trong `basic-host`) trả HTTP header CSP chống sửa đổi.
- **Khi nào KHÔNG nên dùng:** (1) kết quả tool chỉ cần văn bản/Markdown, không cần UI tương tác; (2) HTML do chính đội phát triển host viết, tin cậy hoàn toàn và nhạy cảm từng chục ms (ví dụ render dồn dập nhiều widget); (3) hạ tầng không thể tách thêm một origin riêng cho sandbox proxy.

## 7. Giới hạn của phép đo
- **Một host tham khảo trên một trình duyệt:** chỉ đo `examples/basic-host` (v2.2.0) trên Chromium headless; các host thực tế (Claude, VS Code Copilot, M365 Copilot…) có thể dùng cơ chế sandbox, CSP và Permissions Policy khác.
- **CSP của `basic-host` lỏng hơn mặc định trong spec:** `host/serve.ts` đặt `default-src 'self' 'unsafe-inline'`, `script-src` có `'unsafe-eval'`, và `connect-src 'self'`, lỏng hơn CSP mặc định trong spec 2026-01-26 (`default-src 'none'`, `connect-src 'none'`, không có `'unsafe-eval'`). Kết quả 19/20 (lọt `eval`) phản ánh hành vi của `basic-host`, không phải giới hạn của spec.
- **Spec đang thay đổi:** theo release notes `v2.1.0`, bản `draft` không còn bắt buộc double iframe; khi host áp dụng kiến trúc mới, cả độ trễ lẫn khả năng cô lập cần đo lại.
- **Môi trường localhost:** cả 3 server chạy cục bộ nên không có độ trễ mạng thật (qua mạng, bước tải sandbox proxy khác origin khi cache lạnh có thể tốn thêm một vòng kết nối). Ngoài ra, trình duyệt không tách cookie theo cổng (`localhost:18080` và `:8081` dùng chung cookie jar), nên probe #13 kiểm tra truy cập qua `window.top.document.cookie` thay vì `document.cookie` của View.
- **20 probe chưa phủ hết mọi vector tấn công:** danh sách kiểm tra các kênh exfiltration, đọc dữ liệu host, API thiết bị và điều hướng phổ biến, nhưng chưa đánh giá tấn công cạn kiệt tài nguyên (CPU/RAM), side-channel, hay lạm dụng giao thức `postMessage` JSON-RPC với host.

## 8. Nguồn (ngày đọc ghi trong ngoặc)
- MCP Apps spec, stable `2026-01-26` (SEP-1865): https://github.com/modelcontextprotocol/ext-apps/blob/main/specification/2026-01-26/apps.mdx (24/12/2026; kiểm tra lại 27/12/2026)
- `modelcontextprotocol/ext-apps` releases (`v2.2.0` và ghi chú `v2.1.0`): https://github.com/modelcontextprotocol/ext-apps/releases (24/12/2026; kiểm tra lại 27/12/2026)
- Tài liệu MCP Apps, mục hỗ trợ client: https://modelcontextprotocol.io/extensions/apps/overview (chuyển hướng từ `/docs/extensions/apps`, 24/12/2026; kiểm tra lại 27/12/2026)
- Mã nguồn `basic-host` tại commit `7ddbd2d`: `host/serve.ts` (CSP), `host/src/sandbox.ts` và `host/src/implementation.ts` (thuộc tính `sandbox` và `allow`) (24/12/2026; kiểm tra lại 27/12/2026)
- MDN Web Docs — `<iframe>` (`sandbox` và `allow`): https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe (27/12/2026)
- MDN Web Docs — Content Security Policy (CSP): https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP (27/12/2026)
- MDN Web Docs — Permissions Policy: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Permissions_Policy (27/12/2026)
