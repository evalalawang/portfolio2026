const preview = document.querySelector(".preview");
const previewImage = preview.querySelector("img");
const lightbox = document.querySelector("#lightbox");
const app = document.querySelector(".app");
const assets = document.querySelector(".assets");
const assetsClose = document.querySelector("#assets-close");
const assetsOpen = document.querySelector("#assets-open");
const assetsSearch = document.querySelector("#assets-search");
const selectionBar = document.querySelector("#selection-bar");
const selectionCount = document.querySelector(".selection__count");
const selectionLocate = document.querySelector("#selection-locate");
const selectionCancel = document.querySelector("#selection-cancel");
const categoryBtn = document.querySelector("#assets-category");
const categoryMenu = document.querySelector("#category-menu");
const filterBtn = document.querySelector("#assets-filter");
const filterMenu = document.querySelector("#filter-menu");
const filterClear = document.querySelector("#filter-clear");
const createdImages = document.querySelector("#created-images");
const uploadedImages = document.querySelector("#uploaded-images");
const createdAudio = document.querySelector("#created-audio");
const createdVideo = document.querySelector("#created-video");
const createdDoc = document.querySelector("#created-doc");
const assetsEmpty = document.querySelector("#assets-empty");

const state = {
  source: "created",
  type: "image",
  filterApplied: false,
};

function visibleThumbs() {
  return [...document.querySelectorAll(".thumb")].filter((thumb) => {
    const grid = thumb.closest(".assets__grid");
    return grid && !grid.hidden && !thumb.hidden;
  });
}

function selectedThumbs() {
  return [...document.querySelectorAll(".thumb.is-selected")];
}

const PREVIEW_WIDTH = 320;

function placePreview() {
  const panelRect = assets.getBoundingClientRect();
  const groupRect = document.querySelector(".assets__body").getBoundingClientRect();
  const left = Math.max(12, panelRect.left - 8 - PREVIEW_WIDTH);
  preview.style.left = `${left}px`;
  preview.style.top = `${groupRect.top}px`;
}

function showPreview(thumb) {
  const src = thumb.dataset.preview;
  if (!src || (lightbox && !lightbox.hidden)) return;
  preview.classList.add("is-visible");
  if (previewImage.getAttribute("src") !== src) {
    previewImage.src = src;
  }
  placePreview();
}

function hidePreview() {
  preview.classList.remove("is-visible");
}

function bindThumbPreview(thumb) {
  thumb.addEventListener("mouseenter", () => showPreview(thumb));
  thumb.addEventListener("mouseleave", hidePreview);
  thumb.addEventListener("focusin", () => showPreview(thumb));
  thumb.addEventListener("focusout", hidePreview);
}

document.querySelectorAll(".thumb").forEach(bindThumbPreview);

function updateSelectionBar() {
  const selected = selectedThumbs();
  const count = selected.length;
  const selecting = count > 0;

  assets.classList.toggle("is-selecting", selecting);
  selectionBar.hidden = !selecting;
  selectionCount.textContent = `已选择${count}个素材`;

  const locateDisabled = count > 1;
  selectionLocate.classList.toggle("is-disabled", locateDisabled);
  selectionLocate.setAttribute("aria-disabled", locateDisabled ? "true" : "false");
}

function clearSelection() {
  document.querySelectorAll(".thumb.is-selected").forEach((thumb) => {
    thumb.classList.remove("is-selected");
  });
  updateSelectionBar();
}

function firstRowCount() {
  return window.matchMedia("(max-width: 1439px)").matches ? 4 : 5;
}

function applyImageFilter() {
  const keep = firstRowCount();
  const grids = [createdImages, uploadedImages];
  grids.forEach((grid) => {
    [...grid.querySelectorAll(".thumb")].forEach((thumb, index) => {
      thumb.hidden = state.filterApplied && index >= keep;
    });
  });
}

function renderPanel() {
  const isCreated = state.source === "created";
  const isImage = state.type === "image";
  const showCreatedImages = isCreated && isImage;
  const showUploadedImages = !isCreated && isImage;
  const showAudio = isCreated && state.type === "audio";
  const showVideo = isCreated && state.type === "video";
  const showDoc = isCreated && state.type === "doc";
  const showEmpty = !isCreated && !isImage;

  createdImages.hidden = !showCreatedImages;
  uploadedImages.hidden = !showUploadedImages;
  createdAudio.hidden = !showAudio;
  createdVideo.hidden = !showVideo;
  createdDoc.hidden = !showDoc;
  assetsEmpty.hidden = !showEmpty;

  applyImageFilter();
  hidePreview();
}

