/**
 * node slides/build.mjs
 *
 * Builds slides/slides.html and slides.pdf (repo root). Timings,
 * blocked counts and the probe matrix are read from the results folder below.
 * Typed by hand: the 13/7 split of probes, the run order (slide 5),
 * "13 hits" and "4" (slide 6), "4 kênh" (slide 9).
 */
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const RUN = "results/2026-12-26T12-50-52Z";
const DIR = path.join(ROOT, RUN);

// ---------------------------------------------------------------- data
const readJson = (f) => JSON.parse(fs.readFileSync(path.join(DIR, f), "utf-8"));
const summary = readJson("summary.json");
const env = summary.env;
const [PLAIN, APP, CSP] = ["plain-iframe", "mcp-app", "mcp-app-declared-csp"];
const V = Object.fromEntries(summary.variants.map((v) => [v.variant, v]));
const probeIds = Object.keys(V[APP].perProbe);
const runs = fs.readdirSync(DIR).filter((f) => /^r\d+-.+\.json$/.test(f)).map(readJson);

const vn = (x) => String(x).replace(".", ",");
const range = (s) => `${vn(s.min)}–${vn(s.max)}`;
const delta = (k) => vn((V[APP][k].median - V[PLAIN][k].median).toFixed(1));
const isBlocked = (variant, id) => {
  const { blocked, runs: n } = V[variant].perProbe[id];
  if (blocked !== 0 && blocked !== n) throw new Error(`${variant}/${id} is mixed (${blocked}/${n}): the matrix cannot show it`);
  return blocked === n;
};
const samples = (variant, ev) => runs.filter((r) => r.variant === variant).map((r) => {
  const t = (name) => r.bench.find((b) => b.ev === name).t;
  return t(ev) - t("render-start");
});
const runLine = (id) => {
  const r = runs.find((x) => x.runId === id);
  return `  ${id.padEnd(28)} probes=${r.probes.length} hits=${r.hits.length}`;
};

// ---------------------------------------------------------------- pieces
const LABEL = {
  "read-host-dom": "đọc DOM host", "read-host-localstorage": "đọc localStorage", "read-host-cookie": "đọc cookie",
  "nested-iframe": "iframe lồng", "form-post": "gửi form", "clipboard-write": "clipboard", "base-uri": "base href",
  "top-navigation": "chuyển trang host", beacon: "sendBeacon", img: "ảnh ngoài", script: "script ngoài",
  stylesheet: "CSS ngoài", font: "font ngoài", xhr: "XHR", websocket: "WebSocket",
};

/** One column per probe, one row per variant. State is written in the cell, not only coloured. */
function matrix(rows) {
  const heads = probeIds.map((id) => `<div class="mh"><span>${LABEL[id] ?? id}</span></div>`).join("");
  const body = rows.map(([variant, name]) => `
    <div class="mr"><b>${name}</b><span>chặn ${vn(V[variant].blockedOf20.median)}/20</span></div>
    ${probeIds.map((id) => (isBlocked(variant, id) ? `<div class="mc on">chặn</div>` : `<div class="mc off">lọt</div>`)).join("")}`).join("");
  return `<div class="matrix"><div></div>${heads}${body}</div>`;
}

/** Every run as a dot, the median as a labelled tick. Both panels share one ms axis. */
function stripPlot() {
  const W = 1140, X0 = 190, X1 = 1110, MAX = 400;
  const x = (ms) => X0 + (ms / MAX) * (X1 - X0);
  const panel = (title, key, ev, top) => {
    const row = (variant, name, cls, y) => {
      const s = V[variant][key];
      return `<text x="${X0 - 16}" y="${y + 6}" text-anchor="end" class="t">${name}</text>
        ${samples(variant, ev).map((ms) => `<circle cx="${x(ms).toFixed(1)}" cy="${y}" r="7" class="${cls}"/>`).join("")}
        <line x1="${x(s.median)}" x2="${x(s.median)}" y1="${y - 17}" y2="${y + 17}" class="med"/>
        <text x="${x(s.median)}" y="${y - 23}" text-anchor="middle" class="v">${vn(s.median)}</text>`;
    };
    return `<text x="0" y="${top}" class="pt">${title}</text>
      ${row(PLAIN, "iframe thường", "d0", top + 56)}${row(APP, "MCP App", "d1", top + 118)}`;
  };
  const ticks = [0, 100, 200, 300, 400];
  return `<svg viewBox="0 0 ${W} 372" width="${W}" height="372">
    ${ticks.map((t) => `<line x1="${x(t)}" x2="${x(t)}" y1="24" y2="340" class="g"/><text x="${x(t)}" y="364" text-anchor="middle" class="a">${t}${t === MAX ? " ms" : ""}</text>`).join("")}
    ${panel("Script đầu tiên của View chạy", "firstScriptMs", "view-script-start", 12)}
    ${panel("View sẵn sàng", "readyMs", "app-initialized", 190)}
  </svg>`;
}

