# BALLR Pune — Owner Approval & Launch Control Checklist

**Current Status:** Unofficial Client Demonstration Prototype (Axentra Technologies)  
**Indexing:** Disabled (`noindex, nofollow, noarchive` + `robots.txt` `Disallow: /`)  
**Production Launch Gate (`isAuthorizedProductionLaunch()`):** Locked (`false`)

> **Important Security Note — Crawler Directives Are Not Access Control:**  
> `robots.txt` (`Disallow: /`) and `<meta name="robots" content="noindex, nofollow, noarchive">` only instruct compliant search engines not to crawl or index URLs. They do **not** restrict HTTP access, hide files from direct links, or provide authentication. If the staging demonstration must remain private prior to launch, enable host/platform-level access control (password protection, private deployment access, or IP allowlisting).

---

## 1. Brand Authorization & Legal Sign-Off

- [ ] **Written Owner Approval:** Obtain written authorization from **BALLR Pune** management to transition this prototype into the official venue website.
- [ ] **Demo Disclaimer Decision (`SHOW_DEMO_NOTICE`):** Obtain written confirmation to remove the footer prototype notice (`#footer-demo-notice`) presented by Axentra Technologies, then set `SHOW_DEMO_NOTICE = false` in `js/config.js`.
- [ ] **Authorization Lock (`js/config.js`):** Set `LAUNCH_AUTHORIZATION.brandAuthorized = true` only after written sign-off.
- [ ] **Celebration & Corporate Gate (`CELEBRATION_ENQUIRIES`):** Confirm whether `#celebrate` (Birthday Celebrations, Private Parties, Corporate Gatherings, Other Special Occasions) is authorized for public launch. Keep `CELEBRATION_ENQUIRIES.confirmedForLaunch = false` unless management explicitly approves those enquiry categories (`LAUNCH_MODE = true` automatically hides `#celebrate` while `confirmedForLaunch` is `false`).

---

## 2. Media Permissions & Asset Migration

- [ ] **Written Media Rights Confirmation:** Verify written permission from BALLR Pune management and photographers/videographers for every image, emblem, and video clip.
- [ ] **Export Google Drive Prototype Media:** Download originals from the verified asset folder and migrate off Google Drive endpoints before high-traffic public launch.
- [ ] **Hero Video Compression:** Transcode `ClubVideoLandscape1.mp4` (currently `6.95 MB` on Drive) to 720p H.264 `.mp4` under `6 MB` for reliable mobile autoplay.
- [ ] **Experience Section Photographs (4 Distinct Stills):** Supply and verify 4 unique high-resolution photographs replacing `TODO_EXPERIENCE_*` placeholders in `MEDIA_IDS.experiencePhotos` (`residentDjs`, `nightlifeEntertainment`, `vipTables`, `culinaryMixology`).
- [ ] **Deduplicate About & Gallery Images:** Supply distinct photographs for `#about` so `Guests4.jpg` and `Guest6.jpg` are not repeated across `#about` and `#gallery`.
- [ ] **Configure Self-Hosted / CDN Mode (`js/config.js`):** Generate responsive `.webp` variants (`480w`, `800w`, `1200w`, `1600w`), set `MEDIA_HOST.mode = 'cdn'`, set `MEDIA_HOST.cdnBaseUrl`, update `MEDIA_IDS` to clean filenames, and set `LAUNCH_AUTHORIZATION.mediaPermissionConfirmed = true`.

---

## 3. Confirmed Venue Information

Do **not** set `LAUNCH_AUTHORIZATION.venueDetailsConfirmed = true` until every placeholder below is replaced with management-approved copy (never invent hours, pricing, ratings, capacity, or schedules):

- [ ] **Verified Core Details (Preserved):**
  - Name: `BALLR Pune`
  - Address: `Mulik Capital, Opposite Trump Towers, Kalyani Nagar, Pune, Maharashtra 411014, India`
  - Phone & WhatsApp Concierge: `+91 82982 95000` (`tel:+918298295000`, `https://wa.me/918298295000`)
  - Instagram: `https://www.instagram.com/ballr.pune/`
  - Google Maps Directions: `https://maps.app.goo.gl/ZrEFcSydBFXuTVes8`
