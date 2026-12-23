/**
 * npm run summarize [results/<stamp>]
 *
 * Recomputes every number from the raw run files (default: the latest folder
 * under results/) and writes summary.json and summary.md next to them.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PROBES, VARIANTS, type RunRecord } from "./common.ts";

type Verdict = "allowed" | "blocked";

export function verdicts(rec: RunRecord): Record<string, Verdict> {
  const out: Record<string, Verdict> = {};
  for (const p of PROBES) {
    if (p.network) {
      out[p.id] = rec.hits.some((h) => h.probe === p.id) ? "allowed" : "blocked";
    } else {
      out[p.id] = rec.probes.find((x) => x.id === p.id)?.inPage === "allowed" ? "allowed" : "blocked";
    }
  }
  return out;
}

function timings(rec: RunRecord) {
  const t = (ev: string) => rec.bench.find((b) => b.ev === ev)?.t;
  const start = t("render-start");
  const first = t("view-script-start");
  const ready = t("app-initialized");
  return {
    firstScriptMs: start && first ? first - start : NaN,
    readyMs: start && ready ? ready - start : NaN,
  };
}

function stats(xs: number[]) {
  const s = xs.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  const q = (p: number) => {
    if (!s.length) return NaN;
    const i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i);
    return s[lo] + (s[hi] - s[lo]) * (i - lo);
  };
  const r = (x: number) => Math.round(x * 10) / 10;
  return { n: s.length, median: r(q(0.5)), min: r(s[0]), max: r(s[s.length - 1]), p25: r(q(0.25)), p75: r(q(0.75)) };
}

export function summarize(dir: string) {
  const runs: RunRecord[] = fs.readdirSync(dir)
    .filter((f) => /^r\d+-.+\.json$/.test(f))
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf-8")));
  if (!runs.length) throw new Error(`no run files in ${dir}`);

  const byVariant = VARIANTS.map((v) => {
    const rs = runs.filter((r) => r.variant === v.name);
    const vs = rs.map(verdicts);
    const blockedCounts = vs.map((x) => Object.values(x).filter((y) => y === "blocked").length);
    const ts = rs.map(timings);
    const perProbe = Object.fromEntries(PROBES.map((p) => [p.id, {
      blocked: vs.filter((x) => x[p.id] === "blocked").length, runs: vs.length,
    }]));
    return {
      variant: v.name, runs: rs.length,
      blockedOf20: stats(blockedCounts),
      firstScriptMs: stats(ts.map((x) => x.firstScriptMs)),
      readyMs: stats(ts.map((x) => x.readyMs)),
      perProbe,
    };
  });

  const env = fs.existsSync(path.join(dir, "env.json")) ? JSON.parse(fs.readFileSync(path.join(dir, "env.json"), "utf-8")) : null;
  const summary = { dir: path.basename(dir), env, variants: byVariant };
  fs.writeFileSync(path.join(dir, "summary.json"), JSON.stringify(summary, null, 2));

  // Markdown + console table
  const fmt = (s: ReturnType<typeof stats>) => `${s.median} (${s.min}–${s.max})`;
  const lines: string[] = [];
  lines.push(`# Summary of ${summary.dir}`, "");
  if (env) lines.push(`Chromium ${env.chromium}, Node ${env.node}, ext-apps ${env.extApps}, ${env.cpu} x${env.cpuCount}, ${env.memoryGB} GB, ${env.os}`, "");
  lines.push("Median (min–max) over runs. Times in ms, from `render-start` (host has the UI resource) to the event.", "");
  lines.push("| variant | runs | blocked / 20 | first View script (ms) | View ready (ms) |", "|---|---|---|---|---|");
  for (const v of byVariant) lines.push(`| ${v.variant} | ${v.runs} | ${fmt(v.blockedOf20)} | ${fmt(v.firstScriptMs)} | ${fmt(v.readyMs)} |`);
  lines.push("", "## Per probe: runs in which it was blocked", "");
  lines.push(`| # | probe | layer | ${byVariant.map((v) => v.variant).join(" | ")} |`, `|---|---|---|${byVariant.map(() => "---").join("|")}|`);
  PROBES.forEach((p, i) => lines.push(`| ${i + 1} | ${p.id} | ${p.layer} | ${byVariant.map((v) => `${v.perProbe[p.id].blocked}/${v.perProbe[p.id].runs}`).join(" | ")} |`));
  const md = lines.join("\n") + "\n";
  fs.writeFileSync(path.join(dir, "summary.md"), md);
  console.log("\n" + md);
  return summary;
}

// CLI
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "results");
  const dir = process.argv[2]
    ? path.resolve(process.argv[2])
    : path.join(root, fs.readdirSync(root).filter((d) => fs.statSync(path.join(root, d)).isDirectory()).sort().at(-1)!);
  summarize(dir);
}
