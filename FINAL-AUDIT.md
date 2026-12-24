# BALLR Pune v3.0.0 — Final QA & Deployment Readiness Report

**Final Version:** `3.0.0`  
**Audit Date:** 2026-12-14  
**Prepared By:** Axentra Technologies  
**Project Status:** Unofficial Client Demonstration (`LAUNCH_MODE = false`, `SHOW_DEMO_NOTICE = true`, `noindex` enabled)  
**Environment Note:** Container includes Node.js (`v22+`), Python 3, `curl`, and `serve` on `http://127.0.0.1:3000/`, without headless Chromium/Playwright or physical mobile devices. Every test below is labeled **Passed**, **Failed**, or **Not Tested** strictly from verified evidence.

---

## 1. Executive Summary

The **BALLR Pune v3.0.0** static website (`index.html`, `css/*.css`, `js/*.js`) is clean, dependency-free in its export package (`BALLR-PUNE-V3.0-FINAL.zip`), passes all HTML/CSS/JS syntax checks and mocked-DOM functional assertions, and verified HTTP `200` responses across all `13` Google Drive image IDs and `4` Google Drive video IDs.

### Summary of Modified Files & Confirmed Fixes (Phase 7 + Final Cleanup)
- **`index.html`**:
  - Enabled `<meta name="robots" content="noindex, nofollow, noarchive">`, `<meta name="googlebot" content="noindex, nofollow">`, updated SEO `<title>` / `<meta name="description">` / OG / Twitter copy, and added BALLR logo favicons (`rel="icon"`, `rel="apple-touch-icon"`).
  - Enabled the discreet `#footer-demo-notice` disclaimer, added `aria-describedby` to all `6` required `#vip-form` fields, and removed decorative button CTA arrows (`.btn__arrow`, `.btn--arrow`, `.back-to-top__arrow`).
  - Hid confirmed-unavailable Linktree links (`data-linktree-link hidden` in Contact & Footer), removed `https://linktr.ee/Ballr.Pune` from JSON-LD `sameAs`, and standardized all Google Maps links (JSON-LD `hasMap`, Contact Address card, Contact map bar, `#contact-map-directions`, Footer) to `https://maps.app.goo.gl/ZrEFcSydBFXuTVes8`.
  - Removed the modal `"Switch to Drive Player"` button (`#media-modal-embed-toggle`), preconnected `https://drive.usercontent.google.com`, and added `controlslist="nodownload"` + `disablepictureinpicture` on video players.
- **`js/config.js`**: Preserved `LAUNCH_MODE = false`, enabled `SHOW_DEMO_NOTICE = true`, added `linktreeAvailable: false` (retaining original URL reference), standardized `googleMapsUrl` to `https://maps.app.goo.gl/ZrEFcSydBFXuTVes8`, preserved `googleBusinessProfileUrl` (`https://share.google/E1bQLxMKycA5fqieG`), routed video playback directly through `drive.usercontent.google.com/download`, and removed `drive.google.com/file/d/.../preview` iframe generation.
- **`js/main.js`**: Added `initExternalLinks()` to enforce `[data-linktree-link]` visibility and log a pre-launch warning when unavailable, added `getVideoStreamCandidates()` native `<video>` multi-stream retry (standard → CORS anonymous → fallback stream) with an in-modal still poster + Retry fallback (eliminating Drive iframes/redirects completely), added `aria-invalid` form validation state toggling, tightened `attachHeroStream()` stalled-video fallback timeout, and allowed `SITE_ASSETS` self-hosted icons to override prototype favicons.
- **`css/style.css`**: Raised `--text-muted` contrast from `#787880` to `#8c8c96` (`5.46:1` minimum WCAG AA ratio on `#141414`, `6.07:1` on `#050505`), removed button arrow styling, added `.contact-card__link[hidden]`, and styled `.modal__fallback` for on-site video retry.
- **`css/animations.css` & `css/responsive.css`**: Removed orphaned `.btn__arrow` / `.btn--arrow` / `.back-to-top__arrow` animation and mobile rules.
- **`robots.txt` & `.gitignore`**: Locked `robots.txt` to `Disallow: /` for demonstration protection and ignored `*.zip` artifacts in `.gitignore`.
- **`package.json` & `bun.lock` (Workspace Only)**: Updated `"version": "3.0.0"` with `"dev": "npx serve ."` solely to keep Google AI Studio's preview server running on port `3000`; both files (along with `node_modules/`) are excluded from `BALLR-PUNE-V3.0-FINAL.zip` so static hosting requires zero dependencies.

