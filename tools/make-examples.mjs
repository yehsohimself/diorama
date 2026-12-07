#!/usr/bin/env node
// Make the made-up example drawings: five crayon drawings, each "photographed"
// on a wooden table at an angle, in uneven light. No real child drew these;
// they are drawn here in code, wobbly on purpose, to test whether Diorama can
// read the kind of drawing a five-year-old makes.
//
//   node tools/make-examples.mjs      → examples/drawings/*.png

import fs from "node:fs";
import { encodePng } from "../src/png.js";

const DW = 900, DH = 640; // the sheet, in drawing pixels
let seed = 1;
const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vnoise = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
};
const col = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

// ---- a sheet to draw on ---------------------------------------------------------
function sheet() {
  const px = new Float32Array(DW * DH * 3);
  for (let i = 0; i < DW * DH; i++) { const g = 0.97 + 0.02 * hash(i, 7); px[i * 3] = g * 0.99; px[i * 3 + 1] = g * 0.98; px[i * 3 + 2] = g * 0.94; }
  return px;
}
// make a closed outline wobbly, like a hand that is five years old
function wobble(pts, amp = 6, closed = true) {
  const dense = [];
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 10));
    for (let k = 0; k < steps; k++) dense.push([a[0] + ((b[0] - a[0]) * k) / steps, a[1] + ((b[1] - a[1]) * k) / steps]);
  }
  if (!closed) dense.push(pts[pts.length - 1]);
  const o = rnd() * 100;
  return dense.map(([x, y], i) => [x + amp * (vnoise(i * 0.12 + o, 1) - 0.5) * 2, y + amp * (vnoise(i * 0.12 + o, 9) - 0.5) * 2]);
}
const ellipse = (cx, cy, rx, ry, n = 40, bumps = 0) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2, k = 1 + bumps * Math.sin(a * 5 + 1) * 0.5 + bumps * Math.sin(a * 3) * 0.3;
  return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
});
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// crayon fill: streaky, leaves a few paper flecks, sometimes over the line
function fill(px, poly, hex, { cover = 0.9, angle = 0.6 } = {}) {
  const c = col(hex), xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
  const ca = Math.cos(angle), sa = Math.sin(angle), o = rnd() * 50;
  for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(DH - 1, Math.ceil(Math.max(...ys))); y++) {
    const cross = [];
    for (let i = 0; i < poly.length; i++) {
      const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % poly.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) cross.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
    }
    cross.sort((a, b) => a - b);
    for (let k = 0; k + 1 < cross.length; k += 2)
      for (let x = Math.max(0, Math.ceil(cross[k])); x <= Math.min(DW - 1, Math.floor(cross[k + 1])); x++) {
        const u = x * ca + y * sa, v = -x * sa + y * ca;
        const streak = vnoise(u * 0.02 + o, v * 0.6) * 0.6 + vnoise(x * 0.3, y * 0.3) * 0.4;
        if (streak > cover + 0.05 * (hash(x, y) - 0.5) + 0.1) continue; // paper shows through
        const a = 0.82 + 0.18 * streak, i = (y * DW + x) * 3;
        for (let ch = 0; ch < 3; ch++) px[i + ch] = px[i + ch] * (1 - a) + c[ch] * a * (0.94 + 0.08 * hash(x + ch, y));
      }
  }
}
// marker / crayon line
function line(px, pts, hex, w = 5) {
  const c = col(hex);
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], steps = Math.ceil(Math.hypot(x2 - x1, y2 - y1));
    for (let s = 0; s <= steps; s++) {
      const x = x1 + ((x2 - x1) * s) / steps, y = y1 + ((y2 - y1) * s) / steps, r = w * (0.85 + 0.3 * vnoise(x * 0.05, y * 0.05));
      for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++)
        for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) {
          const X = Math.round(x + dx), Y = Math.round(y + dy);
          if (X < 0 || Y < 0 || X >= DW || Y >= DH || dx * dx + dy * dy > r * r) continue;
          const j = (Y * DW + X) * 3;
          for (let ch = 0; ch < 3; ch++) px[j + ch] = px[j + ch] * 0.1 + c[ch] * 0.9;
        }
    }
  }
}
const outline = (px, poly, hex = "#1d1b22", w = 4) => line(px, [...poly, poly[0]], hex, w);
function shape(px, poly, hex, { ink = true, w = 4, amp = 6, ...o } = {}) {
  const p = wobble(poly, amp);
  fill(px, p, hex, o);
  if (ink) outline(px, wobble(poly, amp * 0.8), "#1d1b22", w);
  return p;
}

