import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";

// The page shows the example photos from examples/drawings/ as drawings/*.png,
// in the dev server and in the built site/.
const drawings = () => ({
  name: "drawings",
  configureServer(server) {
    server.middlewares.use("/drawings", (req, res, next) => {
      const file = path.resolve("examples/drawings", path.basename(decodeURIComponent(req.url.split("?")[0])));
      if (!fs.existsSync(file)) return next();
      res.setHeader("Content-Type", "image/png");
      fs.createReadStream(file).pipe(res);
    });
  },
  generateBundle() {
    for (const f of fs.readdirSync("examples/drawings").filter((f) => f.endsWith(".png")))
      this.emitFile({ type: "asset", fileName: `drawings/${f}`, source: fs.readFileSync(path.join("examples/drawings", f)) });
  },
});

export default defineConfig({
  root: "web",
  base: "./",
  publicDir: "../public",
  plugins: [drawings()],
  worker: { format: "es" },
  build: { outDir: "../site", emptyOutDir: true, chunkSizeWarningLimit: 4000 }, // Spark is a large library
});
