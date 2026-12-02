# Play Store Assets

Make the graphics Google Play asks for, from your logo and app screenshots:

- **App icon**: 512 × 512 PNG
- **Feature graphic**: 1024 × 500, a 24-bit PNG without alpha (as Play requires)
- **Captioned phone screenshots**: 1080 × 1920, with a caption above each screen

Everything runs in the browser with the Canvas API. Images are never uploaded anywhere, and there is no build step and no dependencies. Each export is checked against Play's size, aspect-ratio, file-size and alpha rules before you download it.

## Use it

1. Open the page (hosted, or locally, see below).
2. Enter your app name and a short tagline, and pick your brand colors.
3. Add your logo. An SVG works best. For the icon you can add a separate full-bleed square version under **Icon artwork**.
4. Add portrait screenshots, ideally 1080px wide, and write a caption for each. Pick which one appears on the feature graphic.
5. Download each asset, or everything as a ZIP.

### Designs

- **Presets (13)**: Forest sunrise, Midnight, Sunset glow, Ocean, Paper (light), Candy, Violet rings, Aurora gradient, Mint (light), Coffee, Neon grid, Two-tone and Monochrome. Each sets colors, background, decoration and layouts at once; your name, logo and icon colors stay.
- **Backgrounds (5)**: solid, top-to-bottom gradient, diagonal gradient, spotlight, and a two-tone split. Gradients and the split use a second background color.
- **Screenshot layouts (8)**: caption above with the screen running off the bottom; caption below with the screen running off the top; a phone frame running off the bottom; a whole phone with the caption above or below; a phone tilted left or right; an edge-to-edge screen. Captions can be left-aligned or centered.
- **Feature graphic layouts (6)**: copy left and phone right; phone left and copy right; two overlapping phones; a fan of three phones; a tilted phone; centered logo and copy with no phone. The multi-phone layouts use the screenshots after the one picked for the feature graphic.
- **Decorations (12)**: sun and hills, circle, rings, waves, halftone dots, glow, stripes, confetti, moon and stars, sparkles, soft blobs, grid.

**Load example** fills everything in with the Subh Warrior app, so you can see what it produces.

Your text and color choices are remembered in this browser. Images are not stored.

### Tips

- Capture screenshots at a 9:16 ratio (for example 1080 × 1920). Taller captures are cropped at the bottom, since the screen runs off the edge of the frame.
- Keep captions short: they fit on two lines at most, and shrink to fit.
- Play rounds the icon's corners itself, so keep important detail away from the corners. The preview shows that mask.

## Run locally

ES modules don't load from `file://`, so serve the folder:

```sh
node serve.mjs        # http://127.0.0.1:8080/
```

Any static server works too, for example `npx serve` or `python -m http.server`.

## Host it

It's a static site: `index.html` plus the `css/`, `js/`, `fonts/` and `examples/` folders.

### GitHub Pages

1. Push this folder to a GitHub repository.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, then select `main` and `/ (root)`.
4. The site appears at `https://<your-username>.github.io/<repo-name>/` after a minute or two.

The `.nojekyll` file stops GitHub from running Jekyll over the files.

### SEO and security

- `index.html` carries the title, description, canonical URL, Open Graph/Twitter cards (`og-image.png`) and `WebApplication` JSON-LD; `robots.txt` and `sitemap.xml` point crawlers at the page. They assume `https://istiaq66.github.io/play-store-assets/`: if you host elsewhere, replace that URL in `index.html`, `robots.txt` and `sitemap.xml`.
- A strict Content-Security-Policy is set in a `<meta>` tag (scripts, styles and fonts from the site only; no inline script; no outside requests). GitHub Pages cannot send custom headers, so `frame-ancestors`, HSTS and the other headers apply only on Firebase (`firebase.json`) and the local server (`serve.mjs`). Keep the three policies in step.

### Firebase Hosting

```sh
firebase init hosting     # public directory: .   single-page app: No
firebase deploy --only hosting
```

`firebase.json` is included: it publishes only the site files and adds the security headers. If `firebase init` asks to overwrite it, say no.

## Develop

```sh
npm test    # node --test: PNG encoder, ZIP writer, Play rules, text fitting
```

| File | What it does |
|---|---|
| `js/render.js` | Draws the icon, feature graphic and screenshots on a canvas |
| `js/text.js` | Balanced line breaking and fit-to-size for captions |
| `js/png.js` | Writes 24-bit RGB PNGs (canvas only produces RGBA) |
| `js/zip.js` | Writes the "Download all" ZIP |
| `js/presets.js` | Ready-made designs (colors, background, decoration, layouts) |
| `js/rules.js` | Google Play's asset requirements |
| `js/app.js` | The form, previews and downloads |

Google Play's requirements change from time to time. Check the current ones in the Play Console help before you publish.

## Credits

The default font is [Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans), under the SIL Open Font License (`fonts/OFL.txt`).
