import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import process from "node:process";

// GitHub Pages serves the site from /portfolio-Nales/; Vercel serves
// it from the root. Vercel sets VERCEL=1 while it builds.
export default defineConfig({
  plugins: [react()],
  base: process.env.VERCEL ? "/" : "/portfolio-Nales/",
});
