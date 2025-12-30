/**
 * ScrollableWidget
 * - Uses native scrolling in a viewport element
 * - Adds a custom draggable scrollbar overlay
 *
 * Usage:
 *   import { createScrollableWidget } from "../src/scrollable-widget.js";
 *   const widget = createScrollableWidget(document.querySelector("#myBox"), { height: 320 });
 *   widget.destroy();
 */

/**
 * @typedef {Object} ScrollableWidgetOptions
 * @property {number=} height Fixed height in px (applied to root)
 * @property {number=} minThumbPx Minimum thumb height in px
 * @property {boolean=} autoHide Whether to hide scrollbar when idle
 * @property {number=} autoHideDelayMs Idle delay before hiding
 */

/**
 * @typedef {Object} ScrollableWidgetInstance
 * @property {HTMLElement} root
 * @property {HTMLElement} viewport
 * @property {HTMLElement} content
 * @property {() => void} update
 * @property {(opts?: Partial<ScrollableWidgetOptions>) => void} setOptions
 * @property {() => void} destroy
 */

const DEFAULTS = /** @type {Required<ScrollableWidgetOptions>} */ ({
  height: 320,
  minThumbPx: 28,
  autoHide: true,
  autoHideDelayMs: 900,
});

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function rafThrottle(fn) {
  /** @type {number | null} */
  let raf = null;
  /** @type {any[]} */
  let lastArgs = [];
  return (...args) => {
    lastArgs = args;
    if (raf != null) return;
    raf = requestAnimationFrame(() => {
      raf = null;
      fn(...lastArgs);
    });
  };
}

function addEvent(el, type, handler, options) {
  el.addEventListener(type, handler, options);
  return () => el.removeEventListener(type, handler, options);
}

/**
 * Creates a scrollable widget by transforming `root`'s children into a viewport/content wrapper.
 *
 * @param {HTMLElement} root
 * @param {Partial<ScrollableWidgetOptions>=} options
 * @returns {ScrollableWidgetInstance}
 */
