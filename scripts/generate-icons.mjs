import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

const INK = [0x17, 0x17, 0x15];
const CREAM = [0xf5, 0xf3, 0xee];

// Geometri logo LOKA-SIAGA (viewBox 64). Sama dengan komponen SVG di frontend.
const CONTOURS = [
  { points: [[32, 12], [45, 16], [52, 27], [49, 41], [39, 51], [24, 50], [13, 39], [14, 24], [22, 14]], width: 1.9 },
  { points: [[32, 20], [41, 23], [46, 31], [44, 39], [36, 46], [26, 44], [18, 37], [19, 28], [25, 22]], width: 1.7 },
  { points: [[32, 28], [37, 32], [39, 37], [34, 42], [28, 40], [24, 35], [26, 30]], width: 1.5 },
];
const BRACKETS = [
  [[11, 3], [3, 3], [3, 11]],
  [[53, 3], [61, 3], [61, 11]],
  [[61, 53], [61, 61], [53, 61]],
  [[11, 61], [3, 61], [3, 53]],
];
const SUMMIT = [[32, 31], [37, 40], [27, 40]];

function insidePolygon(x, y, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function segmentDistance(x, y, [x1, y1], [x2, y2]) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSq = dx * dx + dy * dy;
  const t = lengthSq === 0 ? 0 : Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / lengthSq));
  const px = x1 + t * dx;
  const py = y1 + t * dy;
  return Math.hypot(x - px, y - py);
}

function distanceToPath(x, y, points, closed) {
  let best = Infinity;
  const count = closed ? points.length : points.length - 1;
  for (let i = 0; i < count; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    best = Math.min(best, segmentDistance(x, y, a, b));
  }
  return best;
}

/** True bila titik (koordinat 0..64) jatuh pada tinta krem logo. */
function creamAt(x, y) {
  if (insidePolygon(x, y, SUMMIT)) return true;
  for (const contour of CONTOURS) {
    if (distanceToPath(x, y, contour.points, true) <= contour.width / 2) return true;
  }
  for (const bracket of BRACKETS) {
    if (distanceToPath(x, y, bracket, false) <= 1) return true;
  }
  return false;
}

function makePng(size, contentScale = 1) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
  const raw = Buffer.alloc((size * 4 + 1) * size);
  let offset = 0;
  const samples = 3;
  for (let py = 0; py < size; py += 1) {
    raw[offset] = 0; // filter none
    offset += 1;
    for (let px = 0; px < size; px += 1) {
      let coverage = 0;
      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          const u = ((px + (sx + 0.5) / samples) / size) * 64;
          const v = ((py + (sy + 0.5) / samples) / size) * 64;
          const mx = ((u - 32) / contentScale) + 32;
          const my = ((v - 32) / contentScale) + 32;
          if (creamAt(mx, my)) coverage += 1;
        }
      }
      const alpha = coverage / (samples * samples);
      raw[offset] = Math.round(INK[0] + (CREAM[0] - INK[0]) * alpha);
      raw[offset + 1] = Math.round(INK[1] + (CREAM[1] - INK[1]) * alpha);
      raw[offset + 2] = Math.round(INK[2] + (CREAM[2] - INK[2]) * alpha);
      raw[offset + 3] = 0xff;
      offset += 4;
    }
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let i = 0; i < 8; i += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

const outDir = new URL("../frontend/public/icons/", import.meta.url);
mkdirSync(outDir, { recursive: true });

const targets = [
  ["icon-192.png", 192, 1],
  ["icon-512.png", 512, 1],
  ["icon-512-maskable.png", 512, 0.82],
  ["apple-touch-icon.png", 180, 0.9],
];

for (const [name, size, scale] of targets) {
  writeFileSync(new URL(name, outDir), makePng(size, scale));
  console.log(`icons/${name}`);
}