function hasActiveFilters() {
  return [...filterMenu.querySelectorAll(".filter-check.is-on")].length > 0;
}

function syncFilterBtn() {
  filterBtn.classList.toggle("is-active", hasActiveFilters());
}

function closeMenus() {
  categoryMenu.hidden = true;
  filterMenu.hidden = true;
  categoryBtn.classList.remove("is-open");
  categoryBtn.setAttribute("aria-expanded", "false");
  filterBtn.setAttribute("aria-expanded", "false");
  syncFilterBtn();
}

document.querySelectorAll(".thumb__select").forEach((button) => {
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    const thumb = button.closest(".thumb");
    thumb.classList.toggle("is-selected");
    updateSelectionBar();
  });
});

document.querySelectorAll(".thumb__favorite").forEach((button) => {
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    button.closest(".thumb").classList.toggle("is-favorite");
    button.blur();
  });
});

selectionCancel.addEventListener("click", clearSelection);

document.querySelectorAll(".assets__tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".assets__tab").forEach((item) => item.classList.remove("is-active"));
    tab.classList.add("is-active");
    state.source = tab.dataset.source;
    clearSelection();
    closeMenus();
    renderPanel();
  });
});

document.querySelectorAll(".assets__type").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".assets__type").forEach((item) => item.classList.remove("is-active"));
    tab.classList.add("is-active");
    state.type = tab.dataset.type;
    clearSelection();
    closeMenus();
    renderPanel();
  });
});

categoryBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  const open = categoryMenu.hidden;
  closeMenus();
  if (open) {
    categoryMenu.hidden = false;
    categoryBtn.classList.add("is-open");
    categoryBtn.setAttribute("aria-expanded", "true");
  }
});

categoryMenu.addEventListener("click", (event) => {
  event.stopPropagation();
});

filterMenu.addEventListener("click", (event) => {
  event.stopPropagation();
});

categoryMenu.querySelectorAll(".category-menu__item").forEach((item) => {
  item.addEventListener("click", (event) => {
    event.stopPropagation();
    categoryMenu.querySelectorAll(".category-menu__item").forEach((entry) => {
      entry.classList.remove("is-active");
    });
    item.classList.add("is-active");
    closeMenus();
  });
});

filterBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  const open = filterMenu.hidden;
  closeMenus();
  if (open) {
    filterMenu.hidden = false;
    filterBtn.setAttribute("aria-expanded", "true");
  }
  syncFilterBtn();
});

filterMenu.querySelectorAll(".filter-check").forEach((item) => {
  item.addEventListener("click", (event) => {
    event.stopPropagation();
    item.classList.toggle("is-on");
    state.filterApplied = hasActiveFilters();
    syncFilterBtn();
    applyImageFilter();
  });
});

filterClear.addEventListener("click", (event) => {
  event.stopPropagation();
  filterMenu.querySelectorAll(".filter-check").forEach((item) => item.classList.remove("is-on"));
  state.filterApplied = false;
  applyImageFilter();
  syncFilterBtn();
});

assetsSearch.addEventListener("click", (event) => {
  event.stopPropagation();
  assetsSearch.classList.toggle("is-open");
});

assetsClose.addEventListener("click", () => {
  hidePreview();
  closeMenus();
  assetsSearch.classList.remove("is-open");
  app.classList.add("is-assets-closed");
  assetsOpen.hidden = false;
});

assetsOpen.addEventListener("click", () => {
  app.classList.remove("is-assets-closed");
  assetsOpen.hidden = true;
});

document.addEventListener("click", (event) => {
  const clickedCategory = categoryBtn.contains(event.target) || categoryMenu.contains(event.target);
  const clickedFilter = filterBtn.contains(event.target) || filterMenu.contains(event.target);
  if (!clickedCategory && !clickedFilter) {
    closeMenus();
  }
  if (!assets.contains(event.target)) {
    assetsSearch.classList.remove("is-open");
  }
});

const composerModes = document.querySelector(".workspace .composer__modes");
const composerMore = document.querySelector(".workspace .composer__more");
const composerModeButtons = [...composerModes.querySelectorAll(".mode")];

function modesOverflow() {
  return composerModes.scrollWidth > composerModes.clientWidth + 1;
}

