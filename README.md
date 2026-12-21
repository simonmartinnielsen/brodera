# Brodera

Turn photos into cross-stitch patterns with real DMC thread colours.

<p>
  <img src="docs/screenshots/pattern.png" width="200" alt="A pattern with chart symbols">
  <img src="docs/screenshots/settings.png" width="200" alt="Pattern settings with live preview">
  <img src="docs/screenshots/print.png" width="200" alt="Printable thread list">
</p>

- **Photo to pattern:** crop and rotate, choose the width in stitches, the fabric (Aida 11–18) and the maximum number of thread colours.
- **Real threads:** about 450 DMC colours, matched by perceived colour difference (CIEDE2000).
- **Edit by hand:** paint stitches and swap or add threads.
- **Track progress:** tick off stitches as you sew them, per thread or overall.
- **Print:** chart pages with symbols, a thread list and skein estimates. Print them, or save them as a PDF.
- **Private:** everything runs in your browser. Photos and designs are stored on your device and never uploaded.
- **Backups:** export all designs to one file, and import it on another device or browser.
- **Installable** on phone and desktop, and works offline.
- English and Danish.

## How it works

Brodera is a static web app built with [Lit](https://lit.dev) and [Bun](https://bun.sh). There is no server and no account:

- Designs and photos are stored in the browser's IndexedDB (`src/lib/local-db.ts`).
- Patterns are generated in a Web Worker (`src/lib/generate.ts`): the photo is rotated, cropped and downscaled,
  its colours are clustered with k-means in CIELAB, and each cluster is snapped to the nearest DMC thread.
- A service worker precaches the whole app, so it opens without a network connection.

Browsers can clear site data when a device runs low on space, and Safari on iPhone and iPad clears it for
websites that haven't been used for 7 days unless they're added to the Home Screen. Brodera asks for persistent
storage, and the Settings page shows a reminder to install the app or export a backup.

## Get started

```bash
bun install
bun run dev        # http://localhost:3000, with hot reload
```

| Command           | What it does                                               |
| ----------------- | ---------------------------------------------------------- |
| `bun run dev`     | Dev server with hot reload                                 |
| `bun run build`   | Production build into `dist/`                              |
| `bun run preview` | Build, then serve `dist/` with the production headers      |
| `bun run check`   | Typecheck, lint (Biome) and unit tests: run before pushing |
| `bun run e2e`     | Playwright end-to-end tests against the production build   |
| `bun run format`  | Format and fix lint issues                                 |

`bun run e2e` uses Playwright's Chromium (`bunx playwright install chromium`), or any Chromium-based browser:
`E2E_BROWSER_PATH=/path/to/browser bun run e2e`. With `ALL_BROWSERS=1` it also runs Firefox, Safari (WebKit),
and Android and iPhone viewports (`bunx playwright install firefox webkit`). CI runs all of them.

To regenerate the screenshots above: `SCREENSHOTS=1 bun run e2e e2e/screenshots.spec.ts`.

## Deploy

`dist/` is a plain static site and can be hosted anywhere that serves files over HTTPS.
`public/_headers` sets the security headers (a strict Content Security Policy among them) for
[Cloudflare Pages](https://pages.cloudflare.com); on another host, set the same headers there.
Unknown paths must serve `index.html`, because the app has its own routes (Cloudflare Pages does this by default).

On Cloudflare Pages, connect the GitHub repository and use:

| Setting                | Value                                            |
| ---------------------- | ------------------------------------------------ |
| Build command          | `bun install --frozen-lockfile && bun run build` |
| Build output directory | `dist`                                           |
| Environment variable   | `BUN_VERSION` = `1.5.0`                          |

Every push to `main` then deploys, and pull requests get preview URLs.

## Contributing

Issues and pull requests are welcome. Please run `bun run check` and `bun run e2e` first.
Every user-visible string needs both an English and a Danish translation in `src/lib/i18n.ts`.

## License

[MIT](LICENSE). DMC is a trademark of DMC; this project is not affiliated with DMC.
Thread colours are the commonly published screen approximations, and real floss varies.
