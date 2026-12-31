import { paintDither } from "./dither.js";
import { language, onLanguage, phrase, setLanguage } from "./i18n.js";

const TOP_BAR = 44;
const DOCK_HEIGHT = 66;
const DOCK_GAP = 16;
const wallpaper = document.querySelector("#wallpaper");
const wallpaperCanvas = document.querySelector("#wallpaper-canvas");
const contactCanvas = document.querySelector("#contact-dither");
const photo = new Image();
photo.src = "/assets/wallpaper.png";
const nightPhoto = new Image();
nightPhoto.src = "/assets/wallpaper-night.jpg";

function scenePhoto() {
  return document.documentElement.dataset.theme === "dark" ? nightPhoto : photo;
}

function paintWallpaper() {
  const source = scenePhoto();
  if (!source.complete || !source.naturalWidth) return;
  if (wallpaperCanvas.clientWidth < 2) {
    requestAnimationFrame(paintWallpaper);
    return;
  }
  paintDither(source, wallpaperCanvas, {
    tile: 8,
    levels: 5,
    contrast: 1,
    brightness: 105,
  });
  document.documentElement.dataset.dither = "ready";
}

function paintContact() {
  const source = scenePhoto();
  if (!source.complete || !source.naturalWidth) return;
  paintDither(source, contactCanvas, {
    tile: 4,
    levels: 7,
    contrast: 1,
    brightness: 113,
  });
}

function paintPortraits() {
  paintPortrait(document.querySelector(".portrait img"), 79);
  paintPortrait(document.querySelector("img.biz__portrait"), 76);
}

function paintPortrait(img, cssSize) {
  if (!img || img.tagName !== "IMG" || !img.complete || !img.naturalWidth) return;
  const width = img.naturalWidth;
  const height = img.naturalHeight;
  const source = document.createElement("canvas");
  source.width = width;
  source.height = height;
  const sourceCtx = source.getContext("2d", { willReadFrequently: true });
  sourceCtx.drawImage(img, 0, 0);
  const frame = sourceCtx.getImageData(0, 0, width, height);
  const pixels = frame.data;
  const solid = new Uint8Array(width * height);
  for (let i = 0; i < solid.length; i++) solid[i] = pixels[i * 4 + 3] === 255 ? 1 : 0;
  const color = new Uint8ClampedArray(pixels);
  let left = solid.reduce((count, value) => count + (value ? 0 : 1), 0);
  while (left) {
    const next = solid.slice();
    let filled = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const index = y * width + x;
        if (solid[index]) continue;
        for (let ny = Math.max(0, y - 1); ny <= Math.min(height - 1, y + 1) && !next[index]; ny++) {
          for (let nx = Math.max(0, x - 1); nx <= Math.min(width - 1, x + 1); nx++) {
            const near = ny * width + nx;
            if (!solid[near]) continue;
            const to = index * 4;
            const from = near * 4;
            color[to] = color[from];
            color[to + 1] = color[from + 1];
            color[to + 2] = color[from + 2];
            color[to + 3] = 255;
            next[index] = 1;
            filled++;
            break;
          }
        }
      }
    }
    if (!filled) break;
    solid.set(next);
    left -= filled;
  }
  sourceCtx.putImageData(new ImageData(color, width, height), 0, 0);

  const dpr = Math.max(1, window.devicePixelRatio || 1);
  const size = Math.round(cssSize * dpr);
  let view = img.nextElementSibling;
  if (!view || view.tagName !== "CANVAS") {
    view = document.createElement("canvas");
    view.className = img.className;
    img.after(view);
  }
  view.width = size;
  view.height = size;
  const viewCtx = view.getContext("2d", { willReadFrequently: true });
  viewCtx.imageSmoothingEnabled = true;
  viewCtx.imageSmoothingQuality = "high";
  viewCtx.drawImage(source, 0, 0, size, size);
  const smooth = viewCtx.getImageData(0, 0, size, size);
  for (let y = 0; y < size; y++) {
    const sy = Math.min(height - 1, Math.floor((y + 0.5) * height / size));
    for (let x = 0; x < size; x++) {
      const sx = Math.min(width - 1, Math.floor((x + 0.5) * width / size));
      smooth.data[(y * size + x) * 4 + 3] = pixels[sy * width * 4 + sx * 4 + 3] >= 128 ? 255 : 0;
    }
  }
  viewCtx.putImageData(smooth, 0, 0);
  img.style.visibility = "hidden";
}

document.querySelectorAll(".portrait img, img.biz__portrait").forEach((img) => {
  if (img.complete) paintPortraits();
  else img.addEventListener("load", paintPortraits);
});
window.addEventListener("resize", paintPortraits);

let contactPainted = false;
function paintContactWhenReady() {
  if (contactPainted || !photo.complete || !photo.naturalWidth) return;
  if (contactCanvas.clientWidth < 2) {
    requestAnimationFrame(paintContactWhenReady);
    return;
  }
  paintContact();
  contactPainted = true;
}

function paintAll() {
  paintWallpaper();
  paintContactWhenReady();
}

photo.addEventListener("load", paintAll);
nightPhoto.addEventListener("load", paintAll);
if (photo.complete) paintAll();
if (nightPhoto.complete) paintAll();

const wallpaperObserver = new ResizeObserver(() => {
  requestAnimationFrame(paintWallpaper);
});
wallpaperObserver.observe(wallpaper);

const timeButton = document.querySelector("#time-button");
const rightWidget = document.querySelector("#right-widget");
const dateEl = document.querySelector("#time-date");
const clockEl = document.querySelector("#time-clock");

function paintTime() {
  const now = new Date();
  if (language() === "zh") {
    const clockParts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "America/Vancouver",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(now);
    const clock = (type) => clockParts.find((item) => item.type === type)?.value ?? "";
    clockEl.textContent = `${clock("hour")}:${clock("minute")}:${clock("second")}`;
  } else {
    const clockParts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Vancouver",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).formatToParts(now);
    const clock = (type) => clockParts.find((item) => item.type === type)?.value ?? "";
    clockEl.textContent = `${clock("hour")}:${clock("minute")} ${clock("dayPeriod")}`;
  }
  if (language() === "zh") {
    const parts = new Intl.DateTimeFormat("zh-CN", {
      timeZone: "America/Vancouver",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      weekday: "long",
    }).formatToParts(now);
    const part = (type) => parts.find((item) => item.type === type)?.value ?? "";
    dateEl.textContent = `${part("year")}/${part("month")}/${part("day")} ${part("weekday")}`;
    return;
  }
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Vancouver",
    weekday: "short",
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).formatToParts(now);
  const part = (type) => parts.find((item) => item.type === type)?.value ?? "";
  dateEl.textContent = `${part("weekday")}, ${part("day")} ${part("month")} ${part("year")}`;
}

paintTime();
setInterval(paintTime, 1000);

timeButton.addEventListener("click", () => {
  const closed = rightWidget.classList.toggle("is-closed");
  timeButton.setAttribute("aria-expanded", closed ? "false" : "true");
});

const songs = {
  chill: {
    title: "Lo Fi Chill",
    artist: "Prettyjohn1",
    art: "/assets/album-chill.png",
    src: "/audio/lo-fi-chill.mp3",
  },
  lofi: {
    title: "Lo Fi",
    artist: "ZephiraMusic",
    flat: true,
    src: "/audio/lo-fi.mp3",
  },
  synth: {
    title: "Synth Pop - Synth Pop Music",
    artist: "JonasBlakewood",
    art: "/assets/album-synth.png",
    href: "https://pixabay.com/music/synth-pop-synth-pop-synth-pop-music-583369/",
    src: "/audio/synth-pop.mp3",
  },
};

const audio = new Audio();
let currentId = "chill";
const playButton = document.querySelector("#play");
const fill = document.querySelector("#player-fill");
const artEl = document.querySelector("#player-art");
const titleEl = document.querySelector("#player-title");
const artistEl = document.querySelector("#player-artist");

function showWidget() {
  rightWidget.classList.remove("is-closed");
  timeButton.setAttribute("aria-expanded", "true");
}

function setPlaying(on) {
  playButton.classList.toggle("is-on", on);
  playButton.setAttribute("aria-label", on ? "Pause" : "Play");
  playButton.setAttribute("aria-pressed", on ? "true" : "false");
}

function paintBar() {
  const track = fill.parentElement;
  if (!audio.duration || audio.currentTime <= 0) {
    fill.style.width = "1px";
    return;
  }
  if (audio.ended || audio.currentTime >= audio.duration) {
    fill.style.width = "100%";
    return;
  }
  fill.style.width = `${Math.max(1, (audio.currentTime / audio.duration) * track.clientWidth)}px`;
}

function applySong(id) {
  const song = songs[id];
  currentId = id;
  titleEl.textContent = song.title;
  artistEl.textContent = song.artist;
  if (song.href) {
    titleEl.href = song.href;
    titleEl.target = "_blank";
    titleEl.rel = "noreferrer";
  } else {
    titleEl.removeAttribute("href");
    titleEl.removeAttribute("target");
    titleEl.removeAttribute("rel");
  }
  artEl.classList.toggle("is-flat", Boolean(song.flat));
  artEl.style.backgroundImage = song.art ? `url("${song.art}")` : "";
}