function updateComposerModes() {
  composerModeButtons.forEach((mode) => {
    mode.hidden = false;
  });
  composerMore.hidden = true;

  if (!modesOverflow()) return;

  composerMore.hidden = false;
  for (let i = composerModeButtons.length - 1; i >= 0; i -= 1) {
    composerModeButtons[i].hidden = true;
    if (!modesOverflow()) break;
  }
}

const typesWrap = document.querySelector(".assets__types-wrap");
const typesRow = document.querySelector("#assets-types");
const typesPrev = document.querySelector("#types-prev");
const typesNext = document.querySelector("#types-next");
const narrowPanel = window.matchMedia("(max-width: 1439px)");

function typesCanSlide() {
  return narrowPanel.matches && typesRow.scrollWidth > typesRow.clientWidth + 1;
}

function updateTypeSlider() {
  if (!typesCanSlide()) {
    typesPrev.hidden = true;
    typesNext.hidden = true;
    typesWrap.classList.remove("is-scroll-left", "is-scroll-right");
    typesRow.scrollLeft = 0;
    return;
  }

  const atStart = typesRow.scrollLeft <= 1;
  const atEnd = typesRow.scrollLeft + typesRow.clientWidth >= typesRow.scrollWidth - 1;
  typesPrev.hidden = atStart;
  typesNext.hidden = atEnd;
  typesWrap.classList.toggle("is-scroll-left", !atStart);
  typesWrap.classList.toggle("is-scroll-right", !atEnd);
}

function slideTypes(direction) {
  const amount = Math.max(72, Math.round(typesRow.clientWidth * 0.7));
  typesRow.scrollBy({ left: direction * amount, behavior: "smooth" });
}

typesPrev.addEventListener("click", (event) => {
  event.stopPropagation();
  slideTypes(-1);
});

typesNext.addEventListener("click", (event) => {
  event.stopPropagation();
  slideTypes(1);
});

typesRow.addEventListener("scroll", updateTypeSlider);

document.querySelectorAll(".assets__type").forEach((tab) => {
  tab.addEventListener("click", () => {
    tab.scrollIntoView({ inline: "nearest", block: "nearest", behavior: "smooth" });
    updateTypeSlider();
  });
});

function updateLayout() {
  updateComposerModes();
  applyImageFilter();
  updateTypeSlider();
  if (preview.classList.contains("is-visible")) placePreview();
  if (typeof updateScrollBottom === "function") updateScrollBottom();
  if (typeof layoutLightbox === "function") layoutLightbox();
}

function scrollChatToLatest() {
  const chatScroll = document.querySelector(".chat__scroll");
  chatScroll.scrollTop = chatScroll.scrollHeight;
  if (typeof updateScrollBottom === "function") updateScrollBottom();
}

function bindChatImageScroll() {
  const images = [...document.querySelectorAll(".chat__scroll img")];
  let pending = images.filter((img) => !img.complete).length;
  if (!pending) {
    scrollChatToLatest();
    updateScrollBottom();
    return;
  }
  images.forEach((img) => {
    if (img.complete) return;
    const done = () => {
      pending -= 1;
      if (pending <= 0) {
        scrollChatToLatest();
        updateScrollBottom();
      }
    };
    img.addEventListener("load", done, { once: true });
    img.addEventListener("error", done, { once: true });
  });
}

const lightboxImage = document.querySelector("#lightbox-image");
const lightboxClose = document.querySelector("#lightbox-close");
const lightboxStage = document.querySelector(".lightbox__stage");
const lightboxInfo = document.querySelector(".lightbox__info");
const lightboxPrev = document.querySelector("#lightbox-prev");
const lightboxNext = document.querySelector("#lightbox-next");
const overlayComposer = document.querySelector(".composer--overlay");
const lightboxRefs = [...document.querySelectorAll(".lightbox__ref")];
const lightboxSources = lightboxRefs.map((ref) => ref.dataset.lightboxSrc);
let lightboxIndex = 1;

const LIGHTBOX_TOP = 78;
const LIGHTBOX_SENDER_GAP = 76;
const LIGHTBOX_MAX_W = 800;
const LIGHTBOX_MAX_H = 600;
const LIGHTBOX_RATIO = 4 / 3;
const LIGHTBOX_INFO_W = 300;
const LIGHTBOX_GAP = 40;
const LIGHTBOX_ARROW = 35;
const LIGHTBOX_INSET = 20;
const lightboxActions = document.querySelector(".lightbox__actions");

