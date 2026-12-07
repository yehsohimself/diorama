// Read a photo of a drawing: find the sheet of paper, flatten it, reduce the
// colours to at most 8 groups and cut the picture into regions, each with a
// kind (water, grass, tree, wall, roof, line …) guessed from its colour.
//
// Plain JavaScript on RGBA arrays, so the same code runs in Node and in a
// browser worker. Nothing here looks at the drawing's meaning; it only reads
// colour, size and which shapes touch.
//
//   img: { width, height, data: RGBA bytes }

import { oklab } from "../engine/authoring/light.js";

export const KINDS = ["water", "grass", "tree", "trunk", "wall", "roof", "window", "path", "sun", "sticker", "line"];

export function analyze(img, { size = 200, maxColors = 8 } = {}) {
  const small = downscale(img, 480);
  const quad = findPaper(small);
  const top = Math.hypot(quad[1][0] - quad[0][0], quad[1][1] - quad[0][1]), bottom = Math.hypot(quad[2][0] - quad[3][0], quad[2][1] - quad[3][1]);
  const left = Math.hypot(quad[3][0] - quad[0][0], quad[3][1] - quad[0][1]), right = Math.hypot(quad[2][0] - quad[1][0], quad[2][1] - quad[1][1]);
  const aspect = (top + bottom) / (left + right);
  const W = aspect >= 1 ? size : Math.round(size * aspect), H = aspect >= 1 ? Math.round(size / aspect) : size;
  const flat = warp(small, quad, W, H, 0.03);
  const paper = whiteBalance(flat, W, H);

  // 1. colour groups: paper is one, the ink gets up to maxColors - 1
  //    Paper is what has no colour and is as light as the paper around it.
  //    Colour is judged on a slightly blurred copy, so pencil hatching (stripes
  //    of colour with paper between) counts as one coloured patch; lightness
  //    is judged against the lightest cell nearby, so a faint pencil line is
  //    ink but a soft shadow across the sheet is not.
  const n = W * H, lab = new Float32Array(n * 3), isPaper = new Uint8Array(n);
  for (let i = 0; i < n; i++) lab.set(oklab([flat[i * 3], flat[i * 3 + 1], flat[i * 3 + 2]]), i * 3);
  const soft = boxBlur(flat, W, H), lightest = localMax(lab, W, H, 3);
  for (let i = 0; i < n; i++) {
    const c = oklab([soft[i * 3], soft[i * 3 + 1], soft[i * 3 + 2]]), chroma = Math.hypot(c[1], c[2]), L = lab[i * 3];
    isPaper[i] = chroma < 0.02 && L > 0.86 && L > lightest[i] - 0.075 ? 1 : 0;
  }
  // colours are learned only from cells that have colour themselves: a paper
  // cell next to a crayon edge counts as ink (above) but is not a crayon
  const learn = new Uint8Array(n);
  for (let i = 0; i < n; i++) learn[i] = isPaper[i] || (Math.hypot(lab[i * 3 + 1], lab[i * 3 + 2]) < 0.02 && lab[i * 3] > 0.86) ? 1 : 0;
  const centers = kmeans(lab, learn, n, maxColors - 1, W);
  let label = new Uint8Array(n);
  for (let i = 0; i < n; i++) label[i] = isPaper[i] ? 0 : 1 + nearest(centers, lab[i * 3], lab[i * 3 + 1], lab[i * 3 + 2]);
  label = majority(majority(label, W, H), W, H);

  // the colour each group actually has in the photo (after white balance)
  const sum = Array.from({ length: centers.length + 1 }, () => [0, 0, 0, 0]);
  for (let i = 0; i < n; i++) {
    if (label[i] && learn[i]) continue; // a paper-white fringe would pale the colour
    const s = sum[label[i]]; s[0] += flat[i * 3]; s[1] += flat[i * 3 + 1]; s[2] += flat[i * 3 + 2]; s[3]++;
  }
  const groups = sum.map((s, k) => {
    const c = s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : [1, 1, 1];
    if (k === 0) return { color: c, kind: "paper", pixels: s[3] };
    const ink = unmix(c, sum[0][3] ? sum[0].slice(0, 3).map((v) => v / sum[0][3]) : [1, 1, 1]);
    return { color: vivid(ink), kind: kindOf(ink), pixels: s[3] };
  });

  // all dark inks are one outline, even when the photo split them in two shades
  const lines = groups.map((g, k) => (g.kind === "line" ? k : -1)).filter((k) => k > 0);
  if (lines.length > 1) for (let i = 0; i < n; i++) if (lines.includes(label[i])) label[i] = lines[0];

  // 2. connected regions of one colour group each
  const { comp, comps } = components(label, W, H);
  const minArea = n * 0.0015, minLine = n * 0.0006;
  const regionOf = new Int32Array(comps.length).fill(-1);
  let regions = [];
  comps.forEach((c, k) => {
    if (c.group === 0) return;
    const g = groups[c.group];
    if (c.area < (g.kind === "line" ? minLine : minArea)) return;
    regionOf[k] = regions.length;
    regions.push({ group: c.group, kind: g.kind, color: hex(g.color), area: c.area, box: c.box, touchesBottom: c.box[3] >= H - 2 });
  });
  const labels = new Uint8Array(n); // 0 = paper, k = regions[k - 1]
  for (let i = 0; i < n; i++) { const r = regionOf[comp[i]]; labels[i] = r >= 0 && r < 254 ? r + 1 : 0; }

  // 2b. a thin stroke of any colour is a line: a felt-tip outline in blue is
  //     an outline, not a river. A scribbled fill is thin too, but covers most
  //     of its box; an outline covers little of it.
  const edge = new Int32Array(regions.length);
  for (let i = 0; i < n; i++) {
    const a = labels[i];
    if (!a) continue;
    const x = i % W;
    if ((x > 0 && labels[i - 1] !== a) || (x < W - 1 && labels[i + 1] !== a) || (i >= W && labels[i - W] !== a) || (i < n - W && labels[i + W] !== a)) edge[a - 1]++;
  }
  const boxFill = (r) => r.area / ((r.box[2] - r.box[0] + 1) * (r.box[3] - r.box[1] + 1));
  regions.forEach((r, k) => { if (r.kind !== "line" && r.area / Math.max(1, edge[k]) < 1.7 && boxFill(r) < 0.3) r.kind = "line"; });

  // 2c. a shape drawn as an outline only: paper closed in by lines is a shape
  //     too. It keeps the paper's colour; the outline's colour says what it
  //     might be.
  comps.forEach((c, k) => {
    if (c.group !== 0 || c.area < minArea || regions.length >= 253) return;
    if (c.box[0] === 0 || c.box[1] === 0 || c.box[2] === W - 1 || c.box[3] === H - 1) return;
    const around = new Map();
    let rim = 0;
    for (let i = 0; i < n; i++) {
      if (comp[i] !== k) continue;
      const x = i % W;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
        if (j < 0 || j >= n || comp[j] === k) continue;
        rim++;
        const l = labels[j];
        if (l) around.set(l - 1, (around.get(l - 1) || 0) + 1);
      }
    }
    let lines = 0, main = -1, most = 0;
    for (const [q, v] of around) if (regions[q].kind === "line") { lines += v; if (v > most) { most = v; main = q; } }
    if (lines < rim * 0.8) return; // not closed in by lines: plain paper
    const guess = kindOf(fromHex(regions[main].color));
    regions.push({ group: 0, kind: ["water", "grass", "sun"].includes(guess) ? guess : "sticker", color: hex(groups[0].color), area: c.area, box: c.box, outlined: true, touchesBottom: false });
    for (let i = 0; i < n; i++) if (comp[i] === k) labels[i] = regions.length;
  });
  // an outlined shape inside another one (a window drawn in a house) is a
  // detail of it, not a shape of its own: back to paper
  const details = new Set();
  regions.forEach((r, k) => {
    if (r.outlined && regions.some((q, j) => j !== k && q.outlined && q.area > r.area && r.box[0] >= q.box[0] && r.box[2] <= q.box[2] && r.box[1] >= q.box[1] && r.box[3] <= q.box[3])) details.add(k + 1);
  });
  if (details.size) {
    const keep = regions.map((_, k) => !details.has(k + 1)), renum = new Uint8Array(regions.length + 1);
    let next = 0;
    regions.forEach((_, k) => { if (keep[k]) renum[k + 1] = ++next; });
    for (let i = 0; i < n; i++) labels[i] = renum[labels[i]];
    regions = regions.filter((_, k) => keep[k]);
  }

  // 2d. a blue band along the top of the sheet is the sky, not a lake
  regions.forEach((r) => { if (r.kind === "water" && r.box[1] <= 2 && r.box[2] - r.box[0] > W * 0.6 && r.box[3] < H * 0.5) r.kind = "sky"; });

  // 3. kinds that depend on neighbours: small green blobs are trees, brown
  //    next to a tree is its trunk, red with nothing under it stays a roof
  const near = adjacency(labels, W, H, regions, 4);
  const fillRatio = (r) => r.area / ((r.box[2] - r.box[0] + 1) * (r.box[3] - r.box[1] + 1));
  // something drawn right on top of another shape, overlapping it sideways
  const above = (a, b) => a.box[3] <= b.box[1] + (b.box[3] - b.box[1]) * 0.3 && a.box[0] < b.box[2] && b.box[0] < a.box[2];
  const wide = (r) => r.box[2] - r.box[0] + 1, tall = (r) => r.box[3] - r.box[1] + 1;
  // how wide a region is in its top quarter, against its bottom quarter
  const taper = (k) => {
    const r = regions[k], q = Math.max(1, Math.floor(tall(r) / 4));
    const span = (y0, y1) => {
      let a = W, b = -1;
      for (let y = y0; y <= y1; y++) for (let x = r.box[0]; x <= r.box[2]; x++) if (labels[y * W + x] === k + 1) { a = Math.min(a, x); b = Math.max(b, x); }
      return Math.max(0, b - a + 1);
    };
    return span(r.box[1], r.box[1] + q - 1) / Math.max(1, span(r.box[3] - q + 1, r.box[3]));
  };
  regions.forEach((r, k) => {
    // shape before colour. A triangle standing on a block at least as wide as
    // its middle is a roof, even a green one; a blob on a thin upright stick
    // is a tree, even an orange one.
    if (r.kind === "line" || r.kind === "sky" || r.kind === "water") return;
    for (const j of near[k]) {
      const b = regions[j];
      if (["line", "sky", "water", "path"].includes(b.kind) || !above(r, b)) continue;
      const stick = tall(b) > wide(b) * 2 && wide(b) < wide(r) * 0.4;
      if (!stick && taper(k) < 0.5 && wide(b) > wide(r) * 0.5 && b.kind !== "grass") { r.kind = "roof"; if (b.kind !== "roof") b.kind = "wall"; }
      else if (stick) { r.kind = "tree"; b.kind = "trunk"; } // a triangle on a stick is a fir
    }
  });
  regions.forEach((r, k) => {
    // a coloured block with a roof-coloured shape sitting on it is a wall
    if ((["roof", "sun", "sticker"].includes(r.kind) || r.outlined) && [...near[k]].some((j) => ["roof", "sticker"].includes(regions[j].kind) && above(regions[j], r))) r.kind = "wall";
  });
  regions.forEach((r, k) => {
    // and a shape sitting on a wall is its roof, whatever its colour
    if (["sun", "sticker"].includes(r.kind) && [...near[k]].some((j) => regions[j].kind === "wall" && above(r, regions[j]))) r.kind = "roof";
  });
  regions.forEach((r, k) => {
    if (r.kind === "grass" && r.area < n * 0.09 && r.area > n * 0.004 && fillRatio(r) > 0.4 && !r.touchesBottom && wide(r) < W * 0.5) r.kind = "tree";
    // a long thin band across the sheet is a road or a path, not a building
    const bw = r.box[2] - r.box[0] + 1, bh = r.box[3] - r.box[1] + 1;
    if ((r.kind === "wall" || r.kind === "roof" || r.kind === "sticker") && bw > W * 0.6 && bh < H * 0.3) r.kind = "path";
  });
  regions.forEach((r, k) => {
    // a small blue square inside a wall is a window, not a pond
    const ns = [...near[k]].map((j) => regions[j].kind);
    if (r.kind === "water" && r.area < n * 0.02 && ns.length && ns.every((q) => q === "wall" || q === "roof")) r.kind = "window";
  });
  regions.forEach((r, k) => {
    if (r.kind === "wall" && [...near[k]].some((j) => regions[j].kind === "tree") && ![...near[k]].some((j) => regions[j].kind === "roof")) r.kind = "trunk";
  });
  regions.forEach((r, k) => {
    // a brown shape with no roof that is not a block (an animal, a person) is
    // a figure: puffed up like a cushion, not built like a house
    if (r.kind === "wall" && !r.outlined && boxFill(r) < 0.55 && ![...near[k]].some((j) => regions[j].kind === "roof")) r.kind = "sticker";
  });
  regions.forEach((r, k) => { r.near = [...near[k]].sort((a, b) => a - b); delete r.touchesBottom; delete r.outlined; });

  return { width: W, height: H, labels, regions, paper: hex(groups[0].pixels > 50 ? groups[0].color : [0.96, 0.95, 0.92]), quad, groups: groups.map((g) => ({ color: hex(g.color), kind: g.kind, pixels: g.pixels })), flat };
}

