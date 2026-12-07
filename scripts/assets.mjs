// Helpers for the product images.
//
//   node scripts/assets.mjs check <png...>         is it actually transparent?
//   node scripts/assets.mjs unchecker <in> <out>   remove a fake checkerboard bg
//   node scripts/assets.mjs preview <in> <out>     put it on dark green to check the edges
//   node scripts/assets.mjs optimize               raw pngs -> webp in src/assets/images
//   node scripts/assets.mjs icons                  favicon.ico, icon.png and apple-icon.png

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

// bg = light, greyish pixels connected to the border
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

  // blur the mask a little so edges aren't jagged
  const mask = Buffer.alloc(n);
  for (let p = 0; p < n; p++) mask[p] = bg[p] ? 0 : 255;
  const { data: soft, info } = await sharp(mask, { raw: { width: w, height: h, channels: 1 } })
    .blur(0.8).raw().toBuffer({ resolveWithObject: true });
  const ch = info.channels; // sharp can return extra channels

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

async function optimize() {
  const { readdir, mkdir } = await import("node:fs/promises");
  const out = "src/assets/images";
  await mkdir(out, { recursive: true });
  for (const dir of ["cutouts", "scenes"]) {
    for (const file of (await readdir(`assets/raw/${dir}`)).filter((f) => f.endsWith(".png"))) {
      const name = file.replace(/^[CS]\d+-/, "").replace(/\.png$/, ".webp");
      let img = sharp(`assets/raw/${dir}/${file}`);
      if (dir === "cutouts") img = img.trim({ threshold: 1 }); // trim empty edges
      const info = await img.webp({ quality: 90, alphaQuality: 95, effort: 6 }).toFile(`${out}/${name}`);
      console.log(`${name.padEnd(28)} ${info.width}x${info.height}  ${(info.size / 1024).toFixed(0)} KB`);
    }
  }
}

// matcha square with KŌ on it. Georgia because it's on every mac, the rest
// of the site uses Instrument Serif but that's only loaded through next/font
function iconSvg(size, radius) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="${radius}" fill="#2f3a1c"/>
  <text x="46" y="68" text-anchor="middle" font-family="Georgia" font-size="50" fill="#f4efe6">KŌ</text>
  <circle cx="82" cy="65" r="4.5" fill="#d9622b"/>
</svg>`);
}

async function icons() {
  const png = (size, radius) => sharp(iconSvg(size, radius), { density: 72 * (size / 100) * 4 }).resize(size, size).png().toBuffer();
  await sharp(await png(512, 22)).toFile("src/app/icon.png");
  // apple adds its own rounded corners, so no radius here
  await sharp(await png(180, 0)).toFile("src/app/apple-icon.png");

  // .ico is just a small header + PNGs glued together
  const sizes = [16, 32, 48];
  const images = await Promise.all(sizes.map((s) => png(s, 18)));
  const header = Buffer.alloc(6 + 16 * sizes.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  sizes.forEach((s, i) => {
    const e = 6 + 16 * i;
    header.writeUInt8(s, e);
    header.writeUInt8(s, e + 1);
    header.writeUInt16LE(1, e + 4);
    header.writeUInt16LE(32, e + 6);
    header.writeUInt32LE(images[i].length, e + 8);
    header.writeUInt32LE(offset, e + 12);
    offset += images[i].length;
  });
  const { writeFile } = await import("node:fs/promises");
  await writeFile("src/app/favicon.ico", Buffer.concat([header, ...images]));
  console.log("wrote src/app/favicon.ico, icon.png, apple-icon.png");
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === "optimize") await optimize();
else if (cmd === "icons") await icons();
else if (cmd === "check") for (const f of args) await check(f);
else if (cmd === "unchecker" && args.length === 2) await unchecker(...args);
else if (cmd === "preview" && args.length === 2) await preview(...args);
else console.log("usage: node scripts/assets.mjs check <png...> | unchecker <in> <out> | preview <in> <out> | optimize | icons");
