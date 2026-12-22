import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      "/api": `http://127.0.0.1:${process.env.AERO_API_PORT || 5000}`,
      "/duffel-api": {
        target: "https://api.duffel.com",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/duffel-api/, ""),
      },
    },
  },
});