---

## 2. Visual Quality Findings

| Check | Severity | Status | Evidence / Notes |
|---|---|---|---|
| Design palette consistency (Midnight `#050505`, Charcoal `#0B0B0B`, Platinum `#F5F5F5`, Silver `#A1A1AA`, Champagne Gold `#C9A961`) | Low | **Passed** | Audited `css/style.css`; zero unapproved red colors (`#ff0000` / `#dc2626` / `#ef4444` / `#b91c1c` / `#991b1b`). |
| Button arrow cleanup & `[hidden]` Linktree suppression | Low | **Passed (Code Audit)** | Zero CTA `.btn__arrow` / `.back-to-top__arrow` markup or rules; `.contact-card__link[hidden]` enforces `display: none !important`. |
| Muted footer disclaimer contrast (`--text-muted` on `#0B0B0B` / `#141414`) | Medium | **Passed (Fixed)** | Previously `#787880` (`4.21:1` on `#141414`); updated to `#8c8c96` (`5.46:1` on `#141414`, `5.86:1` on `#0b0b0b`, `6.07:1` on `#050505`). |
| Live pixel rendering, typography kerning & animation frame smoothness | Medium | **Not Tested** | Requires real browser rendering (Chromium/Safari unavailable in container). |

---

## 3. Functionality Testing Results

All JS modules pass `node --check`. Runtime behavior was verified via a Node `vm` mocked-DOM harness against `index.html`:

| Feature | Status | Notes / Evidence |
|---|---|---|
| `node --check` syntax validation (`config.js`, `animations.js`, `main.js`) | **Passed** | Exit code `0` (`npm run lint` / `npm run build`). |
| HTTP static serving on `http://127.0.0.1:3000/` | **Passed** | Verified HTTP `200` on `/`, `/css/style.css`, `/js/main.js`. |
| Cinematic Preloader (`initPreloader`) | **Passed (Mocked DOM)** | Sets `.is-entered`, dismisses under `760ms` ceiling, respects `prefers-reduced-motion` and session storage. |
| Hero background video & fallback image (`initHeroMedia`) | **Passed (Mocked DOM)** | `ClubImages1.jpg` renders immediately (`fetchpriority="high"`); video reveals only on `loadeddata`/`canplay`, enforces `6s` stall timeout, respects Save-Data / `prefers-reduced-motion`. |
| `LAUNCH_MODE = false` & `initExternalLinks()` visibility | **Passed (Mocked DOM)** | Confirmed `#venue-info-strip`, `#experience`, `#events`, `#faq`, `#contact-map-frame`, and `[data-linktree-link]` remain `hidden`; matching nav/footer items hidden. |
| Hospitality inline reel & modal controls (`initHospitalityMedia`, `createMediaModalController`) | **Passed (Mocked DOM)** | Lazy-observes reel, cycles native `<video>` streams cleanly on-site with `controlsList="nodownload"` and in-modal poster Retry fallback (zero Drive iframe/redirect), restores focus on close. *(Live modal video playback not tested in real browser.)* |
| Guest gallery & lightbox (`initGuestGalleryAndLightbox`) | **Passed (Mocked DOM)** | Renders 7 tiles; opens/closes `#lightbox`, updates `1 / 7` → `2 / 7` counter, supports Escape, arrows, and swipe handlers. |
| VIP reservation form validation & WhatsApp handoff (`initVipForm`) | **Passed (Mocked DOM)** | Sets `aria-invalid="true"` on invalid submit, clears on valid submit, generates `https://wa.me/918298295000?text=...`, prevents double-submit. |
| Mobile navigation drawer, smart sticky bar & smooth anchor scroll | **Passed (Mocked DOM)** | Focus trap, body scroll lock, bfcache `pageshow` unlock, and VIP visibility bar hiding verified structurally; live touch gesture testing **Not Tested**. |
| Back-to-top button (`initBackToTop`) | **Passed (Mocked DOM)** | Listener attached cleanly; invokes `window.scrollTo({ top: 0 })`. |
| Event carousel (`PAST NIGHTS` / `#events-rail`) | **N/A (Removed)** | Archive highlights section and empty wrappers removed prior to Phase 7 per client request. |

