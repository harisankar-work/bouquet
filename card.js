"use strict";

const canvas = document.querySelector("canvas");
const stage = canvas.closest(".stage");
const poster = document.querySelector(".poster");
const interaction = document.querySelector(".interaction");
const fallback = document.querySelector(".fallback");
const motionButton = document.querySelector(".motion-button");
const trailButton = document.querySelector(".trails");
const swatches = [...document.querySelectorAll(".swatch")];
const arrangements = [...document.querySelectorAll("[data-arrangement]")];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const pointers = new Map();
const scenes = new Map();

let paused = reduceMotion.matches;
let showTrails = true;
let palette = "rose";
let arrangement = "lilies";
let pitch = 0;
let yaw = 0;
let zoom = 1;
let elapsed = 0;
let previousTime;
let pendingFrame = null;
let renderer;

function requestFrame() {
  if (renderer && pendingFrame === null && !document.hidden) {
    pendingFrame = requestAnimationFrame(draw);
  }
}

function draw(now) {
  pendingFrame = null;
  if (!paused && previousTime !== undefined) elapsed += Math.min(.05, (now - previousTime) / 1000);
  previousTime = paused ? undefined : now;
  const sway = Math.sin(elapsed * .39) * .12;
  renderer.render(elapsed + 1.35, pitch + sway * .3, yaw + sway, showTrails, zoom);
  poster.hidden = true;
  if (!paused) requestFrame();
}

function setPaused(value) {
  paused = value;
  previousTime = undefined;
  motionButton.classList.toggle("is-paused", paused);
  motionButton.setAttribute("aria-label", paused ? "Play motion" : "Pause motion");
  motionButton.querySelector(".motion-label").textContent = paused ? "Play" : "Pause";
  requestFrame();
}

function selectPalette(key) {
  palette = key;
  document.body.dataset.palette = key;
  for (const swatch of swatches) {
    swatch.setAttribute("aria-pressed", String(swatch.dataset.color === key));
  }
  renderer?.palette(key);
  requestFrame();
}

function getScene(key) {
  if (!scenes.has(key)) scenes.set(key, makeScene(key));
  return scenes.get(key);
}

function selectArrangement(key) {
  if (!renderer || key === arrangement) return;
  renderer.setScene(getScene(key));
  arrangement = key;
  for (const button of arrangements) {
    button.setAttribute("aria-pressed", String(button.dataset.arrangement === key));
  }
  canvas.setAttribute("aria-label", "Interactive bouquet of " + key);
  resetView();
}

function resize() {
  if (!renderer) return;
  const { width, height } = stage.getBoundingClientRect();
  if (!width || !height) return;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  const pixelWidth = Math.round(width * ratio);
  const pixelHeight = Math.round(height * ratio);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  renderer.resize(width, height, ratio);
  requestFrame();
}

function showPoster() {
  if (pendingFrame !== null) cancelAnimationFrame(pendingFrame);
  pendingFrame = null;
  previousTime = undefined;
  renderer = undefined;
  pointers.clear();
  canvas.hidden = true;
  poster.hidden = false;
  interaction.hidden = true;
  fallback.hidden = false;
}

function start() {
  try {
    const gl = canvas.getContext("webgl", { alpha: true, antialias: true, depth: true });
    if (!gl) {
      showPoster();
      return;
    }

    renderer = makeRenderer(canvas, gl, getScene(arrangement));
    renderer.palette(palette);
    canvas.hidden = false;
    interaction.hidden = false;
    fallback.hidden = true;
    setPaused(paused);
    resize();
  } catch (error) {
    showPoster();
    console.error(error);
  }
}

motionButton.addEventListener("click", () => setPaused(!paused));
trailButton.addEventListener("click", () => {
  showTrails = !showTrails;
  trailButton.setAttribute("aria-pressed", String(showTrails));
  requestFrame();
});
for (const swatch of swatches) {
  swatch.addEventListener("click", () => selectPalette(swatch.dataset.color));
}
for (const button of arrangements) {
  button.addEventListener("click", () => selectArrangement(button.dataset.arrangement));
}

function rotate(vertical, horizontal) {
  pitch = clamp(pitch + vertical, -1.30, 1.30);
  yaw = (yaw + horizontal) % turn;
  requestFrame();
}

function resetView() {
  pitch = yaw = 0;
  zoom = 1;
  requestFrame();
}

function changeZoom(factor) {
  zoom = clamp(zoom * factor, .78, 1.75);
  requestFrame();
}

function pinchDistance() {
  if (pointers.size !== 2) return 0;
  const [first, second] = pointers.values();
  return Math.hypot(first.x - second.x, first.y - second.y);
}

canvas.addEventListener("pointerdown", event => {
  if (event.button !== 0 || pointers.size >= 2) return;
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointermove", event => {
  const previous = pointers.get(event.pointerId);
  if (!previous) return;
  const before = pinchDistance();
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (pointers.size === 1) {
    rotate((event.clientY - previous.y) * .009, (event.clientX - previous.x) * .009);
  } else {
    const after = pinchDistance();
    if (before > 0 && after > 0) changeZoom(after / before);
  }
});
canvas.addEventListener("lostpointercapture", event => pointers.delete(event.pointerId));
canvas.addEventListener("dblclick", resetView);
canvas.addEventListener("wheel", event => {
  if (event.ctrlKey || event.metaKey) return;
  const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1;
  changeZoom(Math.exp(-event.deltaY * units * .0015));
  event.preventDefault();
}, { passive: false });

canvas.addEventListener("keydown", event => {
  switch (event.key) {
    case "ArrowLeft": rotate(0, -.12); break;
    case "ArrowRight": rotate(0, .12); break;
    case "ArrowUp": rotate(-.12, 0); break;
    case "ArrowDown": rotate(.12, 0); break;
    case "+":
    case "=": changeZoom(1.12); break;
    case "-": changeZoom(1 / 1.12); break;
    case "Home": resetView(); break;
    default: return;
  }
  event.preventDefault();
});

document.addEventListener("keydown", event => {
  if (!renderer || event.code !== "Space" || event.defaultPrevented
    || event.target.closest("button, a, input, textarea, select, [contenteditable]")) return;
  event.preventDefault();
  if (!event.repeat) setPaused(!paused);
});

canvas.addEventListener("webglcontextlost", event => {
  event.preventDefault();
  showPoster();
});
canvas.addEventListener("webglcontextrestored", start);
document.addEventListener("visibilitychange", () => {
  previousTime = undefined;
  requestFrame();
});
reduceMotion.addEventListener("change", event => setPaused(event.matches));
new ResizeObserver(resize).observe(stage);
start();