export function createScrollableWidget(root, options = {}) {
  if (!(root instanceof HTMLElement)) {
    throw new Error("createScrollableWidget(root): root must be an HTMLElement");
  }

  /** @type {Required<ScrollableWidgetOptions>} */
  let opts = { ...DEFAULTS, ...options };

  // If it was already initialized, don't double-wrap.
  if (root.dataset.swInitialized === "true") {
    throw new Error("ScrollableWidget: root already initialized");
  }
  root.dataset.swInitialized = "true";

  root.classList.add("sw");
  if (!root.style.height && typeof opts.height === "number") {
    root.style.height = `${opts.height}px`;
  }

  // Move existing children into content wrapper.
  const viewport = document.createElement("div");
  viewport.className = "sw__viewport";
  viewport.tabIndex = 0; // keyboard scroll
  viewport.setAttribute("role", "region");
  viewport.setAttribute("aria-label", root.getAttribute("aria-label") || "Scrollable content");

  const content = document.createElement("div");
  content.className = "sw__content";

  while (root.firstChild) {
    content.appendChild(root.firstChild);
  }
  viewport.appendChild(content);

  const scrollbar = document.createElement("div");
  scrollbar.className = "sw__scrollbar";
  scrollbar.setAttribute("aria-hidden", "true");

  const thumb = document.createElement("div");
  thumb.className = "sw__thumb";
  thumb.tabIndex = -1;
  scrollbar.appendChild(thumb);

  root.appendChild(viewport);
  root.appendChild(scrollbar);

  let destroyed = false;
  let hideTimer = /** @type {number | null} */ (null);
  let isDragging = false;

  const showScrollbar = () => {
    if (!opts.autoHide) {
      root.classList.add("sw--scrollbar-visible");
      return;
    }
    root.classList.add("sw--scrollbar-visible");
    if (hideTimer != null) window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(() => {
      if (destroyed) return;
      if (isDragging) return;
      root.classList.remove("sw--scrollbar-visible");
    }, opts.autoHideDelayMs);
  };

  const hideScrollbarNow = () => {
    if (!opts.autoHide) return;
    if (hideTimer != null) window.clearTimeout(hideTimer);
    hideTimer = null;
    root.classList.remove("sw--scrollbar-visible");
  };

  const updateThumb = () => {
    if (destroyed) return;

    const viewH = viewport.clientHeight;
    const scrollH = viewport.scrollHeight;

    const trackH = scrollbar.clientHeight;
    const canScroll = scrollH > viewH + 1;

    if (!canScroll) {
      thumb.style.height = "0px";
      thumb.style.transform = "translateY(0px)";
      hideScrollbarNow();
      return;
    }

    const ratio = viewH / scrollH;
    const rawThumbH = Math.round(trackH * ratio);
    const thumbH = clamp(rawThumbH, opts.minThumbPx, trackH);
    thumb.style.height = `${thumbH}px`;

    const maxScrollTop = scrollH - viewH;
    const trackRange = Math.max(1, trackH - thumbH);
    const scrollRatio = viewport.scrollTop / Math.max(1, maxScrollTop);
    const thumbY = Math.round(scrollRatio * trackRange);
    thumb.style.transform = `translateY(${thumbY}px)`;
  };

  const update = rafThrottle(updateThumb);

  // Keep thumb in sync with scroll.
  const offScroll = addEvent(
    viewport,
    "scroll",
    () => {
      showScrollbar();
      update();
    },
    { passive: true }
  );

  // Show on hover/focus.
  const offEnter = addEvent(root, "pointerenter", () => showScrollbar());
  const offLeave = addEvent(root, "pointerleave", () => {
    if (!isDragging) showScrollbar(); // schedule hide
  });
  const offFocusIn = addEvent(root, "focusin", () => showScrollbar());
  const offFocusOut = addEvent(root, "focusout", () => showScrollbar());

  // Keyboard affordances that some browsers don't always scroll with.
  const offKeyDown = addEvent(viewport, "keydown", (e) => {
    const key = e.key;
    const line = 40;
    const page = Math.max(1, Math.round(viewport.clientHeight * 0.9));
    let delta = 0;

    if (key === "ArrowDown") delta = line;
    else if (key === "ArrowUp") delta = -line;
    else if (key === "PageDown") delta = page;
    else if (key === "PageUp") delta = -page;
    else if (key === "Home") viewport.scrollTop = 0;
    else if (key === "End") viewport.scrollTop = viewport.scrollHeight;
    else return;

    e.preventDefault();
    if (delta !== 0) viewport.scrollTop += delta;
    showScrollbar();
    update();
  });

  // Drag thumb to scroll.
  /** @type {number} */
  let dragStartY = 0;
  /** @type {number} */
  let dragStartScrollTop = 0;
  /** @type {number} */
  let dragPointerId = -1;

  const offThumbDown = addEvent(thumb, "pointerdown", (e) => {
    if (!(e instanceof PointerEvent)) return;
    if (e.button !== 0) return;

    e.preventDefault();
    showScrollbar();
    isDragging = true;
    dragPointerId = e.pointerId;
    dragStartY = e.clientY;
    dragStartScrollTop = viewport.scrollTop;
    thumb.setPointerCapture(dragPointerId);
  });

  const offThumbMove = addEvent(thumb, "pointermove", (e) => {
    if (!(e instanceof PointerEvent)) return;
    if (!isDragging) return;
    if (e.pointerId !== dragPointerId) return;

    const trackH = scrollbar.clientHeight;
    const thumbH = thumb.getBoundingClientRect().height;
    const trackRange = Math.max(1, trackH - thumbH);

    const viewH = viewport.clientHeight;
    const scrollH = viewport.scrollHeight;
    const scrollRange = Math.max(1, scrollH - viewH);

    const dy = e.clientY - dragStartY;
    const scrollDelta = (dy / trackRange) * scrollRange;
    viewport.scrollTop = dragStartScrollTop + scrollDelta;
    update();
  });

  const endDrag = () => {
    if (!isDragging) return;
    isDragging = false;
    dragPointerId = -1;
    showScrollbar(); // schedule hide
  };

  const offThumbUp = addEvent(thumb, "pointerup", endDrag);
  const offThumbCancel = addEvent(thumb, "pointercancel", endDrag);

  // Click track to jump.
  const offTrackDown = addEvent(scrollbar, "pointerdown", (e) => {
    if (!(e instanceof PointerEvent)) return;
    if (e.button !== 0) return;
    if (e.target === thumb) return;

    const rect = scrollbar.getBoundingClientRect();
    const clickY = clamp(e.clientY - rect.top, 0, rect.height);

    const viewH = viewport.clientHeight;
    const scrollH = viewport.scrollHeight;
    const scrollRange = Math.max(1, scrollH - viewH);

    const thumbH = thumb.getBoundingClientRect().height;
    const trackRange = Math.max(1, rect.height - thumbH);
    const targetThumbY = clamp(clickY - thumbH / 2, 0, trackRange);
    const targetScrollTop = (targetThumbY / trackRange) * scrollRange;

    viewport.scrollTop = targetScrollTop;
    showScrollbar();
    update();
  });

  // Keep sizing correct as content or viewport changes.
  const ro = new ResizeObserver(() => update());
  ro.observe(viewport);
  ro.observe(content);
  ro.observe(scrollbar);

  // Initial render.
  showScrollbar();
  updateThumb();

  /** @type {ScrollableWidgetInstance} */
  const api = {
    root,
    viewport,
    content,
    update: () => updateThumb(),
    setOptions: (next = {}) => {
      opts = { ...opts, ...next };
      if (typeof opts.height === "number") root.style.height = `${opts.height}px`;
      if (!opts.autoHide) root.classList.add("sw--scrollbar-visible");
      updateThumb();
    },
    destroy: () => {
      if (destroyed) return;
      destroyed = true;
      if (hideTimer != null) window.clearTimeout(hideTimer);
      ro.disconnect();

      offScroll();
      offEnter();
      offLeave();
      offFocusIn();
      offFocusOut();
      offKeyDown();
      offThumbDown();
      offThumbMove();
      offThumbUp();
      offThumbCancel();
      offTrackDown();

      // Best-effort cleanup of DOM; leave original content in place.
      const originalChildren = Array.from(content.childNodes);
      root.innerHTML = "";
      for (const n of originalChildren) root.appendChild(n);
      root.classList.remove("sw", "sw--scrollbar-visible");
      delete root.dataset.swInitialized;
      root.style.height = "";
    },
  };

  return api;
}