---

## 4. Google Drive Media Verification Results

Every media ID in `js/config.js` was probed directly over HTTPS on `2026-12-14`:

| Original Filename | Drive File ID | Media Type | Website Section | Loading / HTTP Status | Playback Status | Fallback Status | Identified Limitations |
|---|---|---|---|---|---|---|---|
| `Logo.png` | `1T26Zigs8uqmWWvPLqQYjCznyrcJjR27e` | Image (`1062x1061`) | Preloader, Header, Footer, Favicon | **Passed** (`200 image/jpeg`, 29.8 KB at `=w800`, with & without Referer) | N/A | `attachImageFallback` (`thumbnail` → `s0` → `uc` → `.is-fallback`) | Drive `=w` endpoints depend on external availability. |
| `ClubImages1.jpg` | `1ambQIXLFEfYEDEkR6upO9kZA3yyvX4mU` | Image (`1600x1200`) | Hero Backdrop | **Passed** (`200 image/jpeg`, 130.1 KB at `=w800`) | N/A | Active immediate still backdrop + CSS fallback | Also unsuitable for `og:image` crawler scraping on Drive. |
| `ClubVideoLandscape1.mp4` | `18OJ42kOVh5FLiqixvug4M82cEPnJ3z43` | Video (`1000x720`) | Hero Video & Full-Screen Film Modal | **Passed** (`206 video/mp4` direct on `drive.usercontent.google.com`, `6,946,371 B` / `6.95 MB`) | Live browser decode **Not Tested** | Cycles native streams then reverts to `ClubImages1.jpg` backdrop or in-modal Retry fallback (zero Drive redirect) | `6.95 MB` exceeds ideal `< 6 MB` mobile target; Drive endpoints can throttle under heavy traffic. |
| `Food1.jpg` | `1WBrHC1mKLf6GKEvZl2drf_vWKMcB8dSG` | Image (`1440x1800`) | Hospitality (`#hospitality`) | **Passed** (`200 image/jpeg`, 77.3 KB at `=w800`) | N/A | `attachImageFallback` configured | Drive external dependency. |
| `BartenderLife.mp4` / Thumb | `1H8fXma8wSaXYTYpjRt6iC4folbC4MK8X` | Video + Poster (`960x720`) | Hospitality Inline Reel & Modal | **Passed** (`lh3` `200 image/jpeg`, 132.7 KB; `206 video/mp4` direct, `7.96 MB`) | Live browser decode **Not Tested** | Poster `bartender-fallback-img` + in-modal Retry fallback (zero Drive redirect) | `7.96 MB` video deferred until near viewport (`rootMargin: 260px`). |
| `Guests1.jpg` | `1JpbDjrGHAVlIWVEzEmpzzTf1VL_K_Gz1` | Image (`960x720`) | Guest Gallery (`#gallery`) | **Passed** (`200 image/jpeg`, 92.0 KB at `=w800`) | N/A | `attachImageFallback` + `.is-fallback` | Lower max natural width (`960px`); `srcset` properly clamped. |
| `Guests2.jpg` | `1NmcQ20coHDHe7v0wyQpVO16w2u4wfNcM` | Image (`1440x810`) | Guest Gallery (`#gallery`) | **Passed** (`200 image/jpeg`, 111.6 KB at `=w800`) | N/A | `attachImageFallback` + `.is-fallback` | Drive external dependency. |
| `Guests3.jpg` | `1N5ptUa_Ik7kPB47hMs29lcnHYBYc1sQb` | Image (`1440x1081`) | Guest Gallery (`#gallery`) | **Passed** (`200 image/jpeg`, 130.3 KB at `=w800`) | N/A | `attachImageFallback` + `.is-fallback` | Drive external dependency. |
| `Guests4.jpg` | `1gvZCuMteYdxUNk4EYaPS9nZ6gaQ7MBlK` | Image (`1440x1081`) | About Primary & Guest Gallery | **Passed** (`200 image/jpeg`, 103.1 KB at `=w800`) | N/A | `attachImageFallback` + `.is-fallback` | Shared across `#about` and `#gallery` (flagged for launch refresh). |
| `Guests5.jpg` | `1H7yxmXPk1DBibD_Grac_vGmXHH_wmFqL` | Image (`1440x1081`) | Guest Gallery (`#gallery`) | **Passed** (`200 image/jpeg`, 99.2 KB at `=w800`) | N/A | `attachImageFallback` + `.is-fallback` | Drive external dependency. |
| `Guest6.jpg` | `1JvXKJDVpxeXVT7PQotJeqomUmh_qx5N3` | Image (`1440x1081`) | About Secondary & Guest Gallery | **Passed** (`200 image/jpeg`, 111.5 KB at `=w800`) | N/A | `attachImageFallback` + `.is-fallback` | Shared across `#about` and `#gallery` (flagged for launch refresh). |
| `Guests7.jpg` | `10EkFx0LF4HHYbD666Kr-4mqGFWJpmWD6` | Image (`1440x1080`) | Guest Gallery (`#gallery`) | **Passed** (`200 image/jpeg`, 139.1 KB at `=w800`) | N/A | `attachImageFallback` + `.is-fallback` | Drive external dependency. |
| `MadManEvent.jpg` | `1Uxaa3LsTDG9jam_YPfp3vtoDaEzb_Y-4` | Image (`1600x1200`) | Preserved in `config.js` (unmounted) | **Passed** (`200 image/jpeg`, 108.0 KB at `=w800`) | N/A | Preserved in `MEDIA_IDS` | Unused after Past Nights archive removal. |
| `Openning.jpg` | `1ic6JF0LDbR18C7gwJ_nKR9ckGi_MNzS3` | Image (`1440x810`) | Preserved in `config.js` (unmounted) | **Passed** (`200 image/jpeg`, 106.6 KB at `=w800`) | N/A | Preserved in `MEDIA_IDS` | Unused after Past Nights archive removal. |
| `FakeWeddingEvent.mp4` | `1qoGFKNk05BTMaGkWYsvMjo5AkZ223Uwa` | Video (`720x1280`) | Preserved in `config.js` (unmounted) | **Passed** (`200 video/mp4`, `20.33 MB`; `/preview` `200`) | N/A | Preserved in `MEDIA_IDS` | Unused after Past Nights archive removal. |
| `ChetasEvent.mp4` | `17Tnm8K_KK0diT3VWgNBROwrigFF8rUix` | Video (`720x1280`) | Preserved in `config.js` (unmounted) | **Passed** (`200 video/mp4`, `9.28 MB`; `/preview` `200`) | N/A | Preserved in `MEDIA_IDS` | Unused after Past Nights archive removal. |

