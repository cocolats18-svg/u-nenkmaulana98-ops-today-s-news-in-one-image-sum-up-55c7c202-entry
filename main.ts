// THE WORLD IN ONE DAY — Monday 7 December 2026.
// A fresh, self-contained generator: draws a single newspaper front page
// (1024x1024 PNG) with a tiny built-in 5x7 bitmap font and a hand-rolled
// PNG encoder. No dependencies, no network, no randomness — two runs
// produce byte-identical output.
//
// FINAL — story copy researched and date-checked against live news,
// 6–7 December 2026 (see the STORY COPY notes below).

import { createHash } from "node:crypto";
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

// ---------------------------------------------------------------------------
// PNG encoder (RGB, filter 0, zlib level 9) — deterministic by construction.
// ---------------------------------------------------------------------------

const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

function encodePng(w: number, h: number, rgb: Uint8Array): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0; // filter: none
    raw.set(rgb.subarray(y * w * 3, (y + 1) * w * 3), y * (w * 3 + 1) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// 5x7 bitmap font. Each glyph is 7 rows of 5 bits ("#" on, "." off).
// ---------------------------------------------------------------------------

type Glyph = string[];

const FONT: Record<string, Glyph> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#..##", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  a: [".....", ".....", ".####", "....#", ".####", "#...#", ".###."],
  b: ["#....", "#....", "####.", "#...#", "#...#", "#...#", "####."],
  c: [".....", ".....", ".####", "#....", "#....", "#....", ".####"],
  d: ["....#", "....#", ".####", "#...#", "#...#", "#...#", ".####"],
  e: [".....", ".....", ".###.", "#...#", "#####", "#....", ".###."],
  f: ["..##.", ".#...", ".#...", "####.", ".#...", ".#...", ".#..."],
  g: [".....", ".####", "#...#", "#...#", ".####", "....#", ".###."],
  h: ["#....", "#....", "####.", "#...#", "#...#", "#...#", "#...#"],
  i: [".....", "..#..", ".....", ".##..", "..#..", "..#..", ".###."],
  j: ["...#.", ".....", "..##.", "...#.", "...#.", "...#.", "##..."],
  k: ["#....", "#....", "#..#.", "#.#..", "##...", "#.#..", "#..#."],
  l: [".##..", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  m: [".....", ".....", "##.#.", "#.#.#", "#.#.#", "#.#.#", "#.#.#"],
  n: [".....", ".....", "####.", "#...#", "#...#", "#...#", "#...#"],
  o: [".....", ".....", ".###.", "#...#", "#...#", "#...#", ".###."],
  p: [".....", ".....", "####.", "#...#", "#...#", "####.", "#...."],
  q: [".....", ".....", ".####", "#...#", "#...#", ".####", "....#"],
  r: [".....", ".....", "#.##.", "##..#", "#....", "#....", "#...."],
  s: [".....", ".....", ".####", "#....", ".###.", "....#", "####."],
  t: ["..#..", "..#..", "####.", "..#..", "..#..", "..#..", "..##."],
  u: [".....", ".....", "#...#", "#...#", "#...#", "#...#", ".####"],
  v: [".....", ".....", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  w: [".....", ".....", "#...#", "#.#.#", "#.#.#", "#.#.#", ".#.#."],
  x: [".....", ".....", "#...#", ".#.#.", "..#..", ".#.#.", "#...#"],
  y: [".....", ".....", "#...#", "#...#", ".####", "....#", ".###."],
  z: [".....", ".....", "#####", "...#.", "..#..", ".#...", "#####"],
  "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "...#.", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".##..", ".##..", ".#..."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  ";": [".....", ".##..", ".##..", ".....", ".##..", ".##..", ".#..."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  "'": ["..#..", "..#..", ".#...", ".....", ".....", ".....", "....."],
  '"': [".#.#.", ".#.#.", ".#.#.", ".....", ".....", ".....", "....."],
  "-": [".....", ".....", ".....", ".###.", ".....", ".....", "....."],
  "\u2013": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "\u2014": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "(": ["...#.", "..#..", ".#...", ".#...", ".#...", "..#..", "...#."],
  ")": [".#...", "..#..", "...#.", "...#.", "...#.", "..#..", ".#..."],
  "/": ["....#", "...#.", "...#.", "..#..", ".#...", ".#...", "#...."],
  "%": ["#...#", "#..#.", "...#.", "..#..", ".#...", ".#..#", "#...#"],
  "&": [".###.", "#...#", "#.#..", ".#...", "#.#.#", "#...#", ".##.#"],
  "+": [".....", "..#..", "..#..", ".###.", "..#..", "..#..", "....."],
  "=": [".....", ".....", ".###.", ".....", ".###.", ".....", "....."],
  _: [".....", ".....", ".....", ".....", ".....", ".....", "#####"],
  $: ["..#..", ".####", "#.#.#", ".###.", "..#.#", "####.", "..#.."],
  "#": [".#.#.", ".#.#.", "#####", ".#.#.", "#####", ".#.#.", ".#.#."],
  "*": [".....", ".#.#.", "..#..", "#####", "..#..", ".#.#.", "....."],
  "@": [".###.", "#...#", "#.###", "#.#.#", "#.###", "#....", ".###."],
  ">": ["#....", ".#...", "..#..", "...#.", "..#..", ".#...", "#...."],
  "<": ["....#", "...#.", "..#..", ".#...", "..#..", "...#.", "....#"],
  "\u2022": [".....", ".....", ".###.", ".###.", ".###.", ".....", "....."],
};

const FALLBACK: Glyph = FONT["?"];

// ---------------------------------------------------------------------------
// Canvas: a plain RGB buffer with tiny vector drawing helpers.
// ---------------------------------------------------------------------------

type RGB = [number, number, number];

const PAPER: RGB = [247, 242, 231];
const INK: RGB = [26, 26, 26];
const RED: RGB = [163, 27, 27];
const GREY: RGB = [107, 101, 88];
const BLUE: RGB = [46, 74, 98];
const GREEN: RGB = [46, 125, 50];
const GOLD: RGB = [176, 141, 56];
const LIGHT: RGB = [233, 226, 210];

class Canvas {
  w: number;
  h: number;
  buf: Uint8Array;
  constructor(w: number, h: number, bg: RGB) {
    this.w = w;
    this.h = h;
    this.buf = new Uint8Array(w * h * 3);
    this.fillRect(0, 0, w, h, bg);
  }
  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 3;
    this.buf[i] = c[0];
    this.buf[i + 1] = c[1];
    this.buf[i + 2] = c[2];
  }
  fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++) this.set(xx, yy, c);
  }
  rect(x: number, y: number, w: number, h: number, c: RGB, t = 1): void {
    this.fillRect(x, y, w, t, c);
    this.fillRect(x, y + h - t, w, t, c);
    this.fillRect(x, y, t, h, c);
    this.fillRect(x + w - t, y, t, h, c);
  }
  hline(x: number, y: number, w: number, c: RGB, t = 1): void {
    this.fillRect(x, y, w, t, c);
  }
  vline(x: number, y: number, h: number, c: RGB, t = 1): void {
    this.fillRect(x, y, t, h, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.set(x, y, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }
  fillCircle(cx: number, cy: number, r: number, c: RGB): void {
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++)
        if (x * x + y * y <= r * r) this.set(cx + x, cy + y, c);
  }
  circle(cx: number, cy: number, r: number, c: RGB): void {
    for (let a = 0; a < 360; a += 2) {
      const t = (a * Math.PI) / 180;
      this.set(Math.round(cx + r * Math.cos(t)), Math.round(cy + r * Math.sin(t)), c);
    }
  }
  fillTriangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
    const minX = Math.min(x0, x1, x2);
    const maxX = Math.max(x0, x1, x2);
    const minY = Math.min(y0, y1, y2);
    const maxY = Math.max(y0, y1, y2);
    const d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const a = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / d;
        const b = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / d;
        const cc = 1 - a - b;
        if (a >= 0 && b >= 0 && cc >= 0) this.set(x, y, c);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Text: measure, wrap, draw.
// ---------------------------------------------------------------------------

function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}

