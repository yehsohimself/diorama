// A pixel-art view of one baked world, inside a box on the page.
// The render path is the engine's viewer (engine/, from cobanov's
// pixelart-gaussiansplat): splats into a small target, then the pixel pass
// snaps every pixel to the scene's palette and draws the outline.

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { SparkRenderer } from "@sparkjsdev/spark";
import { createPost } from "../engine/render/post.js";
import { uniforms, setLights } from "../engine/render/shade.js";
import { parseWorld } from "../engine/viewer/world.js";

THREE.ColorManagement.enabled = false; // palette colours stay exactly as authored

export function createViewer(box, { pixel = 0, capture = false } = {}) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setPixelRatio(dpr);
  box.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 100);
  const spark = new SparkRenderer({ renderer });
  scene.add(spark);
  const lowRes = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, type: THREE.HalfFloatType });
  const post = createPost();
  // hard pixels (the engine's "crisp" look)
  spark.falloff = 0; spark.maxStdDev = 1.5; spark.blurAmount = 0; spark.preBlurAmount = 0.3;
  post.setCrisp(true);
  post.setOutline(true);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enableZoom = false; // the page scrolls; the island does not zoom
  controls.minDistance = 0.6;
  controls.maxDistance = 14;
  const state = { idle: true, t0: 0 };
  controls.addEventListener("start", () => (state.idle = false));

  const ss = 2;
  function resize() {
    const w = Math.max(1, box.clientWidth), h = Math.max(1, box.clientHeight);
    renderer.setSize(w, h);
    const px = pixel || (Math.min(w, h) >= 420 ? 4 : 3);
    const lw = Math.max(1, Math.round(w / px)), lh = Math.max(1, Math.round(h / px));
    lowRes.setSize(lw * ss, lh * ss);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    post.setSizes(lw, lh, px * dpr, ss);
  }
  new ResizeObserver(resize).observe(box);
  resize();

  let world = null, radius = 1, angle0 = -0.55; // start a little left of the front: drawings are seen from the front
  const target = new THREE.Vector3();

  function show(bytes) {
    if (world) for (const m of world.meshes) { scene.remove(m); m.dispose?.(); }
    const buf = bytes.buffer.byteLength === bytes.byteLength ? bytes.buffer : bytes.slice().buffer;
    world = parseWorld(buf, 0);
    for (const m of world.meshes) scene.add(m);
    const { meta } = world;
    const low = -0.35, high = meta.top + 0.05;
    target.set(0, (low + high) / 2, 0);
    controls.target.copy(target);
    radius = Math.max(meta.R * 0.8, (high - low) / 2);
    post.setBackground(meta.background);
    post.setPalette(meta.palette, meta.glowPalette || []);
    uniforms.worldExposure.value = meta.light ?? 1;
    uniforms.bands.value = 0;
    state.idle = true;
    state.t0 = performance.now() / 1000;
    return world;
  }

  function step(t) {
    uniforms.time.value = t;
    if (!world) { renderer.setClearColor(0x14121c, 1); renderer.clear(); return; }
    setLights(world.lights, t, true);
    if (state.idle) {
      const fit = (radius / Math.tan(THREE.MathUtils.degToRad(15))) * 1.15 * Math.max(1, 1.1 / camera.aspect);
      const angle = (t - state.t0) * 0.25 + angle0, elev = world.meta.elev ?? 0.4;
      camera.position.set(Math.sin(angle) * fit, target.y + fit * elev, Math.cos(angle) * fit);
      camera.lookAt(target);
    } else controls.update();
    uniforms.camera.value.copy(camera.position);
    const d = camera.position.distanceTo(target);
    uniforms.fog.value.set(d + radius * 0.4, d + radius * 2.5);
    world.meshes.forEach((m) => m.updateVersion());
    renderer.setRenderTarget(lowRes);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    post.render(renderer, lowRes.texture, true, world.meta.dither ?? 0);
  }

  if (!capture) {
    const frame = () => { step(performance.now() / 1000); requestAnimationFrame(frame); };
    requestAnimationFrame(frame);
  }
  return {
    show,
    canvas: renderer.domElement,
    // for screenshots: draw one frame at time t (twice, so the splat sort catches up)
    async renderAt(t) { state.t0 = 0; step(t); await new Promise((r) => setTimeout(r, 40)); step(t); },
  };
}