function loadSong(id, autoplay) {
  const song = songs[id];
  applySong(id);
  const next = new URL(song.src, window.location.href).href;
  if (audio.src !== next) audio.src = song.src;
  audio.currentTime = 0;
  fill.style.width = "1px";
  if (autoplay) {
    audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  } else {
    audio.pause();
    setPlaying(false);
  }
}

function chooseSong(id) {
  showWidget();
  loadSong(id, true);
}

playButton.addEventListener("click", () => {
  if (!audio.src) audio.src = songs[currentId].src;
  if (audio.paused) {
    if (audio.ended) {
      audio.currentTime = 0;
      fill.style.width = "1px";
    }
    audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  } else {
    audio.pause();
    setPlaying(false);
  }
});

audio.addEventListener("timeupdate", paintBar);
audio.addEventListener("ended", () => {
  fill.style.width = "100%";
  setPlaying(false);
});

document.querySelectorAll("[data-song]").forEach((button) => {
  button.addEventListener("click", () => chooseSong(button.dataset.song));
});

const GRAB = 40;

function clamp(el, x, y) {
  const width = el.offsetWidth;
  const minX = GRAB - width;
  const maxX = window.innerWidth - GRAB;
  const minY = TOP_BAR;
  const maxY = Math.max(minY, window.innerHeight - DOCK_GAP - DOCK_HEIGHT - GRAB);
  return {
    x: Math.min(Math.max(minX, x), maxX),
    y: Math.min(Math.max(minY, y), maxY),
  };
}

const FOLDERS = {
  portfolio: { title: "Portfolio folder", x: 380, y: 222 },
  memory: { title: "memory folder", x: 393, y: 190 },
  music: { title: "music folder", x: 500, y: 250 },
};

const windows = [...document.querySelectorAll(".finder")];
const panePark = document.querySelector(".pane-park");
const panes = Object.fromEntries(
  [...document.querySelectorAll(".pane")].map((pane) => [pane.dataset.pane, pane]),
);

const DOCK_Z = 40;
let windowZ = 28;

function findOpen(id) {
  return windows.find((win) => !win.hidden && win.dataset.folder === id) ?? null;
}

function layerItems() {
  return [...document.querySelectorAll(".finder, .projects, .sketch, .share")];
}

function raise(win) {
  if (win.classList.contains("projects") && !isPhone()) {
    win.style.zIndex = "45";
    return;
  }
  windowZ += 1;
  if (windowZ >= DOCK_Z) {
    const ordered = layerItems()
      .filter((item) => !item.hidden && !(item.classList.contains("projects") && !isPhone()))
      .sort((a, b) => Number(a.style.zIndex || 0) - Number(b.style.zIndex || 0));
    let z = 28;
    ordered.forEach((item) => {
      if (item === win) return;
      z += 1;
      item.style.zIndex = String(z);
    });
    windowZ = Math.min(z + 1, DOCK_Z - 1);
  }
  win.style.zIndex = String(windowZ);
}

function showFolder(win, id) {
  if (win.classList.contains("is-lightbox")) shrinkFolder(win);
  const body = win.querySelector(".finder__body");
  const current = body.querySelector(".pane");
  if (current && current.dataset.pane !== id) panePark.append(current);
  body.append(panes[id]);
  win.dataset.folder = id;
  win.setAttribute("aria-label", phrase(FOLDERS[id].title));
  win.querySelector(".finder__title").textContent = phrase(FOLDERS[id].title);
  win.querySelectorAll(".side__item").forEach((item) => {
    const on = item.dataset.open === id;
    item.classList.toggle("is-current", on);
    item.setAttribute("aria-current", on ? "true" : "false");
  });
}

function openFromDesktop(id) {
  if (isPhone() && sheetOpen()) return;
  const existing = findOpen(id);
  if (existing) {
    raise(existing);
    return;
  }
  const win = windows.find((item) => item.hidden);
  if (!win) return;
  win.hidden = false;
  if (isPhone()) {
    win.style.left = "0px";
    win.style.top = "44px";
    win.style.width = "100%";
    win.style.height = "calc(100% - 44px)";
  } else {
    win.style.left = `${FOLDERS[id].x}px`;
    win.style.top = `${FOLDERS[id].y}px`;
  }
  showFolder(win, id);
  raise(win);
  markSheet();
  pushHistory();
}

function openFromSidebar(win, id) {
  const existing = findOpen(id);
  if (existing) {
    raise(existing);
    return;
  }
  showFolder(win, id);
  raise(win);
}

document.querySelectorAll(".finder__close").forEach((button) => {
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    const win = button.closest(".finder");
    if (stepBack(win.dataset.folder)) return;
    win.hidden = true;
    win.classList.remove("is-lightbox", "is-sizing");
    win.style.removeProperty("width");
    win.style.removeProperty("height");
    markSheet();
  });
});

document.querySelectorAll(".side__item").forEach((button) => {
  button.addEventListener("click", () => {
    openFromSidebar(button.closest(".finder"), button.dataset.open);
  });
});

document.querySelectorAll(".finder").forEach((win) => {
  win.addEventListener("pointerdown", () => {
    if (!win.hidden) raise(win);
  });
});

const DRAG_SLOP = 4;

document.querySelectorAll("[data-drag]").forEach((el) => {
  let pointerId = null;
  let originX = 0;
  let originY = 0;
  let startX = 0;
  let startY = 0;
  let dragged = false;
  let pressedTab = null;

  el.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    if (isPhone() && el.matches(".about, .folder, .finder, .projects, .sketch, .share")) return;
    if (el.classList.contains("projects") && el.classList.contains("is-expanded")) return;
    const pressed = event.target.closest("button, a, input, textarea, canvas, .projects__stage, .sketch__foot");
    const tab = el.classList.contains("about") ? event.target.closest(".tab") : null;
    if (pressed && !tab) return;
    el.classList.remove("is-sizing");
    const rect = el.getBoundingClientRect();
    originX = event.clientX - rect.left;
    originY = event.clientY - rect.top;
    startX = event.clientX;
    startY = event.clientY;
    dragged = false;
    pressedTab = tab;
    pointerId = event.pointerId;
    if (!tab) el.setPointerCapture(event.pointerId);
  });

  el.addEventListener("pointermove", (event) => {
    if (pointerId !== event.pointerId) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    if (!dragged && Math.hypot(dx, dy) < DRAG_SLOP) return;
    if (pressedTab && !el.hasPointerCapture(event.pointerId)) el.setPointerCapture(event.pointerId);
    if (!dragged && el.matches(".finder, .projects, .sketch, .share")) {
      if (el.classList.contains("projects")) el.style.transform = "none";
      raise(el);
    }
    dragged = true;
    el.classList.add("is-dragging");
    const next = clamp(el, event.clientX - originX, event.clientY - originY);
    el.style.left = `${next.x}px`;
    el.style.top = `${next.y}px`;
  });

  function end(event) {
    if (pointerId !== event.pointerId) return;
    const tab = pressedTab;
    pointerId = null;
    pressedTab = null;
    el.classList.remove("is-dragging");
    if (dragged) {
      const stopClick = (clickEvent) => {
        clickEvent.stopPropagation();
        clickEvent.preventDefault();
      };
      window.addEventListener("click", stopClick, true);
      setTimeout(() => window.removeEventListener("click", stopClick, true), 0);
      return;
    }
    if (tab) tab.click();
    else if (el.dataset.open) openFromDesktop(el.dataset.open);
  }

  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", end);
});

window.addEventListener("resize", () => {
  document.querySelectorAll("[data-drag]").forEach((el) => {
    el.style.removeProperty("left");
    el.style.removeProperty("top");
    el.style.removeProperty("transform");
  });
  if (isPhone()) setCaseExpanded(false);
  placePills();
  placeStudyPreview();
});

function bindHover(el) {
  let armed = true;
  el.addEventListener("pointerenter", () => {
    if (armed) el.classList.add("is-hot");
  });
  el.addEventListener("pointerleave", () => {
    armed = true;
    el.classList.remove("is-hot");
  });
  const clear = () => {
    el.classList.remove("is-hot");
    armed = false;
  };
  el.addEventListener("pointerdown", clear);
  el.addEventListener("dblclick", clear);
}

document.querySelectorAll(".folder, .file, .trip, .project, .side__item").forEach(bindHover);

document.querySelector(".topbar__apple").addEventListener("click", () => {
  window.location.reload();
});

document.querySelector("#restart").addEventListener("click", () => {
  setCaseExpanded(false);
  document.querySelectorAll("[data-drag]").forEach((el) => {
    el.style.removeProperty("left");
    el.style.removeProperty("top");
    el.style.removeProperty("transform");
    el.classList.remove("is-dragging");
  });
  windows.forEach((win) => {
    win.hidden = true;
    win.classList.remove("is-lightbox", "is-sizing");
    win.style.removeProperty("width");
    win.style.removeProperty("height");
  });
  closeShare();
  markSheet();
});

