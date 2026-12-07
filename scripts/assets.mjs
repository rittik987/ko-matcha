// Asset helper for AI-generated images.
//
//   node scripts/assets.mjs check <png...>
//       Reports whether each cutout is REALLY transparent.
//   node scripts/assets.mjs unchecker <in.png> <out.png>
//       Removes a fake checkerboard / white background that ChatGPT painted
//       into the pixels, and writes a PNG with a real alpha channel.
//   node scripts/assets.mjs preview <in.png> <out.png>
//       Composites a cutout on a dark-green background to inspect its edges.

import sharp from "sharp";
import { basename } from "node:path";

async function raw(path) {
  const { data, info } = await sharp(path).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}

async function check(path) {
  const { data, w, h } = await raw(path);
  const n = w * h;
  let clear = 0;
  for (let i = 0; i < n; i++) if (data[i * 4 + 3] < 10) clear++;
  const corners = [0, w - 1, (h - 1) * w, n - 1].map((p) => data[p * 4 + 3]);
  const pct = (clear / n) * 100;
  const ok = pct > 5 && corners.every((a) => a < 10);
  console.log(`${ok ? "OK  " : "FAIL"} ${basename(path)}  ${w}x${h}  transparent=${pct.toFixed(1)}%  cornerAlpha=[${corners}]`);
}

// Background = light, unsaturated pixels connected to the image border.
function isBg(data, p) {
  const r = data[p * 4], g = data[p * 4 + 1], b = data[p * 4 + 2];
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  return min > 175 && max - min < 20;
}

async function unchecker(input, output) {
  const { data, w, h } = await raw(input);
  const n = w * h;
  const bg = new Uint8Array(n);
  const stack = [];
  const push = (p) => { if (!bg[p] && isBg(data, p)) { bg[p] = 1; stack.push(p); } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (stack.length) {
    const p = stack.pop(), x = p % w, y = (p / w) | 0;
    if (x > 0) push(p - 1);
    if (x < w - 1) push(p + 1);
    if (y > 0) push(p - w);
    if (y < h - 1) push(p + w);
  }

  // Alpha mask, softened slightly so edges are anti-aliased instead of jagged.
  const mask = Buffer.alloc(n);
  for (let p = 0; p < n; p++) mask[p] = bg[p] ? 0 : 255;
  const { data: soft, info } = await sharp(mask, { raw: { width: w, height: h, channels: 1 } })
    .blur(0.8).raw().toBuffer({ resolveWithObject: true });
  const ch = info.channels; // sharp may return more than one channel; read the first

  const out = Buffer.from(data);
  for (let p = 0; p < n; p++) out[p * 4 + 3] = bg[p] ? 0 : soft[p * ch];
  await sharp(out, { raw: { width: w, height: h, channels: 4 } }).png().toFile(output);
  console.log(`wrote ${output}`);
}

async function preview(input, output) {
  const { width, height } = await sharp(input).metadata();
  await sharp({ create: { width, height, channels: 4, background: "#2f3a1c" } })
    .composite([{ input }]).png().toFile(output);
  console.log(`wrote ${output}`);
}

// raw PNGs (assets/raw) → web-ready WebP (src/assets/images), imported statically
// by next/image so width/height and blur placeholders are automatic.
async function optimize() {
  const { readdir, mkdir } = await import("node:fs/promises");
  const out = "src/assets/images";
  await mkdir(out, { recursive: true });
  for (const dir of ["cutouts", "scenes"]) {
    for (const file of (await readdir(`assets/raw/${dir}`)).filter((f) => f.endsWith(".png"))) {
      const name = file.replace(/^[CS]\d+-/, "").replace(/\.png$/, ".webp");
      let img = sharp(`assets/raw/${dir}/${file}`);
      if (dir === "cutouts") img = img.trim({ threshold: 1 }); // crop empty transparent edges
      const info = await img.webp({ quality: 90, alphaQuality: 95, effort: 6 }).toFile(`${out}/${name}`);
      console.log(`${name.padEnd(28)} ${info.width}x${info.height}  ${(info.size / 1024).toFixed(0)} KB`);
    }
  }
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === "optimize") await optimize();
else if (cmd === "check") for (const f of args) await check(f);
else if (cmd === "unchecker" && args.length === 2) await unchecker(...args);
else if (cmd === "preview" && args.length === 2) await preview(...args);
else console.log("usage: node scripts/assets.mjs check <png...> | unchecker <in> <out> | preview <in> <out>");
