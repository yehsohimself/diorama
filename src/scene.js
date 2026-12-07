// Turn a read drawing into a scene for the pixel-art engine (engine/).
//
// The sheet of paper becomes a floating island. Every region of the drawing
// is lifted out of the paper by its kind: water is carved in, grass is a thin
// layer with blades on it, walls are blocks, roofs are hipped, trees are leafy
// domes on a trunk. Dark outlines become the dark edges of whatever they
// outline. The footprint of every shape is exactly the region the child drew;
// nothing is redrawn or replaced, it only gets height.
//
//   drawing: { width, height, labels (Uint8Array, 0 = paper, k = regions[k-1]),
//              regions: [{ kind, color, height?, near }], paper, palette? }

import { ellipsoid, cone, displace } from "../engine/authoring/sdf.js";
import { vnoise3 } from "../engine/noise.js";
import { makeCtx, rgb, mul, mix, sstep, TAU } from "../engine/authoring/island.js";
import { makeFree } from "../engine/authoring/scene-kit.js";
import { oklab } from "../engine/authoring/light.js";

export const SIZE = 2.6; // world units along the drawing's long side

// default heights by kind, in world units (a converted model is 2 units tall)
export const HEIGHT = { water: -0.05, grass: 0.03, sun: 0.05, sticker: 0.12, sky: 0.012, line: 0.05, trunk: 0.3, tree: 0.62, wall: 0.36, roof: 0.22, window: 0.015, path: 0.03 };

export function defaultHeight(region, cells) {
  const k = region.kind;
  if (k === "wall") return +Math.min(0.6, Math.max(0.2, HEIGHT.wall * Math.sqrt(region.area / (cells * 0.03)))).toFixed(2);
  if (k === "tree") return +Math.min(0.85, Math.max(0.4, HEIGHT.tree * Math.sqrt(region.area / (cells * 0.03)))).toFixed(2);
  return HEIGHT[k] ?? 0.05;
}

