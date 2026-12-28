import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { nodePolyfills } from "vite-plugin-node-polyfills";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: path.join(root, "playground"),
  plugins: [react(), nodePolyfills({ globals: { Buffer: true, global: true, process: true } })],
  resolve: {
    // 本包会以源码形式被 solskills.com 引入，内部只能用相对路径，不要加 "@/" 别名
    alias: [{ find: "@sol-tools/tools", replacement: path.join(root, "src") }],
  },
  css: {
    postcss: root,
  },
  server: {
    port: 5173,
    fs: { allow: [root] },
    watch: { usePolling: true, interval: 300 },
  },
});
