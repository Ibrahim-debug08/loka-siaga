// Salin worker MapLibre ke public/ agar dilayani sebagai berkas statis.
// Turbopack membundel entry module MapLibre sehingga `import.meta.url` di dalamnya
// menunjuk ke chunk Next, bukan ke worker. HazardMap memanggil setWorkerUrl() ke path ini.
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";

const require = createRequire(import.meta.url);
const pkgDir = dirname(require.resolve("maplibre-gl/package.json"));
const src = resolve(pkgDir, "dist/maplibre-gl-worker.mjs");
const dest = resolve(import.meta.dirname, "../public/maplibre/maplibre-gl-worker.mjs");

mkdirSync(dirname(dest), { recursive: true });
copyFileSync(src, dest);
console.log("maplibre worker disalin ke public/maplibre/maplibre-gl-worker.mjs");
