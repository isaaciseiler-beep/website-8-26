import path from "path";
import react from "@vitejs/plugin-react-swc";
import { defineConfig } from "vite";

/** Builds chat-lab.html by itself into dist-lab, with addresses that work from any folder: npx vite build --config vite.lab.config.ts */
export default defineConfig({
  base: "./",
  publicDir: false,
  plugins: [react(), { name: "own-folder", generateBundle(_, bundle) {
    for (const file of Object.values(bundle)) if (file.type === "chunk") file.code = file.code.replace(/(["'`])\/(photo-strip|project-images)\//g, "$1./$2/");
  } }],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  build: { outDir: "dist-lab", rollupOptions: { input: "chat-lab.html" } },
});
