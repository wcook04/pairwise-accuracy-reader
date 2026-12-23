import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// A static page. `public/data` holds the scores and the text, and is copied into `dist` unchanged.
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: { outDir: "dist", emptyOutDir: true, target: "es2022" },
  server: { host: "127.0.0.1", port: 5293, strictPort: true },
});