// ---- paper ---------------------------------------------------------------------
function downscale(img, maxSide) {
  const k = Math.max(1, Math.ceil(Math.max(img.width, img.height) / maxSide));
  const w = Math.floor(img.width / k), h = Math.floor(img.height / k), out = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0;
      for (let j = 0; j < k; j++)
        for (let i = 0; i < k; i++) {
          const s = ((y * k + j) * img.width + x * k + i) * 4, a = img.data[s + 3] / 255;
          r += (img.data[s] * a + 255 * (1 - a)) / 255; g += (img.data[s + 1] * a + 255 * (1 - a)) / 255; b += (img.data[s + 2] * a + 255 * (1 - a)) / 255;
        }
      const d = (y * w + x) * 3, kk = k * k;
      out[d] = r / kk; out[d + 1] = g / kk; out[d + 2] = b / kk;
    }
  return { w, h, px: out };
}

// The sheet's four corners [TL, TR, BR, BL] in the small image. The table is
// whatever touches the border and looks like the border; the sheet is the
// biggest thing left. A scan (paper up to the edges) uses the whole image.
function findPaper({ w, h, px }) {
  const full = [[0, 0], [w - 1, 0], [w - 1, h - 1], [0, h - 1]];
  const border = [];
  for (let x = 0; x < w; x++) border.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) border.push(y * w, y * w + w - 1);
  const med = [0, 1, 2].map((c) => median(border.map((i) => px[i * 3 + c])));
  const lum = (med[0] + med[1] + med[2]) / 3, sat = Math.max(...med) - Math.min(...med);
  if (lum > 0.72 && sat < 0.12) return full;

  const table = new Uint8Array(w * h), stack = [];
  const like = (i) => Math.abs(px[i * 3] - med[0]) + Math.abs(px[i * 3 + 1] - med[1]) + Math.abs(px[i * 3 + 2] - med[2]) < 0.3;
  for (const i of border) if (!table[i] && like(i)) { table[i] = 1; stack.push(i); }
  while (stack.length) {
    const i = stack.pop(), x = i % w, y = (i / w) | 0;
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1])
      if (j >= 0 && !table[j] && like(j)) { table[j] = 1; stack.push(j); }
  }
  // largest region that is not table
  const seen = new Uint8Array(w * h);
  let best = [];
  for (let s = 0; s < w * h; s++) {
    if (table[s] || seen[s]) continue;
    const list = [s];
    seen[s] = 1;
    for (let q = 0; q < list.length; q++) {
      const i = list[q], x = i % w, y = (i / w) | 0;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1])
        if (j >= 0 && !table[j] && !seen[j]) { seen[j] = 1; list.push(j); }
    }
    if (list.length > best.length) best = list;
  }
  if (best.length < w * h * 0.12) return full;
  let tl = [0, 0, Infinity], tr = [0, 0, -Infinity], br = [0, 0, -Infinity], bl = [0, 0, Infinity];
  for (const i of best) {
    const x = i % w, y = (i / w) | 0;
    if (x + y < tl[2]) tl = [x, y, x + y];
    if (x + y > br[2]) br = [x, y, x + y];
    if (x - y > tr[2]) tr = [x, y, x - y];
    if (x - y < bl[2]) bl = [x, y, x - y];
  }
  return [tl, tr, br, bl].map(([x, y]) => [x, y]);
}

