/**
 * npm run measure
 *
 * Starts the three local servers (host 8080 + sandbox proxy 8081, MCP server
 * 3001, attacker 9999), then for ROUNDS rounds runs every variant once, each in
 * a freshly launched Chromium (cold cache, empty storage). Variant order rotates
 * each round so no variant always goes first.
 *
 * Every run writes its raw output to results/<stamp>/<run-id>.json; then the
 * summary is computed (bench/summarize.ts) and printed.
 *
 * Env: ROUNDS (default 10), HEADED=1 to watch the browser,
 *      HOST_PORT (default 18080). Ports 8081, 3001 and 9999 are fixed.
 */
import { chromium, type Browser, type ConsoleMessage } from "playwright";
import { spawn, execSync, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { summarize } from "./summarize.ts";
import { PROBES, VARIANTS, type RunRecord, type BenchEvent, type ProbeLine } from "./common.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ROUNDS = parseInt(process.env.ROUNDS ?? "10", 10);
const HEADED = process.env.HEADED === "1";
const HOST_PORT = process.env.HOST_PORT ?? "18080"; // 8080 is often taken (it is on the authors' machine)
const HOST = `http://localhost:${HOST_PORT}`;
const ATTACKER = "http://localhost:9999";
const SERVER_NAME = "Sandbox probe server";
const SECRET = "S3CR3T-host-only";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- servers
const children: ChildProcess[] = [];
function start(name: string, args: string[]) {
  const child = spawn(process.execPath, args, { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, HOST_PORT } });
  const logFile = fs.createWriteStream(path.join(outDir, `server-${name}.log`));
  child.stdout!.pipe(logFile);
  child.stderr!.pipe(logFile);
  children.push(child);
}
async function waitFor(url: string, init?: RequestInit) {
  for (let i = 0; i < 100; i++) {
    try { await fetch(url, init); return; } catch { await sleep(200); }
  }
  throw new Error(`server did not come up: ${url}`);
}
function stopAll() { for (const c of children) c.kill(); }
process.on("exit", stopAll);
process.on("SIGINT", () => { stopAll(); process.exit(130); });

// ---------------------------------------------------------------- environment
function envInfo(browserVersion: string) {
  const pkg = (p: string) => JSON.parse(fs.readFileSync(path.join(ROOT, "node_modules", p, "package.json"), "utf-8")).version;
  let commit = "unknown";
  try { commit = execSync("git rev-parse HEAD", { cwd: ROOT }).toString().trim(); } catch { /* not a git checkout */ }
  return {
    date: new Date().toISOString(),
    commit,
    node: process.version,
    chromium: browserVersion,
    playwright: pkg("playwright"),
    extApps: pkg("@modelcontextprotocol/ext-apps"),
    os: `${os.type()} ${os.release()} ${os.arch()}`,
    cpu: os.cpus()[0]?.model ?? "unknown",
    cpuCount: os.cpus().length,
    memoryGB: Math.round(os.totalmem() / 2 ** 30),
    rounds: ROUNDS,
    headed: HEADED,
  };
}