const tabs = document.querySelectorAll(".tab");
const panels = document.querySelectorAll("[data-panel]");

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const id = tab.dataset.section;
    tabs.forEach((item) => {
      const on = item === tab;
      item.classList.toggle("tab--on", on);
      item.setAttribute("aria-selected", on ? "true" : "false");
    });
    panels.forEach((panel) => {
      const hide = panel.dataset.panel !== id;
      panel.hidden = hide;
      panel.setAttribute("aria-hidden", hide ? "true" : "false");
    });
  });
});

const pointer = document.querySelector("#pointer");
const sparkNodes = pointer.querySelectorAll(".pointer__spark");
const POINTER_TIP = 36;
const SPARK_HOME = [
  { hx: 26, hy: 1, phase: 0.4, drag: 0.07 },
  { hx: 38, hy: 14, phase: 2.1, drag: 0.04 },
  { hx: 0, hy: 32, phase: 4.2, drag: 0.024 },
];
const HOT_TARGET = "button, a, .folder, .dock__slot, [role='button'], [role='tab'], input, textarea, select, summary";
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const groups = SPARK_HOME.map((home) => ({ ...home, x: 0, y: 0 }));
let pointerX = 0;
let pointerY = 0;
let pointerSpeed = 0;
let pointerStamp = 0;
let pointerHot = false;
let pointerFrame = 0;

function settleSparks() {
  for (let i = 0; i < groups.length; i++) {
    groups[i].x = pointerX + groups[i].hx;
    groups[i].y = pointerY + groups[i].hy;
  }
}

function placeSparks() {
  for (let i = 0; i < groups.length; i++) {
    const group = groups[i];
    sparkNodes[i].style.transform = `translate(${POINTER_TIP + group.x - pointerX}px, ${POINTER_TIP + group.y - pointerY}px)`;
  }
}

function tickSparks(now) {
  if (pointer.hidden || pointerHot || isPhone()) {
    pointerFrame = 0;
    return;
  }
  pointerSpeed *= 0.9;
  const still = pointerSpeed < 0.7;
  const stretch = still ? 0 : Math.min(1, (pointerSpeed - 0.7) / 20);
  const amp = still && !reducedMotion.matches ? 0.8 : 0;
  const time = now * 0.0014;
  const limit = 28 + stretch * 36;
  for (let i = 0; i < groups.length; i++) {
    const group = groups[i];
    const spread = 1 + stretch * 0.55;
    const homeX = pointerX + group.hx * spread;
    const homeY = pointerY + group.hy * spread;
    const follow = still ? 0.26 : group.drag + (1 - stretch) * 0.06;
    const aimX = homeX + Math.sin(time + group.phase) * amp;
    const aimY = homeY + Math.cos(time * 0.86 + group.phase) * amp;
    group.x += (aimX - group.x) * follow;
    group.y += (aimY - group.y) * follow;
    const dx = group.x - homeX;
    const dy = group.y - homeY;
    const dist = Math.hypot(dx, dy);
    if (dist > limit) {
      const scale = limit / dist;
      group.x = homeX + dx * scale;
      group.y = homeY + dy * scale;
    }
  }
  placeSparks();
  pointerFrame = requestAnimationFrame(tickSparks);
}

function wakeSparks() {
  if (pointerFrame || pointer.hidden || pointerHot || isPhone()) return;
  pointerFrame = requestAnimationFrame(tickSparks);
}

function placePointer(x, y) {
  pointer.style.transform = `translate(${x}px, ${y}px)`;
}

function hidePointer() {
  pointer.hidden = true;
  if (pointerFrame) {
    cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
  }
}

function insideViewport(x, y) {
  return x >= 0 && y >= 0 && x <= window.innerWidth && y <= window.innerHeight;
}

function setPointerHot(next) {
  if (next === pointerHot) return;
  pointerHot = next;
  pointer.classList.toggle("is-hot", next);
  if (!next) {
    settleSparks();
    wakeSparks();
  } else if (pointerFrame) {
    cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
  }
}

settleSparks();

window.addEventListener("pointermove", (event) => {
  if (isPhone()) {
    hidePointer();
    return;
  }
  if (!insideViewport(event.clientX, event.clientY)) {
    hidePointer();
    return;
  }
  const now = performance.now();
  const elapsed = pointerStamp ? Math.min(48, Math.max(8, now - pointerStamp)) : 16;
  const step = Math.hypot(event.clientX - pointerX, event.clientY - pointerY) * (16 / elapsed);
  if (step > pointerSpeed) pointerSpeed = step;
  pointerX = event.clientX;
  pointerY = event.clientY;
  pointerStamp = now;
  if (pointer.hidden) settleSparks();
  pointer.hidden = false;
  setPointerHot(!!(event.target && event.target.closest && event.target.closest(HOT_TARGET)));
  placePointer(pointerX, pointerY);
  wakeSparks();
});

document.documentElement.addEventListener("pointerleave", hidePointer);
document.addEventListener("mouseout", (event) => {
  if (!event.relatedTarget) hidePointer();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) hidePointer();
});

const projects = document.querySelector("#projects");
const sketch = document.querySelector("#sketch");
const projectTabs = document.querySelectorAll(".projects__tab");
const studies = document.querySelectorAll(".study");
const scroller = document.querySelector("#projects-scroll");
const jumps = document.querySelectorAll(".projects__nav button");
const defaultNav = [
  ["overview", "Overview"],
  ["challenge", "Challenge"],
  ["decision", "Decision"],
  ["design", "Design"],
  ["outcome", "Outcome"],
];
const projectNav = {
  website: [
    ["overview", "Overview"],
    ["concept", "Creative concept"],
    ["design", "Design"],
    ["outcome", "Outcome"],
  ],
  experiment: [
    ["overview", "Overview"],
    ["project-1", "Project 1"],
    ["project-2", "Project 2"],
    ["outcome", "Outcome"],
  ],
};

function navLabel(english) {
  const zh = {
    Overview: "概述",
    Challenge: "挑战",
    Decision: "决策",
    Design: "设计",
    Outcome: "成果",
    "Creative concept": "创意概念",
    "Project 1": "情感物件",
    "Project 2": "小池",
  };
  return language() === "zh" ? zh[english] || english : english;
}

let currentProject = "honor";

function applyNav(project) {
  currentProject = project;
  const items = projectNav[project] || defaultNav;
  jumps.forEach((button, index) => {
    const item = items[index];
    const icon = button.querySelector("i");
    button.hidden = !item;
    if (!item) {
      button.dataset.jump = "";
      button.classList.remove("is-on");
      return;
    }
    button.dataset.jump = item[0];
    button.replaceChildren(icon, navLabel(item[1]));
    button.classList.toggle("is-on", item[0] === "overview");
  });
}
const canvas = document.querySelector("#sketch-canvas");
const ctx = canvas.getContext("2d");
let strokes = [];
let currentStroke = null;
let ink = "#FD882B";

function openProjects() {
  if (isPhone() && projects.hidden && sheetOpen()) return;
  if (isPhone()) projects.classList.remove("is-reading");
  projects.hidden = false;
  raise(projects);
  markSheet();
  pushHistory();
  requestAnimationFrame(() => {
    placePills();
    placeStudyPreview();
  });
}

function resetStudyScroll() {
  scroller.scrollTop = 0;
  projects.scrollTop = 0;
  syncViewscale();
}

function showStudy(id) {
  projectTabs.forEach((tab) => {
    const on = tab.dataset.project === id;
    tab.classList.toggle("is-on", on);
    tab.setAttribute("aria-selected", on ? "true" : "false");
  });
  studies.forEach((study) => {
    study.hidden = study.dataset.project !== id;
  });
  applyNav(id);
  syncStudyPreview(id);
  if (isPhone()) projects.classList.add("is-reading");
  resetStudyScroll();
  requestAnimationFrame(resetStudyScroll);
}

function resetStudy() {
  projectTabs.forEach((tab) => {
    const on = tab.dataset.project === "honor";
    tab.classList.toggle("is-on", on);
    tab.setAttribute("aria-selected", on ? "true" : "false");
  });
  studies.forEach((study) => {
    study.hidden = study.dataset.project !== "honor";
  });
  applyNav("honor");
  syncStudyPreview("honor");
  scroller.scrollTop = 0;
  const compare = document.querySelector(".compare");
  if (compare) {
    compare.dataset.mode = "before";
    compare.querySelectorAll("button").forEach((button) => {
      button.classList.toggle("is-on", button.dataset.mode === "before");
    });
  }
}

document.querySelector("#open-projects").addEventListener("click", openProjects);
document.querySelector("#open-projects-file").addEventListener("click", (event) => {
  event.stopPropagation();
  openProjects();
});

