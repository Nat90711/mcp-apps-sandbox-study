import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// Bundles probe.html + the App SDK into one self-contained HTML file,
// which the MCP server returns as the ui:// resource.
export default defineConfig({
  plugins: [viteSingleFile()],
  build: { rollupOptions: { input: process.env.INPUT ?? "probe.html" }, outDir: "dist", emptyOutDir: true, minify: false },
});