export function buildDrawingScene(d, rnd) {
  const { width: W, height: H, labels, regions } = d;
  const long = Math.max(W, H), cell = SIZE / long, hw = (W * cell) / 2, hh = (H * cell) / 2;
  const R = Math.hypot(hw, hh);
  const c = makeCtx(R, 0, () => 0, rnd), { s } = c, free = makeFree(c);
  const toCell = (x, z) => [x / cell + W / 2 - 0.5, z / cell + H / 2 - 0.5];
  const at = (x, z) => { const [i, j] = toCell(x, z), ii = Math.round(i), jj = Math.round(j); return ii < 0 || jj < 0 || ii >= W || jj >= H ? -1 : labels[jj * W + ii]; };
  const heightOf = (r) => r.height ?? defaultHeight(r, W * H);

  // 1. the sheet: a slab with the drawing's outline, rock underneath
  const M = { paper: 0, rock: 1, bark: 2 }, REG = 10;
  paperIsland(c, hw, hh, M.paper, M.rock);

  // 2. outlines belong to what they outline: each line cell within reach of a
  //    shape joins the tallest such shape and is painted dark
  const owner = new Int16Array(W * H).fill(-1), ink = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) if (labels[i]) { const r = regions[labels[i] - 1]; if (r.kind !== "line") owner[i] = labels[i] - 1; else ink[i] = 1; }
  const reach = 3, disk = [];
  for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) if (i * i + j * j <= reach * reach) disk.push([i, j]);
  const byHeight = regions.map((r, k) => k).filter((k) => !["line", "water", "grass"].includes(regions[k].kind)).sort((a, b) => topOf(regions[b]) - topOf(regions[a]));
  function topOf(r) { return r.kind === "roof" ? heightOf(r) + 0.3 : heightOf(r); }
  const claimed = new Int16Array(W * H).fill(-1);
  for (const k of byHeight)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (labels[y * W + x] - 1 !== k) continue;
        for (const [i, j] of disk) {
          const xx = x + i, yy = y + j;
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          const q = yy * W + xx;
          if (ink[q] && claimed[q] < 0) claimed[q] = k;
        }
      }
  for (let i = 0; i < W * H; i++) if (ink[i] && claimed[i] >= 0) owner[i] = claimed[i];

  // 2b. houses. A child draws a house from the front: the roof sits above the
  //     wall on the paper. Laid flat, that roof would land behind the house.
  //     So a house is the drawn front view pushed back into depth: the wall
  //     keeps its footprint, the roof's drawn outline stands on top of it and
  //     runs the full depth, and whatever was drawn inside the wall (windows,
  //     a door) is painted on its front and back faces, pixel for pixel.
  const box = regions.map(() => [W, H, -1, -1]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const l = labels[y * W + x];
    if (!l) continue;
    const b = box[l - 1];
    b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y);
  }
  const roofOn = new Map(), house = new Map(); // roof → wall it sits on; wall → { vs, roofs }
  regions.forEach((r, k) => {
    if (r.kind !== "roof") return;
    let best = -1, most = 0;
    for (const j of r.near) {
      if (regions[j]?.kind !== "wall") continue;
      const a = box[k], b = box[j], overlap = Math.min(a[2], b[2]) - Math.max(a[0], b[0]);
      if (overlap <= 0 || a[3] > b[1] + (b[3] - b[1]) * 0.35) continue; // must sit on the wall's top
      if (regions[j].area < (b[2] - b[0] + 1) * (b[3] - b[1] + 1) * 0.4) continue; // a ring of outline is not a block
      if (overlap > most) { most = overlap; best = j; }
    }
    if (best < 0) return;
    roofOn.set(k, best);
    if (!house.has(best)) house.set(best, { vs: heightOf(regions[best]) / (box[best][3] - box[best][1] + 1), roofs: [] });
    house.get(best).roofs.push(k);
  });
  // a roof's drawn shape, outline included, before it leaves the paper
  const roofMask = new Map(), roofSolid = new Map();
  for (const k of roofOn.keys()) {
    const m = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) if (owner[i] === k) { m[i] = 1; owner[i] = -2; } // -2: nothing stands here now
    roofMask.set(k, m);
    // a scribbled roof has gaps between the strokes; as a roof it is solid
    const solid = new Uint8Array(m);
    for (let x = 0; x < W; x++) {
      let y0 = -1, y1 = -1;
      for (let y = 0; y < H; y++) if (m[y * W + x]) { if (y0 < 0) y0 = y; y1 = y; }
      for (let y = y0; y >= 0 && y <= y1; y++) solid[y * W + x] = 1;
    }
    roofSolid.set(k, solid);
  }
  // windows, doors and lines drawn inside a house wall become part of it
  for (const [j] of house) {
    const b = box[j];
    regions.forEach((q, k) => {
      if (k === j || ["wall", "roof", "grass", "water"].includes(q.kind) || box[k][2] < 0) return;
      const a = box[k];
      if (a[0] < b[0] - 1 || a[2] > b[2] + 1 || a[1] < b[1] - 1 || a[3] > b[3] + 1) return;
      for (let i = 0; i < W * H; i++) if (labels[i] - 1 === k && owner[i] !== -2) owner[i] = j;
    });
    // and so does the paper inside it (a window drawn as an outline only)
    for (let y = b[1]; y <= b[3]; y++) {
      let x0 = -1, x1 = -1;
      for (let x = b[0]; x <= b[2]; x++) if (owner[y * W + x] === j) { if (x0 < 0) x0 = x; x1 = x; }
      for (let x = x0; x >= 0 && x <= x1; x++) { const i = y * W + x; if (owner[i] === -1 && (!labels[i] || ink[i])) owner[i] = j; }
    }
  }
  for (let i = 0; i < W * H; i++) if (ink[i] && owner[i] === -1) owner[i] = labels[i] - 1; // a line on its own: a low ridge
  for (let i = 0; i < W * H; i++) if (owner[i] === -2) owner[i] = -1;
  // ground height for things standing on the sheet (grass blades)
  c.height = (x, z) => { const i = idxSafe(x, z); return i >= 0 && owner[i] >= 0 && regions[owner[i]].kind === "grass" ? heightOf(regions[owner[i]]) : 0; };

  // 3. one shape per region, its footprint taken from the owner grid
  const lineColor = darkest(regions) ?? "#2a2430";
  const roofBase = (r) => Math.max(0.08, ...r.near.map((j) => regions[j]).filter((q) => q.kind === "wall").map(heightOf));
  const zRow = (row) => (row - H / 2 + 0.5) * cell, xCol = (col) => (col - W / 2 + 0.5) * cell;
  const roofShape = new Map(); // roof k → { hW, vs, bottom } for painting
  for (const [k, j] of roofOn) {
    const f = footprint(roofSolid.get(k), W, H, cell, hw, hh);
    const { vs } = house.get(j), b = box[j], hW = heightOf(regions[j]);
    let top = H, bottom = -1;
    const m = roofMask.get(k);
    for (let i = 0; i < W * H; i++) if (m[i]) { const y = Math.floor(i / W); top = Math.min(top, y); bottom = Math.max(bottom, y); }
    // the drawn roof's bottom row sits a hair inside the wall's top
    const rowAt = (y) => bottom - (y - hW + 0.015) / vs;
    const zc = (zRow(b[1]) + zRow(b[3])) / 2, half = (b[3] - b[1] + 1) * cell / 2 + 0.035; // a little eave
    const squash = Math.min(1, vs / cell);
    const roofH = (bottom - top + 1) * vs;
    s.bound(f.cx, hW + roofH / 2, zc, Math.max(f.rad, half) + roofH + 0.1);
    s.add((x, y, z) => Math.max(f.d2(x, zRow(rowAt(y))) * squash, Math.abs(z - zc) - half, hW - 0.03 - y), REG + k);
    s.bound();
    c.grow(hW + roofH + 0.05);
    roofShape.set(k, { rowAt });
  }

  // trees are drawn from the front too: leaves above a trunk. The leaves keep
  // their drawn outline but move to stand over the drawn trunk.
  const shift = new Map(); // tree k → [dx, dz, trunk radius]
  regions.forEach((r, k) => {
    if (r.kind !== "tree") return;
    const a = box[k];
    const j = r.near.find((j) => regions[j]?.kind === "trunk" && box[j][1] >= (a[1] + a[3]) / 2 && Math.min(a[2], box[j][2]) >= Math.max(a[0], box[j][0]));
    if (j === undefined) return;
    let sx = 0, sy = 0, n = 0;
    for (let i = 0; i < W * H; i++) if (labels[i] - 1 === k) { sx += i % W; sy += Math.floor(i / W); n++; }
    const b = box[j];
    shift.set(k, [xCol((b[0] + b[2]) / 2) - xCol(sx / n), zRow((b[1] + b[3]) / 2) - zRow(sy / n), Math.max(0.025, Math.min(0.08, (b[2] - b[0] + 1) * cell * 0.45))]);
    for (let i = 0; i < W * H; i++) if (owner[i] === j) owner[i] = -1; // the trunk is drawn as a post instead
  });

  regions.forEach((r, k) => {
    if (roofOn.has(k)) return;
    const mask = new Uint8Array(W * H);
    let count = 0;
    for (let i = 0; i < W * H; i++) if (owner[i] === k) { mask[i] = 1; count++; }
    if (!count) return;
    const f = footprint(mask, W, H, cell, hw, hh);
    const h = heightOf(r), m = REG + k;
    if (shift.has(k)) { const [dx, dz] = shift.get(k), d2 = f.d2; f.d2 = (x, z) => d2(x - dx, z - dz); f.cx += dx; f.cz += dz; }
    const cx = f.cx, cz = f.cz, rad = f.rad + 0.1;
    if (r.kind === "water") {
      s.bound(cx, 0, cz, rad + 0.2);
      // carved into the paper only: a cut taller than the sheet would paint
      // the faces of walls that stand on the shore blue
      s.sub(extrude(f.d2, () => 0.08, h), m);
      s.bound();
      return;
    }
    let top = () => h, y0 = -0.06;
    if (r.kind === "roof") { const base = roofBase(r); top = (x, z) => base + Math.min(-f.d2(x, z) * 0.9, h); }
    // a figure (an animal, a person, a shape of unknown kind): a cushion with
    // the drawn outline, highest where it is widest
    if (r.kind === "sticker") top = (x, z) => 0.02 + h * Math.sqrt(Math.max(0, Math.min(1, -f.d2(x, z) / Math.max(0.03, f.inner * 0.9))));
    if (r.kind === "window") { const base = Math.max(0, ...r.near.map((j) => regions[j]).filter((q) => q.kind === "wall").map(heightOf)); top = () => base + h; }
    if (r.kind === "tree") {
      // a leafy dome on a short trunk; the dome's footprint is the drawn blob
      y0 = h * 0.38;
      const dome = Math.max(0.05, h - y0);
      top = (x, z) => y0 + dome * Math.sqrt(Math.max(0, Math.min(1, -f.d2(x, z) / Math.max(0.05, f.inner * 0.8))));
      s.bound(cx, h / 2, cz, rad + h);
      const post = shift.get(k)?.[2];
      s.add(cone([cx, -0.05, cz], [cx, y0 + 0.05, cz], post ?? Math.min(0.07, f.inner * 0.5), post ? post * 0.75 : Math.min(0.05, f.inner * 0.35)), M.bark);
      s.add(displace(extrude(f.d2, top, y0, 0.06), (x, y, z) => -0.035 * (vnoise3(x * 11, y * 11, z * 11) - 0.5)), m, 0.03);
      s.bound();
      c.grow(h + 0.1);
      return;
    }
    s.bound(cx, h / 2, cz, rad + Math.abs(h) + 0.3);
    s.add(extrude(f.d2, top, y0), m);
    s.bound();
    c.grow((r.kind === "roof" ? roofBase(r) + h : h) + 0.05);
  });

  // 4. grass blades on the grass, coloured from the drawing's own green
  const grassCells = [...owner].filter((k) => k >= 0 && regions[k].kind === "grass").length;
  const greens = regions.filter((r) => r.kind === "grass" || r.kind === "tree").map((r) => rgb(r.color));
  const g0 = greens[0] ?? rgb("#4f9a4a");
  if (grassCells) {
    const ok = (x, z) => { const l = at(x, z); return l > 0 && owner[idx(x, z)] >= 0 && regions[owner[idx(x, z)]].kind === "grass"; };
    const idx = (x, z) => { const [i, j] = toCell(x, z); return Math.round(j) * W + Math.round(i); };
    free.grass(Math.min(2600, Math.round(grassCells * 0.5)), ok, { h: [0.05, 0.13], colors: [[mul(g0, 0.62), g0], [g0, mix(g0, [1, 1, 0.8], 0.3)]], r: R });
  }

  // 5. colours: each region keeps its crayon colour; outlines are the darkest ink
  const paperCol = mix(rgb(d.paper || "#f4f1ea"), rgb("#f3ead8"), 0.5);
  const cols = regions.map((r) => rgb(r.color));
  const lineCol = rgb(lineColor);
  const inkCol = (q) => (labels[q] ? cols[labels[q] - 1] : lineCol); // each outline keeps its own ink
  const paint = (m, x, y, z, n) => {
    if (m === M.rock) return { c: mul(rgb("#7a7088"), 0.8 + 0.4 * vnoise3(x * 8, y * 10, z * 8)) };
    if (m === M.bark) return { c: rgb(regions.find((r) => r.kind === "trunk" || r.kind === "wall")?.color ?? "#5a3a2a") };
    if (m === M.paper) return { c: n[1] < 0.5 ? mul(paperCol, 0.8) : mul(paperCol, 0.96 + 0.04 * vnoise3(x * 20, 1, z * 20)) };
    const k = m - REG, r = regions[k];
    // a roof on a house: its gable ends are the drawn roof, outline and all
    if (roofShape.has(k)) {
      const row = Math.round(roofShape.get(k).rowAt(y)), col = Math.round(x / cell + W / 2 - 0.5);
      const q = row >= 0 && row < H && col >= 0 && col < W ? row * W + col : -1;
      if (Math.abs(n[2]) > 0.55 && q >= 0 && ink[q] && roofMask.get(k)[q]) return { c: inkCol(q) };
      return { c: n[1] < 0.3 ? mul(cols[k], 0.85) : cols[k] };
    }
    // a house wall: its front and back faces show what was drawn on it
    if (house.has(k) && Math.abs(n[2]) > 0.55 && n[1] < 0.6) {
      const row = Math.round(box[k][3] - y / house.get(k).vs), col = Math.round(x / cell + W / 2 - 0.5);
      if (row >= box[k][1] && row <= box[k][3] && col >= 0 && col < W) {
        const q = row * W + col, l = labels[q];
        if (ink[q]) return { c: inkCol(q) };
        if (l && l - 1 !== k && owner[q] === k) return { c: cols[l - 1] };
      }
      return { c: mul(cols[k], 0.92) };
    }
    const i = shift.has(k) ? idxSafe(x - shift.get(k)[0], z - shift.get(k)[1]) : idxSafe(x, z);
    // outlines show on top of a shape; its sides keep the shape's own colour
    if (i >= 0 && ink[i] && owner[i] === k && (n[1] > 0.6 || r.kind === "line")) return { c: inkCol(i) };
    let col = cols[k];
    if (r.kind === "water") return { c: mix(col, [1, 1, 1], 0.12 * sstep(0.55, 0.8, vnoise3(x * 9, 3, z * 9))) };
    if (r.kind === "grass") col = mix(mul(col, 0.8), col, vnoise3(x * 14, 2, z * 14));
    if (r.kind === "tree") return { c: vnoise3(x * 14, y * 14, z * 14) > 0.58 ? mix(col, [1, 1, 0.7], 0.25) : col, leaf: true };
    if (r.kind === "sun") return { c: col, emissive: n[1] > 0.5 };
    if (r.kind === "path") return { c: mul(col, 0.78) }; // grey in sunlight would read as paper
    return { c: n[1] < 0.5 ? mul(col, 0.88) : col };
  };
  function idxSafe(x, z) { const [i, j] = toCell(x, z), ii = Math.round(i), jj = Math.round(j); return ii < 0 || jj < 0 || ii >= W || jj >= H ? -1 : jj * W + ii; }

  const palette = d.palette || makePalette(regions, d.paper);
  return {
    c, paint, lights: [], free: free.list,
    palette, background: palette[0],
    particles: [{ mode: "float", n: 40, colors: [palette[palette.length - 1]] }],
    elev: 0.42,
  };
}