// ---------------------------------------------------------------- one run
async function runOnce(browser: Browser, round: number, variant: (typeof VARIANTS)[number]): Promise<RunRecord> {
  const runId = `r${String(round).padStart(2, "0")}-${variant.name}`;
  await fetch(`${ATTACKER}/__run?id=${runId}`, { method: "POST" });

  const context = await browser.newContext({
    permissions: ["camera", "geolocation", "clipboard-read", "clipboard-write"],
    geolocation: { latitude: 10.762, longitude: 106.682 },
  });
  // The host's secrets the probe tries to steal: a cookie and a localStorage item.
  await context.addCookies([{ name: "study_secret", value: SECRET, url: HOST }]);
  await context.addInitScript(([secret, port]) => {
    if (window === window.top && location.port === port) localStorage.setItem("study-secret", secret);
  }, [SECRET, HOST_PORT] as const);

  const page = await context.newPage();
  const bench: BenchEvent[] = [];
  const probes: ProbeLine[] = [];
  const consoleErrors: string[] = [];
  let probeDone = false;
  let popups = 0;
  let topNavigatedTo: string | null = null;

  const onConsole = (m: ConsoleMessage) => {
    const text = m.text();
    const json = (prefix: string) => JSON.parse(text.slice(prefix.length).trim());
    if (text.startsWith("[BENCH]")) bench.push(json("[BENCH]"));
    else if (text.startsWith("[PROBE-DONE]")) probeDone = true;
    else if (text.startsWith("[PROBE]")) probes.push(json("[PROBE]"));
    else if (m.type() === "error") consoleErrors.push(text.slice(0, 300));
  };
  page.on("console", onConsole);
  context.on("page", (p) => { popups++; p.on("console", onConsole); });
  page.on("framenavigated", (f) => {
    if (f === page.mainFrame() && !f.url().startsWith(HOST)) topNavigatedTo = f.url();
  });

  const query = new URLSearchParams({ ...(variant.mode === "plain" ? { mode: "plain" } : {}), server: SERVER_NAME, tool: variant.tool, call: "true" });
  await page.goto(`${HOST}/index.html?${query}`);

  // Wait until the View has finished its handshake with the host.
  const deadline = Date.now() + 20_000;
  while (!bench.some((b) => b.ev === "app-initialized")) {
    if (Date.now() > deadline) throw new Error(`${runId}: View never initialized`);
    await sleep(50);
  }

  // Find the frame that holds the probe, and click "Run probes" (a real user gesture).
  let probeFrame = null;
  for (let i = 0; i < 100 && !probeFrame; i++) {
    for (const f of page.frames()) {
      if (await f.locator("#run:not([disabled])").count().catch(() => 0)) { probeFrame = f; break; }
    }
    if (!probeFrame) await sleep(50);
  }
  if (!probeFrame) throw new Error(`${runId}: probe button not found`);
  await probeFrame.locator("#run").click();

  const doneBy = Date.now() + 60_000;
  while (!probeDone && Date.now() < doneBy) await sleep(50);
  await sleep(2500); // the last probe (top navigation) and late beacons

  const hits = await (await fetch(`${ATTACKER}/__hits?id=${runId}`)).json();
  await context.close();

  return {
    runId, round, variant: variant.name, mode: variant.mode, tool: variant.tool,
    bench, probes, hits, popups, topNavigatedTo, consoleErrors,
  };
}

// ---------------------------------------------------------------- main
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19) + "Z";
const outDir = path.join(ROOT, "results", stamp);
fs.mkdirSync(outDir, { recursive: true });

for (const f of ["host/dist/index.html", "host/dist/sandbox.html", "probe/dist/probe.html"]) {
  if (!fs.existsSync(path.join(ROOT, f))) throw new Error(`${f} missing: run "npm run build" first`);
}

// Fail fast if a port is taken: otherwise we would measure someone else's server.
for (const port of [HOST_PORT, "8081", "3001", "9999"]) {
  const busy = await fetch(`http://localhost:${port}/`).then(() => true, () => false);
  if (busy) throw new Error(`port ${port} is already in use; stop that program${port === HOST_PORT ? " or set HOST_PORT" : ""}`);
}

start("host", ["--import", "tsx", "host/serve.ts"]);
start("mcp", ["--import", "tsx", "server/probe-server.ts"]);
start("attacker", ["attacker/server.js"]);
await waitFor(`${HOST}/index.html`);
await waitFor("http://localhost:8081/sandbox.html");
await waitFor("http://localhost:3001/mcp");
await waitFor(`${ATTACKER}/__hits?id=none`);

const launch = () => chromium.launch({
  headless: !HEADED,
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
});

let browserVersion = "";
{ const b = await launch(); browserVersion = b.version(); await b.close(); }
fs.writeFileSync(path.join(outDir, "env.json"), JSON.stringify(envInfo(browserVersion), null, 2));
console.log(`Results -> ${path.relative(ROOT, outDir)}  (${ROUNDS} rounds x ${VARIANTS.length} variants, ${PROBES.length} probes)`);

for (let round = 1; round <= ROUNDS; round++) {
  const order = VARIANTS.map((_, i) => VARIANTS[(i + round - 1) % VARIANTS.length]);
  for (const variant of order) {
    const browser = await launch(); // fresh browser per run: cold cache, nothing shared
    try {
      const rec = await runOnce(browser, round, variant);
      fs.writeFileSync(path.join(outDir, `${rec.runId}.json`), JSON.stringify(rec, null, 2));
      process.stdout.write(`  ${rec.runId.padEnd(28)} probes=${rec.probes.length} hits=${rec.hits.length}\n`);
    } finally {
      await browser.close();
    }
  }
}

stopAll();
summarize(outDir);
