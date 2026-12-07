// Bake a scene and pack it into the viewer's world format (.dio), in memory.
// The same steps as the engine's tools/build-scene.mjs and tools/lib/files.mjs,
// without the file system, so a browser worker can run them too.

import { bake } from "../engine/authoring/island.js";
import { makeLighting } from "../engine/authoring/light.js";
import { KIND } from "../engine/authoring/scene-kit.js";

// scene: what a build(rnd) returns · h: surfel spacing (0.02 in the engine)
export function bakeWorld(scene, { h = 0.02 } = {}) {
  const lighting = makeLighting(scene.c.s, scene.lights, scene.palette);
  const baked = bake(scene.c, scene, { h, lighting });
  for (const f of scene.free) {
    if (f[13] !== KIND.lit && f[13] !== KIND.sway) continue;
    const sway = f[13] === KIND.sway, k = sway ? 0.78 : 1; // blades sit in each other's shade
    const lit = lighting.shade([f[10] * k, f[11] * k, f[12] * k], f[0], f[1], f[2], 0, 1, 0, { leaf: sway });
    f[10] = lit[0]; f[11] = lit[1]; f[12] = lit[2];
  }
  const bytes = encodeWorld(baked, scene.free, {
    scene: true, baked: true, bottom: baked.bottom,
    palette: scene.palette, glowPalette: scene.glowPalette || [], background: scene.background, light: scene.light, elev: scene.elev, dither: scene.dither,
  });
  return { bytes, surfels: baked.count, free: scene.free.length };
}

// layout: see engine/viewer/world.js
export function encodeWorld(baked, free = [], extra = {}) {
  const n = baked.count;
  const normals = new Int8Array(n * 4);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) normals[i * 4 + k] = Math.round(baked.n[i * 3 + k] * 127);
    normals[i * 4 + 3] = baked.col[i * 4 + 3]; // emissive flag
  }
  const freeGeom = new Float32Array(free.length * 10), freeRgba = new Uint8Array(free.length * 4);
  free.forEach((f, i) => {
    freeGeom.set(f.slice(0, 10), i * 10);
    freeRgba[i * 4] = f[10] * 255; freeRgba[i * 4 + 1] = f[11] * 255; freeRgba[i * 4 + 2] = f[12] * 255;
    freeRgba[i * 4 + 3] = f[13] | (Math.round(f[14] * 63) << 2);
  });
  const meta = { count: n, free: free.length, h: baked.h, R: baked.R, top: baked.top, bottom: baked.bottom, lights: baked.lights, particles: baked.particles, ...extra };
  let json = new TextEncoder().encode(JSON.stringify(meta));
  const padded = new Uint8Array(json.length + ((4 - (json.length % 4)) % 4)).fill(0x20);
  padded.set(json);
  json = padded;
  const parts = [new Uint8Array(8), json, new Uint8Array(baked.p.buffer), new Uint8Array(normals.buffer), baked.col, new Uint8Array(freeGeom.buffer), freeRgba];
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  const dv = new DataView(out.buffer);
  dv.setUint32(0, 0x31445350, true); // "PSD1"
  dv.setUint32(4, json.length, true);
  let o = 8;
  for (const p of parts.slice(1)) { out.set(p, o); o += p.length; }
  return out;
}