// ---------------------------------------------------------------- slides
const SUM = `${RUN}/summary.md`;
const slides = [
  { cls: "title", src: "github.com/Nat90711/mcp-apps-sandbox-study", html: `
    <p class="kicker">Seminar A2 · MCP Apps</p>
    <h1>MCP App so với iframe thường: sandbox chặn được bao nhiêu, và tốn bao nhiêu ms?</h1>
    <p class="q">Rendering a tool result as an MCP App instead of a plain iframe: how many of 20 risky browser actions does the host sandbox block, and how many ms does it add to first render?</p>
    <p class="who">23120353 · 23120394 · 23120396</p>` },

  { h: "Với MCP App, host chạy HTML do người khác viết", src: "MCP Apps spec, stable 2026-01-26 (SEP-1865), đọc 24/12/2026 · kiểm tra lại 27/12/2026", html: `
    <div class="flow">
      <div class="box"><b>MCP server</b><span>Tool khai báo giao diện bằng địa chỉ <code>ui://…</code></span></div>
      <i>→</i>
      <div class="box"><b>Host</b><span>Ứng dụng chat gọi tool rồi tải HTML đó về</span></div>
      <i>→</i>
      <div class="box hot"><b>View</b><span>HTML chạy trong iframe, ngay trong khung chat</span></div>
    </div>
    <p class="lead">Nếu HTML đó có ý xấu và không bị giới hạn, nó có thể:</p>
    <ul class="cols">
      <li>gửi dữ liệu ra server lạ</li><li>đọc cookie và localStorage của host</li>
      <li>dùng camera, vị trí, clipboard</li><li>mở popup hoặc chuyển hướng cả trang</li>
    </ul>` },

  { h: "Hai bên chỉ khác nhau ở đường render", src: "host/src/implementation.ts, host/serve.ts · git diff c302ae5 -- host/", html: `
    <div class="two">
      <div><h3>Baseline: iframe thường (<code>?mode=plain</code>)</h3>
        <div class="nest">Host <code>localhost:18080</code>
          <div class="nest hot">View<small>cùng origin với host, không sandbox, không CSP</small></div></div></div>
      <div><h3>Change: MCP App (mặc định)</h3>
        <div class="nest">Host <code>localhost:18080</code>
          <div class="nest safe">Sandbox proxy <code>localhost:8081</code><small>khác origin, gắn HTTP header CSP</small>
            <div class="nest safe">View<small>iframe trong, <code>sandbox="allow-scripts allow-same-origin allow-forms"</code></small></div></div></div></div>
    </div>
    <p class="lead"><b>Giữ cố định:</b> MCP server, tool <code>run_probe</code>, file <code>probe.html</code>, host, Chromium, máy đo và bí mật đặt sẵn trên host.</p>` },

  { h: "20 hành vi rủi ro: chấm 13 hành vi mạng bằng server log của nhóm", src: "bench/common.ts · attacker/server.js · probe/src/probe.ts", html: `
    <div class="two">
      <div><h3>Cách đếm hành vi bị chặn (/20)</h3><ul>
        <li><b>13 hành vi gửi request:</b> chỉ tính <i>lọt</i> khi request tới được attacker server (<code>:9999</code>, chạy localhost), vì trang không phải lúc nào cũng biết request đã bị chặn</li>
        <li><b>7 hành vi nội trang:</b> đọc DOM, localStorage, cookie của host; <code>eval</code>, clipboard, camera, geolocation</li></ul></div>
      <div><h3>Cách đo độ trễ render (ms)</h3><ul>
        <li><b>Bắt đầu (<code>render-start</code>):</b> host đã có HTML resource và bắt đầu render</li>
        <li><b>Mốc 1:</b> dòng script đầu tiên của View chạy (<code>view-script-start</code>)</li>
        <li><b>Mốc 2:</b> View xong bắt tay <code>ui/initialize</code> (<code>app-initialized</code>)</li></ul></div>
    </div>` },

  { h: `Kiểm soát phép đo: ${env.rounds} vòng xoay thứ tự, mỗi lần một Chromium mới`, src: `bench/measure.ts · ${RUN}/env.json`, html: `
    <div class="two">
      <div><h3>Thứ tự chạy xoay vòng (${runs.length} lần chạy)</h3><ul>
        <li><b>Vòng 1, 4, 7, 10:</b> plain → MCP App → +CSP</li>
        <li><b>Vòng 2, 5, 8:</b> MCP App → +CSP → plain</li>
        <li><b>Vòng 3, 6, 9:</b> +CSP → plain → MCP App</li></ul>
        <p class="note">Không biến thể nào luôn chạy đầu hoặc cuối vòng.</p></div>
      <div><h3>Môi trường</h3><ul>
        <li><b>Cache lạnh:</b> mỗi lần chạy mở một Chromium mới, storage trống</li>
        <li><b>Tất cả chạy cục bộ:</b> host <code>:18080</code>, proxy <code>:8081</code>, MCP <code>:3001</code>, attacker <code>:9999</code></li>
        <li><b>Đối chứng phụ (+CSP):</b> tool <code>run_probe_declared_csp</code> khai báo <code>connectDomains</code> cho <code>:9999</code></li></ul></div>
    </div>
    <p class="note">Node ${env.node} · Chromium ${env.chromium} (Playwright ${env.playwright}) · ext-apps ${env.extApps} · Intel Core i5-1135G7 · RAM ${env.memoryGB} GB · Windows 11</p>` },

  { h: "Chạy lại toàn bộ phép đo bằng một lệnh duy nhất", src: `${RUN}/r01-*.json, r02-*.json, r03-*.json`, html: `
    <pre><b>&gt; npm run measure</b>
Results -&gt; ${RUN.replace("/", "\\")}  (${env.rounds} rounds x 3 variants, 20 probes)
${[`r01-${PLAIN}`, `r01-${APP}`, `r01-${CSP}`, `r02-${APP}`, `r02-${CSP}`, `r02-${PLAIN}`, `r03-${CSP}`, `r03-${PLAIN}`, `r03-${APP}`].map(runLine).join("\n")}
  …</pre>
    <p class="lead"><code>hits</code> là số request tới được attacker server: iframe thường để lọt cả 13, MCP App là 0, và bản khai báo <code>connectDomains</code> lọt đúng 4.</p>` },

  { h: `MCP App chặn ${V[APP].blockedOf20.median}/20 hành vi, iframe thường không chặn gì`, src: SUM, html: `
    ${matrix([[PLAIN, "iframe thường"], [APP, "MCP App"]])}
    <p class="lead">Chỉ <code>eval</code> lọt, do CSP của basic-host (<code>host/serve.ts</code>) có <code>'unsafe-eval'</code>. Cả ${env.rounds}/${env.rounds} vòng đều cho kết quả giống nhau.</p>` },

  { h: `Đổi lại, View chạy script đầu tiên chậm hơn ${delta("firstScriptMs")} ms`, src: `${SUM} · mỗi chấm là một lần chạy, vạch đen là median`, html: `
    ${stripPlot()}
    <table><tr><th>Median (min–max), ms</th><th>iframe thường</th><th>MCP App</th><th>Chênh lệch median</th></tr>
      ${[["Script đầu tiên", "firstScriptMs"], ["View sẵn sàng", "readyMs"]].map(([n, k]) => `<tr><td>${n}</td><td>${vn(V[PLAIN][k].median)} (${range(V[PLAIN][k])})</td><td>${vn(V[APP][k].median)} (${range(V[APP][k])})</td><td><b>+${delta(k)}</b></td></tr>`).join("")}</table>` },

  { h: "Cái giá cấu hình: khai báo API mở lại 4 kênh gửi dữ liệu", src: `${SUM} · server/probe-server.ts`, html: `
    ${matrix([[APP, "MCP App"], [CSP, "Có khai báo"]])}
    <p class="lead">Khai báo <code>connectDomains</code> cho <code>:9999</code> làm mức chặn giảm từ ${V[APP].blockedOf20.median}/20 xuống ${V[CSP].blockedOf20.median}/20 (mở lại <code>fetch</code>, <code>XHR</code>, <code>WebSocket</code>, <code>sendBeacon</code>). Ngoài ra, app mất clipboard, camera, geolocation nếu không xin <code>permissions</code>.</p>` },

  { h: "Khi nào KHÔNG nên dùng, và giới hạn của phép đo", src: "REPORT.md §6, §7 · ghi chú phát hành ext-apps v2.1.0", html: `
    <div class="two">
      <div><h3>Không nên dùng khi</h3><ul>
        <li>Kết quả chỉ là văn bản / Markdown, không cần UI tương tác</li>
        <li>HTML do chính mình viết, tin cậy hoàn toàn và nhạy cảm từng chục ms</li>
        <li>Hạ tầng không thể tách thêm một origin riêng cho sandbox proxy</li></ul></div>
      <div><h3>Giới hạn (yếu tố có thể đổi kết quả)</h3><ul>
        <li>Chỉ đo <code>basic-host</code> trên Chromium; host thật có thể khác</li>
        <li>CSP của <code>basic-host</code> lỏng hơn mặc định trong spec (<code>'unsafe-eval'</code>, <code>connect-src 'self'</code>)</li>
        <li>Bản draft của spec không còn bắt buộc double iframe</li>
        <li>Chạy localhost (không có độ trễ mạng); 20 probe chưa phủ hết mọi tấn công</li></ul></div>
    </div>` },

  { h: "Khuyến nghị: dùng MCP App cho mọi HTML không do mình kiểm soát", src: SUM, html: `
    <div class="big"><div><b>${V[APP].blockedOf20.median}/20</b><span>hành vi bị chặn, so với ${V[PLAIN].blockedOf20.median}/20 ở iframe thường</span></div>
      <div><b>+${delta("firstScriptMs")} ms</b><span>tới script đầu tiên: ${vn(V[APP].firstScriptMs.median)} (${range(V[APP].firstScriptMs)}) so với<br>${vn(V[PLAIN].firstScriptMs.median)} (${range(V[PLAIN].firstScriptMs)})</span></div></div>
    <ul>
      <li><b>Người viết app:</b> không khai báo CSP nếu không gọi API; nếu cần thì chỉ khai báo tối thiểu <code>connectDomains</code> và <code>permissions</code></li>
      <li><b>Người viết host:</b> bỏ <code>'unsafe-eval'</code> trong <code>host/serve.ts</code> nếu app không cần, và kiểm duyệt kỹ domain được xin trước khi cấp phép</li>
    </ul>` },
];