// map the unit square onto the quad (projective), sample W×H cells, 2×2 each
function warp({ w, h, px }, quad, W, H, inset) {
  const Hm = homography(quad), out = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let r = 0, g = 0, b = 0;
      for (const [ox, oy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
        const u = inset + (1 - 2 * inset) * ((x + ox) / W), v = inset + (1 - 2 * inset) * ((y + oy) / H);
        const d = Hm[6] * u + Hm[7] * v + 1, sx = (Hm[0] * u + Hm[1] * v + Hm[2]) / d, sy = (Hm[3] * u + Hm[4] * v + Hm[5]) / d;
        const c = bilinear(px, w, h, sx, sy);
        r += c[0]; g += c[1]; b += c[2];
      }
      const d = (y * W + x) * 3;
      out[d] = r / 4; out[d + 1] = g / 4; out[d + 2] = b / 4;
    }
  return out;
}
function bilinear(px, w, h, x, y) {
  x = Math.max(0, Math.min(w - 1.001, x)); y = Math.max(0, Math.min(h - 1.001, y));
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, i = (y0 * w + x0) * 3;
  return [0, 1, 2].map((c) => (px[i + c] * (1 - fx) + px[i + 3 + c] * fx) * (1 - fy) + (px[i + w * 3 + c] * (1 - fx) + px[i + w * 3 + 3 + c] * fx) * fy);
}
// unit square (0,0) (1,0) (1,1) (0,1) → quad; returns h0..h7 (h8 = 1)
function homography(q) {
  const src = [[0, 0], [1, 0], [1, 1], [0, 1]], A = [], B = [];
  for (let k = 0; k < 4; k++) {
    const [u, v] = src[k], [x, y] = q[k];
    A.push([u, v, 1, 0, 0, 0, -u * x, -v * x]); B.push(x);
    A.push([0, 0, 0, u, v, 1, -u * y, -v * y]); B.push(y);
  }
  return solve(A, B);
}
function solve(A, B) {
  const n = B.length, M = A.map((r, i) => [...r, B[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((r, i) => r[n] / r[i]);
}

// Photos are lit unevenly. Fit a smooth surface (a quadratic) per channel to
// the paper-looking pixels and divide it out, so the sheet comes out evenly
// white. Paper is picked tile by tile (the brightest third of the grey-ish
// pixels in each tile), so a shadow over one corner is fitted, not ignored.
function whiteBalance(px, W, H) {
  const use = [], TX = 8, TY = 6;
  for (let ty = 0; ty < TY; ty++)
    for (let tx = 0; tx < TX; tx++) {
      const tile = [];
      for (let y = Math.floor((ty * H) / TY); y < Math.floor(((ty + 1) * H) / TY); y++)
        for (let x = Math.floor((tx * W) / TX); x < Math.floor(((tx + 1) * W) / TX); x++) {
          const i = y * W + x, r = px[i * 3], g = px[i * 3 + 1], b = px[i * 3 + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
          if (mx > 0.45 && mx - mn < 0.16) tile.push(i);
        }
      const sum = (i) => px[i * 3] + px[i * 3 + 1] + px[i * 3 + 2];
      tile.sort((a, b) => sum(b) - sum(a));
      use.push(...tile.slice(0, Math.ceil(tile.length / 3)));
    }
  if (use.length < 50) return [1, 1, 1];
  const terms = (x, y) => [1, x, y, x * x, y * y, x * y];
  const fits = [0, 1, 2].map((c) => {
    // least squares v = a + b x + c y + d x² + e y² + f xy
    const A = Array.from({ length: 6 }, () => new Array(6).fill(0)), B = new Array(6).fill(0);
    for (const i of use) {
      const t = terms((i % W) / W - 0.5, ((i / W) | 0) / H - 0.5), v = px[i * 3 + c];
      for (let r = 0; r < 6; r++) { B[r] += v * t[r]; for (let q = 0; q < 6; q++) A[r][q] += t[r] * t[q]; }
    }
    return solve(A, B);
  });
  for (let i = 0; i < W * H; i++) {
    const t = terms((i % W) / W - 0.5, ((i / W) | 0) / H - 0.5);
    for (let c = 0; c < 3; c++) {
      const ref = Math.max(0.2, t.reduce((a, v, q) => a + v * fits[c][q], 0));
      px[i * 3 + c] = Math.min(1, (px[i * 3 + c] / ref) * 0.97);
    }
  }
  return fits.map((f) => f[0]);
}

// ---- colour ------------------------------------------------------------------
// k-means++ on the ink pixels in OKLab; then merge groups that are nearly the
// same colour and drop groups too small to matter. Deterministic.
function kmeans(lab, skip, n, target, W) {
  let seed = 7;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const k = target + 4; // start with more groups than wanted, merge down
  // learn colours from the inside of shapes only: the blend at an edge
  // between two crayons is not a colour the child used
  const idx = [], edgy = (i) => {
    const x = i % W;
    if (x < 1 || x >= W - 1 || i < W || i >= n - W) return true;
    let m = 0;
    for (const j of [i - 1, i + 1, i - W, i + W]) m = Math.max(m, Math.abs(lab[i * 3] - lab[j * 3]) + Math.abs(lab[i * 3 + 1] - lab[j * 3 + 1]) + Math.abs(lab[i * 3 + 2] - lab[j * 3 + 2]));
    return m > 0.2;
  };
  for (let i = 0; i < n; i++) if (!skip[i] && !edgy(i)) idx.push(i);
  if (!idx.length) return [];
  const step = Math.max(1, Math.floor(idx.length / 12000)), sample = idx.filter((_, j) => j % step === 0);
  const pt = (i) => [lab[i * 3], lab[i * 3 + 1] * 1.6, lab[i * 3 + 2] * 1.6]; // colour counts more than lightness
  const P = sample.map(pt);
  const C = [P[Math.floor(rnd() * P.length)]];
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  while (C.length < Math.min(k, P.length)) {
    const ds = P.map((p) => Math.min(...C.map((c) => d2(p, c)))), tot = ds.reduce((a, b) => a + b, 0);
    if (tot < 1e-9) break;
    let r = rnd() * tot, j = 0;
    while (r > ds[j] && j < ds.length - 1) r -= ds[j++];
    C.push(P[j]);
  }
  let assign = new Int32Array(P.length);
  for (let it = 0; it < 16; it++) {
    P.forEach((p, i) => { let b = 0, bd = Infinity; C.forEach((c, j) => { const d = d2(p, c); if (d < bd) { bd = d; b = j; } }); assign[i] = b; });
    const acc = C.map(() => [0, 0, 0, 0]);
    P.forEach((p, i) => { const a = acc[assign[i]]; a[0] += p[0]; a[1] += p[1]; a[2] += p[2]; a[3]++; });
    acc.forEach((a, j) => { if (a[3]) C[j] = [a[0] / a[3], a[1] / a[3], a[2] / a[3]]; });
  }
  // merge: tiny groups into their nearest, then the closest pair, until at
  // most `target` groups remain and no two are near-duplicates
  let groups = C.map((c, j) => ({ c, w: assign.filter((a) => a === j).length })).filter((g) => g.w > 0);
  const merge = (A, B) => { const w = A.w + B.w; B.c = B.c.map((v, i) => (v * B.w + A.c[i] * A.w) / w); B.w = w; groups = groups.filter((g) => g !== A); };
  while (groups.length > 1) {
    let pa = null, pb = null, pd = Infinity;
    for (const A of groups) for (const B of groups) if (A !== B) { const d = d2(A.c, B.c) * Math.min(A.w, B.w); if (d < pd) { pd = d; pa = A.w <= B.w ? A : B; pb = A.w <= B.w ? B : A; } }
    const tiny = groups.reduce((m, g) => (g.w < m.w ? g : m));
    if (tiny.w < P.length * (groups.length > target ? 0.003 : 0.0008)) { let b = null, bd = Infinity; for (const g of groups) if (g !== tiny && d2(g.c, tiny.c) < bd) { bd = d2(g.c, tiny.c); b = g; } merge(tiny, b); continue; }
    let ca = null, cb = null, cd = Infinity;
    for (const A of groups) for (const B of groups) if (A !== B && d2(A.c, B.c) < cd) { cd = d2(A.c, B.c); ca = A; cb = B; }
    if (cd < 0.004) { merge(ca.w <= cb.w ? ca : cb, ca.w <= cb.w ? cb : ca); continue; }
    if (groups.length > target) { merge(pa, pb); continue; }
    break;
  }
  return groups.map((g) => [g.c[0], g.c[1] / 1.6, g.c[2] / 1.6]);
}
function nearest(C, L, a, b) {
  let best = 0, bd = Infinity;
  for (let j = 0; j < C.length; j++) { const d = (L - C[j][0]) ** 2 + 2.56 * ((a - C[j][1]) ** 2 + (b - C[j][2]) ** 2); if (d < bd) { bd = d; best = j; } }
  return best;
}

// The kind a colour suggests. Kids draw water blue and grass green; brown is
// mostly walls and trunks, red and orange mostly roofs.
export function kindOf([r, g, b]) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), v = mx, s = mx ? (mx - mn) / mx : 0;
  let h = 0;
  if (mx > mn) {
    if (mx === r) h = (60 * ((g - b) / (mx - mn)) + 360) % 360;
    else if (mx === g) h = 60 * ((b - r) / (mx - mn)) + 120;
    else h = 60 * ((r - g) / (mx - mn)) + 240;
  }
  if (v < 0.3 || (v < 0.45 && s < 0.3)) return "line";
  if (s < 0.2) return "wall"; // grey: stone
  if (h >= 180 && h < 265) return "water";
  if (h >= 70 && h < 180) return "grass";
  if (h >= 18 && h < 48 && v < 0.75) return "wall";
  if (h >= 38 && h < 70) return "sun";
  if (h < 18 || h >= 335 || (h >= 18 && h < 38)) return "roof";
  return "sticker";
}

// Pencil hatching and light crayon mix the colour with the paper between the
// strokes. When a colour is only a tint of the paper, take it back out:
// paper + (tint - paper) × k, as far as the channels allow (k ≤ 3.5).
function unmix(c, paper) {
  const L = oklab(c);
  const chroma = Math.hypot(L[1], L[2]);
  if (chroma > 0.07 || chroma < 0.02 || L[0] < 0.8) return c; // a real colour, a grey, or a darker tint
  let k = 3.5;
  for (let i = 0; i < 3; i++) {
    const d = c[i] - paper[i];
    if (d < -1e-3) k = Math.min(k, (paper[i] - 0.06) / -d);
    if (d > 1e-3) k = Math.min(k, (1 - paper[i]) / d);
  }
  return k <= 1 ? c : c.map((v, i) => Math.max(0, Math.min(1, paper[i] + (v - paper[i]) * k)));
}
const fromHex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
// 3×3 box blur of an RGB float image
function boxBlur(px, W, H) {
  const out = new Float32Array(px.length);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let r = 0, g = 0, b = 0, m = 0;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const xx = x + i, yy = y + j;
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          const q = (yy * W + xx) * 3;
          r += px[q]; g += px[q + 1]; b += px[q + 2]; m++;
        }
      const o = (y * W + x) * 3;
      out[o] = r / m; out[o + 1] = g / m; out[o + 2] = b / m;
    }
  return out;
}
// the lightest OKLab lightness within r cells (a square window, in two passes)
function localMax(lab, W, H, r) {
  const a = new Float32Array(W * H), b = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let m = 0; for (let i = Math.max(0, x - r); i <= Math.min(W - 1, x + r); i++) m = Math.max(m, lab[(y * W + i) * 3]); a[y * W + x] = m; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let m = 0; for (let j = Math.max(0, y - r); j <= Math.min(H - 1, y + r); j++) m = Math.max(m, a[j * W + x]); b[y * W + x] = m; }
  return b;
}

