# Glyphbloom

[**Make a bouquet**](https://luffyfan789.github.io/Glyphbloom/) · [Single flower](https://luffyfan789.github.io/Glyphbloom/?classic) · [Original purple garden](https://luffyfan789.github.io/Glyphbloom/flower.html)

A name fires into a vortex against a black sky. The particles become petals. As the last grain lands, the lights come up in the flower shop. The florist gathers stems around your flower, folds the paper and draws a satin ribbon into a bow. The shop fades, leaving one bouquet and the recipient’s name.

[![A purple flower grows, the florist wraps it in green paper, then ties a copper bow.](./docs/florist-desktop.jpg)](./docs/florist.webp)

[Watch the silent preview](./docs/florist.webp) · [See the portrait sequence](./docs/florist-mobile.jpg)

The previews are offscreen renders from the same geometry, camera paths and shaders. The app animates your own bouquet in real time. The preview files stay out of the site download.

[![Signature, rose, sunflower, tiger lily, dahlia, cornflower, poppy, lotus and cherry blossom](./public/flowers.png)](https://luffyfan789.github.io/Glyphbloom/)

## One name, nine flowers

Swipe the strip, scroll the wheel, tap a thumbnail or choose the arrows. On a keyboard, focus the selected flower and use the arrow keys, Home or End. You can also scroll over the 3D flower when the page fits the screen.

**Signature** keeps the original flower that the name alone creates. The other [eight varieties](./src/varieties.js) have their own petal outlines, folds and [centers](./src/centers.js). Try a sunflower's spiral disk, a tiger lily's recurved petals or the five notched petals of a cherry blossom.

Use **Bouquet options** (•••) to replay the sequence, save an 1800 × 2250 PNG or copy a link to the gift. **Make another** keeps your last choice. The [single-flower edition](https://luffyfan789.github.io/Glyphbloom/?classic) still lets you compare the same name in different flowers after it blooms.

[![Glyphbloom home page with a purple flower and gold stamens](./public/preview.jpg)](https://luffyfan789.github.io/Glyphbloom/)

## How Mira grows

In Signature, Mira grows 36 petals in four layers. Try **Rima** to see what happens when the same letters arrive in a different order.

- [The name](./src/specimen.js) sets a repeatable seed for the palette, number of layers, petal count, twist and curl. Each letter also contributes to the reach and sweep of individual petals. Case, extra spaces and equivalent Unicode forms give the same flower.
- [The shooting sequence](./src/volley.js) assigns 18–22 shots to different parts of the flower. Each vertex of the [petals and pollen](./src/botany.js) has a matching [particle](./src/particles.js). The [silk shader](./src/silk.js) uses that particle’s arrival time and position to reveal the surface.
- [The florist](./src/atelier/choreography.js) keeps the same 3D blossom under one camera. The hands share a subdivided glove mesh. Their fingertips follow points on the paper and the two ribbon loops as they close and tighten.
- [The bouquet](./src/atelier/arrangement.js) mixes olive and eucalyptus leaves, small cosmos and baby's breath. A separate stream from the name seed keeps their arrangement repeatable.
- The keepsake captures the bouquet at the current viewing angle and signs it with the name. [Single-flower prints](./src/print.js) retain the original engraved rings.

## Sending a gift

**Copy gift link** puts the name and variety in the URL fragment. Anyone with that link can see them. The recipient opens straight into the sequence. Browsers omit fragments from requests to the site, but a link can be visible in browser history and to anyone you share it with. Glyphbloom has no analytics, accounts or upload service.

## Controls

Choose **Bloom** or press Enter. **Surprise me** picks an example. Click or tab to the flower and use the arrow keys to turn it, or press Home to reset. The rotation buttons work without dragging.

**Pause motion** goes directly to the finished piece and stops its drift. A reduced-motion preference starts in this mode. Tap anywhere or press Escape to skip one animation. Tab to **Bouquet options** to replay or turn the bouquet without dragging. A browser without WebGL 2 gets an [illustrated bouquet](./src/keepsake.js) with the same central flower, palette and print option. The experience is silent.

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

Use an installed Chrome or run `npx playwright install chromium` once. The sequence test loads the production build, enters names through the form and inspects twelve frames in portrait and landscape. Local captures land in `artifacts/film/`. Its browser checks cover keyboard and touch skipping, replay, viewport rotation, context loss, reduced motion, link round trips, unavailable clipboard access, PNG pixels and accessibility. The original single-flower checks still exercise all nine choices and the black projection sequence. The extended browser command also checks the original garden.

The pure geometry tests check the glove topology, camera handoff, alignment of the fingertips with the ribbon and the mobile mesh budget. CI requires Chrome. Outside CI the geometry tests can run even if no supported browser is installed.

```sh
npm run build
npm run test:sequence
npm run test:browser
SITE_URL=https://luffyfan789.github.io/Glyphbloom/ npm run test:browser
```

## Roots

Glyphbloom began as **Flower-lily-purple**, a little garden made for someone special. The [original CSS garden](./public/flower.html) is still here, with its [CodePen credit](https://codepen.io/mdusmanansari/pen/BamepLe) and [Sass source](./scss/main.scss).

The florist's gloves, stems, petals, folded wrap, gilded sprig, satin bow and motion are original procedural artwork for Glyphbloom. The [shop backdrop](./public/atelier.webp) is an original image generated for this project with OpenAI Image Generation. The scene uses it as a lit background plate. No third-party models or audio are loaded.

The [third-party notices](./public/notices/) cover Three.js, Instrument Serif and DM Sans.