function lightboxOpen() {
  return lightbox && !lightbox.hidden;
}

function layoutLightbox() {
  if (!lightboxOpen() || !lightboxStage || !lightboxInfo || !overlayComposer) return;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const composerTop = overlayComposer.getBoundingClientRect().top || vh - 20 - 125;
  const arrowLeft = vw - LIGHTBOX_INSET - LIGHTBOX_ARROW;
  const maxH = Math.min(
    LIGHTBOX_MAX_H,
    Math.max(0, composerTop - LIGHTBOX_SENDER_GAP - LIGHTBOX_TOP)
  );
  const maxWForGaps = Math.max(0, vw - 2 * (LIGHTBOX_INFO_W + LIGHTBOX_GAP * 2 + LIGHTBOX_INSET + LIGHTBOX_ARROW));

  let imgW = Math.min(LIGHTBOX_MAX_W, maxH * LIGHTBOX_RATIO, maxWForGaps);
  let imgH = imgW / LIGHTBOX_RATIO;
  if (imgH > maxH) {
    imgH = maxH;
    imgW = imgH * LIGHTBOX_RATIO;
  }

  const imgLeft = (vw - imgW) / 2;
  const imgRight = imgLeft + imgW;
  const gap = Math.max(0, (arrowLeft - imgRight - LIGHTBOX_INFO_W) / 2);
  const infoLeft = imgRight + gap;

  const idealTop = (composerTop - imgH) / 2;
  const minTop = LIGHTBOX_TOP;
  const maxTop = Math.max(minTop, composerTop - LIGHTBOX_SENDER_GAP - imgH);
  const imgTop = Math.min(Math.max(idealTop, minTop), maxTop);

  lightboxStage.style.top = `${imgTop}px`;
  lightboxStage.style.left = `${imgLeft}px`;
  lightboxStage.style.width = `${imgW}px`;
  lightboxStage.style.height = `${imgH}px`;
  lightboxStage.style.transform = "none";

  lightboxInfo.style.display = "flex";
  const infoH = lightboxInfo.offsetHeight || 221;
  const imgCenter = imgTop + imgH / 2;
  let infoTop = imgCenter - infoH / 2;
  const minInfoTop = LIGHTBOX_TOP;
  const maxInfoTop = composerTop - 16 - infoH;
  infoTop = Math.min(Math.max(infoTop, minInfoTop), Math.max(minInfoTop, maxInfoTop));
  lightboxInfo.style.top = `${infoTop}px`;
  lightboxInfo.style.left = `${infoLeft}px`;

  const arrowTop = imgTop + imgH / 2 - LIGHTBOX_ARROW / 2;
  if (lightboxPrev) lightboxPrev.style.top = `${arrowTop}px`;
  if (lightboxNext) lightboxNext.style.top = `${arrowTop}px`;

  if (lightboxActions) {
    lightboxActions.style.transform = "translateX(-50%)";
    const actionsW = lightboxActions.scrollWidth;
    const available = Math.max(0, imgW - 24);
    const scale = actionsW > available && actionsW > 0 ? available / actionsW : 1;
    lightboxActions.style.transform = `translateX(-50%) scale(${scale})`;
  }
}

function setLightboxImage(index) {
  lightboxIndex = (index + lightboxSources.length) % lightboxSources.length;
  const src = lightboxSources[lightboxIndex];
  lightboxImage.src = src;
  lightboxRefs.forEach((ref, refIndex) => {
    ref.classList.toggle("is-active", refIndex === lightboxIndex);
  });
}

function openLightbox(src) {
  hidePreview();
  closeMenus();
  const match = lightboxSources.indexOf(src);
  setLightboxImage(match >= 0 ? match : 1);
  lightbox.hidden = false;
  layoutLightbox();
}

function closeLightbox() {
  lightbox.hidden = true;
}

document.querySelectorAll("[data-open-overlay]").forEach((target) => {
  target.addEventListener("click", (event) => {
    if (event.target.closest(".thumb__select, .thumb__favorite, .gen__tool, .gen__edit")) return;
    const image = target.querySelector("img");
    openLightbox(image ? image.getAttribute("src") : "./assets/gen-result.jpg");
  });
});

lightboxClose.addEventListener("click", closeLightbox);

lightboxRefs.forEach((ref, index) => {
  ref.addEventListener("click", () => setLightboxImage(index));
});