---

## 5. Responsive & Cross-Browser Testing Results

| Viewport / Environment | Type | Status | Notes |
|---|---|---|---|
| CSS Breakpoint Coverage (`320px`, `360px`, `375px`, `390px`, `414px`, `430px`, `768px`, `1024px`, `1280px`, `1440px`, `1920px`) | Static CSS Audit | **Passed (Code Audit)** | `css/responsive.css` and fluid `clamp()` tokens cover `320px` through `1920px+`, with `svh`/`dvh`, `viewport-fit=cover`, safe-area insets, and `overflow-x: clip`. |
| Google Chrome, Safari (macOS/iOS), Microsoft Edge, Firefox, Android Mobile, iPhone Mobile (Portrait & Landscape) | Live Browser & Device Testing | **Not Tested** | No browser engine or physical/emulated mobile devices exist inside this build container. Manual verification is required before client sign-off. |

---

## 6. Accessibility Findings

| Area | Severity | Status | Evidence |
|---|---|---|---|
| Semantic landmarks (`<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`) & skip link | Low | **Passed** | Verified in `index.html`. |
| Heading hierarchy (`h1` → `h2` → `h3` → `h4`) | Low | **Passed** | Verified 19 headings in `index.html` with zero skipped levels. |
| Image `alt` attributes & SVG `aria-label` | Low | **Passed** | All 9 static `<img>` tags and all dynamic gallery/experience `<img>` builders include descriptive `alt` text. |
| VIP Form Error Association (`aria-describedby` & `aria-invalid`) | Medium | **Passed (Fixed)** | Added `aria-describedby` to all 6 required fields in `index.html` and dynamic `aria-invalid` toggling in `js/main.js`. |
| Color contrast (`--text-muted` raised to `#8c8c96`) | Medium | **Passed (Fixed)** | All foreground/background pairs exceed WCAG AA `4.5:1` (`5.46:1` minimum on `#141414`, `18.69:1` primary text). |
| Keyboard focus traps (`mobile-menu`, `media-modal`, `lightbox`) & focus restoration | Low | **Passed (Mocked DOM)** | `trapFocusInDialog()`, Escape handlers, and `lastTrigger.focus()` verified. |
| Reduced motion (`prefers-reduced-motion: reduce`) | Low | **Passed** | Pauses autoplay/inline videos, disables scroll-reveal offsets/parallax, disables smooth scroll. |
| Screen reader live announcement testing (VoiceOver / NVDA / TalkBack) | Medium | **Not Tested** | Requires physical device/browser testing. |

