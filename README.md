# BALLR Pune — Signature Luxury Experience (v4.0.0)

**Status:** Unofficial Client Demonstration Prototype (Search Indexing Disabled via `noindex` & `robots.txt`)  
**Developed & Presented By:** Axentra Technologies

---

## Project Overview

A minimal, cinematic luxury website demonstration for **BALLR Pune** (Mulik Capital, Opposite Trump Towers, Kalyani Nagar, Pune). Built cleanly with pure **HTML5**, **CSS3**, and **Vanilla JavaScript ES Modules**—requiring zero frontend frameworks, bundlers, backend servers, databases, or paid runtime APIs.

> **Demonstration Disclaimer:** This project is an unofficial client demonstration created by **Axentra Technologies**. All authentic BALLR Pune media assets remain the property of their respective owners. Search engine indexing is intentionally disabled until official written approval from BALLR Pune management.

> **Access Control Notice Before Sharing:** `<meta name="robots" content="noindex, nofollow, noarchive">` and `robots.txt` (`Disallow: /`) instruct compliant search crawlers not to index the site, but they do **not** protect URLs from direct HTTP access. Host this demonstration behind password protection, private preview access, or IP restrictions before sharing externally.

---

## Static Architecture & Technology Stack

- **Markup (`index.html`):** Semantic HTML5 document with unofficial-demo metadata (`title`, `description`, `og:*`, `twitter:card="summary"`), `noindex, nofollow, noarchive` directives, `<noscript>` fallback, and an inline SVG venue schematic gated behind confirmation. Canonical URL, `og:url`, `1200x630` `og:image`, and `NightClub` JSON-LD remain suppressed until authorized production launch (`isAuthorizedProductionLaunch()`).
- **Styling (`css/style.css`, `css/animations.css`, `css/responsive.css`):** Consolidated CSS design tokens (`Midnight Black #050505`, `Charcoal #0B0B0B`, `Platinum #F5F5F5`, `Silver #A1A1AA`, selective `Champagne Gold #C9A961`), 8px spacing scale, responsive `clamp()` typography, GPU-composited `transform`/`opacity`/`clip-path` motion, `prefers-reduced-motion` support, and responsive breakpoints tested at stylesheet level from `320px` to `1920px+`.
- **Scripting (`js/config.js`, `js/animations.js`, `js/main.js`):** Vanilla ES Modules managing dual-lock launch controls (`LAUNCH_MODE` + `LAUNCH_AUTHORIZATION`), centralized Google Drive media resolution and fallback chains, passive cached-bounds `requestAnimationFrame` scroll orchestration, desktop-only reduced parallax, celebration category preselection, accessible gallery lightbox & media modal, and WhatsApp VIP enquiry message preparation.
- **Zero Production Runtime Dependencies:** The standalone static export (`BALLR-PUNE-V4.0-FINAL.zip`) contains zero `package.json`, `bun.lock`, or `node_modules/` and runs directly on any static HTTP host (`python3 -m http.server`, GitHub Pages, or Vercel). In the Google AI Studio workspace only, `package.json` (`serve@^14.2.8`) and `bun.lock` remain solely to keep AI Studio's preview server (`npm run dev` on port `3000`) operational.

---

## File Structure

### Standalone Static Deliverable (`BALLR-PUNE-V4.0-FINAL.zip`)

```text
BALLR-PUNE-V4.0-FINAL/
├── index.html              # Semantic HTML5 document, noindex/demo SEO meta & <noscript> fallback
├── css/
│   ├── style.css           # Consolidated 4.0 design tokens, sections, VIP desk, modals & footer
│   ├── animations.css      # .js-gated preloader, hero entrance, reveal masks & reduced motion
│   └── responsive.css      # Responsive rules covering 320px–1920px+ viewports & touch targets
├── js/
│   ├── config.js           # Dual-lock LAUNCH_AUTHORIZATION, MEDIA_HOST, 16 Drive IDs & venue config
│   ├── animations.js       # Session preloader, cached-bounds rAF scroll scheduler & IntersectionObserver
│   └── main.js             # Media fallbacks, video playback, gallery lightbox, celebration & VIP form
├── BALLR-V4-FINAL-AUDIT.md # Phase 10 final optimization, QA, media, accessibility & launch audit
├── LAUNCH-CHECKLIST.md     # Owner approval checklist & dual-lock production launch steps
├── README.md               # Architecture, preview instructions, limitations & deployment guide
├── robots.txt              # Crawler disallow directive (Disallow: /) for unofficial demonstration
└── .gitignore              # Git ignore rules (node_modules, logs, OS artifacts, *.zip)
```

