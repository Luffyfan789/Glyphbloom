# Glyphbloom

[**Grow a flower →**](https://luffyfan789.github.io/Glyphbloom/) · [Visit the original garden](https://luffyfan789.github.io/Glyphbloom/flower.html)

On a black screen, the same name fires into a tiny vortex again and again. Each impact sends particles to a new part of the flower. Watch the petals take shape one stroke at a time. Drag to find your favorite angle and save an 1800 × 2250 PNG with the name beneath it.

[![Glyphbloom home page with a purple flower and gold stamens](./public/preview.jpg)](https://luffyfan789.github.io/Glyphbloom/)

## How Mira grows

Mira grows 36 petals in four layers. Try **Rima** to see what happens when the same letters arrive in a different order.

- [The name](./src/specimen.js) sets a repeatable seed for the palette, number of layers, petal count, twist and curl. Each letter also contributes to the reach and sweep of individual petals. Case, extra spaces and equivalent Unicode forms give the same flower.
- [The shooting sequence](./src/volley.js) assigns 18–22 shots to different parts of the flower. Each vertex of the [petals and pollen](./src/botany.js) has a matching [particle](./src/particles.js). The [silk shader](./src/silk.js) uses that particle’s arrival time and position to reveal the surface.
- [The print](./src/print.js) captures the current angle, adds a ring for each layer and signs it with the name. Names and images stay in the browser unless you choose to save the PNG. There is no upload, analytics service or account.

## Controls

Choose **Bloom** or press Enter. **Surprise me** picks an example. Click or tab to the flower and use the arrow keys to turn it, or press Home to reset. The rotation buttons work without dragging.

**Pause motion** skips the swirl and stops the flower's drift. A reduced-motion preference starts in this mode. Tap anywhere or press Escape during creation to skip a single animation. Choose **Replay** to fire the name again. Browsers without WebGL 2 get a rotatable illustration with the same palette, petal count and print option.

## Run locally

Use Node.js 22.12 or newer and npm.

```sh
git clone https://github.com/Luffyfan789/Glyphbloom.git
cd Glyphbloom
npm ci
npm run dev
```

Open the local URL printed by Vite. The fonts and Three.js are bundled locally.

```sh
npm test
npm run build
npm run preview
```

The production site is in `dist/`. [GitHub Actions](./.github/workflows/pages.yml) runs the tests and build on pushes to `main`, then publishes that directory to GitHub Pages.

## Browser checks

Use an installed Chrome or run `npx playwright install chromium` once. The sequence test captures four stages in landscape and portrait under `artifacts/sequence/` when Chrome or Chromium is installed. The browser checks exercise the production build through its form, including the WebGL sequence, keyboard and pointer rotation, PNG downloads, fallback, reduced motion, accessibility scans and the original garden.

```sh
npm run build
npm run test:sequence
npm run test:browser
SITE_URL=https://luffyfan789.github.io/Glyphbloom/ npm run test:browser
```

## Roots

Glyphbloom began as **Flower-lily-purple**, a little garden made for someone special. The [original CSS garden](./public/flower.html) is still here, with its [CodePen credit](https://codepen.io/mdusmanansari/pen/BamepLe) and [Sass source](./scss/main.scss).

The [third-party notices](./public/notices/) cover Three.js, Instrument Serif and DM Sans.