function setCaseExpanded(expanded) {
  const next = Boolean(expanded) && !isPhone();
  projects.classList.toggle("is-expanded", next);
  document.documentElement.classList.toggle("is-case-expanded", next);
  projects.style.removeProperty("left");
  projects.style.removeProperty("top");
  projects.style.removeProperty("width");
  projects.style.removeProperty("height");
  projects.style.removeProperty("transform");
  projects.querySelectorAll(".viewscale button").forEach((button) => {
    const on = button.dataset.scale === (next ? "expand" : "default");
    button.classList.toggle("is-on", on);
    button.setAttribute("aria-pressed", on ? "true" : "false");
  });
  placePill(projects.querySelector(".viewscale"));
  placeStudyPreview();
}

function placePill(group) {
  if (!group) return;
  const pill = group.querySelector(".switch__pill");
  const active = group.querySelector(".is-on, .lang__on");
  if (!pill || !active) return;
  const groupRect = group.getBoundingClientRect();
  const rect = active.getBoundingClientRect();
  if (rect.width < 1) return;
  const borderLeft = parseFloat(getComputedStyle(group).borderLeftWidth) || 0;
  const borderTop = parseFloat(getComputedStyle(group).borderTopWidth) || 0;
  const first = !pill.dataset.ready;
  if (first) pill.style.transition = "none";
  pill.style.width = `${rect.width}px`;
  pill.style.height = `${rect.height}px`;
  pill.style.transform = `translate(${rect.left - groupRect.left - borderLeft}px, ${rect.top - groupRect.top - borderTop}px)`;
  if (first) {
    pill.dataset.ready = "1";
    requestAnimationFrame(() => {
      pill.style.transition = "";
    });
  }
}

function placePills() {
  document.querySelectorAll(".viewscale, .mode, .compare__switch").forEach(placePill);
}

const studyPreview = document.querySelector(".study-preview");
const studyPreviewImg = studyPreview ? studyPreview.querySelector("img") : null;
const previewShots = {
  honor: "/projects/preview/honor-app.jpg",
  sola: "/projects/preview/sola.jpg",
  banking: "/projects/preview/banking.jpg",
  website: "/projects/preview/honor-90.jpg",
  experiment: "/projects/preview/experiment.jpg",
};
let previewTab = null;

function placeStudyPreview() {
  if (!studyPreview || isPhone() || projects.hidden || !previewTab) return;
  const stage = projects.querySelector(".projects__stage");
  if (!stage) return;
  const tabRect = previewTab.getBoundingClientRect();
  const stageRect = stage.getBoundingClientRect();
  if (tabRect.width < 1) return;
  studyPreview.style.left = `${tabRect.left - stageRect.left}px`;
}

function syncStudyPreview(id, tab) {
  if (!studyPreviewImg) return;
  previewTab = tab || document.querySelector(`.projects__tab[data-project="${id}"]`);
  if (previewShots[id]) studyPreviewImg.src = previewShots[id];
  placeStudyPreview();
}

function hideStudyPreview() {
  previewTab = null;
  if (studyPreview) studyPreview.classList.remove("is-open");
}

function syncViewscale() {
  const scale = projects.querySelector(".viewscale");
  if (!scale) return;
  scale.classList.toggle("is-away", scroller.scrollTop > 300);
}

projects.querySelectorAll(".viewscale button").forEach((button) => {
  button.addEventListener("click", () => setCaseExpanded(button.dataset.scale === "expand"));
});

placePills();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(placePills);

document.querySelector(".projects__close").addEventListener("click", () => {
  if (stepBack("projects")) return;
  projects.hidden = true;
  projects.classList.remove("is-reading");
  hideStudyPreview();
  setCaseExpanded(false);
  markSheet();
});

document.querySelectorAll("[data-study]").forEach((button) => {
  button.addEventListener("click", () => showStudy(button.dataset.study));
});

document.querySelector(".study-back").addEventListener("click", () => {
  resetStudyScroll();
  projects.classList.remove("is-reading");
});

projects.addEventListener("pointerdown", () => {
  if (!projects.hidden) raise(projects);
});

projectTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const id = tab.dataset.project;
    projectTabs.forEach((item) => {
      const on = item === tab;
      item.classList.toggle("is-on", on);
      item.setAttribute("aria-selected", on ? "true" : "false");
    });
    studies.forEach((study) => {
      study.hidden = study.dataset.project !== id;
    });
    scroller.scrollTop = 0;
    applyNav(id);
  });
  tab.addEventListener("pointerenter", () => {
    if (isPhone() || !studyPreview) return;
    syncStudyPreview(tab.dataset.project, tab);
    studyPreview.classList.add("is-open");
  });
  tab.addEventListener("pointerleave", hideStudyPreview);
});

let jumpLock = false;

jumps.forEach((button) => {
  button.addEventListener("click", () => {
    const id = button.dataset.jump;
    jumps.forEach((item) => item.classList.toggle("is-on", item === button));
    const study = scroller.querySelector(".study:not([hidden])");
    const target = study?.querySelector(`[data-section="${id}"]`);
    if (!target) return;
    const top = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
    jumpLock = true;
    scroller.scrollTo({ top, behavior: "smooth" });
  });
});

function spyNav() {
  if (jumpLock) return;
  const study = scroller.querySelector(".study:not([hidden])");
  if (!study) return;
  const edge = scroller.getBoundingClientRect().top + 24;
  let current = "overview";
  study.querySelectorAll("[data-section]").forEach((section) => {
    if (section.getBoundingClientRect().top <= edge) current = section.dataset.section;
  });
  jumps.forEach((item) => item.classList.toggle("is-on", item.dataset.jump === current));
}

document.querySelectorAll(".study-video").forEach((video) => {
  video.controls = false;
  video.addEventListener("error", () => {
    if (video.dataset.missing === "true") return;
    video.dataset.missing = "true";
    video.removeAttribute("src");
    video.load();
  });
});

scroller.addEventListener("scroll", () => {
  spyNav();
  syncViewscale();
}, { passive: true });
scroller.addEventListener("scrollend", () => {
  jumpLock = false;
});
scroller.addEventListener("wheel", () => {
  jumpLock = false;
}, { passive: true });
scroller.addEventListener("pointerdown", (event) => {
  if (event.target.closest(".projects__nav")) return;
  jumpLock = false;
});

document.querySelectorAll(".compare__switch button").forEach((button) => {
  button.addEventListener("click", () => {
    const panel = button.closest(".compare");
    panel.dataset.mode = button.dataset.mode;
    panel.querySelectorAll("button").forEach((item) => {
      item.classList.toggle("is-on", item === button);
    });
    placePill(panel.querySelector(".compare__switch"));
  });
});

function paintSketch() {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const width = Math.max(1, Math.round(rect.width * dpr));
  const height = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, rect.width, rect.height);
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  strokes.forEach((stroke) => {
    if (!stroke.points.length) return;
    ctx.strokeStyle = stroke.color === "#2A2719" && document.documentElement.dataset.theme === "dark" ? "#FDFEF9" : stroke.color;
    ctx.beginPath();
    ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
    if (stroke.points.length === 1) {
      ctx.lineTo(stroke.points[0].x + 0.01, stroke.points[0].y);
    } else {
      stroke.points.forEach((point) => ctx.lineTo(point.x, point.y));
    }
    ctx.stroke();
  });
}

function openSketch() {
  if (isPhone() && sketch.hidden && sheetOpen()) return;
  sketch.hidden = false;
  raise(sketch);
  markSheet();
  pushHistory();
  requestAnimationFrame(() => requestAnimationFrame(paintSketch));
}

const noteThumb = document.querySelector("#note-thumb");
noteThumb.addEventListener("click", openSketch);
noteThumb.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  event.preventDefault();
  openSketch();
});

document.querySelector(".sketch__close").addEventListener("click", () => {
  if (stepBack("sketch")) return;
  sketch.hidden = true;
  markSheet();
});

sketch.addEventListener("pointerdown", (event) => {
  if (event.target.closest("button")) return;
  if (!sketch.hidden) raise(sketch);
});

function sketchPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

canvas.addEventListener("pointerdown", (event) => {
  if (event.button !== 0) return;
  canvas.setPointerCapture(event.pointerId);
  currentStroke = { color: ink, points: [sketchPoint(event)] };
  strokes.push(currentStroke);
  paintSketch();
});

canvas.addEventListener("pointermove", (event) => {
  if (!currentStroke || !canvas.hasPointerCapture(event.pointerId)) return;
  currentStroke.points.push(sketchPoint(event));
  paintSketch();
});

function endStroke(event) {
  if (!currentStroke) return;
  if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  currentStroke = null;
}

canvas.addEventListener("pointerup", endStroke);
canvas.addEventListener("pointercancel", endStroke);

document.querySelectorAll(".swatch").forEach((swatch) => {
  swatch.addEventListener("click", () => {
    ink = swatch.dataset.color;
    document.querySelectorAll(".swatch").forEach((item) => {
      item.classList.toggle("is-on", item === swatch);
    });
  });
});