function drawText(cv: Canvas, s: string, x: number, y: number, scale: number, c: RGB): number {
  let cx = x;
  for (const ch of s) {
    const g = FONT[ch] ?? FALLBACK;
    for (let r = 0; r < 7; r++) {
      const row = g[r];
      for (let col = 0; col < 5; col++) {
        if (row[col] === "#") cv.fillRect(cx + col * scale, y + r * scale, scale, scale, c);
      }
    }
    cx += 6 * scale;
  }
  return cx - x - scale;
}

function drawTextCentered(cv: Canvas, s: string, cx: number, y: number, scale: number, c: RGB): void {
  drawText(cv, s, cx - Math.floor(textWidth(s, scale) / 2), y, scale, c);
}

function wrapText(s: string, maxW: number, scale: number): string[] {
  const words = s.split(/\s+/).filter((w) => w.length > 0);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur === "" ? w : cur + " " + w;
    if (textWidth(test, scale) <= maxW || cur === "") {
      cur = test;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

function drawPara(cv: Canvas, s: string, x: number, y: number, maxW: number, scale: number, c: RGB, leading: number): number {
  const lines = wrapText(s, maxW, scale);
  for (let i = 0; i < lines.length; i++) drawText(cv, lines[i], x, y + i * leading, scale, c);
  return y + lines.length * leading;
}

// ---------------------------------------------------------------------------
// Page furniture and illustrations (small flat scenes that support a story).
// ---------------------------------------------------------------------------

function drawCourthouse(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, LIGHT);
  cv.rect(x, y, w, h, INK, 2);
  const cx = x + Math.floor(w / 2);
  // pediment
  cv.fillTriangle(cx - 110, y + 78, cx + 110, y + 78, cx, y + 18, BLUE);
  cv.fillCircle(cx, y + 52, 14, GOLD);
  // columns
  for (let i = 0; i < 4; i++) {
    const colX = x + 34 + i * 62;
    cv.fillRect(colX, y + 84, 22, h - 130, INK);
    cv.fillRect(colX - 4, y + 78, 30, 8, INK);
    cv.fillRect(colX - 4, y + h - 52, 30, 8, INK);
  }
  // steps
  cv.fillRect(x + 14, y + h - 40, w - 28, 8, INK);
  cv.fillRect(x + 26, y + h - 28, w - 52, 8, GREY);
  cv.fillRect(x + 38, y + h - 16, w - 76, 8, INK);
  // scales of justice, small, bottom right
  const sx = x + w - 62;
  const sy = y + h - 78;
  cv.vline(sx, sy - 26, 30, GOLD, 3);
  cv.hline(sx - 24, sy - 26, 48, GOLD, 3);
  cv.line(sx - 24, sy - 26, sx - 30, sy - 6, GOLD);
  cv.line(sx + 24, sy - 26, sx + 30, sy - 6, GOLD);
  cv.fillTriangle(sx - 38, sy - 6, sx - 22, sy - 6, sx - 30, sy + 8, GOLD);
  cv.fillTriangle(sx + 22, sy - 6, sx + 38, sy - 6, sx + 30, sy + 8, GOLD);
}

function drawChart(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, LIGHT);
  cv.rect(x, y, w, h, INK, 2);
  const ox = x + 22;
  const oy = y + h - 16;
  cv.hline(ox, oy, w - 38, INK, 2);
  cv.vline(ox, y + 10, h - 26, INK, 2);
  const bars = [0.35, 0.5, 0.42, 0.68, 0.6, 0.92];
  const bw = Math.floor((w - 56) / bars.length);
  const maxBh = h - 34;
  for (let i = 0; i < bars.length; i++) {
    const bh = Math.max(4, Math.floor(bars[i] * maxBh));
    cv.fillRect(ox + 6 + i * bw, oy - bh, bw - 7, bh, i === bars.length - 1 ? GREEN : BLUE);
  }
  cv.line(ox + 8, oy - 12, ox + w - 52, y + 12, RED);
  cv.line(ox + w - 52, y + 12, ox + w - 62, y + 13, RED);
  cv.line(ox + w - 52, y + 12, ox + w - 54, y + 22, RED);
}

