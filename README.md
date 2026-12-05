# Flowers for You

A shareable flower card that draws animated bouquets from thousands of points of light. The card runs in the browser with HTML, CSS, JavaScript, and WebGL.

**[Open the live bouquet](https://flowers-for-you-lilies.vercel.app/)**

![Preview showing Rose lilies, Turquoise tulips, and Blue peonies](docs/bouquet-preview.png)

## Arrangements and palettes

| Bouquet | Design |
| --- | --- |
| **Lilies** | Open, star-shaped blooms with prominent stamens |
| **Tulips** | Upright, cup-shaped blooms on long stems |
| **Peonies** | Rounded blooms with overlapping layers of petals |

Each arrangement is available in **Rose**, **Lilac**, **Peach**, **Turquoise**, and **Blue**. Switching flowers returns to the starting view and keeps your palette, motion setting, and trails setting.

## Controls

| Action | Control |
| --- | --- |
| Change flowers | Select an arrangement below the bouquet. |
| Rotate the bouquet | Drag with a mouse or finger. Use the arrow keys when the bouquet is focused. |
| Zoom | Scroll over the bouquet, pinch with two fingers, or press **+** or **−** when the bouquet is focused. |
| Reset the view | Double-click the bouquet or press **Home** while it is focused. |
| Pause or resume motion | Select **Pause / Play** or press **Space** with the bouquet focused. |
| Toggle light streaks | Select **Trails**. |
| Change the palette | Select a color swatch. |

The bouquet starts paused when your device requests reduced motion. A still image appears when WebGL is unavailable. Rotation, zoom, and palette changes work while motion is paused.

## Local development

Clone the repository and serve it with Python 3 or any static web server.

```sh
git clone https://github.com/harisankar-work/bouquet.git
cd bouquet
python3 -m http.server 3000 --bind 127.0.0.1
```

Open the local preview in your browser. [http://localhost:3000](http://localhost:3000)

## Project structure

| Path | Purpose |
| --- | --- |
| `index.html` | Card markup, heading, footer message, controls, and page metadata |
| `card.css` | Responsive layout and palette styling |
| `card.js` | Input handling, animation state, and still-image fallback |
| `bouquet-art.js` | Procedural flower geometry, palette colors, and WebGL shaders |
| `assets/` | The fallback image and self-hosted fonts |
| `docs/bouquet-preview.png` | Preview of all three arrangements captured from the card |
| `vercel.json` | Static deployment configuration |

## Deployment

Import this repository into Vercel with the **Other** framework preset. Serve the repository root and leave the build command empty. The same files work on any static host.

## Credits

- The point-cloud artwork draws inspiration from Kenzamn’s Lily study. [Original project](https://github.com/Kenzamn/lily)
- The tulip arrangement and zoom controls draw inspiration from cloneyou’s botanical point-line studies. [Botanical reference](https://github.com/cloneyou/ulip-point-lines)
- Typography uses Instrument Serif under the SIL Open Font License. [Font license](assets/OFL.txt)
