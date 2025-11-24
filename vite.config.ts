import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import fs from "fs";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Load additional VITE_* env vars from env.txt (if present)
  const envTxtPath = path.resolve(__dirname, "./env.txt");
  const injectedEnv: Record<string, string> = {};
  if (fs.existsSync(envTxtPath)) {
    const raw = fs.readFileSync(envTxtPath, "utf-8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const match = trimmed.match(/^(VITE_[A-Z0-9_]+)\s*=\s*\"?(.*?)\"?$/i);
      if (match) {
        const key = match[1];
        const val = match[2];
        injectedEnv[key] = val;
      }
    }
  }

  const defineEnv = Object.fromEntries(
    Object.entries(injectedEnv).map(([k, v]) => [
      `import.meta.env.${k}`,
      JSON.stringify(v),
    ]),
  );

  return ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  define: {
    ...defineEnv,
  },
  });
});