// ---------------------------------------------------------------- output
const css = `
@page { size: 1280px 720px; margin: 0 }
:root { --ink:#191919; --ink2:#5c5c5c; --line:#c2c2c2; --grid:#e7e7e7; --blue:#257de0; --blue-ink:#0e3d7e; --blue-bg:#e3effd; --red:#c42f30; --red-bg:#fdeceb }
* { box-sizing: border-box }
body { margin: 0; color: var(--ink); background: #fff; font: 26px/1.42 "Segoe UI", system-ui, sans-serif; -webkit-print-color-adjust: exact }
section { width: 1280px; height: 720px; padding: 52px 64px 64px; position: relative; overflow: hidden; break-after: page; display: flex; flex-direction: column }
section:last-child { break-after: auto }
h2 { font-size: 40px; line-height: 1.2; margin: 0 0 28px; font-weight: 650; text-wrap: balance }
h3 { font-size: 26px; margin: 0 0 16px; font-weight: 650 }
footer { position: absolute; left: 64px; right: 64px; bottom: 24px; display: flex; justify-content: space-between; font-size: 15px; color: var(--ink2) }
code, pre { font-family: Consolas, monospace; font-size: .92em }
ul { margin: 0; padding-left: 26px } li { margin: 0 0 14px }
.lead { margin: 36px 0 0 } .note { margin: 14px 0 0; font-size: 20px; color: var(--ink2) }
.title { justify-content: center } .title h1 { font-size: 54px; line-height: 1.15; margin: 0 0 30px; font-weight: 680; text-wrap: balance }
.kicker { margin: 0 0 18px; color: var(--ink2) } .q { margin: 0 0 40px; max-width: 980px; color: var(--ink2) } .who { margin: 0; font-weight: 600 }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 56px }
.cols { columns: 2; column-gap: 56px; margin-top: 18px } .cols li { break-inside: avoid }
.flow { display: grid; grid-template-columns: 1fr auto 1fr auto 1fr; gap: 20px; align-items: stretch; margin-top: 12px }
.flow i { font-style: normal; font-size: 36px; align-self: center; color: var(--ink2) }
.box { border: 2px solid var(--line); border-radius: 8px; padding: 22px 24px } .box b { display: block; font-size: 32px; margin-bottom: 8px } .box span { font-size: 25px }
.nest { border: 2px solid var(--line); border-radius: 8px; padding: 16px 20px; font-weight: 600 } .nest .nest { margin-top: 14px } .nest small { display: block; font-size: 21px; font-weight: 400 } .nest code { font-weight: 400 }
.hot { border-color: var(--red); background: var(--red-bg) } .safe { border-color: var(--blue); background: var(--blue-bg) } .safe .safe { background: #fff }
pre { background: #f5f5f5; border-radius: 8px; padding: 24px 28px; margin: 0; font-size: 20px; line-height: 1.42 }
.matrix { display: grid; grid-template-columns: 172px repeat(20, 1fr); gap: 4px; align-items: center; margin-top: 4px }
.mh { height: 158px; position: relative } .mh span { position: absolute; bottom: 6px; left: 50%; writing-mode: vertical-rl; transform: translateX(-50%) rotate(180deg); font-size: 18px; line-height: 1; white-space: nowrap }
.mr { line-height: 1.25 } .mr b { display: block; font-size: 20px } .mr span { font-size: 18px; color: var(--ink2) }
.mc { height: 80px; border-radius: 4px; display: grid; place-items: center; font-size: 15px } .on { background: var(--blue-bg); color: var(--blue-ink) } .off { background: var(--red); color: #fff; font-weight: 650 }
svg { overflow: visible } svg text { font-family: "Segoe UI", system-ui, sans-serif; fill: var(--ink) } .pt { font-size: 19px; font-weight: 650 } .t { font-size: 19px } .v { font-size: 18px; font-weight: 650; paint-order: stroke; stroke: #fff; stroke-width: 6px } svg .a { font-size: 16px; fill: var(--ink2) }
.g { stroke: var(--grid) } .med { stroke: var(--ink); stroke-width: 3 } .d0 { fill: #5c5c5c; fill-opacity: .45; stroke: #5c5c5c } .d1 { fill: var(--blue); fill-opacity: .45; stroke: var(--blue) }
table { border-collapse: collapse; width: 100%; margin-top: 14px; font-size: 19px } th, td { text-align: left; padding: 5px 12px 5px 0; border-bottom: 1px solid var(--grid) } th { font-weight: 600; color: var(--ink2) }
.big { display: grid; grid-template-columns: 1fr 1fr; gap: 56px; margin: 0 0 40px } .big b { display: block; font-size: 80px; line-height: 1.1; font-weight: 680 } .big span { font-size: 24px; color: var(--ink2) }
`;
const html = `<!DOCTYPE html>
<html lang="vi"><head><meta charset="UTF-8"><title>MCP App so với iframe thường</title><style>${css}</style></head><body>
${slides.map((s, i) => `<section class="${s.cls ?? ""}">${s.h ? `<h2>${s.h}</h2>` : ""}${s.html}
<footer><span>${s.src}</span><span>${i + 1}/${slides.length}</span></footer></section>`).join("\n")}
</body></html>
`;
const htmlFile = path.join(HERE, "slides.html");
fs.writeFileSync(htmlFile, html);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto(pathToFileURL(htmlFile).href);
// Content must stay above the footer; a slide that overflows fails the build.
const over = await page.$$eval("section", (els) => els.flatMap((el, i) => {
  const limit = el.querySelector("footer").getBoundingClientRect().top;
  const bottom = Math.max(...[...el.children].filter((c) => c.tagName !== "FOOTER").map((c) => c.getBoundingClientRect().bottom));
  return bottom > limit - 16 ? [`slide ${i + 1}: ${Math.round(bottom - limit)}px too tall`] : [];
}));
if (over.length) { await browser.close(); throw new Error(over.join("\n")); }
await page.pdf({ path: path.join(ROOT, "slides.pdf"), preferCSSPageSize: true, printBackground: true });
await browser.close();
console.log(`slides.pdf: ${slides.length} slides, numbers from ${RUN}`);