---

## 7. Security & Privacy Findings

| Check | Severity | Status | Evidence |
|---|---|---|---|
| Exposed API keys, tokens, or hardcoded credentials | Critical | **Passed** | Zero secrets in HTML, CSS, JS, or config; no backend or Gemini API calls. |
| Unsafe DOM injection / XSS (`innerHTML` with user/external data) | High | **Passed** | Zero user-input `.innerHTML`; dynamic elements built via `createElement` + `textContent`; WhatsApp payload encoded via `encodeURIComponent`. |
| External link tabnabbing (`target="_blank"`) | Medium | **Passed** | 15 of 15 `target="_blank"` anchors in `index.html` include `rel="noopener noreferrer"`. |
| Personal data storage / tracking | Low | **Passed** | No cookies, analytics scripts, or form database storage; only `sessionStorage` flag `ballr_preloader_seen` for preloader UX. |

---

## 8. Performance Measurements & Benchmark Notes

| Metric / Asset | Measured Value / Target | Status | Notes |
|---|---|---|---|
| Local static codebase total size (excluding workspace `package.json`/`node_modules`) | `240,676 B` raw / **`53,094 B` (`51.8 KiB`) gzip** (`index.html` `11.80 KB` gz, CSS `14.89 KB` gz, JS `26.40 KB` gz) | **Passed (Measured)** | Zero bundler overhead, zero third-party JS SDKs. |
| Priority 1 Hero LCP image (`ClubImages1.jpg`) & preload | `=w480` `53.7 KB`, `=w800` `127.0 KB`, `=w1200` `237.1 KB`, `=w1600` `366.2 KB`; Logo `=w240` `6.4 KB` | **Passed (Measured)** | Preconnected (`lh3.googleusercontent.com`) + `<link rel="preload" imagesrcset="..." fetchpriority="high">`; preloader capped at `760ms`. |
| CLS prevention (`width`/`height` dimensions & aspect locks) | `8/8` visible static `<img>` + all dynamic gallery/experience cards carry explicit `width`/`height` | **Passed (Code Audit)** | Only `#lightbox-img` omits static `width`/`height` (populated dynamically before reveal inside fixed modal). |
| 60 FPS Animation & Scroll Pipeline (`css/animations.css`, `js/animations.js`) | `8/8` `@keyframes` and `15/15` motion transitions use `transform` / `opacity` / `clip-path` only; `0` layout reads inside `rAF` scroll frames | **Passed (Code Audit)** | Cached section/parallax bounds (`ResizeObserver`), diffed writes, `{ passive: true }` listeners, auto-disconnecting `IntersectionObserver` + `scrollend`. |
| Hero video payload size (`ClubVideoLandscape1.mp4`) | Measured `6,946,371 B` (`6.95 MB`) vs `< 6 MB` target; deferred via `preload="metadata"` & Save-Data/2G/3G guards | **Medium (Limitation)** | Acceptable for desktop broadband; compress below `6 MB` during pre-launch CDN migration. |
| Live Lighthouse LCP, CLS, INP & 60 FPS Frame Profiling | Targets: LCP `<= 2.5s`, CLS `<= 0.1`, INP `<= 200ms`, `60 FPS` on capable devices | **Not Tested** | Lighthouse / Chrome DevTools tracing unavailable in container (`Chromium` not installed). |

