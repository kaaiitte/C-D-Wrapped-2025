(() => {
  /**
   * Prototype behavior:
   * - Click tile to flip (aria-pressed toggles)
   * - Esc closes a flipped tile
   * - When any tile is flipped, pause the marquee so text is readable
   */
  const marquee = document.querySelector("[data-marquee]");
  const tiles = Array.from(document.querySelectorAll(".tile"));

  if (!marquee || tiles.length === 0) return;

  const setMarqueePaused = (paused) => {
    marquee.classList.toggle("marquee--paused", paused);
  };

  const syncPauseState = () => {
    const anyFlipped = tiles.some((t) => t.getAttribute("aria-pressed") === "true");
    setMarqueePaused(anyFlipped);
  };

  const toggleTile = (tile) => {
    const isPressed = tile.getAttribute("aria-pressed") === "true";
    tile.setAttribute("aria-pressed", String(!isPressed));
    syncPauseState();
  };

  const closeTile = (tile) => {
    tile.setAttribute("aria-pressed", "false");
    syncPauseState();
  };

  tiles.forEach((tile) => {
    tile.addEventListener("click", (e) => {
      // Buttons already handle keyboard activation; click toggles the flip.
      toggleTile(tile);
    });

    tile.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeTile(tile);
      }
    });
  });

  // If user clicks elsewhere, leave tiles as-is (prototype behavior).
  // Keep marquee paused only while any tile is flipped.
  syncPauseState();
})();