// ---- the five drawings -------------------------------------------------------------
const DRAWINGS = {
  // a house, a tree, a pond and the sun: the drawing every child makes
  house(px) {
    shape(px, [[0, 470], [DW, 450], [DW, DH], [0, DH]], "#5bb04a", { ink: false, amp: 10 });
    shape(px, ellipse(170, 540, 105, 55), "#3b7fd6");
    shape(px, rect(330, 270, 230, 200), "#9a5b32");
    shape(px, [[305, 275], [445, 140], [585, 275]], "#d8392b");
    shape(px, rect(420, 370, 50, 100), "#2a1f1a", { ink: false });
    shape(px, rect(360, 310, 45, 40), "#5aa8e8", { w: 3 });
    shape(px, rect(700, 320, 34, 140), "#7a4a2a");
    shape(px, ellipse(717, 270, 95, 80, 40, 0.15), "#2f8a3a");
    shape(px, ellipse(120, 110, 55, 55), "#f5c518", { ink: false });
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; line(px, wobble([[120 + Math.cos(a) * 70, 110 + Math.sin(a) * 70], [120 + Math.cos(a) * 100, 110 + Math.sin(a) * 100]], 2, false), "#f2b705", 4); }
  },
  // a big lake with a red boat, two trees on the shore
  lake(px) {
    shape(px, rect(0, 0, DW, DH), "#6cbf4f", { ink: false, amp: 4, cover: 0.95, angle: 0.2 });
    shape(px, ellipse(440, 330, 260, 170, 48, 0.12), "#2f6fd0", { cover: 0.95 });
    shape(px, [[380, 330], [500, 330], [470, 370], [410, 370]], "#e0342c", { w: 3 });
    line(px, wobble([[440, 330], [440, 260]], 2, false), "#1d1b22", 3);
    shape(px, [[442, 265], [490, 315], [442, 315]], "#f7f3ea", { w: 3 });
    for (const [x, y] of [[120, 150], [780, 520]]) {
      shape(px, rect(x - 14, y, 28, 90), "#6b4226");
      shape(px, ellipse(x, y - 40, 70, 60, 36, 0.2), "#1f6b2d");
    }
  },
  // a little street: three houses with roofs, a road, a field
  street(px) {
    shape(px, [[0, 420], [DW, 430], [DW, 520], [0, 515]], "#8f8f96", { amp: 8 });
    shape(px, [[0, 520], [DW, 525], [DW, DH], [0, DH]], "#59a845", { ink: false });
    const houses = [[80, 250, 190, 170, "#b5653a", "#cf2f2f"], [360, 220, 170, 200, "#e3a33c", "#7d3f98"], [620, 260, 210, 160, "#9a5b32", "#e0612b"]];
    for (const [x, y, w, h, wall, roof] of houses) {
      shape(px, rect(x, y, w, h), wall);
      shape(px, [[x - 20, y + 5], [x + w / 2, y - 110], [x + w + 20, y + 5]], roof);
      shape(px, rect(x + w / 2 - 22, y + h - 70, 44, 70), "#3a2a22", { w: 3 });
    }
    shape(px, ellipse(780, 90, 60, 60), "#f5c518", { ink: false });
  },
  // a castle with towers and a moat
  castle(px) {
    shape(px, [[0, 520], [DW, 510], [DW, DH], [0, DH]], "#5bb04a", { ink: false });
    shape(px, [[150, 470], [750, 470], [790, 560], [110, 560]], "#3b7fd6");
    shape(px, rect(250, 260, 400, 210), "#9a98a0");
    for (const x of [210, 610]) {
      shape(px, rect(x, 170, 80, 300), "#86848e");
      shape(px, [[x - 10, 175], [x + 40, 80], [x + 90, 175]], "#7d3f98");
    }
    shape(px, [[410, 470], [410, 380], [450, 350], [490, 380], [490, 470]], "#3a2a22");
    line(px, wobble([[450, 260], [450, 170]], 2, false), "#1d1b22", 3);
    shape(px, [[452, 172], [520, 190], [452, 210]], "#e0342c", { w: 3 });
  },
  // a dog and a girl in loose lines, scribbled colour that misses the lines
  scribble(px) {
    const ink = "#1d1b22";
    line(px, wobble(ellipse(300, 330, 120, 70), 8), ink, 4);
    line(px, wobble(ellipse(450, 260, 55, 50), 6), ink, 4);
    for (const x of [220, 260, 340, 380]) line(px, wobble([[x, 380], [x - 5, 480]], 4, false), ink, 4);
    line(px, wobble([[180, 320], [120, 260]], 4, false), ink, 4);
    line(px, wobble(ellipse(680, 220, 45, 45), 4), ink, 4);
    line(px, wobble([[680, 265], [680, 420], [640, 520]], 4, false), ink, 4);
    line(px, wobble([[680, 420], [720, 520]], 4, false), ink, 4);
    line(px, wobble([[600, 320], [760, 300]], 4, false), ink, 4);
    for (let k = 0; k < 9; k++) {
      const y = 300 + k * 14 + rnd() * 6;
      line(px, wobble([[220 + rnd() * 30, y], [390 + rnd() * 40, y + 10]], 5, false), "#e58fb5", 6);
    }
    fill(px, wobble([[640, 310], [720, 300], [760, 420], [600, 430]], 12), "#f2b705", { cover: 0.7 });
    for (let k = 0; k < 6; k++) line(px, wobble([[80 + k * 120, 590], [140 + k * 120, 560]], 5, false), "#5bb04a", 6);
  },
};

