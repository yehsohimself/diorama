// The page: pick a drawing (or bring a photo), see its island turn.

import { createViewer } from "./viewer.js";
import { kindColor } from "../src/kinds.js";

const params = new URLSearchParams(location.search);
const capture = params.has("capture");
const $ = (id) => document.getElementById(id);
const viewer = createViewer($("view"), { capture, pixel: Number(params.get("px")) || 0 });
const status = (t) => ($("status").textContent = t || "");
const NAMES = { house: "House", lake: "Lake", street: "Street", castle: "Castle", scribble: "Scribble", felt: "Felt tip", notebook: "Notebook", pencil: "Pencil", dog: "Dog" };
const NOTES = { scribble: "fails", pencil: "half read", dog: "flat" };

function legend(regions = []) {
  const seen = new Map();
  for (const r of regions) if (!seen.has(r.kind + r.color)) seen.set(r.kind + r.color, r);
  const kinds = new Map();
  for (const r of seen.values()) (kinds.get(r.kind) || kinds.set(r.kind, []).get(r.kind)).push(r.color);
  $("legend").innerHTML = [...kinds].map(([k, cols]) => `<li>${cols.slice(0, 3).map((c) => `<i style="background:${c}"></i>`).join("")}${k}</li>`).join("");
}

let models = [], current = "";
async function pick(name) {
  current = name;
  for (const b of document.querySelectorAll(".pick[data-name]")) b.setAttribute("aria-pressed", String(b.dataset.name === name));
  $("photo").src = `drawings/${name}.png`;
  status("Loading the island…");
  const res = await fetch(`models/${name}.dio`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (current !== name) return;
  viewer.show(bytes);
  legend(models.find((m) => m.name === name)?.regions);
  status("");
}

// your own photo: read and baked in a worker, in this page
let worker = null;
$("file").addEventListener("change", () => {
  const file = $("file").files[0];
  if (!file) return;
  current = "own";
  for (const b of document.querySelectorAll(".pick[data-name]")) b.setAttribute("aria-pressed", "false");
  $("photo").src = URL.createObjectURL(file);
  legend([]);
  status("Reading the photo…");
  worker?.terminate();
  worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
  worker.onmessage = ({ data }) => {
    if (current !== "own") return;
    if (data.error) return status(data.error);
    if (data.regions) legend(data.regions);
    if (data.step) status(data.step);
    if (data.done) { viewer.show(data.bytes); status(""); }
  };
  worker.postMessage(file);
  $("file").value = "";
});

models = await fetch("models/models.json").then((r) => r.json()).catch(() => []);
const order = ["house", "felt", "street", "notebook", "lake", "castle", "pencil", "dog", "scribble"].filter((n) => models.some((m) => m.name === n));
for (const m of models) if (!order.includes(m.name)) order.push(m.name);
$("picks").prepend(...order.map((name) => {
  const b = document.createElement("button");
  b.className = "pick"; b.dataset.name = name; b.type = "button";
  b.innerHTML = `<img src="drawings/${name}.png" alt="" loading="lazy"><span>${NAMES[name] || name}${NOTES[name] ? ` <small>${NOTES[name]}</small>` : ""}</span>`;
  b.onclick = () => pick(name);
  return b;
}));
await pick(params.get("d") || order[0]);
window.diorama = { pick, renderAt: viewer.renderAt, ready: true };