// The palette is the drawing's: every crayon colour with a shadow and a light
// step, the paper, the rock and one background. Nothing is added that the
// child did not draw, except the rock under the island.
export function makePalette(regions, paper = "#f4f1ea") {
  const seen = [];
  for (const r of regions) {
    const c = rgb(r.color), L = oklab(c);
    if (seen.some((q) => { const o = oklab(q); return (o[0] - L[0]) ** 2 + (o[1] - L[1]) ** 2 + (o[2] - L[2]) ** 2 < 0.0025; })) continue;
    seen.push(c);
  }
  const out = ["#14121c"]; // background: night paper
  const add = (c) => { const h = toHex(c); if (!out.includes(h)) out.push(h); };
  for (const c of seen.slice(0, 7)) {
    add([c[0] * 0.55, c[1] * 0.58, c[2] * 0.7]); // shadow, a little cool
    add(c);
    add(mix(c, [1, 0.96, 0.85], 0.32)); // light, a little warm
  }
  const p = mix(rgb(paper), rgb("#f3ead8"), 0.5);
  add(mul(p, 0.62)); add(mul(p, 0.82)); add(p);
  for (const g of ["#2b2738", "#4c4658", "#7a7088", "#a49cb0"]) add(rgb(g));
  return out;
}
const toHex = (c) => "#" + c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, "0")).join("");
function darkest(regions) {
  let best = null, bl = Infinity;
  for (const r of regions) if (r.kind === "line") { const L = oklab(rgb(r.color))[0]; if (L < bl) { bl = L; best = r.color; } }
  return best;
}