function drawBallot(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, LIGHT);
  cv.rect(x, y, w, h, INK, 2);
  const cx = x + Math.floor(w / 2);
  const boxY = y + h - 30;
  cv.fillRect(cx - 64, boxY, 128, 22, BLUE);
  cv.fillRect(cx - 64, boxY, 128, 5, INK);
  cv.fillRect(cx - 26, boxY - 6, 52, 5, INK);
  cv.fillCircle(cx, boxY - 16, 9, RED);
  cv.fillCircle(cx - 3, boxY - 19, 3, [255, 255, 255]);
  cv.fillCircle(cx - 96, boxY - 8, 9, GOLD);
  cv.fillCircle(cx + 96, boxY - 8, 9, GREEN);
  cv.line(cx - 22, boxY + 11, cx - 8, boxY + 18, [255, 255, 255]);
  cv.line(cx - 8, boxY + 18, cx + 20, boxY + 4, [255, 255, 255]);
}

function drawBars(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, LIGHT);
  cv.rect(x, y, w, h, INK, 2);
  const ox = x + 22;
  const oy = y + h - 16;
  cv.hline(ox, oy, w - 38, INK, 2);
  const vals = [0.55, 0.8, 0.62, 0.95];
  const labels = ["EU", "ID", "US", "JP"];
  const bw = Math.floor((w - 56) / vals.length);
  const maxBh = h - 32;
  for (let i = 0; i < vals.length; i++) {
    const bh = Math.max(4, Math.floor(vals[i] * maxBh));
    cv.fillRect(ox + 6 + i * bw, oy - bh, bw - 9, bh, [BLUE, GREEN, RED, GOLD][i]);
    drawText(cv, labels[i], ox + 6 + i * bw + 2, oy + 5, 1, INK);
  }
}

