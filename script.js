/**
 * - Flip toggles on click (buttons: Enter/Space supported by default)
 * - Optional wheel-to-horizontal scrolling for mouse wheels
 * - Respects prefers-reduced-motion (no extra work needed beyond CSS)
 */

function toggleTilePressed(tile) {
  const pressed = tile.getAttribute("aria-pressed") === "true";
  tile.setAttribute("aria-pressed", pressed ? "false" : "true");
}

function initFlipTiles() {
  const tiles = Array.from(document.querySelectorAll(".tile"));
  for (const tile of tiles) {
    tile.addEventListener("click", () => toggleTilePressed(tile));
  }
}

function initWheelToHorizontalScroll() {
  const scroller = document.getElementById("tileScroller");
  if (!scroller) return;

  // Let trackpads do their thing; this is mainly for vertical mouse wheels.
  scroller.addEventListener(
    "wheel",
    (e) => {
      const isMostlyVertical = Math.abs(e.deltaY) > Math.abs(e.deltaX);
      if (!isMostlyVertical) return;
      if (e.shiftKey) return;

      scroller.scrollLeft += e.deltaY;
      e.preventDefault();
    },
    { passive: false }
  );
}

initFlipTiles();
initWheelToHorizontalScroll();