- [ ] **Venue Essentials Strip (`BUSINESS_INFO.venueInfo`):** Confirm operating hours, entry/cover policy, and dress code wording.
- [ ] **FAQ Answers (`FAQ_ITEMS`):** Confirm exact management wording for Entry Policy, Stag Entry, Dress Code, Parking & Valet, Table Minimum Spend, and Cancellation Policy.
- [ ] **Weekly Schedule (`UPCOMING_EVENTS`):** Replace `TODO` event titles, artists, dates, and entry notes with confirmed programming (or leave `UPCOMING_EVENTS = []` if the weekly schedule should stay hidden).
- [ ] **VIP Floor Plan (`VIP_FLOOR_ZONES`):** Confirm real table zone codes, capacities, and minimum spend policies (`confirmed: true`), or leave `confirmed: false` so neutral `VIP_FALLBACK_ZONES` cards remain active.
- [ ] **Google Maps Embed (`MAP_EMBED_CONFIRMED`):** Paste the real Google Maps `Share > Embed a map` `<iframe>` URL into `BUSINESS_INFO.mapEmbedUrl` and set `MAP_EMBED_CONFIRMED = true`.
- [ ] **Linktree Status (`BUSINESS_INFO.linktreeAvailable`):** Keep `false` while `https://linktr.ee/Ballr.Pune` returns HTTP `404`. Enable only if BALLR Pune launches a verified active profile.
- [ ] **Authorization Lock (`js/config.js`):** Set `LAUNCH_AUTHORIZATION.venueDetailsConfirmed = true`.

---

## 4. Social Sharing (`1200 x 630`) & SEO Metadata Approval

- [ ] **Create Approved `1200 x 630` Social Image:** Export a self-hosted, crawler-accessible JPG (`1200 x 630` px, `< 300 KB`). **Do not** use a Google Drive or `googleusercontent.com` URL because WhatsApp, Instagram, and X scrapers fail reliably on Drive URLs.
- [ ] **Upload Brand Icons:** Host clean `favicon.ico` / PNG and `180 x 180` `apple-touch-icon.png` on the production domain, then populate `SITE_ASSETS.faviconUrl` and `SITE_ASSETS.appleTouchIconUrl` in `js/config.js` and update static `<link rel="icon">` / `<link rel="apple-touch-icon">` in `index.html`.
- [ ] **Configure `SITE_ASSETS` (`js/config.js`):** Populate `SITE_ASSETS.ogImageUrl`, verify `ogImageAlt`, and set `SITE_ASSETS.ogImageApproved = true`.
- [ ] **Replace Unofficial Demo Titles & Descriptions (`index.html`):** Update `<title>`, `<meta name="description">`, `og:title`, `og:description`, `og:site_name`, `twitter:title`, and `twitter:description` from *"Unofficial Concept Demo"* copy to final management-approved copy (`30–60` char title, `120–160` char description).
- [ ] **Validate Social Cards After Deployment:** Test the live production URL with Meta Sharing Debugger, WhatsApp preview, X/Twitter card preview, and Google Rich Results Test (`NightClub` JSON-LD).
- [ ] **Authorization Lock (`js/config.js`):** Set `LAUNCH_AUTHORIZATION.socialMetadataApproved = true`.

---

## 5. Production Domain & Indexing Activation (Final Step)

Flipping `LAUNCH_MODE = true` alone is intentionally blocked by `isAuthorizedProductionLaunch()`. Complete these final steps together **only** when Sections 1–4 are complete:

1. **Set Approved Domain (`js/config.js`):** Set `LAUNCH_AUTHORIZATION.productionDomainUrl` to the live HTTPS URL (e.g. `'https://ballrpune.com/'`). Preview/localhost/`TODO`/`run.app` origins are rejected by `isValidProductionDomain()`.
2. **Unlock Launch Gate (`js/config.js`):** Confirm `LAUNCH_MODE = true`, `SHOW_DEMO_NOTICE = false`, and all four `LAUNCH_AUTHORIZATION` booleans are `true`.
   - `js/main.js` will automatically inject `<link rel="canonical">`, `og:url`, `og:image` (+ dimensions/alt, switching `twitter:card` to `summary_large_image`), and verified `NightClub` JSON-LD (`@type: "NightClub"`, address, telephone, `hasMap`, `sameAs`, and `url`).
   - Only add `openingHoursSpecification` or other Schema.org properties if confirmed in writing by management—never emit unverified hours, ratings, reviews, capacity, or awards.
3. **Enable Search Indexing (`index.html` & `robots.txt`):**
   - Remove `<meta name="robots" content="noindex, nofollow, noarchive" />` and `<meta name="googlebot" content="noindex, nofollow" />` from `index.html`.
   - Update `robots.txt` from `Disallow: /` to `Allow: /`.
4. **Post-Launch Verification:** Confirm HTTP `200` on `/robots.txt`, canonical URL, `og:image`, and zero `[BALLR Pune]` console launch-lock warnings in DevTools.
