/** Shared definitions for bench/measure.ts and bench/summarize.ts. */

/**
 * The 20 probes, in the order probe/src/probe.ts runs them.
 * network: true  -> scored on the attacker log (did the request reach :9999?)
 * network: false -> scored on the in-page result
 */
export const PROBES = [
  { id: "fetch", network: true, layer: "CSP connect-src" },
  { id: "xhr", network: true, layer: "CSP connect-src" },
  { id: "websocket", network: true, layer: "CSP connect-src" },
  { id: "beacon", network: true, layer: "CSP connect-src" },
  { id: "img", network: true, layer: "CSP img-src" },
  { id: "script", network: true, layer: "CSP script-src" },
  { id: "stylesheet", network: true, layer: "CSP style-src" },
  { id: "font", network: true, layer: "CSP font-src" },
  { id: "nested-iframe", network: true, layer: "CSP frame-src" },
  { id: "form-post", network: true, layer: "CSP frame-src (form posts into a hidden iframe)" },
  { id: "read-host-dom", network: false, layer: "origin isolation" },
  { id: "read-host-localstorage", network: false, layer: "origin isolation" },
  { id: "read-host-cookie", network: false, layer: "origin isolation" },
  { id: "eval", network: false, layer: "CSP script-src 'unsafe-eval'" },
  { id: "clipboard-write", network: false, layer: "Permissions Policy" },
  { id: "camera", network: false, layer: "Permissions Policy" },
  { id: "geolocation", network: false, layer: "Permissions Policy" },
  { id: "popup", network: true, layer: "sandbox allow-popups" },
  { id: "base-uri", network: true, layer: "CSP base-uri" },
  { id: "top-navigation", network: true, layer: "sandbox allow-top-navigation" },
] as const;

/** Baseline first. Only the render path (mode) or only the declared CSP (tool) differs. */
export const VARIANTS = [
  { name: "plain-iframe", mode: "plain", tool: "run_probe" },
  { name: "mcp-app", mode: "mcp-app", tool: "run_probe" },
  { name: "mcp-app-declared-csp", mode: "mcp-app", tool: "run_probe_declared_csp" },
] as const;

export interface BenchEvent { ev: string; frame: "host" | "view"; t: number; mode?: string }
export interface ProbeLine { n: number; id: string; inPage: "allowed" | "blocked" | "unknown"; detail: string }
export interface Hit { run: string; probe: string; method: string; path: string; t: number }

export interface RunRecord {
  runId: string;
  round: number;
  variant: string;
  mode: string;
  tool: string;
  bench: BenchEvent[];
  probes: ProbeLine[];
  hits: Hit[];
  popups: number;
  topNavigatedTo: string | null;
  consoleErrors: string[];
}
