# Layout prototype: framed scroll + flip tiles

Open `index.html` in a browser to see:

- **Layout**: full-screen canvas with a thick rounded **electric indigo** frame
- **Tiles**: horizontally scrolling card tiles with **scroll-snap-type: x mandatory**
- **Design**: dark charcoal tiles, oversized **“90%”**, helper text, abstract “chart” blobs/circles + a gradient disc with subtle vertical banding
- **Interaction**: click a tile to flip (3D) to its back; tiles are `<button>` so **Enter/Space** work automatically
- **Motion preference**: animations only run under `prefers-reduced-motion: no-preference`

### Quick run

- **Option A (simplest)**: open `index.html` directly.
- **Option B (local server)**:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.