// The sheet as an island: a rounded rectangle the size of the drawing, a
// little ragged at the edge, with a rock underside (after engine island()).
function paperIsland(c, hw, hh, mTop, mUnder) {
  const { s, rnd } = c, seed = rnd() * 50, round = 0.12;
  c.height = () => 0;
  s.add((x, y, z) => {
    const edge = 0.025 * (vnoise3(x * 3 + seed, 2, z * 3) - 0.5);
    const qx = Math.abs(x) - hw + round, qz = Math.abs(z) - hh + round;
    const dx = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - round + edge;
    const dy = Math.abs(y + 0.08) - 0.08;
    return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0);
  }, mTop);
  const base = ellipsoid(0, -0.14, 0, hw * 0.9, Math.min(hw, hh) * 0.95, hh * 0.9);
  s.add((x, y, z) => Math.max(base(x, y, z) - 0.09 * (vnoise3(x * 4 + seed, y * 4, z * 4) - 0.5) * 2 - 0.04 * vnoise3(x * 11, y * 11, z * 11), y + 0.1), mUnder, 0.08);
  for (let i = 0; i < 7; i++) {
    const a = rnd() * TAU, r = Math.sqrt(rnd()) * 0.55, x = Math.cos(a) * r * hw, z = Math.sin(a) * r * hh;
    const y0 = -0.14 - Math.min(hw, hh) * 0.95 * Math.sqrt(Math.max(0, 1 - r * r)), len = (0.2 + rnd() * 0.5) * 0.7;
    s.bound(x, y0 - len / 2, z, len / 2 + 0.35);
    s.add(cone([x, y0 + 0.25, z], [x + (rnd() - 0.5) * 0.15, y0 - len, z + (rnd() - 0.5) * 0.15], 0.16, 0.012), mUnder, 0.08);
  }
  for (let i = 0; i < 5; i++) {
    const a = rnd() * TAU, x = Math.cos(a) * (hw + 0.25 + rnd() * 0.3), z = Math.sin(a) * (hh + 0.25 + rnd() * 0.3), y = -0.7 + rnd() * 0.8, q = 0.04 + rnd() * 0.07;
    s.bound(x, y, z, q * 2);
    s.add(displace(ellipsoid(x, y, z, q * 1.2, q * 0.85, q), (px, py, pz) => -0.03 * vnoise3(px * 12, py * 12, pz * 12)), mUnder);
  }
  s.bound();
}