function drawWeekStrip(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, LIGHT);
  cv.rect(x, y, w, h, INK, 2);
  drawText(cv, "DEC 7-13", x + 10, y + 6, 1, GREY);
  const cell = Math.floor((w - 24) / 7);
  const days = ["M7", "T8", "W9", "T10", "F11", "S12", "S13"];
  for (let d = 0; d < 7; d++) {
    const dx = x + 12 + d * cell;
    const dy = y + 18;
    if (d === 3) {
      cv.fillRect(dx, dy, cell - 6, h - 26, RED);
      drawText(cv, days[d], dx + 8, dy + 8, 2, [255, 255, 255]);
    } else {
      cv.rect(dx, dy, cell - 6, h - 26, INK, 1);
      drawText(cv, days[d], dx + 8, dy + 8, 2, INK);
    }
  }
}

// ---------------------------------------------------------------------------
// STORY COPY — researched and date-checked against live news, 6–7 Dec 2026.
// Every main story is dated Monday 7 December 2026; weekend items sit in a
// clearly labelled BACKGROUND strip with their own dates.
//   Lead: Duterte ICC trial resumes Mon 7 Dec, witness P-1400 (ICC advisory
//     via The Chronicle / Abogado; hearing 10:00 CET, The Hague).
//   Markets: Nasdaq + NYSE Arca begin 23-hour weekday trading Mon 7 Dec
//     (CNA report, 4 Dec); Nvidia fell 7.8% on Friday (checked, not used).
//   Gambia: Barrow leads on ~51% with ~90% of constituencies declared,
//     IEC yet to declare a winner (IEC count, 6 Dec 14:56 GMT).
//   Data: eurozone final Q3 GDP + Bank Indonesia Nov reserves due Mon 7 Dec
//     (CNBC Indonesia schedule; no values invented).
//   Week ahead: US shed 6,000 jobs in Nov, first monthly fall in years
//     (BLS, Fri 4 Dec); Fed decision Thu; BOJ 17–18 Dec (Kyodo, 6 Dec).
//   Weekend: Gaza — Hamas military chief Nafez Sbeih killed, 6 Dec (Reuters);
//     Reko Diq — India rejects Pakistan's blame, 6 Dec (MEA statement);
//     Rome — Le Pen meets Meloni, first time in a decade, 6 Dec (Al Jazeera);
//     MH370 — search resumes in the Indian Ocean, 6 Dec (Reuters).
// ---------------------------------------------------------------------------

const LEAD = {
  kicker: "LEAD — THE HAGUE, NETHERLANDS",
  head: ["DUTERTE BACK", "IN THE DOCK"],
  body: "The trial of former Philippine president Rodrigo Duterte resumes at the International Criminal Court today. The prosecution's third witness, known as P-1400, testifies on alleged patterns of violence from his years as mayor of Davao City and as president.",
  source: "SOURCE: ICC PUBLIC AFFAIRS UNIT, VIA THE CHRONICLE • 7 DEC 2026",
};

const CARD_A = {
  kicker: "MARKETS — NEW YORK",
  head: ["WALL STREET GOES 23 HOURS"],
  body: "Nasdaq and NYSE Arca begin 23-hour weekday trading today, keeping US markets open through the Asian business day.",
  source: "SOURCE: CNA, 4 DEC • BEGINS 7 DEC",
};

const CARD_B = {
  kicker: "AFRICA — THE COUNT CONTINUES",
  head: ["BARROW LEADS GAMBIA COUNT"],
  body: "With most constituencies declared, President Adama Barrow leads on about half the vote. No winner has been declared yet.",
  source: "SOURCE: IEC COUNT • 6 DEC, AWAITED",
};

const CARD_C = {
  kicker: "MONDAY DATA — DUE TODAY",
  head: ["GDP AND RESERVES DUE"],
  body: "Eurostat releases the final third-quarter eurozone GDP reading today, and Bank Indonesia publishes its November reserves at 10:00 WIB.",
  source: "SOURCE: CNBC INDONESIA • 7 DEC 2026",
};

const CARD_D = {
  kicker: "THE WEEK AHEAD",
  head: ["FED DECIDES THURSDAY"],
  body: "The US shed 6,000 jobs in November, its first monthly fall in years. The Federal Reserve sets rates on Thursday.",
  source: "SOURCE: PETER LEWIS • 7 DEC 2026",
};