function clearSketch() {
  strokes = [];
  currentStroke = null;
  ink = "#FD882B";
  document.querySelectorAll(".swatch").forEach((item) => {
    item.classList.toggle("is-on", item.dataset.color === ink);
  });
  paintSketch();
}

document.querySelector(".sketch__clear").addEventListener("click", clearSketch);

window.addEventListener("resize", () => {
  if (!sketch.hidden) paintSketch();
});

document.querySelector("#restart").addEventListener("click", () => {
  projects.hidden = true;
  hideStudyPreview();
  sketch.hidden = true;
  resetStudy();
  clearSketch();
});

const albums = {
  korea: { name: "Korea", count: 9 },
  shaoxing: { name: "Shaoxing", count: 7 },
  vancouver: { name: "Vancouver", count: 5 },
  japan: { name: "Japan", count: 8 },
};
let albumId = "korea";

function tripLabel(name) {
  if (name === "Vancouver") return language() === "zh" ? "温哥华" : name;
  return phrase(name);
}
let photoIndex = 0;
let sliding = false;
const lightboxTrack = document.querySelector(".lightbox__track");

function albumPhoto(offset) {
  const album = albums[albumId];
  const index = (photoIndex + offset + album.count) % album.count;
  return `/trips/${albumId}/${index + 1}.png`;
}

function paintLightbox() {
  const name = albums[albumId].name;
  sliding = false;
  lightboxTrack.classList.remove("is-next", "is-prev");
  lightboxTrack.style.transition = "none";
  lightboxTrack.style.transform = "translateX(0)";
  lightboxTrack.replaceChildren();
  [-2, -1, 0, 1, 2].forEach((offset) => {
    const img = document.createElement("img");
    img.className = "lightbox__photo";
    if (offset === 0) img.classList.add("is-focus");
    if (offset === -1) img.classList.add("is-prev");
    if (offset === 1) img.classList.add("is-next");
    img.src = albumPhoto(offset);
    img.alt = offset === 0 ? `${name} photo ${photoIndex + 1}` : "";
    lightboxTrack.append(img);
  });
  document.querySelectorAll(".finder__crumb-name").forEach((node) => {
    node.textContent = tripLabel(name);
  });
}

function fitWindow(width, height, x, y) {
  const minX = GRAB - width;
  const maxX = window.innerWidth - GRAB;
  const minY = TOP_BAR;
  const maxY = Math.max(minY, window.innerHeight - DOCK_GAP - DOCK_HEIGHT - GRAB);
  return {
    x: Math.min(Math.max(minX, x), maxX),
    y: Math.min(Math.max(minY, y), maxY),
  };
}

function resizeFolder(win, width, height) {
  const rect = win.getBoundingClientRect();
  const pos = fitWindow(width, height, rect.left + rect.width / 2 - width / 2, rect.top + rect.height / 2 - height / 2);
  win.classList.add("is-sizing");
  win.style.width = `${width}px`;
  win.style.height = `${height}px`;
  win.style.left = `${pos.x}px`;
  win.style.top = `${pos.y}px`;
  const stop = (event) => {
    if (event.target !== win || event.propertyName !== "width") return;
    win.classList.remove("is-sizing");
    win.removeEventListener("transitionend", stop);
  };
  win.addEventListener("transitionend", stop);
  window.setTimeout(() => win.classList.remove("is-sizing"), 520);
}

function shrinkFolder(win) {
  if (!win.classList.contains("is-lightbox")) return;
  win.classList.remove("is-lightbox");
  if (isPhone()) {
    win.style.removeProperty("width");
    win.style.removeProperty("height");
    win.style.removeProperty("left");
    win.style.removeProperty("top");
    return;
  }
  resizeFolder(win, 720, 480);
}

function openAlbum(id) {
  const win = panes.memory.closest(".finder");
  if (!win || win.hidden) return;
  albumId = id;
  photoIndex = 0;
  paintLightbox();
  if (!isPhone()) {
    const width = Math.min(948, window.innerWidth - 48);
    const height = Math.min(720, window.innerHeight - 96);
    resizeFolder(win, width, height);
  }
  win.classList.add("is-lightbox");
  raise(win);
}

document.querySelectorAll(".trip").forEach((button) => {
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    openAlbum(button.dataset.trip);
  });
});

document.querySelectorAll(".finder__crumb-back").forEach((button) => {
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    shrinkFolder(button.closest(".finder"));
  });
});

document.querySelector(".lightbox__back").addEventListener("click", (event) => {
  event.stopPropagation();
  shrinkFolder(panes.memory.closest(".finder"));
});

function stepAlbum(direction) {
  if (isPhone()) {
    const count = albums[albumId].count;
    photoIndex = (photoIndex + direction + count) % count;
    paintLightbox();
    return;
  }
  if (sliding) return;
  const focus = lightboxTrack.querySelector(".lightbox__photo.is-focus");
  if (!focus) return;
  const slot = focus.getBoundingClientRect().width + 12;
  if (!slot) return;
  sliding = true;
  lightboxTrack.classList.add(direction > 0 ? "is-next" : "is-prev");
  lightboxTrack.style.transition = "transform 0.45s ease";
  lightboxTrack.style.transform = `translateX(${-direction * slot}px)`;
  const finish = () => {
    if (!sliding) return;
    sliding = false;
    lightboxTrack.removeEventListener("transitionend", onEnd);
    const count = albums[albumId].count;
    photoIndex = (photoIndex + direction + count) % count;
    paintLightbox();
  };
  const onEnd = (event) => {
    if (event.target !== lightboxTrack || event.propertyName !== "transform") return;
    finish();
  };
  lightboxTrack.addEventListener("transitionend", onEnd);
  window.setTimeout(() => {
    if (sliding) finish();
  }, 520);
}

document.querySelector(".lightbox__arrow--prev").addEventListener("click", (event) => {
  event.stopPropagation();
  stepAlbum(-1);
});
document.querySelector(".lightbox__arrow--next").addEventListener("click", (event) => {
  event.stopPropagation();
  stepAlbum(1);
});

const weatherIcon = document.querySelector("#weather-icon");
const weatherLabel = document.querySelector("#weather-label");
const weatherTemp = document.querySelector("#weather-temp");
let weatherEnglish = "Sunny";

function paintWeatherLabel() {
  weatherLabel.textContent = phrase(weatherEnglish);
}

function weatherFor(code, isDay) {
  const night = !isDay;
  const map = {
    0: night ? ["clear-night", "Clear night"] : ["sunny", "Sunny"],
    1: night ? ["partly-night", "Partly cloudy"] : ["clear-times", "Clear at times"],
    2: night ? ["partly-night", "Partly cloudy"] : ["partly", "Partly cloudy"],
    3: night ? ["cloudy-night", "Cloudy"] : ["cloudy", "Cloudy"],
    45: ["fog", "Fog"],
    48: ["fog", "Fog"],
    51: night ? ["drizzle-night", "Drizzle"] : ["drizzle", "Drizzle"],
    53: night ? ["drizzle-night", "Drizzle"] : ["drizzle", "Drizzle"],
    55: night ? ["drizzle-night", "Drizzle"] : ["drizzle", "Drizzle"],
    56: ["rain", "Sleet"],
    57: ["rain", "Sleet"],
    61: night ? ["rain-night", "Rain"] : ["rain", "Rain"],
    63: night ? ["rain-night", "Rain"] : ["rain", "Rain"],
    65: night ? ["rain-night", "Heavy rain"] : ["rain", "Heavy rain"],
    66: ["rain", "Sleet"],
    67: ["rain", "Sleet"],
    71: ["snow", "Snow"],
    73: ["snow", "Snow"],
    75: ["snow", "Blizzard"],
    77: ["snow", "Snow"],
    80: night ? ["showers-night", "Scattered showers"] : ["showers", "Scattered showers"],
    81: night ? ["showers-night", "Scattered showers"] : ["showers", "Scattered showers"],
    82: night ? ["rain-night", "Heavy rain"] : ["rain", "Heavy rain"],
    85: ["snow", "Snow"],
    86: ["snow", "Blowing snow"],
    95: night ? ["showers-night", "Scattered thunderstorm"] : ["showers", "Scattered thunderstorm"],
    96: ["showers", "Hail"],
    99: night ? ["showers-night", "Severe thunderstorm"] : ["showers", "Severe thunderstorm"],
  };
  return map[code] || (night ? ["cloudy-night", "Cloudy"] : ["cloudy", "Cloudy"]);
}

const GATE_LINES = [
  ["H", ["e"], "llo there!"],
  ["Welc", ["o"], "me to my sp", ["a"], "ce."],
];

function gateLength(line) {
  return line.reduce((sum, part) => sum + (Array.isArray(part) ? part[0].length : part.length), 0);
}

