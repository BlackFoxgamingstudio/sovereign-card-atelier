# Sovereign Card Atelier

Luxury printable greeting card showcase, **6-step interactive Card Design Wizard** (powered by your own Google Gemini API key right in the browser), and **Atelier Card Shop** built as a zero-backend static site for **GitHub Pages**.

## Live Features

1. **Flagship Card Showcase (`#showcase` — Default `index.html`)**
   - Opens with the **Merry Christmas, Mom — \$150 Casino Night Edition** card featuring hand-painted watercolor evergreen & playing-card suit artwork, an interactive 3D cover flip revealing the **Official Holiday Casino Pass (\$150)** inside left, and a heartfelt letter inside right.
   - Includes instant customization (`Recipient`, `Gift Amount`, `Favorite Casino`, `Signature`, `Ivory Cotton / Emerald Velvet`), 1-click **US Letter Half-Fold Print**, and direct pre-rendered vector PDFs (`pdf/Mom_Christmas_Card_2026_Home_HalfFold_USLetter.pdf` & `pdf/Mom_Christmas_Card_2026_ProPrint_5x7_Bleed.pdf`).
2. **6-Step Guided Design Wizard (`#wizard`)**
   - **Step 1 — Occasion & Voice:** Choose occasion, recipient, tone, first-person voice (`I` / `We`), and signature style.
   - **Step 2 — Keepsake Gift / Voucher Pass:** Optional inside-left VIP pass with custom value, subtitle, explanation, and 3-column house rules.
   - **Step 3 — Gemini AI Studio (BYOK) & Custom Artwork:** Connect your own Google AI Studio Gemini API key (`sessionStorage` by default, or opt-in `localStorage` — never uploaded or committed), test live model availability (`/v1beta/models`), generate structured JSON card copy (`gemini-helium` / `gemini-4-neon` / `gemini-3.5-flash-lite`) and custom artwork (`gemini-nano-banana-2.1` / `gemini-nano-banana-3`), or choose curated SVG motifs / upload your own image with automatic HTML5 Canvas light-paper alpha removal.
   - **Step 4 — Paper Stock & Typography:** 6 cardstock palettes (`Ivory Cotton`, `Emerald Velvet`, `Burgundy Reserve`, `Porcelain Slate`, `Champagne Linen`, `Midnight Obsidian`), 4 font pairings, border frame options, and emblem strips.
   - **Step 5 — Line-by-Line Editor:** Edit every front, medallion, letter, closing, and back colophon field with real-time 3D preview.
   - **Step 6 — Publish, Share & Export:** Publish directly into the live **Card Shop** (`IndexedDB`), copy portable shareable `#share=...` links, export `.sovereigncard.json`, or print half-fold US Letter duplex.
3. **Atelier Card Shop & Shopping Bag (`#shop`)**
   - Browse curated luxury cards alongside every custom card you design & publish.
   - Filter by occasion or **Published by You**, search, sort, open any card in a **3D Quick-View Inspector**, **Remix** any card into the Wizard, add digital or luxury linen print editions to the **Shopping Bag**, apply promo codes (`CHRISTMAS2026` / `MOMLOVE`), and complete checkout for instant print & order records.

## Local Preview & Tests

Because `index.html` uses standard ES Modules (`<script type="module">`), serve the repository root over HTTP locally:

```bash
python3 -m http.server 8123
# Open http://localhost:8123/
```

Run automated tests:

```bash
node tests/test_unit_logic.mjs
python3.11 tests/e2e_playwright_suite.py
```

## Deploying to GitHub Pages

1. Push the repository to GitHub (`main` branch).
2. Enable **Settings → Pages → Deploy from a branch (`main` / `/ (root)`)**.
3. Open `https://<owner>.github.io/<repo>/`.