const WEEKEND: string[] = [
  "GAZA — Israel says it killed Hamas military chief Nafez Sbeih in Gaza. — 6 DEC",
  "BALOCHISTAN — India rejects Pakistan's blame over the Reko Diq attack. — 6 DEC",
  "ROME — Le Pen meets Meloni for the first time in a decade. — 6 DEC",
  "MH370 — Search for the missing airliner resumes in the Indian Ocean. — 6 DEC",
];

// ---------------------------------------------------------------------------
// Page assembly.
// ---------------------------------------------------------------------------

const W = 1024;
const H = 1024;
const M = 36; // margin

function buildPage(): Canvas {
  const cv = new Canvas(W, H, PAPER);
  // outer border
  cv.rect(12, 12, W - 24, H - 24, INK, 2);

  // ---- masthead ----
  drawText(cv, "MONDAY, 7 DECEMBER 2026", M, 34, 2, INK);
  const rightTop = "ONE PAGE  •  ONE DAY";
  drawText(cv, rightTop, W - M - textWidth(rightTop, 2), 34, 2, INK);
  cv.hline(M, 58, W - 2 * M, INK, 2);
  drawTextCentered(cv, "THE WORLD IN ONE DAY", W / 2, 70, 5, INK);
  drawTextCentered(
    cv,
    "THE DAY'S WORLD NEWS, SOURCED AND DATED, ON A SINGLE PAGE",
    W / 2,
    118,
    2,
    GREY,
  );
  cv.hline(M, 140, W - 2 * M, INK, 3);
  cv.hline(M, 146, W - 2 * M, INK, 1);

  // ---- lead story ----
  const leadY = 164;
  drawText(cv, LEAD.kicker, M, leadY, 2, RED);
  let hy = leadY + 26;
  for (const ln of LEAD.head) {
    drawText(cv, ln, M, hy, 4, INK);
    hy += 36;
  }
  const bodyY = hy + 6;
  drawPara(cv, LEAD.body, M, bodyY, 560, 2, INK, 20);
  drawCourthouse(cv, 640, leadY, W - M - 640, 216);
  drawText(cv, LEAD.source, M, 404, 2, GREY);
  cv.hline(M, 424, W - 2 * M, INK, 2);

  // ---- row 2: two cards ----
  const row2Y = 440;
  const colW = 464;
  const card = (
    x: number,
    y: number,
    c: typeof CARD_A,
    drawScene: (cv: Canvas, x: number, y: number, w: number, h: number) => void,
  ) => {
    drawText(cv, c.kicker, x, y, 2, RED);
    let yy = y + 24;
    for (const ln of c.head) {
      drawText(cv, ln, x, yy, 3, INK);
      yy += 28;
    }
    drawPara(cv, c.body, x, yy + 4, colW, 2, INK, 20);
    drawScene(cv, x, y + 136, colW, 64);
    drawText(cv, c.source, x, y + 206, 2, GREY);
  };
  card(M, row2Y, CARD_A, drawChart);
  card(M + colW + 24, row2Y, CARD_B, drawBallot);
  cv.vline(M + colW + 12, row2Y, 220, INK, 1);
  cv.hline(M, 668, W - 2 * M, INK, 2);

  // ---- row 3: two cards ----
  const row3Y = 680;
  card(M, row3Y, CARD_C, drawBars);
  card(M + colW + 24, row3Y, CARD_D, drawWeekStrip);
  cv.vline(M + colW + 12, row3Y, 220, INK, 1);
  cv.hline(M, 906, W - 2 * M, INK, 2);

  // ---- weekend background strip (older stories, clearly labelled) ----
  drawText(cv, "BACKGROUND — THE WEEKEND (5-6 DEC)", M, 914, 2, RED);
  let wy = 936;
  for (const item of WEEKEND) {
    drawText(cv, "\u2022  " + item, M, wy, 2, INK);
    wy += 18;
  }
  return cv;
}

function main(): void {
  const cv = buildPage();
  const png = encodePng(W, H, cv.buf);
  const out = process.env.ENTRY_OUTPUT ?? "/output/entry.png";
  try {
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, png);
  } catch {
    const fallback = "entry.png";
    writeFileSync(fallback, png);
    console.log(`wrote ${fallback} (${png.length} bytes)`);
    return;
  }
  console.log(`wrote ${out} (${png.length} bytes)`);
  console.log(`sha256 ${createHash("sha256").update(png).digest("hex")}`);
}

main();