function gateHtml(line, count) {
  let left = count;
  let html = "";
  for (const part of line) {
    if (left <= 0) break;
    const italic = Array.isArray(part);
    const text = italic ? part[0] : part;
    const slice = text.slice(0, left);
    left -= slice.length;
    html += italic ? `<i>${slice}</i>` : slice;
  }
  return html;
}
const gate = document.querySelector("#gate");
const gateLines = [...gate.querySelectorAll(".gate__line")];
const gateEnter = document.querySelector("#gate-enter");
const gateProgress = document.querySelector("#gate-progress");
const gateReadyLabel = gateEnter.querySelector(".gate__ready");
const mobileQuery = window.matchMedia("(max-width: 768px)");
let gateTimer = 0;
let gateFrame = 0;
let gateReveal = 0;
let gateShown = 0;
let gateHold = 0;
let gateReady = false;
let typedDone = false;
let gateMode = mobileQuery.matches ? "mobile" : "desktop";

function siteReady() {
  return document.readyState === "complete" && document.documentElement.dataset.dither === "ready";
}

function gateLoadTarget() {
  let value = 8;
  if (document.readyState !== "loading") value = 28;
  if (document.readyState === "complete") value = 46;
  if (photo.complete && photo.naturalWidth) value = Math.max(value, 62);
  if (document.documentElement.dataset.dither === "ready") value = Math.max(value, 78);
  if (document.fonts.status === "loaded") value = Math.max(value, 88);
  if (typedDone) value = Math.max(value, 94);
  if (siteReady()) value = 100;
  return value;
}

function paintGateProgress() {
  if (gateReady) return;
  const target = gateLoadTarget();
  const gap = target - gateShown;
  if (gap > 0) gateShown = Math.min(target, gateShown + Math.max(0.45, gap * 0.08));
  const shown = Math.min(100, Math.round(gateShown));
  gateEnter.style.setProperty("--gate-progress", gateShown.toFixed(2));
  gateProgress.textContent = `${shown}%`;
  if (gateShown < 99.6 || !siteReady() || !typedDone) {
    gateHold = 0;
    gateFrame = requestAnimationFrame(paintGateProgress);
    return;
  }
  gateShown = 100;
  gateEnter.style.setProperty("--gate-progress", "100");
  gateProgress.textContent = "100%";
  gateHold += 1;
  if (gateHold < 14) {
    gateFrame = requestAnimationFrame(paintGateProgress);
    return;
  }
  gateEnter.classList.add("is-black");
  window.clearTimeout(gateReveal);
  gateReveal = window.setTimeout(() => {
    gateEnter.classList.add("is-ready");
    gateReadyLabel.setAttribute("aria-hidden", "false");
    gateProgress.setAttribute("aria-hidden", "true");
    gateEnter.setAttribute("aria-busy", "false");
    gateReady = true;
    gateEnter.disabled = false;
  }, 140);
}

function refreshGateReady() {}

function typeGate() {
  window.clearTimeout(gateTimer);
  window.clearTimeout(gateReveal);
  window.cancelAnimationFrame(gateFrame);
  typedDone = false;
  gateReady = false;
  gateShown = 0;
  gateHold = 0;
  gateEnter.disabled = true;
  gateEnter.classList.remove("is-black", "is-ready");
  gateEnter.setAttribute("aria-busy", "true");
  gateReadyLabel.setAttribute("aria-hidden", "true");
  gateProgress.removeAttribute("aria-hidden");
  gateEnter.style.setProperty("--gate-progress", "0");
  gateProgress.textContent = "0%";
  gateFrame = requestAnimationFrame(paintGateProgress);
  gateLines.forEach((line) => {
    line.querySelector(".gate__chars").textContent = "";
    line.classList.remove("is-typing");
  });
  let line = 0;
  let count = 0;
  const tick = () => {
    if (line >= GATE_LINES.length) {
      typedDone = true;
      gateLines.forEach((item) => item.classList.remove("is-typing"));
      gateLines.at(-1).classList.add("is-typing");
      refreshGateReady();
      return;
    }
    gateLines.forEach((item, index) => item.classList.toggle("is-typing", index === line));
    count += 1;
    gateLines[line].querySelector(".gate__chars").innerHTML = gateHtml(GATE_LINES[line], count);
    if (count >= gateLength(GATE_LINES[line])) {
      line += 1;
      count = 0;
      gateTimer = window.setTimeout(tick, 280);
      return;
    }
    gateTimer = window.setTimeout(tick, 46);
  };
  tick();
}

const shareCard = document.querySelector("#sharecard");
const SHARE_URL = "https://yifanwangdesign.com/#sharing";
const PROFILE_PLAIN = [
  "Yifan Wang",
  "Product & Interaction Designer",
  "",
  "Focus areas",
  "Digital products · Interactive experience · AI",
  "",
  "Summary",
  "I’m an interaction designer who cares deeply about making digital experiences clear, useful, and delightful. I enjoy solving problems through research and by bringing together product thinking, visual systems, and emerging technologies.",
  "",
  "Key words",
  "Product Design · UX Research · AI Prototyping · Interaction · Visual Exploration · Design Systems",
  "",
  "Contact",
  "Email: iamyifanwang@hotmail.com",
  "LinkedIn: www.linkedin.com/in/iamyifanwang",
].join("\n");
const PROFILE_HTML = [
  "<p><b>Yifan Wang</b><br>Product &amp; Interaction Designer</p>",
  "<p><b>Focus areas</b><br>Digital products · Interactive experience · AI</p>",
  "<p><b>Summary</b><br>I’m an interaction designer who cares deeply about making digital experiences clear, useful, and delightful. I enjoy solving problems through research and by bringing together product thinking, visual systems, and emerging technologies.</p>",
  "<p><b>Key words</b><br>Product Design · UX Research · AI Prototyping · Interaction · Visual Exploration · Design Systems</p>",
  "<p><b>Contact</b><br>Email: iamyifanwang@hotmail.com<br>LinkedIn: www.linkedin.com/in/iamyifanwang</p>",
].join("");

function setShareHash(open) {
  if (isPhone()) return;
  if ((location.hash === "#sharing") === open) return;
  history.replaceState(null, "", open ? "#sharing" : `${location.pathname}${location.search}`);
}

function openShare() {
  shareCard.hidden = false;
  raise(shareCard);
  markSheet();
  setShareHash(true);
}

function closeShare() {
  shareCard.hidden = true;
  setShareHash(false);
  markSheet();
}

function flashLabel(button, success, restore, duration = 5000) {
  const label = button.querySelector("span:last-child");
  label.textContent = language() === "zh" ? "复制成功" : success;
  window.clearTimeout(button.flashTimer);
  button.flashTimer = window.setTimeout(() => {
    label.textContent = language() === "zh" ? "复制链接" : restore;
  }, duration);
}

function downloadCard() {
  const zh = language() === "zh";
  const link = document.createElement("a");
  link.href = zh ? "/share/yifan-wang-zh.jpg" : "/share/yifan-wang.jpg";
  link.download = zh ? "Yifan-Wang-CN.jpg" : "Yifan-Wang.jpg";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

async function copyProfile() {
  try {
    await navigator.clipboard.write([
      new ClipboardItem({
        "text/html": new Blob([PROFILE_HTML], { type: "text/html" }),
        "text/plain": new Blob([PROFILE_PLAIN], { type: "text/plain" }),
      }),
    ]);
  } catch {
    await navigator.clipboard.writeText(PROFILE_PLAIN);
  }
}

document.querySelector("#share-open").addEventListener("click", openShare);
shareCard.querySelector(".share__close").addEventListener("click", (event) => {
  event.stopPropagation();
  if (stepBack("share")) return;
  closeShare();
});
shareCard.addEventListener("pointerdown", () => {
  if (!shareCard.hidden) raise(shareCard);
});
document.querySelector("#share-copy-link").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  try {
    await navigator.clipboard.writeText(SHARE_URL);
    flashLabel(button, "Copied", "Copy Link");
  } catch {
    /* clipboard can be blocked until the page is focused */
  }
});
let copyTextTimer = 0;
document.querySelector("#share-copy-text").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  const label = button.querySelector("span:last-child");
  try {
    await copyProfile();
    button.classList.add("is-done");
    label.textContent = language() === "zh" ? "复制成功" : "copied";
    window.clearTimeout(copyTextTimer);
    copyTextTimer = window.setTimeout(() => {
      button.classList.remove("is-done");
      label.textContent = language() === "zh" ? "复制文字" : "copy text";
    }, 5000);
  } catch {
    /* clipboard can be blocked until the page is focused */
  }
});
document.querySelectorAll(".share__save").forEach((button) => {
  button.addEventListener("click", () => downloadCard());
});
document.querySelector("#share-email").addEventListener("click", () => {
  copyProfile().catch(() => {});
  window.location.href = `mailto:?subject=${encodeURIComponent("Yifan Wang")}&body=${encodeURIComponent(PROFILE_PLAIN)}`;
});
window.addEventListener("hashchange", () => {
  if (isPhone()) return;
  if (location.hash === "#sharing") openShare();
  else closeShare();
});