document.addEventListener("keydown", (event) => {
  if (!lightboxOpen()) return;
  if (event.key === "Escape") closeLightbox();
});

const chatScroll = document.querySelector(".chat__scroll");
const composer = document.querySelector("#composer");
const composerPlaceholder = document.querySelector("#composer-placeholder");
const composerFilled = document.querySelector("#composer-filled");
const composerGuide = document.querySelector("#composer-guide");
const composerSend = composer.querySelector(".composer__send");
const scrollBottom = document.querySelector("#scroll-bottom");
const scenarioNext = document.querySelector("#scenario-next");
const videoPrompt = document.querySelector("#video-prompt");
const videoReply = document.querySelector("#video-reply");
const videoStatus = document.querySelector("#video-status");
const videoDots = document.querySelector("#video-dots");
const videoCopy = document.querySelector("#video-copy");
const videoMedia = document.querySelector("#video-media");
const videoImage = document.querySelector("#video-image");
const videoBlur = document.querySelector("#video-blur");
const videoProgress = document.querySelector("#video-progress");
const videoPlay = document.querySelector("#video-play");
const videoActions = document.querySelector("#video-actions");
const toast = document.querySelector("#toast");
const toastTitle = document.querySelector("#toast-title");
const toastBar = document.querySelector("#toast-bar");
const toastBarFill = document.querySelector("#toast-bar-fill");
const toastDone = document.querySelector("#toast-done");
const toastView = document.querySelector("#toast-view");
const toastClose = document.querySelector("#toast-close");

const VIDEO_DURATION = 10000;
const assetBase = (document.querySelector(".gen__image")?.getAttribute("src") || "./assets/gen-result.jpg").replace(/[^/]+$/, "");
let scenarioReady = false;
let composerReady = false;
let videoStarted = false;
let videoDone = false;
let dotsTimer = 0;
let progressFrame = 0;
let toastHideTimer = 0;
let toastLeaveToken = 0;
let toastUserClosed = false;

function chatAtBottom() {
  return chatScroll.scrollTop + chatScroll.clientHeight >= chatScroll.scrollHeight - 8;
}

function updateScrollBottom() {
  scrollBottom.hidden = chatAtBottom();
}

function generationInView() {
  if (videoReply.hidden) return false;
  const root = chatScroll.getBoundingClientRect();
  const rect = videoReply.getBoundingClientRect();
  return rect.bottom > root.top + 8 && rect.top < root.bottom - 8;
}

function scheduleToastAutoHide() {
  if (!videoDone || toastUserClosed || toast.hidden || toast.classList.contains("is-leaving")) {
    window.clearTimeout(toastHideTimer);
    toastHideTimer = 0;
    return;
  }
  if (!generationInView()) {
    window.clearTimeout(toastHideTimer);
    toastHideTimer = 0;
    return;
  }
  if (toastHideTimer) return;
  toastHideTimer = window.setTimeout(() => {
    toastHideTimer = 0;
    if (generationInView() && videoDone && !toastUserClosed) {
      hideToast({ animate: true });
    }
  }, 3000);
}

function updateToastView() {
  const inView = generationInView();
  toastView.disabled = inView;
  toastView.classList.toggle("is-disabled", inView);
  scheduleToastAutoHide();
}

function showToast() {
  toastLeaveToken += 1;
  toastUserClosed = false;
  toast.classList.remove("is-leaving");
  toast.hidden = false;
  updateToastView();
}

function hideToast({ animate = false } = {}) {
  window.clearTimeout(toastHideTimer);
  toastHideTimer = 0;
  if (toast.hidden && !toast.classList.contains("is-leaving")) return;
  const token = ++toastLeaveToken;
  if (!animate) {
    toast.classList.remove("is-leaving");
    toast.hidden = true;
    return;
  }
  toast.classList.add("is-leaving");
  const finish = () => {
    if (token !== toastLeaveToken) return;
    toast.hidden = true;
    toast.classList.remove("is-leaving");
    toast.removeEventListener("transitionend", onEnd);
  };
  const onEnd = (event) => {
    if (event.target !== toast) return;
    finish();
  };
  toast.addEventListener("transitionend", onEnd);
  window.setTimeout(finish, 360);
}

function hideComposerGuide() {
  composerGuide.hidden = true;
}

function fillComposer() {
  if (!scenarioReady || composerReady) return;
  composerReady = true;
  composerPlaceholder.hidden = true;
  composerFilled.hidden = false;
  hideComposerGuide();
}

