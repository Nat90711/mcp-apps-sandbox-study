# MCP Apps sandbox study (Seminar A2 · CSC13114 CQ2023/3)

**Câu hỏi:** *Rendering a tool result as an MCP App instead of a plain iframe: how many of 20 risky browser actions does the host sandbox block, and how many ms does it add to first render?*

Nhóm: 23120353 · 23120394 · 23120396. Báo cáo: [REPORT.md](REPORT.md) · Video: [TALK.md](TALK.md)

## Từ bản clone mới đến con số

Cần: **Node.js ≥ 20** (lần đo chính thức dùng v24.11.0 trên Windows 11; đã kiểm tra chéo trong container Debian 12 với v24.11.0, log ở `results/2026-12-27T10-05-40Z/`), npm, Internet cho lần cài đầu. Các script đều bằng Node nên không cần bash.

```bash
git clone https://github.com/Nat90711/mcp-apps-sandbox-study.git mcp-apps-sandbox-study
cd mcp-apps-sandbox-study
npm ci                              # cài đúng version trong package-lock.json
npx playwright install chromium     # tải Chromium mà Playwright dùng (Linux mới cài: thêm --with-deps)
npm run measure                     # build + chạy 10 vòng × 3 biến thể, in bảng kết quả
```

`npm run measure` sẽ:
1. build host (`host/dist`) và probe (`probe/dist/probe.html`);
2. kiểm tra các cổng còn trống, rồi tự bật 3 server cục bộ: host `:18080` + sandbox proxy `:8081`, MCP server `:3001`, attacker `:9999`;
3. chạy `ROUNDS` vòng (mặc định 10); mỗi vòng chạy cả 3 biến thể, thứ tự xoay vòng, **mỗi lần một Chromium mới** (cache lạnh, storage trống);
4. ghi raw output vào `results/<thời-điểm>/` và in bảng tóm tắt (median, min–max).

Mất khoảng 3–5 phút. Tuỳ chọn: `ROUNDS=5 npm run measure` (PowerShell: `$env:ROUNDS=5; npm run measure`), `HEADED=1` để xem trình duyệt chạy, `HOST_PORT=28080` nếu cổng 18080 bận. Cổng 8081, 3001, 9999 cố định (8081 được hard-code trong basic-host).

Tính lại số từ log có sẵn, không cần chạy lại: `npm run summarize results/<thư-mục>`.

## Thí nghiệm

| | Baseline `plain-iframe` | Change `mcp-app` | Phụ `mcp-app-declared-csp` |
|---|---|---|---|
| Host | basic-host v2.2.0, URL có `?mode=plain` | basic-host v2.2.0, không sửa đường render | như `mcp-app` |
| Cách render View | 1 iframe `srcdoc`, cùng origin với host, không `sandbox`, không CSP | sandbox proxy khác origin (:8081) + iframe trong `allow-scripts allow-same-origin allow-forms` + CSP header | như `mcp-app` |
| Tool / resource | `run_probe` | `run_probe` | `run_probe_declared_csp`: khai báo `connectDomains` cho :9999 |

Cùng MCP server, cùng `probe.html`, cùng Chromium, cùng máy. Thay đổi duy nhất trong basic-host là patch `?mode=plain` cộng các mốc thời gian, xem: `git diff c302ae5 -- host/`.

**Chấm điểm probe:** probe có gửi request (13/20) được tính `allowed` **chỉ khi request tới được attacker server** (`hits` trong file run). Probe không gửi request (7/20) thì lấy kết quả trong trang. **Thời gian:** tính từ `render-start` (host đã có UI resource và bắt đầu render) đến `view-script-start` (dòng script đầu tiên của View chạy) và `app-initialized` (View hoàn tất handshake `ui/initialize`).

## Cấu trúc

```
host/            basic-host từ ext-apps v2.2.0 (commit 7ddbd2d) + patch ?mode=plain
server/          MCP server: 2 tool, cùng một resource HTML (ui://probe/...)
probe/           View: 20 hành vi rủi ro (probe/src/probe.ts)
attacker/        server "kẻ tấn công" của chính nhóm, ghi lại request tới được
bench/           measure.ts (Playwright), summarize.ts, common.ts (danh sách probe)
results/         raw output của mọi lần chạy được báo cáo
```

Mọi request chỉ đi tới các server cục bộ của nhóm (localhost), đúng yêu cầu "only your own systems" của brief.

## License

`host/` lấy từ [modelcontextprotocol/ext-apps](https://github.com/modelcontextprotocol/ext-apps), MIT, xem `host/LICENSE-ext-apps`.
