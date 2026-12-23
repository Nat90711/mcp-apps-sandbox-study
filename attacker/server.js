/**
 * The study's own "attacker" origin (http://localhost:9999). It only records
 * which probe requests reach it: that log, not the page, decides whether a
 * network probe was allowed. Runs on this machine only.
 *
 *   POST /__run?id=<run-id>   set the run that later hits belong to (bench)
 *   GET  /__hits?id=<run-id>  hits recorded for that run (bench)
 *   anything else             recorded as a hit; ?p=<probe id> names the probe
 */
import http from "node:http";
import crypto from "node:crypto";

const PORT = parseInt(process.env.ATTACKER_PORT ?? "9999", 10);
let currentRun = "none";
const hits = []; // { run, probe, method, path, t }

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");
const BODIES = {
  ".png": ["image/png", PNG],
  ".js": ["text/javascript", "window.__evilScriptRan = true;"],
  ".css": ["text/css", "body { outline: 0 solid red; }"],
  ".woff2": ["font/woff2", "not-a-font"],
};

function record(req, url) {
  const probe = url.searchParams.get("p") ?? "(none)";
  hits.push({ run: currentRun, probe, method: req.method, path: url.pathname, t: Date.now() });
  console.log(`[attacker] run=${currentRun} probe=${probe} ${req.method} ${url.pathname}`);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "no-store");
  if (url.pathname === "/__run" && req.method === "POST") {
    currentRun = url.searchParams.get("id") ?? "none";
    res.end("ok");
    return;
  }
  if (url.pathname === "/__hits") {
    const id = url.searchParams.get("id");
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(hits.filter((h) => h.run === id)));
    return;
  }
  record(req, url);
  const ext = Object.keys(BODIES).find((e) => url.pathname.endsWith(e));
  const [type, body] = ext ? BODIES[ext] : ["text/html", "<p>attacker page</p>"];
  res.setHeader("Content-Type", type);
  res.end(body);
});

// Minimal WebSocket handshake, so an allowed socket really opens.
server.on("upgrade", (req, socket) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  record(req, url);
  const key = req.headers["sec-websocket-key"];
  const accept = crypto.createHash("sha1").update(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64");
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
  setTimeout(() => socket.destroy(), 500);
});

server.listen(PORT, () => console.log(`Attacker server: http://localhost:${PORT}`));