function openGate() {
  if (location.hash === "#sharing") {
    document.documentElement.classList.add("is-in");
    document.documentElement.classList.remove("is-gated");
    gate.hidden = true;
    openShare();
    return;
  }
  document.documentElement.classList.add("is-gated");
  document.documentElement.classList.remove("is-in");
  gate.hidden = false;
  gate.classList.remove("is-leaving");
  typeGate();
}

function closeGate() {
  if (!gateReady) return;
  document.documentElement.classList.add("is-in");
  requestAnimationFrame(() => {
    document.documentElement.classList.remove("is-gated");
  });
  gate.classList.add("is-leaving");
  const hide = (event) => {
    if (event.propertyName !== "opacity" || event.target !== gate) return;
    gate.hidden = true;
    gate.removeEventListener("transitionend", hide);
  };
  gate.addEventListener("transitionend", hide);
}

gateEnter.addEventListener("click", closeGate);
window.addEventListener("load", refreshGateReady);
document.fonts.ready.then(refreshGateReady);
new MutationObserver(refreshGateReady).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ["data-dither"],
});

mobileQuery.addEventListener("change", (event) => {
  const next = event.matches ? "mobile" : "desktop";
  if (next === "mobile" && gateMode !== "mobile") openGate();
  gateMode = next;
  syncPhone();
});

const phoneWidgets = document.querySelector("#phone-widgets");
const phoneHome = document.querySelector("#phone-home");
const phoneTools = document.querySelector("#phone-tools");
const phoneTrack = document.querySelector("#pager-track");
const aboutCard = document.querySelector("#about");

let syncingAbout = false;

function syncAboutHeight() {
  if (syncingAbout || !aboutCard) return;
  const body = aboutCard.querySelector(".about__body");
  if (!body) return;
  syncingAbout = true;
  const origin = language();
  body.style.minHeight = "0px";
  const first = body.offsetHeight;
  setLanguage(origin === "zh" ? "en" : "zh");
  const second = body.offsetHeight;
  setLanguage(origin);
  body.style.minHeight = `${Math.max(first, second)}px`;
  syncingAbout = false;
}

syncAboutHeight();
document.fonts.ready.then(syncAboutHeight);
window.addEventListener("resize", syncAboutHeight);
onLanguage(syncAboutHeight);
onLanguage(() => requestAnimationFrame(placePills));

const headline = document.querySelector(".headline");
const parked = new Map();
let phonePage = 0;

function isPhone() {
  return mobileQuery.matches;
}

function markSheet() {
  document.documentElement.classList.toggle("is-sheet", isPhone() && sheetOpen());
}

function sheetOpen() {
  return Boolean(document.querySelector(".projects:not([hidden]), .sketch:not([hidden]), .finder:not([hidden]), .share:not([hidden])"));
}

let historySeeded = false;
let applyingHistory = false;

function captureView() {
  if (!shareCard.hidden) return "share";
  if (!projects.hidden) return "projects";
  if (!sketch.hidden) return "sketch";
  const open = windows.find((win) => !win.hidden);
  return open ? open.dataset.folder : null;
}

function pushHistory() {
  if (!historySeeded || !isPhone() || applyingHistory) return;
  const state = {
    page: phonePage,
    view: captureView(),
    depth: (history.state?.depth || 0) + 1,
  };
  const prev = history.state;
  if (prev && prev.page === state.page && prev.view === state.view) return;
  history.pushState(state, "");
}

function stepBack(view) {
  if (!isPhone() || !history.state || history.state.depth < 1 || history.state.view !== view) return false;
  history.back();
  return true;
}

function applyHistory(state) {
  const next = state || { page: 0, view: null, depth: 0 };
  applyingHistory = true;
  if (typeof next.page === "number" && next.page !== phonePage) setPhonePage(next.page, true);
  const view = next.view || null;
  if (view !== "share") shareCard.hidden = true;
  if (view !== "projects") {
    projects.hidden = true;
    hideStudyPreview();
    projects.classList.remove("is-reading");
    setCaseExpanded(false);
  }
  if (view !== "sketch") sketch.hidden = true;
  windows.forEach((win) => {
    if (view && win.dataset.folder === view) return;
    win.hidden = true;
    win.classList.remove("is-lightbox", "is-sizing");
  });
  if (view === "share") openShare();
  else if (view === "projects") openProjects();
  else if (view === "sketch") openSketch();
  else if (view && FOLDERS[view]) openFromDesktop(view);
  markSheet();
  applyingHistory = false;
}

function park(node, parent) {
  if (!parked.has(node)) parked.set(node, { parent: node.parentElement, next: node.nextSibling });
  parent.append(node);
}

function unpark(node) {
  const spot = parked.get(node);
  if (!spot) return;
  spot.parent.insertBefore(node, spot.next);
}

let heldScroll = [];
let swipeToken = 0;

function syncAppWidth() {
  document.documentElement.style.setProperty("--app-width", `${document.documentElement.clientWidth}px`);
}

function rememberScroll() {
  heldScroll = [...document.querySelectorAll(".pager__view")].map((view) => ({
    view,
    top: view.scrollTop,
  }));
}

function restoreScroll() {
  heldScroll.forEach(({ view, top }) => {
    if (view.scrollTop !== top) view.scrollTop = top;
  });
}

function setPhonePage(index, animate, record) {
  const next = Math.max(0, Math.min(2, index));
  const changed = next !== phonePage;
  if (next === 0 && next < phonePage) {
    phoneWidgets.scrollTop = 0;
    heldScroll = heldScroll.map((item) => (item.view === phoneWidgets ? { view: item.view, top: 0 } : item));
  }
  phonePage = next;
  if (next !== 2) document.querySelector("#combo")?.classList.remove("is-open");
  const width = pager.clientWidth || window.innerWidth;
  document.querySelectorAll(".pager__view").forEach((view) => {
    view.style.width = `${width}px`;
  });
  phoneTrack.style.width = `${width * 3}px`;
  phoneTrack.style.transition = animate ? "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)" : "none";
  phoneTrack.style.transform = `translate3d(${-phonePage * width}px, 0, 0)`;
  document.querySelectorAll(".pager-dots button").forEach((dot, dotIndex) => {
    dot.classList.toggle("is-on", dotIndex === phonePage);
    dot.setAttribute("aria-current", dotIndex === phonePage ? "true" : "false");
  });
  if (record && changed) pushHistory();
  if (!animate) {
    document.documentElement.classList.remove("is-swiping");
    return;
  }
  const token = ++swipeToken;
  document.documentElement.classList.add("is-swiping");
  let released = false;
  const release = (event) => {
    if (event && event.propertyName !== "transform") return;
    phoneTrack.removeEventListener("transitionend", release);
    if (released || token !== swipeToken) return;
    released = true;
    restoreScroll();
    document.documentElement.classList.remove("is-swiping");
  };
  phoneTrack.addEventListener("transitionend", release);
  window.setTimeout(release, 520);
}

function syncPhone() {
  document.documentElement.classList.toggle("is-phone", isPhone());
  if (isPhone()) {
    park(rightWidget, phoneWidgets);
    park(aboutCard, phoneWidgets);
    park(headline, phoneHome);
    rightWidget.classList.remove("is-closed");
    if (currentId !== "chill") loadSong("chill", false);
    windows.forEach((win) => {
      win.classList.remove("is-sizing");
      win.style.removeProperty("width");
      win.style.removeProperty("height");
      win.style.removeProperty("left");
      win.style.removeProperty("top");
    });
    setPhonePage(phonePage, false);
    markSheet();
    return;
  }
  unpark(rightWidget);
  unpark(aboutCard);
  unpark(headline);
  phoneTrack.style.removeProperty("width");
  phoneTrack.style.removeProperty("transform");
  document.querySelectorAll(".pager__view").forEach((view) => view.style.removeProperty("width"));
  document.documentElement.classList.remove("is-sheet");
}

document.querySelectorAll(".pager-dots button").forEach((dot) => {
  dot.addEventListener("click", () => setPhonePage(Number(dot.dataset.page), true, true));
});

document.querySelectorAll("[data-sheet]").forEach((button) => {
  button.addEventListener("click", () => {
    if (button.dataset.sheet === "projects") openProjects();
    if (button.dataset.sheet === "memory") openFromDesktop("memory");
  });
});