---

## 9. SEO & Unofficial Demonstration Readiness

| Item | Severity | Status | Evidence |
|---|---|---|---|
| Indexing protection (`noindex, nofollow, noarchive` + `googlebot` + `robots.txt` `Disallow: /`) | High | **Passed** | Active in `index.html` and `robots.txt` until official approval. Documented in `robots.txt` and `LAUNCH-CHECKLIST.md` as crawler directives only (not authentication/access control). |
| Discreet Axentra Technologies demonstration notice (`#footer-demo-notice`, `SHOW_DEMO_NOTICE = true`) | High | **Passed** | Visible in footer with muted legible styling (`#8c8c96`) and locked against accidental suppression until `LAUNCH_AUTHORIZATION` passes. |
| Unofficial demo `<title>`, `<meta name="description">`, OG & Twitter copy | Low | **Passed** | Updated to clearly distinguish the unofficial prototype (`52`-char title, `146`-char description, `og:site_name: BALLR Pune (Concept Demo)`, `twitter:card: summary`). |
| Favicon (`rel="icon"`, `rel="apple-touch-icon"`) | Low | **Passed** | Linked to verified BALLR logo (`1T26Zigs8uqmWWvPLqQYjCznyrcJjR27e=w240`, HTTP `200`); self-hosted override hooks ready in `SITE_ASSETS`. |
| Social sharing image (`1200x630` `og:image` / `twitter:image`) | Medium | **Pending Approval (Intentional)** | Omitted (`twitter:card: summary`) until a self-hosted, crawler-accessible `1200x630` JPG (`< 300 KB`) is configured in `SITE_ASSETS` with `ogImageApproved = true`; Drive URLs are blocked because social scrapers fail on them. |
| Canonical, `og:url`, and `NightClub` JSON-LD structured data | Medium | **Gated / Locked** | Removed unconditional static `NightClub` JSON-LD and duplicate inline `SITE_URL` script from `index.html`; `js/main.js` emits canonical, `og:url`, and verified `NightClub` JSON-LD only when `isAuthorizedProductionLaunch()` passes. |
| Accidental launch protection (`LAUNCH_AUTHORIZATION`) & Owner Checklist | High | **Passed** | Flipping `LAUNCH_MODE = true` or `SHOW_DEMO_NOTICE = false` alone cannot activate production SEO or expose unconfirmed content without all 4 `LAUNCH_AUTHORIZATION` approvals + HTTPS domain + `LAUNCH-CHECKLIST.md` sign-off. |

---

## 10. Business Information & External Links Verification

Confirmed & preserved:
- **Business Name:** `BALLR Pune`
- **Address:** `Mulik Capital, Opposite Trump Towers, Kalyani Nagar, Pune, Maharashtra 411014, India`
- **Phone & WhatsApp:** `+91 82982 95000` (`tel:+918298295000` + `https://wa.me/918298295000` → `302` to `api.whatsapp.com/send/`)
- **Instagram:** `https://www.instagram.com/ballr.pune/` — Active handle (`302` → Instagram login wall / `200`).
- **Google Maps Directions (Standardized Everywhere):** `https://maps.app.goo.gl/ZrEFcSydBFXuTVes8` — Redirected `302` to verified `Ballr - Pune` place at Mulik Capital, Kalyani Nagar (`index.html`, `#contact-map-directions`, JSON-LD `hasMap`, and `BUSINESS_INFO.googleMapsUrl`).
- **Google Business Profile Share Link (Preserved in Config):** `https://share.google/E1bQLxMKycA5fqieG` (`302` shortlink stored in `BUSINESS_INFO.googleBusinessProfileUrl`).