// ---- the photo ----------------------------------------------------------------------
// the sheet lies on a wooden table, seen a little from the side, lit from the top left
function photograph(px, corners, PW = 1200, PH = 900) {
  const out = new Uint8ClampedArray(PW * PH * 4), Hinv = invert(homography(corners));
  for (let y = 0; y < PH; y++)
    for (let x = 0; x < PW; x++) {
      const d = Hinv[6] * x + Hinv[7] * y + Hinv[8], u = (Hinv[0] * x + Hinv[1] * y + Hinv[2]) / d, v = (Hinv[3] * x + Hinv[4] * y + Hinv[5]) / d;
      let c;
      if (u >= 0 && u < 1 && v >= 0 && v < 1) {
        const sx = Math.min(DW - 1, Math.floor(u * DW)), sy = Math.min(DH - 1, Math.floor(v * DH)), i = (sy * DW + sx) * 3;
        c = [px[i], px[i + 1], px[i + 2]];
      } else {
        // wood: warm stripes along x, and the sheet's soft shadow
        const g = vnoise(x * 0.004, y * 0.05) * 0.6 + vnoise(x * 0.02, y * 0.2) * 0.4;
        const edge = Math.min(Math.abs(u < 0 ? u : u > 1 ? u - 1 : 0), 1) + Math.min(Math.abs(v < 0 ? v : v > 1 ? v - 1 : 0), 1);
        const shadow = 1 - 0.35 * Math.exp(-edge * 40);
        c = [0.55 + 0.12 * g, 0.38 + 0.1 * g, 0.24 + 0.06 * g].map((k) => k * shadow);
      }
      const light = 1.05 - 0.22 * (x / PW) * 0.6 - 0.22 * (y / PH);
      const tint = [1.0, 0.98, 0.93];
      const j = (y * PW + x) * 4;
      for (let ch = 0; ch < 3; ch++) out[j + ch] = Math.round(Math.max(0, Math.min(1, c[ch] * light * tint[ch])) * 255 / 2) * 2;
      out[j + 3] = 255;
    }
  return { width: PW, height: PH, data: out };
}
function homography(q) {
  const src = [[0, 0], [1, 0], [1, 1], [0, 1]], A = [], B = [];
  for (let k = 0; k < 4; k++) {
    const [u, v] = src[k], [x, y] = q[k];
    A.push([u, v, 1, 0, 0, 0, -u * x, -v * x]); B.push(x);
    A.push([0, 0, 0, u, v, 1, -u * y, -v * y]); B.push(y);
  }
  const n = 8, M = A.map((r, i) => [...r, B[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  return [...M.map((r, i) => r[n] / r[i]), 1];
}
function invert(m) {
  const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
  return [A, -(b * i - c * h), b * f - c * e, B, a * i - c * g, -(a * f - c * d), C, -(a * h - b * g), a * e - b * d].map((v) => v / det);
}

const CORNERS = {
  house: [[150, 110], [1060, 150], [1110, 800], [100, 760]],
  lake: [[180, 140], [1080, 100], [1120, 770], [140, 810]],
  street: [[120, 120], [1070, 120], [1130, 790], [70, 790]],
  castle: [[160, 90], [1050, 130], [1080, 810], [130, 780]],
  scribble: [[140, 120], [1080, 150], [1100, 790], [110, 770]],
};

fs.mkdirSync("examples/drawings", { recursive: true });
for (const [name, draw] of Object.entries(DRAWINGS)) {
  seed = [...name].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) >>> 0;
  const px = sheet();
  draw(px);
  const photo = photograph(px, CORNERS[name]);
  fs.writeFileSync(`examples/drawings/${name}.png`, encodePng(photo));
  console.log(`examples/drawings/${name}.png`);
}