const pager = document.querySelector(".pager");
let swipe = null;
pager.addEventListener("pointerdown", (event) => {
  if (!isPhone() || sheetOpen()) return;
  if (event.target.closest("button, a, input, textarea")) return;
  rememberScroll();
  swipeToken += 1;
  swipe = { id: event.pointerId, x: event.clientX, y: event.clientY, axis: "" };
});
pager.addEventListener("pointermove", (event) => {
  if (!swipe || swipe.id !== event.pointerId) return;
  const dx = event.clientX - swipe.x;
  const dy = event.clientY - swipe.y;
  if (!swipe.axis) {
    if (Math.hypot(dx, dy) < 8) return;
    swipe.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    if (swipe.axis === "x") {
      document.documentElement.classList.add("is-swiping");
      restoreScroll();
      try {
        pager.setPointerCapture(event.pointerId);
      } catch (error) {}
    }
  }
  if (swipe.axis !== "x") return;
  event.preventDefault();
  restoreScroll();
  const width = pager.clientWidth || window.innerWidth;
  let shift = -phonePage * width + dx;
  if ((phonePage === 0 && dx > 0) || (phonePage === 2 && dx < 0)) {
    shift = -phonePage * width + dx * 0.35;
  }
  phoneTrack.style.transition = "none";
  phoneTrack.style.transform = `translate3d(${shift}px, 0, 0)`;
});
function endSwipe(event) {
  if (!swipe || swipe.id !== event.pointerId) return;
  const dx = event.clientX - swipe.x;
  const width = pager.clientWidth || window.innerWidth;
  const horizontal = swipe.axis === "x";
  swipe = null;
  if (!horizontal) {
    document.documentElement.classList.remove("is-swiping");
    return;
  }
  restoreScroll();
  if (dx <= -width * 0.18) setPhonePage(phonePage + 1, true, true);
  else if (dx >= width * 0.18) setPhonePage(phonePage - 1, true, true);
  else setPhonePage(phonePage, true);
}
pager.addEventListener("pointerup", endSwipe);
pager.addEventListener("pointercancel", endSwipe);
pager.addEventListener("touchmove", (event) => {
  if (swipe && swipe.axis === "x") event.preventDefault();
}, { passive: false });

function onViewportResize() {
  syncAppWidth();
  if (isPhone() && !swipe) setPhonePage(phonePage, false);
}

syncAppWidth();
window.addEventListener("resize", onViewportResize);
window.addEventListener("orientationchange", onViewportResize);

syncPhone();

const combo = document.querySelector("#combo");
function flipTools(open) {
  if (!combo || combo.classList.contains("is-open") === open) return;
  const glyphs = [...combo.querySelectorAll(".combo__glyph")];
  const first = glyphs.map((el) => el.getBoundingClientRect());
  combo.classList.toggle("is-open", open);
  const last = glyphs.map((el) => el.getBoundingClientRect());
  glyphs.forEach((el, index) => {
    const from = first[index];
    const to = last[index];
    if (!from.width || !to.width) return;
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    el.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${from.width / to.width}, ${from.height / to.height})` },
        { transform: "none" },
      ],
      { duration: 560, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
  });
}
combo.addEventListener("click", (event) => {
  if (!isPhone() || combo.classList.contains("is-open")) return;
  event.stopPropagation();
  flipTools(true);
});
document.addEventListener("click", (event) => {
  if (!isPhone() || phonePage !== 2 || !combo.classList.contains("is-open")) return;
  if (event.target.closest(".combo__plate")) return;
  flipTools(false);
});

function paintLangLink() {
  const link = document.querySelector("#lang-link");
  if (!link) return;
  const zh = language() === "zh";
  link.textContent = zh ? "EN" : "中";
  link.classList.toggle("is-han", !zh);
  link.setAttribute("lang", zh ? "en" : "zh-CN");
  link.setAttribute("aria-label", zh ? "Switch to English" : "切换到中文");
}

document.querySelector("#lang-link").addEventListener("click", () => {
  setLanguage(language() === "zh" ? "en" : "zh");
});
paintLangLink();

const langMenu = document.querySelector(".langmenu");
const langButton = document.querySelector(".langmenu__btn");
const langPop = document.querySelector(".langmenu__pop");

function closeLangMenu() {
  if (!langPop || !langButton) return;
  langPop.hidden = true;
  langButton.setAttribute("aria-expanded", "false");
}

if (langButton && langPop) {
  langButton.addEventListener("click", () => {
    const open = langPop.hidden;
    langPop.hidden = !open;
    langButton.setAttribute("aria-expanded", open ? "true" : "false");
  });
  langPop.addEventListener("click", (event) => {
    if (event.target.closest("[data-lang]")) closeLangMenu();
  });
  document.addEventListener("click", (event) => {
    if (!langMenu.contains(event.target)) closeLangMenu();
  });
}

function applyTheme(next) {
  const theme = next === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("theme", theme);
  } catch (error) {}
  document.querySelectorAll(".mode [data-mode]").forEach((button) => {
    const on = button.dataset.mode === theme;
    button.classList.toggle("is-on", on);
    button.setAttribute("aria-pressed", on ? "true" : "false");
  });
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = theme === "dark" ? "#1A1914" : "#fdfef9";
  const hills = document.querySelector(".share__hills");
  if (hills) hills.src = theme === "dark" ? "/share/share-bg-night.jpg" : "/share/share-bg.jpg";
  const contactHills = document.querySelector(".contact__hills img");
  if (contactHills) contactHills.src = theme === "dark" ? "/assets/wallpaper-night.jpg" : "/assets/contact-hills.png";
  document.querySelectorAll(".folder > img").forEach((img) => {
    img.src = theme === "dark" ? "/assets/folder-orange.svg" : "/assets/folder.svg";
  });
  document.querySelectorAll(".close__dots, .note__dots").forEach((img) => {
    img.src = theme === "dark" ? "/assets/close-dots-dark.svg" : (img.classList.contains("note__dots") ? "/assets/note-close.svg" : "/assets/close-dots.svg");
  });
  document.querySelectorAll(".file__icon img").forEach((img) => {
    img.src = theme === "dark" ? "/assets/icon-note-file-dark.svg" : "/assets/icon-note-file.svg";
  });
  const globe = document.querySelector(".dock__globe img");
  if (globe) globe.src = theme === "dark" ? "/assets/icon-globe-dark.svg" : "/assets/icon-globe.svg";
  const nexLogo = document.querySelector(".project__nex-logo");
  if (nexLogo) nexLogo.src = theme === "dark" ? "/assets/icon-nex-dark.svg" : "/assets/icon-nex-light.svg";
  const nexExt = document.querySelector(".project__ext");
  if (nexExt) nexExt.src = theme === "dark" ? "/assets/icon-external-dark.svg" : "/assets/icon-external.svg";
  const gridA = document.querySelector(".grid--a");
  const gridB = document.querySelector(".grid--b");
  if (gridA) gridA.src = theme === "dark" ? "/assets/grid-a-dark.svg" : "/assets/grid-a.svg";
  if (gridB) gridB.src = theme === "dark" ? "/assets/grid-b-dark.svg" : "/assets/grid-b.svg";
  paintWallpaper();
  paintContact();
  paintSketch();
  const portrait = document.querySelector(".portrait img");
  if (portrait) {
    const src = theme === "dark" ? "/assets/contact-portrait-dark.png" : "/assets/contact-portrait.png";
    if (portrait.getAttribute("src") !== src) {
      portrait.addEventListener("load", () => paintPortrait(portrait, 79), { once: true });
      portrait.src = src;
    }
  }
  requestAnimationFrame(placePills);
}

document.querySelectorAll(".mode [data-mode]").forEach((button) => {
  button.addEventListener("click", () => applyTheme(button.dataset.mode));
});
applyTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");

function paceAvail() {
  const speed = 32;
  document.querySelectorAll(".avail__track").forEach((track) => {
    const sample = track.querySelector("span");
    if (!sample) return;
    const probe = sample.cloneNode(true);
    const font = getComputedStyle(sample).font;
    probe.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font:${font};`;
    document.body.appendChild(probe);
    const distance = probe.getBoundingClientRect().width;
    probe.remove();
    if (distance > 0) track.style.animationDuration = `${distance / speed}s`;
  });
}

onLanguage(() => {
  paintLangLink();
  paintTime();
  paintWeatherLabel();
  requestAnimationFrame(paceAvail);
  document.querySelectorAll(".finder").forEach((win) => {
    const id = win.dataset.folder;
    if (!id || !FOLDERS[id]) return;
    win.querySelector(".finder__title").textContent = phrase(FOLDERS[id].title);
    win.setAttribute("aria-label", phrase(FOLDERS[id].title));
  });
  document.querySelectorAll(".finder__crumb-name").forEach((node) => {
    node.textContent = tripLabel(albums[albumId].name);
  });
  applyNav(currentProject);
});

openGate();
document.fonts.ready.then(paceAvail);

if (isPhone()) {
  history.replaceState({
    page: phonePage,
    view: location.hash === "#sharing" ? "share" : null,
    depth: 0,
  }, "");
  historySeeded = true;
}

window.addEventListener("popstate", (event) => {
  if (!isPhone()) return;
  applyHistory(event.state);
});

fetch("https://api.open-meteo.com/v1/forecast?latitude=49.2827&longitude=-123.1207&current=temperature_2m,weather_code,is_day&timezone=America%2FVancouver")
  .then((response) => response.json())
  .then((data) => {
    const current = data.current;
    if (!current) return;
    const [icon, label] = weatherFor(current.weather_code, current.is_day === 1);
    weatherEnglish = label;
    weatherTemp.textContent = String(Math.round(current.temperature_2m));
    paintWeatherLabel();
    weatherIcon.src = `/weather/${icon}.svg`;
    weatherIcon.alt = "";
  })
  .catch(() => {});
