import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://unes.forcetower.dev",
  output: "static",
  build: {
    format: "directory",
  },
  server: {
    port: 4321,
  },
});