function setProgress(percent) {
  const value = Math.max(1, Math.min(100, Math.round(percent)));
  videoProgress.textContent = `${value}%`;
  toastBarFill.style.width = `${value}%`;
}

function finishVideo() {
  const stickToBottom = chatAtBottom();
  videoDone = true;
  window.clearInterval(dotsTimer);
  videoStatus.innerHTML = `<span>已完成</span><img src="${assetBase}icon-chevron.svg" width="16" height="16" alt="">`;
  videoCopy.textContent = "已根据你的要求完成生成，读取脚本文档，提取ASMR创意方案的分镜素材并参考图片风格及人物动作生成视频";
  videoMedia.classList.remove("gen__media--progress");
  videoMedia.classList.add("gen__media--video");
  videoImage.src = `${assetBase}gen-result.jpg`;
  videoImage.alt = "生成视频";
  videoBlur.hidden = true;
  videoProgress.hidden = true;
  videoPlay.hidden = false;
  videoActions.hidden = false;
  toast.classList.add("is-done");
  toastTitle.textContent = "视频已生成完毕";
  toastBar.hidden = true;
  toastDone.hidden = false;
  showToast();
  if (stickToBottom) scrollChatToLatest();
  updateScrollBottom();
}

function startVideoGeneration() {
  if (!composerReady || videoStarted) return;
  videoStarted = true;
  hideComposerGuide();
  window.clearTimeout(toastHideTimer);
  videoPrompt.hidden = false;
  videoReply.hidden = false;
  toast.classList.remove("is-done");
  toastTitle.textContent = "视频正在生成中，请稍后...";
  toastBar.hidden = false;
  toastDone.hidden = true;
  setProgress(1);
  scrollChatToLatest();
  showToast();
  updateScrollBottom();

  let dots = 1;
  videoDots.textContent = ".";
  dotsTimer = window.setInterval(() => {
    dots = (dots % 3) + 1;
    videoDots.textContent = ".".repeat(dots);
  }, 400);

  const startedAt = performance.now();
  const tick = (now) => {
    const ratio = Math.min(1, (now - startedAt) / VIDEO_DURATION);
    setProgress(1 + ratio * 99);
    if (ratio < 1) {
      progressFrame = window.requestAnimationFrame(tick);
      return;
    }
    finishVideo();
  };
  progressFrame = window.requestAnimationFrame(tick);
}

window.setTimeout(() => {
  if (!scenarioReady) scenarioNext.hidden = false;
}, 60000);

scenarioNext.addEventListener("click", () => {
  scenarioReady = true;
  scenarioNext.hidden = true;
  composer.classList.add("is-ready");
});

composer.addEventListener("click", (event) => {
  if (!scenarioReady) return;
  if (event.target.closest(".composer__send, .mode, .composer__add, .composer__more")) return;
  fillComposer();
});

composerSend.addEventListener("click", startVideoGeneration);

document.addEventListener("click", (event) => {
  if (!scenarioReady || composerReady || lightboxOpen()) return;
  if (event.target.closest("button, a, input, textarea, .composer, .thumb, .assets, .nav, .toolbar, .lightbox, .toast, .preview, .gen__media, .scroll-bottom")) {
    return;
  }
  composerGuide.hidden = !composerGuide.hidden;
});

scrollBottom.addEventListener("click", () => {
  scrollChatToLatest();
  updateScrollBottom();
});

chatScroll.addEventListener("scroll", () => {
  updateScrollBottom();
  updateToastView();
});

toastView.addEventListener("click", () => {
  if (toastView.disabled) return;
  videoReply.scrollIntoView({ block: "end", behavior: "smooth" });
  scrollChatToLatest();
  updateScrollBottom();
  updateToastView();
});

toastClose.addEventListener("click", () => {
  toastUserClosed = true;
  hideToast({ animate: true });
});

updateScrollBottom();
updateToastView();

renderPanel();
updateSelectionBar();
updateLayout();
scrollChatToLatest();
bindChatImageScroll();
window.addEventListener("load", scrollChatToLatest);
window.addEventListener("resize", updateLayout);
app.addEventListener("transitionend", updateLayout);
new ResizeObserver(updateLayout).observe(composerModes);
new ResizeObserver(updateTypeSlider).observe(typesWrap);
new ResizeObserver(updateTypeSlider).observe(typesRow);