*(Workspace-only files `package.json`, `bun.lock`, and `FINAL-AUDIT.md` from v3.0.0 are excluded from `BALLR-PUNE-V4.0-FINAL.zip` so static deployments require zero dependencies or build tools.)*

---

## Preview & Local Running Instructions

Because the site uses native ES Modules (`<script type="module">`), it must be served over HTTP/HTTPS rather than opened directly via `file://`.

### 1. Google AI Studio Preview (Workspace)

Google AI Studio runs `npm run dev` (which launches `npx serve .` via `package.json` on port `3000`):

```bash
npm run dev
```

### 2. Standalone Local Preview (Extracted `BALLR-PUNE-V4.0-FINAL.zip`)

Requires only **Python 3** (zero `npm install`, zero build step, zero `node_modules`):

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

---

## Google Drive Media Configuration

All visual media routes through `resolveMediaUrl()` in `js/config.js`, governed by `MEDIA_HOST.mode = 'drive'`. All 16 original Google Drive file IDs remain preserved:

- Responsive `srcset` URLs (`480w`, `800w`, `1200w`, `1600w`) are clamped to natural image bounds via `MEDIA_IMAGE_SPECS` and guarded by `attachImageFallback()` (`lh3.googleusercontent.com` → `drive.google.com/thumbnail` → `drive.google.com/uc` → styled CSS fallback).
- Hero backdrop (`ClubImages1.jpg`, `fetchpriority="high"`) renders immediately, while `ClubVideoLandscape1.mp4` (`6.95 MB`) streams progressively only when reduced-motion and `Save-Data` constraints allow, protected by a `6s` stall timeout and full-screen audio modal.
- Hospitality mixology reel (`BartenderLife.mp4`, `7.96 MB`) stays poster-first inline and loads video only on explicit user interaction inside `#media-modal`.

### Migrating to Self-Hosted / CDN Assets Before Production Launch

1. **Export:** Download the verified originals from the BALLR Pune Google Drive folder.
2. **Optimize:** Export responsive `.webp` sizes (`480w`–`1600w`), transcode `ClubVideoLandscape1.mp4` to 720p H.264 `< 6 MB` for reliable mobile autoplay, and export a self-hosted `1200x630` JPG (`< 300 KB`) for `og:image`.
3. **Configure (`js/config.js`):** Upload to your CDN/static assets folder, set `MEDIA_HOST.mode = 'cdn'`, set `MEDIA_HOST.cdnBaseUrl`, update `MEDIA_IDS` to clean filenames, and populate `SITE_ASSETS`.

---

## Celebration & VIP Concierge Enquiry Behavior

- **Celebration Categories (`#celebrate`):** Presents proposed enquiry categories (*Birthday Celebrations*, *Private Parties*, *Corporate Gatherings*, and *Other Special Occasions*) without invented packages, capacities, or pricing. Selecting any card scrolls smoothly to `#vip` and preselects the matching `#reservation-type` option.
- **VIP Enquiry Form (`#vip-form`):** Validates full name, `+91`/10-digit mobile number, non-past date, preferred arrival time, positive guest count, and enquiry category with `aria-invalid` and `aria-describedby` feedback. Submitting does **not** confirm a booking or send messages automatically—it generates an interactive handoff card (`#vip-handoff`) with an encoded `https://wa.me/918298295000?text=...` preview that opens WhatsApp only when clicked by the visitor.

---

## Measured Code Footprint (v4.0.0)

Core static asset payload after Phase 10 cleanup:

| File | Raw Size | Gzipped Size |
|---|---|---|
| `index.html` | `65,211 B` | `12,048 B` |
| `css/style.css` | `74,538 B` | `11,447 B` |
| `css/animations.css` | `11,439 B` | `2,784 B` |
| `css/responsive.css` | `12,944 B` | `2,828 B` |
| `js/config.js` | `22,303 B` | `7,774 B` |
| `js/animations.js` | `17,216 B` | `5,062 B` |
| `js/main.js` | `93,668 B` | `22,023 B` |
| **Total Core Bundle** | **`297,319 B`** | **`63,966 B` (`62.5 KiB`)** |

---

## Known Limitations

- **External Google Drive Streaming:** Media currently streams from Google Drive endpoints, which remain subject to external bandwidth throttling and Drive availability; CDN migration is required prior to public launch.
- **Pending Social Preview Image (`og:image`):** `og:image` and `twitter:image` remain omitted (`twitter:card="summary"`) until a self-hosted `1200x630` JPG (`< 300 KB`) is hosted on the approved domain, as WhatsApp/Instagram scrapers fail reliably on Drive URLs.
- **Pre-Launch Gated Sections:** With `LAUNCH_MODE = false`, `#venue-info-strip`, `#experience`, `#events`, `#faq`, and `#contact-map-frame` remain hidden until confirmed venue data replaces `TODO` entries, and neutral VIP seating cards appear instead of the gated SVG floor plan.
- **Linktree (`404`):** `https://linktr.ee/Ballr.Pune` returned HTTP `404`; all `[data-linktree-link]` anchors stay hidden (`BUSINESS_INFO.linktreeAvailable = false`).
- **Crawler Directives vs. Access Control:** `robots.txt` (`Disallow: /`) and `noindex` are advisory for search bots, not authentication. Keep any shared staging URL behind platform password protection or private access controls.
- **No Live Browser Engine in Container:** Visual rendering, scroll frame timings, Lighthouse Core Web Vitals, touch swipe physics, and screen-reader announcements remain **Not Tested** in live desktop/mobile browsers inside this build container.

---

## Owner Approval Checklist Reference

Before lifting demonstration restrictions or launching publicly, complete every item in **`LAUNCH-CHECKLIST.md`**:

1. Obtain written authorization from BALLR Pune management (`LAUNCH_AUTHORIZATION.brandAuthorized`, `SHOW_DEMO_NOTICE`).
2. Confirm media permissions, migrate off Google Drive, supply 4 unique `#experience` stills, deduplicate `#about` / `#gallery` imagery, and compress `ClubVideoLandscape1.mp4` (`< 6 MB`).
3. Confirm all venue hours, entry rules, dress code, FAQ copy, programming, VIP floor zones, and Google Maps embed URL (`MAP_EMBED_CONFIRMED`).
4. Host `1200x630` `og:image`, brand icons, final titles/descriptions, valid HTTPS `productionDomainUrl`, flip `LAUNCH_MODE = true` with all four `LAUNCH_AUTHORIZATION` flags, remove `noindex`, and switch `robots.txt` to `Allow: /`.

---

## Future Deployment Instructions

### GitHub Pages

1. Extract `BALLR-PUNE-V4.0-FINAL.zip` into a private repository while demonstration status applies.
2. Confirm `node_modules/`, `package.json`, `bun.lock`, and `*.zip` are absent.
3. Push `index.html`, `css/`, `js/`, `robots.txt`, `README.md`, `LAUNCH-CHECKLIST.md`, `BALLR-V4-FINAL-AUDIT.md`, and `.gitignore`.
4. Under **Settings → Pages**, deploy from branch `main` (`/ (root)`), behind private/access-controlled preview until owner approval.

### Vercel (Zero-Build Static)

1. Extract `BALLR-PUNE-V4.0-FINAL.zip` and import or upload to Vercel (with Vercel Deployment Protection enabled during client review).
2. Set **Framework Preset** to `Other`, leave **Build Command** blank, and set **Output Directory** to `.`.
3. Connect an official domain and unlock `LAUNCH_MODE` / indexing only after written BALLR Pune approval.
