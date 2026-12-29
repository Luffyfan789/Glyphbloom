# Glyphbloom

[**Make a bouquet**](https://luffyfan789.github.io/Glyphbloom/) · [Single flower](https://luffyfan789.github.io/Glyphbloom/?classic) · [Original purple garden](https://luffyfan789.github.io/Glyphbloom/flower.html)

A name fires into a vortex against a black sky. The particles become petals. As the last grain lands, the lights come up in the flower shop. The florist gathers stems around your flower, folds the paper and ties a bow. The shop fades, leaving one bouquet and the recipient’s name.

[![Nine finished bouquets for Luna in emerald, wine, kraft, midnight blue, violet, linen, ivory, jade and blush paper](./docs/bouquets.webp)](https://luffyfan789.github.io/Glyphbloom/)

[See the nine bows and gloves](./docs/bows.webp) · [Compare the portrait compositions](./docs/portrait-bouquets.webp)

## The collection

Each row opens a gift for Luna. The flower sets the arrangement, the cut of the paper, the ribbon and the florist’s gloves. The name shapes the main flower and the placement of the smaller stems.

| Flower | Arrangement | Finishing touch |
| --- | --- | --- |
| [Signature](https://luffyfan789.github.io/Glyphbloom/#for=Luna&flower=signature) | Eucalyptus, cosmos and baby’s breath | Emerald paper and copper satin |
| [Rose](https://luffyfan789.github.io/Glyphbloom/#for=Luna&flower=rose) | Spray roses, ivory stars and ivy | Wine wrap and a jeweled blush bow |
| [Sunflower](https://luffyfan789.github.io/Glyphbloom/#for=Luna&flower=sunflower) | A sheaf of wheat, daisies and cornflowers | Short kraft parcel, blue ribbon and raffia |
| [Tiger lily](https://luffyfan789.github.io/Glyphbloom/#for=Luna&flower=lily) | Sword leaves, orchid sprays and closed buds | Midnight folds and a flame-orange sash |
| [Dahlia](https://luffyfan789.github.io/Glyphbloom/#for=Luna&flower=dahlia) | Ball dahlias, amaranth and plum leaves | Fluted violet paper and a coral rosette |
| [Cornflower](https://luffyfan789.github.io/Glyphbloom/#for=Luna&flower=cornflower) | Lavender, wild oats and chamomile | Pleated linen and blue streamers |
| [Poppy](https://luffyfan789.github.io/Glyphbloom/#for=Luna&flower=poppy) | Seed heads, wild grasses and field daisies | Ivory envelope and a crimson bow |
| [Lotus](https://luffyfan789.github.io/Glyphbloom/#for=Luna&flower=lotus) | Lily pads, reeds, seed pods and pink buds | Scalloped jade collar and champagne ribbon |
| [Cherry blossom](https://luffyfan789.github.io/Glyphbloom/#for=Luna&flower=blossom) | Arching branches dotted with tiny blooms | Blush paper, pink cords and a blossom clasp |

## A visit to the shop

[![A purple flower grows, the florist wraps it in green paper, then ties a copper bow.](./docs/florist-desktop.jpg)](./docs/florist.webp)

[Watch the silent preview](./docs/florist.webp) · [See the portrait sequence](./docs/florist-mobile.jpg)

The galleries are offscreen renders from the same geometry, camera paths and shaders. They show the artwork without the dedication overlay. The app animates your own bouquet in real time. The preview files stay out of the site download.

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
- [The collection](./src/atelier/collection.js) pairs each bloom with its own materials. The [Signature arrangement](./src/atelier/arrangement.js) keeps its original foliage. The eight other arrangements share a [branch plan](./src/atelier/botanical.js) with their [Canvas illustrations](./src/atelier/plate.js). A separate stream from the name seed keeps each placement repeatable.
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

Use an installed Chrome or run `npx playwright install chromium` once. The sequence test loads the production build, enters names through the form and inspects twelve frames in portrait and landscape. Local captures land in `artifacts/film/`. Its browser checks cover keyboard and touch skipping, replay, viewport rotation, context loss, reduced motion, link round trips, unavailable clipboard access, PNG pixels and accessibility. The original single-flower checks still exercise all nine choices and the black projection sequence. Both browser paths check all nine gifts on desktop and mobile, including high-resolution PNG downloads and illustrated fallbacks. The production test also visits the original garden and returns to the maker. Collection screenshots go to `artifacts/collection/`.

The geometry tests check the glove topology, camera handoff, nine distinct silhouettes, the mobile mesh budget and fingertip contact with the moving triangles of the paper and ribbon. CI requires Chrome. Outside CI the geometry tests can run even if no supported browser is installed.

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