### External Link Resolution & Hidden Pre-Launch Items
1. **Resolved — Unavailable Linktree Hidden (`404`):** Both `https://linktr.ee/Ballr.Pune` and `https://linktr.ee/ballr.pune` returned HTTP `404` with `<title>Linktree | Page Not Found</title>`. Both anchors carry `data-linktree-link hidden`, `BUSINESS_INFO.linktreeAvailable` is `false`, `initExternalLinks()` hides them on boot, and the broken Linktree URL was removed from JSON-LD `sameAs`.
2. **Resolved — Standardized Google Maps Links:** All Contact, Footer, and JSON-LD Google Maps references now point consistently to `https://maps.app.goo.gl/ZrEFcSydBFXuTVes8`.
3. **Unverified Business Items (Safely Hidden via `LAUNCH_MODE = false`):** Opening hours, entry/cover/stag policies, dress code, parking/valet terms, cancellation policy, upcoming event schedule, VIP table codes/capacities/minimum spend, 4 distinct Experience photographs, and verified Google Maps embed iframe URL.

---

## 11. Remaining Bugs & External Service Limitations

- **Remaining Code Bugs:** None confirmed across static HTML/CSS/JS audits or mocked-DOM tests (`0` syntax errors, `0` console errors in mocked init). Live browser visual/behavioral verification remains **Not Tested** in-container.
- **External Service Limitations:**
  - **Google Drive Hosting:** Subject to rate limits, regional throttling, `6.95 MB` hero `.mp4` weight, and lack of reliable `og:image` crawler scraping by WhatsApp/Instagram.
  - **Linktree Profile:** `https://linktr.ee/Ballr.Pune` is currently returning `404` externally and remains hidden until an active URL is supplied.
  - **Google Maps Embed (`MAP_EMBED_CONFIRMED = false`):** Clean fallback card active until the confirmed embed URL is supplied.
  - **No Live Browser Engine in Container:** Physical device and Lighthouse verification must be completed externally prior to public launch.

---

## 12. Deployment Readiness, GitHub / Vercel & ZIP Package

- **Static Package Ready (`BALLR-PUNE-V3.0-FINAL.zip`):** Contains only zero-dependency static files (`index.html`, `css/`, `js/`, `robots.txt`, `README.md`, `FINAL-AUDIT.md`, `.gitignore`). `package.json`, `bun.lock`, and `node_modules/` are intentionally excluded from the archive while remaining in the workspace for Google AI Studio preview support.
- **GitHub Pages:** Upload extracted ZIP files → **Settings → Pages → Deploy from a branch (`main` / root)**. Keep `noindex` + `SHOW_DEMO_NOTICE = true` intact until client sign-off.
- **Vercel:** Upload extracted ZIP or connect GitHub repo → **Framework Preset: Other**, blank **Build Command**, **Output Directory: `.`**, zero environment variables.

### Recommended Next Actions (Prioritized)
1. **[High]** Run live cross-browser & device QA (Chrome, Safari, Edge, Firefox, Android, iOS Safari) at `320px`–`1920px` and capture Lighthouse metrics.
2. **[Medium]** Confirm active Linktree URL (if desired), venue hours/policies, weekly schedule, Experience photos, VIP table zones, and Google Maps embed `src` with BALLR Pune management.
3. **[Medium]** Export & migrate Google Drive media to self-hosted CDN (WebP images, `< 6 MB` hero `.mp4`, `1200x630` `og:image`).
4. **[Critical — Only After Client Sign-Off]** Set `LAUNCH_MODE = true`, `SHOW_DEMO_NOTICE = false`, update `SITE_URL` + `SITE_ASSETS`, remove `noindex` meta tags, and set `Allow: /` in `robots.txt`.
