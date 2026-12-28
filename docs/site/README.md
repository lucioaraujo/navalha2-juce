# Navalha 2 public site

Static, dependency-free publication candidate for the Navalha 2 project.
English is the canonical editorial source. Internal Portuguese, French and
Spanish editions reuse that layout through local translation dictionaries at
`assets/site-locales.js`; they do not call an external translation service at
runtime. Language routes are `/pt/`, `/fr/` and `/es/`.

Serve the repository root locally so that links to sibling documentation work:

```sh
python3 -m http.server 8080
```

Then open `http://127.0.0.1:8080/docs/site/`.

## Public status — 5 December 2026

The site is deployed at <https://navalha2.arquiviagem.net/>. It offers the
v0.2.2 standalone for Windows/macOS/Linux, the Linux VST3/LV2 preview, and the
desktop plug-in preview release `plugins-desktop-v0.2.2-preview.2` (Windows
x64 VST3; macOS Universal 2 VST3/AU). The four installation routes link the
available packages. Deployment run
[47576636523](https://github.com/lucioaraujo/navalha2-juce/actions/runs/47576636523)
passed, and the English, Portuguese, French and Spanish home, tutorial and
installation routes were checked live.

Remaining editorial/site review:

- capture clean JUCE single/dual-monitor screenshots without desktop context;
- run the HTML/link/accessibility checks and repeat visual checks at mobile,
  tablet and wide desktop widths;
- complete the authorial/editorial review of PT/FR/ES copy before marking those
  editions `approved`;
- expand and editorially review the `TAKES / MASTER` section so recording,
  review and mastering are represented as musical and editorial processes;
- expand the tutorial and contextual `LEARN` copy so learning is represented as
  practice within the instrument, not as a peripheral help feature;
- run the four language routes through the HTML/link/accessibility checks.

## Localization architecture

`index.html` is the canonical layout and English copy; `assets/site-locales.js`
holds the PT/FR/ES dictionaries. Layout and content do not fork into four
manually maintained HTML copies: **`gerar_idiomas.py` generates the body of
`pt/index.html`, `fr/index.html` and `es/index.html`** from those two sources.
Each localized page keeps its own `<head>` (localized title and description,
the `seo.py` block). After editing `index.html` or the dictionaries:

```sh
python3 gerar_idiomas.py && python3 seo.py
python3 gerar_idiomas.py --check   # exit 1 if a localized page is stale
```

Until 30 Sep 2026 the same translation happened in the browser:
`assets/localized-page.js` fetched `index.html` and applied the dictionary at
runtime, so the three localized routes shipped an empty body. Google runs
JavaScript; most AI readers, link previews and no-JS visitors do not, and saw
those editions empty. The generator reproduces the loader's rules exactly
(whole text node or `aria-label`/`title`/`alt` whose normalized value is a
dictionary key; active language link), and was checked against it: rendered
in Chromium, the loader output and the static pages have identical text and
attributes in PT, FR and ES, and pixel-identical layout apart from the SVG
animation frame. The static pages drop `<base href="../">` and prefix relative
URLs with `../` instead, so in-page anchors work natively.
`assets/localized-page.js` is no longer referenced and can be deleted.

The editions are currently `draft/review`: their routes, navigation, assets and
responsive rendering are implemented and tested, while final linguistic review
remains an editorial approval step.

## Fonts

`assets/fonts/` self-hosts Anton (display) and IBM Plex Mono (body/mono),
both SIL Open Font License 1.1, loaded via `@font-face` in `site.css`. Found
live, 26 ago. 2026: the previous `--display` stack (`Impact, Haettenschweiler,
"Arial Narrow Bold", sans-serif`) named only Windows-bundled proprietary
fonts with no embedded fallback, so the header rendered as intended-looking
bold/condensed on Windows but fell through to plain `sans-serif` on Linux/
macOS - a completely different look depending on the visitor's OS. Self-
hosting removes that OS dependency entirely; the site stays otherwise
dependency-free (no external font CDN call at runtime).

## Custom subdomain

After the exact subdomain is created at the DNS provider, add it in
**Settings → Pages → Custom domain** before creating the DNS record. For a
subdomain, create a `CNAME` record pointing directly to
`lucioaraujo.github.io` (without the repository name). Do not use wildcard DNS.
After propagation, enable HTTPS in GitHub Pages. The Actions deployment does
not require a `CNAME` file in this repository; GitHub stores the custom-domain
setting.

The public product pages describe implemented capabilities and available
downloads only. Development status, validation records and future work belong
in the repository's internal documentation, not the public feature overview.
The historical `relatorio-migracao.html` remains in the source checkout for
provenance, is marked `noindex`, and is excluded from the deployed artifact and
sitemap because it contains superseded review states. PD/web v0.28.1 remains
linked as a related instrument and historical reference.

## Browser app publication gate — 20 December 2026

The JUCE/WebAssembly app currently has a local build in `.local-build/web`; it
is not part of the live public artifact yet. The `navalha2-web` candidate now
builds the three WASM modules with Emscripten 4.0.10, stages them under `/web/`
and includes a localized home-page link. Do not treat this route as published
until the GitHub Actions build passes and the deployed HTTPS route is checked.

`packaging/web/stage-site.sh` now validates the required browser assets and
copies them to a fresh `site-dist/web/` route. The Pages workflow now calls this
helper after building the WASM modules and staging `docs/site/`.
Run `bash packaging/web/stage-site.sh --check-only .local-build/web` to check
the 19 required app assets without copying the build. Normal staging also
checks that EN/PT/FR/ES home pages link to the staged route.

The remaining publication work is:

- browser regression is now green in Chrome and Firefox 162.0.2 after the
  desktop layout adjustment; Safari remains a later platform check;
- run the new Emscripten build and Pages staging job on GitHub Actions; a manual
  dispatch defaults to build-only, while main-branch pushes deploy;
- verify deployed asset paths, WASM MIME type, AudioWorklet startup, audio/file
  permissions and one imported portable ZIP on the live HTTPS route.

After the user cleared swap, the host preflight reported 7 GiB available RAM,
154 MiB of 2 GiB swap in use and 910 GiB free disk. Chrome's targeted desktop
layout/control check passed at 1920×1006, including a real engine start from the
status control and all four localized labels. The fallback for browsers without
AudioWorklet is localized and disables the control. The 19 required browser
assets were staged and checked under
`.local-build/site-dist-web-20261226-meter-localized/web` (29 MB, 21 files
including the required assets). Firefox confirmed the connected status and
live meter localization in four languages, plus audio formats, library, ZIP,
take handoff and mastering flows. No CI workflow, public page or deployment has
been changed in this publication-prep step.

## Browser app validation — 28 December 2026

After the compact desktop layout change, the complete Chrome and Firefox
regressions passed. The Chrome suite includes the 1920×1006 geometry assertions,
full FORM controls, localized states, audio lifecycle and unsupported
AudioWorklet fallback; Firefox 162.0.2 passed its integrated format, ZIP,
memory/take, mastering, localization and audio lifecycle coverage. The CSS
source and local preview match, and all 19 required browser assets pass the
staging check.

This does not deploy the browser app. The local candidate includes the `/web/`
route and EN/PT/FR/ES home links, but the new Emscripten CI job has not yet run
on GitHub and the live HTTPS route has not been checked. The public site stays
unchanged until those gates pass. The currently published standalone and
plug-in downloads remain as documented above.

## Search and sharing metadata — `seo.py`

Since 29 Sep 2026. Every page carries a block between `<!-- SEO:INICIO -->`
and `<!-- SEO:FIM -->` before `</head>`: canonical, hreflang across the four
languages, Open Graph/Twitter (link previews) and schema.org JSON-LD (what the
site is, for search engines and AI readers). Title and description are read
from the page itself. It also writes `sitemap.xml` and `robots.txt` (this site
is the domain root). **Do not edit the block by hand:** change the
configuration at the top of `seo.py` and run `python3 seo.py` (`--verificar`
only checks). The share image is `assets/og-navalha2.jpg`, 1200×630, derived
from `assets/navalha2-juce-interface.jpg`. The same `seo.py` exists on every
RASGO family site; only the configuration differs. `relatorio-migracao.html`
gained a `<meta name="description">` taken from its own subtitle.