// crayon on paper photographs paler than it looks; push the colour out a bit
function vivid([r, g, b]) {
  const m = (r + g + b) / 3;
  return [r, g, b].map((v) => Math.max(0, Math.min(1, m + (v - m) * 1.25)));
}
export const hex = (c) => "#" + c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, "0")).join("");
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };

// ---- regions -------------------------------------------------------------------
// 3×3 majority vote: removes crayon speckle without moving edges much
function majority(label, W, H) {
  const out = new Uint8Array(label), cnt = new Uint16Array(256);
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const seen = [];
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const v = label[(y + j) * W + x + i]; if (!cnt[v]++) seen.push(v); }
      let best = label[y * W + x], bc = cnt[best];
      for (const v of seen) { if (cnt[v] > bc) { bc = cnt[v]; best = v; } cnt[v] = 0; }
      out[y * W + x] = bc >= 5 ? best : label[y * W + x];
    }
  return out;
}
function components(label, W, H) {
  const comp = new Int32Array(W * H).fill(-1), comps = [];
  for (let s = 0; s < W * H; s++) {
    if (comp[s] >= 0) continue;
    const id = comps.length, g = label[s], list = [s], box = [W, H, 0, 0];
    comp[s] = id;
    for (let q = 0; q < list.length; q++) {
      const i = list[q], x = i % W, y = (i / W) | 0;
      if (x < box[0]) box[0] = x; if (y < box[1]) box[1] = y; if (x > box[2]) box[2] = x; if (y > box[3]) box[3] = y;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1])
        if (j >= 0 && comp[j] < 0 && label[j] === g) { comp[j] = id; list.push(j); }
    }
    comps.push({ group: g, area: list.length, box });
  }
  return { comp, comps };
}
// regions within r cells of each other (seen across a drawn outline)
function adjacency(labels, W, H, regions, r) {
  const near = regions.map(() => new Set());
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const a = labels[y * W + x];
      if (!a || regions[a - 1].kind === "line") continue;
      for (const [dx, dy] of [[r, 0], [0, r], [r, r], [-r, r]]) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const b = labels[yy * W + xx];
        if (b && b !== a && regions[b - 1].kind !== "line") { near[a - 1].add(b - 1); near[b - 1].add(a - 1); }
      }
    }
  return near;
}

// ---- storing the label grid in a scene file --------------------------------------
export function packLabels(labels) {
  const runs = [];
  for (let i = 0; i < labels.length;) {
    let j = i;
    while (j < labels.length && labels[j] === labels[i] && j - i < 255) j++;
    runs.push(labels[i], j - i);
    i = j;
  }
  const bytes = Uint8Array.from(runs);
  return typeof Buffer !== "undefined" ? Buffer.from(bytes).toString("base64") : btoa(String.fromCharCode(...bytes));
}
export function unpackLabels(text, n) {
  const bin = typeof Buffer !== "undefined" ? Buffer.from(text, "base64") : Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  const out = new Uint8Array(n);
  let o = 0;
  for (let i = 0; i + 1 < bin.length; i += 2) { out.fill(bin[i], o, o + bin[i + 1]); o += bin[i + 1]; }
  return out;
}