// ---- footprints -----------------------------------------------------------------
// A region's 2D signed distance (world units, negative inside), from an exact
// Euclidean distance transform of its cells, read back with bilinear filtering.
function footprint(mask, W, H, cell, hw, hh) {
  let x0 = W, y0 = H, x1 = 0, y1 = 0, sx = 0, sy = 0, n = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (mask[y * W + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); sx += x; sy += y; n++; }
  const pad = 6, gx = x0 - pad, gy = y0 - pad, gw = x1 - x0 + 1 + 2 * pad, gh = y1 - y0 + 1 + 2 * pad;
  const inside = new Float32Array(gw * gh), outside = new Float32Array(gw * gh);
  for (let y = 0; y < gh; y++)
    for (let x = 0; x < gw; x++) {
      const X = gx + x, Y = gy + y, on = X >= 0 && Y >= 0 && X < W && Y < H && mask[Y * W + X];
      inside[y * gw + x] = on ? 0 : 1e9; // distance to the region
      outside[y * gw + x] = on ? 1e9 : 0; // distance to the outside
    }
  edt(inside, gw, gh); edt(outside, gw, gh);
  const sd = new Float32Array(gw * gh);
  for (let i = 0; i < gw * gh; i++) sd[i] = (Math.sqrt(inside[i]) - Math.sqrt(outside[i]) + (inside[i] ? -0.5 : 0.5)) * cell;
  let inner = 0;
  for (const v of sd) inner = Math.max(inner, -v);
  const d2 = (x, z) => {
    let i = x / cell + W / 2 - 0.5 - gx, j = z / cell + H / 2 - 0.5 - gy, extra = 0;
    const ci = Math.max(0, Math.min(gw - 1.001, i)), cj = Math.max(0, Math.min(gh - 1.001, j));
    extra = Math.hypot(i - ci, j - cj) * cell;
    const i0 = Math.floor(ci), j0 = Math.floor(cj), fi = ci - i0, fj = cj - j0, k = j0 * gw + i0;
    return (sd[k] * (1 - fi) + sd[k + 1] * fi) * (1 - fj) + (sd[k + gw] * (1 - fi) + sd[k + gw + 1] * fi) * fj + extra;
  };
  const cx = (sx / n - W / 2 + 0.5) * cell, cz = (sy / n - H / 2 + 0.5) * cell;
  const rad = (Math.hypot(x1 - x0, y1 - y0) / 2 + 2) * cell + Math.hypot((x0 + x1) / 2 - sx / n, (y0 + y1) / 2 - sy / n) * cell;
  return { d2, cx, cz, rad, inner };
}
// the region raised from y0 up to top(x, z): an extruded 2D distance
function extrude(d2, top, y0, round = 0.012) {
  return (x, y, z) => {
    const a = d2(x, z) + round, t = top(x, z), mid = (t + y0) / 2, half = Math.max(0.004, (t - y0) / 2);
    const b = Math.abs(y - mid) - half + round;
    return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - round;
  };
}
// squared Euclidean distance transform (Felzenszwalb & Huttenlocher), in place
function edt(g, w, h) {
  const n = Math.max(w, h), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const pass = (len, get, set) => {
    for (let q = 0; q < len; q++) f[q] = get(q);
    let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
    for (let q = 1; q < len; q++) {
      let s;
      while ((s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])) <= z[k]) k--;
      k++; v[k] = q; z[k] = s; z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + f[v[k]]; }
    for (let q = 0; q < len; q++) set(q, d[q]);
  };
  for (let x = 0; x < w; x++) pass(h, (q) => g[q * w + x], (q, val) => (g[q * w + x] = val));
  for (let y = 0; y < h; y++) pass(w, (q) => g[y * w + q], (q, val) => (g[y * w + q] = val));
}
