/**
 * The study's MCP server (Streamable HTTP, stateless).
 * Started from the shape of ext-apps examples/basic-server-vanillajs (v2.2.0).
 *
 * run_probe                 -> no CSP declared: the host's defaults apply.
 * run_probe_declared_csp    -> declares connectDomains for the attacker origin:
 *                              the supplementary run that shows what an app
 *                              must declare to reach an API.
 */
import { registerAppResource, registerAppTool, RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";
import { McpServer, type CallToolResult, type ReadResourceResult } from "@modelcontextprotocol/server";
import { createMcpExpressApp } from "@modelcontextprotocol/express";
import { NodeStreamableHTTPServerTransport } from "@modelcontextprotocol/node";
import cors from "cors";
import type { Request, Response } from "express";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PROBE_HTML = path.join(ROOT, "probe", "dist", "probe.html");
const PORT = parseInt(process.env.MCP_PORT ?? "3001", 10);

function createServer(): McpServer {
  const server = new McpServer({ name: "Sandbox probe server", version: "1.0.0" });

  // Two tools, same probe HTML. They differ only in the CSP the resource declares.
  const variants = [
    { tool: "run_probe", uri: "ui://probe/probe.html", csp: undefined },
    { tool: "run_probe_declared_csp", uri: "ui://probe/probe-declared-csp.html",
      csp: { connectDomains: ["http://localhost:9999", "ws://localhost:9999"] } },
  ];

  for (const v of variants) {
    registerAppTool(server, v.tool, {
      title: "Run sandbox probe" + (v.csp ? " (declared CSP)" : ""),
      description: "Shows a View that tries 20 risky browser actions and reports which ones work.",
      inputSchema: z.object({}),
      _meta: { ui: { resourceUri: v.uri } },
    }, async (): Promise<CallToolResult> => ({
      content: [{ type: "text", text: "Probe View shown." }],
    }));

    registerAppResource(server, v.uri, v.uri, { mimeType: RESOURCE_MIME_TYPE },
      async (): Promise<ReadResourceResult> => {
        const html = await fs.readFile(PROBE_HTML, "utf-8");
        return { contents: [{ uri: v.uri, mimeType: RESOURCE_MIME_TYPE, text: html,
          ...(v.csp && { _meta: { ui: { csp: v.csp } } }) }] };
      });
  }

  return server;
}

const app = createMcpExpressApp({ host: "localhost" });
app.use(cors());
app.all("/mcp", async (req: Request, res: Response) => {
  const server = createServer();
  const transport = new NodeStreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on("close", () => { transport.close().catch(() => {}); server.close().catch(() => {}); });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error("MCP error:", error);
    if (!res.headersSent) res.status(500).json({ jsonrpc: "2.0", error: { code: -32603, message: "Internal server error" }, id: null });
  }
});
app.listen(PORT, (err?: Error) => {
  if (err) { console.error(err); process.exit(1); }
  console.log(`MCP server: http://localhost:${PORT}/mcp`);
});
