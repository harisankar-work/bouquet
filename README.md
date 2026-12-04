# Flowers for you

An interactive bouquet of lilies drawn from thousands of moving points of light. The scene is generated in JavaScript and rendered with WebGL.

[Open the live bouquet](https://flowers-for-you-lilies.vercel.app/)

## Controls

- Drag with a mouse or finger to rotate. With the bouquet focused, the arrow keys rotate it and **Home** resets the view.
- Use the play button or press **Space** to pause or resume motion.
- Toggle **Trails** or switch between the Rose, Lilac, Peach, and Turquoise palettes.

Motion starts paused when your device requests reduced motion. Browsers without WebGL display a still image of the bouquet.

## Run locally

Serve the repository root with any static web server. With Python 3 installed, run:

```sh
python3 -m http.server 3000
```

Open [http://localhost:3000](http://localhost:3000). The site uses plain HTML, CSS, and JavaScript with no dependencies to install.

## Project files

- `index.html` and `card.css` define the card and its layout.
- `card.js` handles input, animation state, and the still-image fallback.
- `bouquet-art.js` generates the bouquet and draws it with WebGL.
- `assets/` contains the fallback image, Instrument Serif fonts, and the [font license](assets/OFL.txt).

To host a copy on Vercel, import the repository as a static project with the **Other** framework preset. Serve the repository root without a build command.

Inspired by [Kenzamn’s Lily study](https://github.com/Kenzamn/lily).
