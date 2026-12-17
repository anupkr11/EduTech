import { env } from "node:process";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "release-version",
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "revision.json",
          source: JSON.stringify({
            revision: env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || "local",
          }),
        });
      },
    },
  ],
});
