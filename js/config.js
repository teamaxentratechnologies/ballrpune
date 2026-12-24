/**
 * BALLR Pune — Centralized Media & Business Configuration
 *
 * MEDIA HOSTING NOTE: Google Drive links are for the prototype only; before launch,
 * replace them with self-hosted or CDN files (WebP/AVIF images, 720p MP4/WebM under 6MB for the hero).
 */

export const LAUNCH_MODE = false;
export const SHOW_DEMO_NOTICE = true;
export const MAP_EMBED_CONFIRMED = false;

/**
 * Dual-Lock Production Launch Authorization Gate.
 * Toggling `LAUNCH_MODE = true` alone will NOT enable production SEO, canonical URLs,
 * NightClub JSON-LD, or hide the unofficial prototype disclaimer. Every approval flag
 * below must be confirmed in writing alongside a verified HTTPS production domain.
 */
export const LAUNCH_AUTHORIZATION = {
  brandAuthorized: false,
  mediaPermissionConfirmed: false,
  venueDetailsConfirmed: false,
  socialMetadataApproved: false,
  productionDomainUrl: '' // e.g. 'https://ballrpune.com/' — must be an approved HTTPS origin
};

export const MIN_INFO_ITEMS = 3;
export const MIN_FAQ_ITEMS = 3;

export const INTERNAL_NOTE_PATTERN = /confirm with venue|\bTODO\b|TODO_|placeholder/i;

const PREVIEW_OR_DRIVE_HOST_PATTERN =
  /drive\.google\.com|googleusercontent\.com|localhost|127\.0\.0\.1|ais-dev|ais-pre/i;

const DEFAULT_AGE_POLICY = 'Valid government photo ID required. Right of admission reserved.';

/**
 * Media hosting configuration.
 * Keep mode: 'drive' for prototype links; switch mode to 'cdn' and set cdnBaseUrl
 * after exporting & uploading WebP images and MP4 videos to your own host/CDN.
 */
export const MEDIA_HOST = {
  mode: 'drive', // 'drive' | 'cdn'
  cdnBaseUrl: '',
  /**
   * Optional per-video CDN streaming sources (leave empty until approved assets
   * are uploaded to a range-capable CDN such as Cloudflare R2/Stream, Mux, or Bunny).
   * Example entry shape when migrating a video off Google Drive:
   *   [MEDIA_IDS.heroVideos.landscape1]: {
   *     hls: 'https://<your-cdn>/hero/master.m3u8',
   *     sources: [
   *       { url: 'https://<your-cdn>/hero/hero-720p.mp4', width: 1280, height: 720, type: 'video/mp4' },
   *       { url: 'https://<your-cdn>/hero/hero-1080p.mp4', width: 1920, height: 1080, type: 'video/mp4' }
   *     ]
   *   }
   */
  videoSources: {}
};

/**
 * Centralized HTML5 video playback thresholds & buffering behavior.
 * Tuned to avoid premature failures on mobile networks and slow initial TTFB
 * while still surfacing honest fallback UI on dead connections.
 */
export const VIDEO_PLAYBACK_CONFIG = {
  heroInitialTimeoutMs: 12000,
  heroProgressGraceMs: 8000,
  heroMaxLoadMs: 30000,
  modalInitialTimeoutMs: 18000,
  modalProgressGraceMs: 12000,
  modalBufferingNoticeMs: 2500,
  modalMaxLoadMs: 45000,
  retryDelayMs: 650,
  failureCooldownMs: 60000,
  maxTransientRetries: 1,
  heroPreload: 'metadata',
  modalPreload: 'auto'
};

/**
 * Social Sharing & Brand Icon Assets (Pending Approved Self-Hosted Files).
 * `ogImageUrl` must resolve to an approved, crawler-accessible 1200x630 JPG (under 300 KB).
 * Google Drive URLs are intentionally excluded because WhatsApp, Instagram, and social
 * link crawlers do not reliably scrape Google Drive endpoints.
 */
export const SITE_ASSETS = {
  ogImageUrl: '',
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageMimeType: 'image/jpeg',
  ogImageMaxSizeKb: 300,
  ogImageAlt: 'BALLR Pune — Luxury Nightlife & VIP Hospitality in Kalyani Nagar',
  ogImageApproved: false,
  faviconUrl: '',
  appleTouchIconUrl: ''
};

export function isValidPublicAssetUrl(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || INTERNAL_NOTE_PATTERN.test(trimmed)) return false;
  if (PREVIEW_OR_DRIVE_HOST_PATTERN.test(trimmed)) return false;
  return /^(https:\/\/|\/(?!\/)|\.\/)/i.test(trimmed);
}

export function isValidProductionDomain(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || INTERNAL_NOTE_PATTERN.test(trimmed)) return false;
  if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(?:\/.*)?$/i.test(trimmed)) return false;
  return !/drive\.google\.com|googleusercontent\.com|localhost|127\.0\.0\.1|example\.com|ais-dev|ais-pre|\.run\.app/i.test(
    trimmed
  );
}

export function isAuthorizedProductionLaunch() {
  return (
    LAUNCH_MODE === true &&
    SHOW_DEMO_NOTICE === false &&
    LAUNCH_AUTHORIZATION.brandAuthorized === true &&
    LAUNCH_AUTHORIZATION.mediaPermissionConfirmed === true &&
    LAUNCH_AUTHORIZATION.venueDetailsConfirmed === true &&
    LAUNCH_AUTHORIZATION.socialMetadataApproved === true &&
    isValidProductionDomain(LAUNCH_AUTHORIZATION.productionDomainUrl)
  );
}

/**
 * Single centralized media URL resolver.
 * Route every image, thumbnail, poster, and video URL through this function
 * so swapping Google Drive for a self-hosted CDN requires editing only MEDIA_HOST.
 */
export function resolveMediaUrl(
  id,
  { kind = 'image', variant = 'sized', width = 1600 } = {}
) {
  if (!id) return '';

  if (MEDIA_HOST.mode === 'cdn') {
    const base = (MEDIA_HOST.cdnBaseUrl || '').replace(/\/+$/, '');
    const cleanId = String(id)
      .replace(/^\/+/, '')
      .replace(/\.(webp|avif|jpe?g|png|mp4|webm|m3u8)$/i, '');
    const prefix = base ? `${base}/${cleanId}` : cleanId;

    if (kind === 'video') {
      return `${prefix}.mp4`;
    }

    const targetWidth = variant === 'hd' ? 1600 : width;
    return `${prefix}-${targetWidth}.webp`;
  }

  switch (variant) {
    case 'native':
      if (kind === 'video') {
        return `https://drive.usercontent.google.com/download?id=${id}&export=download`;
      }
      return `https://lh3.googleusercontent.com/d/${id}=w${width}`;
    case 'videoFallback':
      return `https://drive.google.com/uc?export=download&id=${id}`;
    case 'hd':
      return `https://lh3.googleusercontent.com/d/${id}=s0`;
    case 'thumbnailFallback':
      return `https://drive.google.com/thumbnail?id=${id}&sz=w${width}`;
    case 'directFallback':
      return `https://drive.google.com/uc?export=view&id=${id}`;
    case 'sized':
    default:
      if (kind === 'video') {
        return `https://drive.usercontent.google.com/download?id=${id}&export=download`;
      }
      return `https://lh3.googleusercontent.com/d/${id}=w${width}`;
  }
}

/**
 * Resolves deduplicated, ordered video playback candidates for a given media ID.
 * - In 'cdn' mode: prefers configured HLS (.m3u8) for native HLS browsers, then
 *   bandwidth-ordered MP4 renditions, then the canonical `${cdnBaseUrl}/${id}.mp4`.
 * - In 'drive' mode: uses the direct `drive.usercontent.google.com` endpoint only
 *   (omits `drive.google.com/uc?export=download`, which returns 403 with Origin or
 *   303-redirects back to the identical `drive.usercontent.google.com` URL).
 */
export function resolveVideoSources(
  videoId,
  { preferLowBandwidth = false, crossOriginIsolated = false } = {}
) {
  if (!videoId) return [];
  const results = [];
  const seen = new Set();

  const pushUnique = (entry) => {
    if (!entry || !entry.url || seen.has(entry.url)) return;
    seen.add(entry.url);
    results.push(entry);
  };

  if (MEDIA_HOST.mode === 'cdn') {
    const custom = MEDIA_HOST.videoSources && MEDIA_HOST.videoSources[videoId];
    if (custom) {
      if (typeof custom.hls === 'string' && custom.hls.trim()) {
        pushUnique({
          url: custom.hls.trim(),
          type: 'application/vnd.apple.mpegurl',
          crossOrigin: null,
          label: 'HLS Adaptive Stream',
          source: 'hls'
        });
      }
      if (Array.isArray(custom.sources) && custom.sources.length > 0) {
        const sorted = [...custom.sources]
          .filter((s) => s && typeof s.url === 'string' && s.url.trim())
          .sort((a, b) => {
            const wa = Number(a.width) || 0;
            const wb = Number(b.width) || 0;
            return preferLowBandwidth ? wa - wb : wb - wa;
          });
        for (const s of sorted) {
          pushUnique({
            url: s.url.trim(),
            type: s.type || 'video/mp4',
            crossOrigin: s.crossOrigin ?? null,
            width: s.width || null,
            height: s.height || null,
            label: s.label || (s.height ? `${s.height}p MP4` : 'MP4'),
            source: 'cdn'
          });
        }
      }
    }
    const baseUrl = resolveMediaUrl(videoId, { kind: 'video', variant: 'native' });
    if (baseUrl) {
      pushUnique({
        url: baseUrl,
        type: 'video/mp4',
        crossOrigin: null,
        label: 'CDN MP4',
        source: 'cdn'
      });
    }
    return results;
  }

  // Prototype Google Drive direct range-capable endpoint (HTTP 206, fast-start H.264/AAC).
  // Use CORS 'anonymous' only when the embedding page is cross-origin isolated (COEP),
  // otherwise prefer default no-cors playback for widest Safari/Chrome compatibility.
  const directDriveUrl = resolveMediaUrl(videoId, { kind: 'video', variant: 'native' });
  pushUnique({
    url: directDriveUrl,
    type: 'video/mp4',
    crossOrigin: crossOriginIsolated ? 'anonymous' : null,
    label: 'Google Drive MP4',
    source: 'drive'
  });

  return results;
}

export function getClampedWidths(
  widths = [480, 800, 1200, 1600],
  maxWidth = Infinity
) {
  if (!Number.isFinite(maxWidth) || maxWidth <= 0) return widths;
  const filtered = widths.filter((w) => w <= maxWidth);
  if (filtered.length === 0) return [Math.round(maxWidth)];
  const highest = filtered[filtered.length - 1];
  if (maxWidth > highest && maxWidth < widths[widths.length - 1]) {
    filtered.push(Math.round(maxWidth));
  }
  return filtered;
}

export function buildImageSrcSet(
  id,
  widths = [480, 800, 1200, 1600],
  maxWidth = Infinity
) {
  if (!id) return '';
  return getClampedWidths(widths, maxWidth)
    .map((w) => `${resolveMediaUrl(id, { kind: 'image', variant: 'sized', width: w })} ${w}w`)
    .join(', ');
}

export const DRIVE_URLS = {
  hdImage: (id) => resolveMediaUrl(id, { kind: 'image', variant: 'hd' }),
  sizedImage: (id, width = 1600) =>
    resolveMediaUrl(id, { kind: 'image', variant: 'sized', width }),
  thumbnailFallback: (id, width = 2048) =>
    resolveMediaUrl(id, { kind: 'image', variant: 'thumbnailFallback', width }),
  directFallback: (id) => resolveMediaUrl(id, { kind: 'image', variant: 'directFallback' }),
  nativeVideo: (id) => resolveMediaUrl(id, { kind: 'video', variant: 'native' }),
  nativeVideoFallback: (id) => resolveMediaUrl(id, { kind: 'video', variant: 'videoFallback' })
};

export const BUSINESS_INFO = {
  name: 'BALLR Pune',
  tagline: 'Experience nightlife without limits.',
  presenter: 'Axentra Technologies',
  address: 'Mulik Capital, Opposite Trump Towers, Kalyani Nagar, Pune, Maharashtra 411014, India',
  phoneDisplay: '+91 82982 95000',
  phoneHref: 'tel:+918298295000',
  whatsappNumber: '918298295000',
  whatsappBaseUrl: 'https://wa.me/918298295000',
  instagramUrl: 'https://www.instagram.com/ballr.pune/',
  linktreeUrl: 'https://linktr.ee/Ballr.Pune',
  linktreeAvailable: false,
  googleMapsUrl: 'https://maps.app.goo.gl/ZrEFcSydBFXuTVes8',
  googleBusinessProfileUrl: 'https://share.google/E1bQLxMKycA5fqieG',
  // Paste the real src from Google Maps > Share > Embed a map, then set MAP_EMBED_CONFIRMED = true.
  mapEmbedUrl:
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d945.6!2d73.9073205!3d18.54935!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bc2c1d21df8f8a1%3A0x92b7539c49c3c500!2sBallr%20-%20Pune!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin',
  driveFolderUrl: 'https://drive.google.com/drive/folders/14BYm1AaBSA9OzefFaAguxRWAtVWZQTM6',
  agePolicy: DEFAULT_AGE_POLICY,
  // TODO: Confirm every value below directly with BALLR Pune management before launch
  venueInfo: [
    {
      label: 'Hours',
      value: 'TODO: Confirm with venue (e.g. Thu–Sun · 8:00 PM – 1:30 AM)'
    },
    {
      label: 'Entry',
      value: 'TODO: Confirm Couple / Stag / Cover charges with venue'
    },
    {
      label: 'Dress Code',
      value: 'TODO: Confirm with venue (e.g. Smart Casual / Club Chic)'
    },
    {
      label: 'Age Policy',
      key: 'agePolicy',
      value: DEFAULT_AGE_POLICY
    }
  ]
};

/**
 * REUSED IMAGE IDs TO REPLACE BEFORE LAUNCH:
 * 1. logo ('1T26Zigs8uqmWWvPLqQYjCznyrcJjR27e') — shared by Preloader, Header, Footer, Favicon.
 * 2. clubPhotos.clubImages1 ('1ambQIXLFEfYEDEkR6upO9kZA3yyvX4mU') — shared by Hero fallback & OG/Twitter social meta.
 * 3. Guests4 ('1gvZCuMteYdxUNk4EYaPS9nZ6gaQ7MBlK') & Guest6 ('1JvXKJDVpxeXVT7PQotJeqomUmh_qx5N3')
 *    — currently shared between About (#about) and Guest Gallery (#gallery).
 * 4. experiencePhotos.* — dedicated placeholder IDs awaiting 4 unique still photos from the venue.
 */
export const MEDIA_IDS = {
  logo: '1T26Zigs8uqmWWvPLqQYjCznyrcJjR27e',
  heroVideos: {
    landscape1: '18OJ42kOVh5FLiqixvug4M82cEPnJ3z43'
  },
  clubPhotos: {
    clubImages1: '1ambQIXLFEfYEDEkR6upO9kZA3yyvX4mU',
    madManEvent: '1Uxaa3LsTDG9jam_YPfp3vtoDaEzb_Y-4',
    openning: '1ic6JF0LDbR18C7gwJ_nKR9ckGi_MNzS3'
  },
  // Experience pillar still photos (each pillar requires its own distinct still photograph):
  // - residentDjs: Pillar 01 (Music & Resident DJs) -> photo of DJ booth / resident DJ & lighting rig
  // - nightlifeEntertainment: Pillar 02 (Nightlife & Entertainment) -> photo of main dancefloor & lighting
  // - vipTables: Pillar 03 (VIP Table Experiences) -> photo of elevated VIP booth & lounge seating
  // - culinaryMixology: Pillar 04 (Culinary & Mixology) -> photo of signature cocktail / bar craft or gourmet plate
  experiencePhotos: {
    residentDjs: 'TODO_EXPERIENCE_RESIDENT_DJS_PHOTO_ID',
    nightlifeEntertainment: 'TODO_EXPERIENCE_NIGHTLIFE_PHOTO_ID',
    vipTables: 'TODO_EXPERIENCE_VIP_TABLES_PHOTO_ID',
    culinaryMixology: 'TODO_EXPERIENCE_CULINARY_PHOTO_ID'
  },
  eventVideos: {
    fakeWedding: '1qoGFKNk05BTMaGkWYsvMjo5AkZ223Uwa',
    chetasEvent: '17Tnm8K_KK0diT3VWgNBROwrigFF8rUix'
  },
  hospitality: {
    food1: '1WBrHC1mKLf6GKEvZl2drf_vWKMcB8dSG',
    bartenderLife: '1H8fXma8wSaXYTYpjRt6iC4folbC4MK8X'
  },
  guestGallery: [
    {
      id: '1JpbDjrGHAVlIWVEzEmpzzTf1VL_K_Gz1',
      filename: 'Guests1.jpg',
      caption: 'Kalyani Nagar after dark — main floor energy at BALLR Pune',
      aspect: 'tall',
      width: 960,
      height: 720,
      maxWidth: 960
    },
    {
      id: '1NmcQ20coHDHe7v0wyQpVO16w2u4wfNcM',
      filename: 'Guests2.jpg',
      caption: 'Signature nights — guests dressed for the midnight hour',
      aspect: 'wide',
      width: 1440,
      height: 810,
      maxWidth: 1440
    },
    {
      id: '1N5ptUa_Ik7kPB47hMs29lcnHYBYc1sQb',
      filename: 'Guests3.jpg',
      caption: 'Electric atmosphere across the dancefloor and VIP decks',
      aspect: 'square',
      width: 1440,
      height: 1081,
      maxWidth: 1440
    },
    {
      id: '1gvZCuMteYdxUNk4EYaPS9nZ6gaQ7MBlK',
      filename: 'Guests4.jpg',
      caption: 'Celebrations under warm gold and architectural club lighting',
      aspect: 'tall',
      width: 1440,
      height: 1081,
      maxWidth: 1440
    },
    {
      id: '1H7yxmXPk1DBibD_Grac_vGmXHH_wmFqL',
      filename: 'Guests5.jpg',
      caption: 'Unfiltered nightlife moments from the BALLR crowd',
      aspect: 'square',
      width: 1440,
      height: 1081,
      maxWidth: 1440
    },
    {
      id: '1JvXKJDVpxeXVT7PQotJeqomUmh_qx5N3',
      filename: 'Guest6.jpg',
      caption: 'Table service and late-night camaraderie in Pune',
      aspect: 'wide',
      width: 1440,
      height: 1081,
      maxWidth: 1440
    },
    {
      id: '10EkFx0LF4HHYbD666Kr-4mqGFWJpmWD6',
      filename: 'Guests7.jpg',
      caption: 'The faces that define every weekend at BALLR',
      aspect: 'square',
      width: 1440,
      height: 1080,
      maxWidth: 1440
    }
  ]
};

/**
 * Verified natural dimensions for Drive-hosted photographs & video posters.
 * Prevents artificial upscaling in responsive srcset requests and eliminates CLS.
 */
export const MEDIA_IMAGE_SPECS = {
  [MEDIA_IDS.logo]: { width: 1062, height: 1061, maxWidth: 480 },
  [MEDIA_IDS.clubPhotos.clubImages1]: { width: 1600, height: 1200, maxWidth: 1920 },
  [MEDIA_IDS.clubPhotos.madManEvent]: { width: 1600, height: 1200, maxWidth: 1600 },
  [MEDIA_IDS.clubPhotos.openning]: { width: 1440, height: 810, maxWidth: 1440 },
  [MEDIA_IDS.hospitality.food1]: { width: 1440, height: 1800, maxWidth: 1440 },
  [MEDIA_IDS.hospitality.bartenderLife]: { width: 960, height: 720, maxWidth: 960 },
  [MEDIA_IDS.heroVideos.landscape1]: { width: 1000, height: 720, maxWidth: 1000 },
  [MEDIA_IDS.eventVideos.fakeWedding]: { width: 720, height: 1280, maxWidth: 720 },
  [MEDIA_IDS.eventVideos.chetasEvent]: { width: 720, height: 1280, maxWidth: 720 },
  ...Object.fromEntries(
    MEDIA_IDS.guestGallery.map((item) => [
      item.id,
      { width: item.width, height: item.height, maxWidth: item.maxWidth }
    ])
  )
};

export const HERO_SCENES = [
  {
    id: 'scene-1',
    label: 'Main Room',
    videoId: MEDIA_IDS.heroVideos.landscape1,
    fallbackPhotoId: MEDIA_IDS.clubPhotos.clubImages1
  }
];

export const EXPERIENCE_PILLARS = [
  {
    index: '01',
    title: 'Music & Resident DJs',
    category: 'Sound Architecture',
    description:
      'Commanding acoustics, sculpted lighting rigs, and high-voltage sets engineered to move the entire floor until the final track.',
    photoId: MEDIA_IDS.experiencePhotos.residentDjs,
    alt: 'DJ performance and immersive lighting atmosphere inside BALLR Pune'
  },
  {
    index: '02',
    title: 'Nightlife & Entertainment',
    category: 'Cinematic Production',
    description:
      'Full-room visual choreography, kinetic energy, and curated show nights that transform Kalyani Nagar after dark.',
    photoId: MEDIA_IDS.experiencePhotos.nightlifeEntertainment,
    alt: 'Main dancefloor and dramatic architectural lighting at BALLR Pune'
  },
  {
    index: '03',
    title: 'VIP Table Experiences',
    category: 'Private Hospitality',
    description:
      'Elevated booths with uninterrupted sightlines, dedicated hosts, and bespoke bottle presentations designed for private celebrations.',
    photoId: MEDIA_IDS.experiencePhotos.vipTables,
    alt: 'Luxury VIP seating and lounge perspective at BALLR Pune'
  },
  {
    index: '04',
    title: 'Culinary & Mixology',
    category: 'Craft & Service',
    description:
      'Late-night gourmet plates and precision-crafted cocktails served with theatrical poise from the central bar.',
    photoId: MEDIA_IDS.experiencePhotos.culinaryMixology,
    alt: 'Curated culinary plate and craft cocktail served at BALLR Pune'
  }
];

/**
 * "This Week at BALLR" Upcoming Schedule
 * Leave empty ([]) or mark unconfirmed entries with TODO while LAUNCH_MODE is false.
 * TODO: Replace placeholder schedule entries with confirmed weekly lineup & entry notes.
 */
export const UPCOMING_EVENTS = [
  {
    id: 'upcoming-fri',
    isoDate: '2026-12-18',
    displayDate: '18 Dec',
    day: 'Friday',
    title: 'Weekend Main Room (TODO: Confirm Title)',
    artist: 'Resident Selector Lineup · TODO',
    entryNote: 'TODO: Confirm guestlist / cover policy',
    reservationType: 'Couple Entry'
  },
  {
    id: 'upcoming-sat',
    isoDate: '2026-12-19',
    displayDate: '19 Dec',
    day: 'Saturday',
    title: 'Saturday Headliner Night (TODO: Confirm Title)',
    artist: 'Guest Artist TBA · TODO',
    entryNote: 'TODO: Confirm VIP table / entry terms',
    reservationType: 'VIP Table'
  },
  {
    id: 'upcoming-sun',
    isoDate: '2026-12-20',
    displayDate: '20 Dec',
    day: 'Sunday',
    title: 'Sunday Sundowner & After Dark (TODO: Confirm Title)',
    artist: 'Resident & Guest DJs · TODO',
    entryNote: 'TODO: Confirm group & couple entry terms',
    reservationType: 'Group Table'
  }
];

/**
 * Frequently Asked Questions (#faq)
 * TODO: Replace placeholder answers with venue-approved policy wording before launch.
 */
export const FAQ_ITEMS = [
  {
    question: 'Entry Policy',
    answer:
      'TODO: Confirm with venue — specify guestlist cut-off times, walk-in cover terms, and management right-of-admission rules.'
  },
  {
    question: 'Stag Entry',
    answer:
      'TODO: Confirm with venue — specify whether stag entry is allowed on regular nights, accompanied by couples, or restricted on peak weekends.'
  },
  {
    question: 'Dress Code',
    answer:
      'TODO: Confirm with venue — specify smart casual / club chic expectations (e.g., footwear, collar, or shorts restrictions).'
  },
  {
    question: 'Age Limit',
    key: 'agePolicy',
    answer: DEFAULT_AGE_POLICY
  },
  {
    question: 'Parking & Valet',
    answer:
      'TODO: Confirm with venue — specify valet availability, entrance drop-off at Mulik Capital, and parking charges if applicable.'
  },
  {
    question: 'Table Minimum Spend',
    answer:
      'TODO: Confirm with venue — specify VIP table and group booth minimum spend ranges for Fridays, Saturdays, and special artist nights.'
  },
  {
    question: 'Cancellation Policy',
    answer:
      'TODO: Confirm with venue — specify table hold duration, deposit refund/reschedule window, and no-show policy.'
  }
];

/**
 * Interactive VIP Floor Plan Zones (#vip)
 * Set `confirmed: true` and replace placeholder minimumSpend values only after
 * confirming actual table codes and guest capacities with BALLR Pune management.
 */
export const VIP_FLOOR_ZONES = [
  {
    id: 'stage-front',
    name: 'Stage-Front Tables',
    tables: 'S1 – S4',
    capacity: '4 – 6 Guests',
    sightline: 'Direct DJ console & main lighting rig proximity',
    minimumSpend: 'TODO: Confirm minimum spend with concierge',
    reservationType: 'VIP Table',
    confirmed: false
  },
  {
    id: 'vip-west',
    name: 'West VIP Deck',
    tables: 'W1 – W3',
    capacity: '6 – 10 Guests',
    sightline: 'Elevated left mezzanine with full main-floor overview',
    minimumSpend: 'TODO: Confirm minimum spend with concierge',
    reservationType: 'VIP Table',
    confirmed: false
  },
  {
    id: 'vip-east',
    name: 'East VIP Deck',
    tables: 'E1 – E3',
    capacity: '6 – 10 Guests',
    sightline: 'Elevated right mezzanine with priority bottle service',
    minimumSpend: 'TODO: Confirm minimum spend with concierge',
    reservationType: 'VIP Table',
    confirmed: false
  },
  {
    id: 'royal-lounge',
    name: 'Royal Center Booths',
    tables: 'R1 – R2',
    capacity: '8 – 14 Guests',
    sightline: 'Panoramic rear flagship lounge facing main stage',
    minimumSpend: 'TODO: Confirm minimum spend with concierge',
    reservationType: 'Private Celebration',
    confirmed: false
  },
  {
    id: 'bar-lounge',
    name: 'Mixology Bar Lounge',
    tables: 'B1 – B4',
    capacity: '2 – 6 Guests',
    sightline: 'Adjacent to main cocktail bar with fast service',
    minimumSpend: 'TODO: Confirm minimum spend with concierge',
    reservationType: 'Group Table',
    confirmed: false
  }
];

/**
 * Neutral seating selector cards shown while floor plan table codes/capacities
 * remain unconfirmed (`confirmed: false` across VIP_FLOOR_ZONES).
 */
export const VIP_FALLBACK_ZONES = [
  {
    id: 'vip-deck',
    name: 'VIP Deck',
    sightline: 'Elevated lounge seating with dedicated bottle service and direct room sightlines.',
    reservationType: 'VIP Table'
  },
  {
    id: 'group-table',
    name: 'Group Table',
    sightline: 'Reserved table seating arranged for private groups and celebrations.',
    reservationType: 'Group Table'
  },
  {
    id: 'bar-lounge',
    name: 'Bar Lounge',
    sightline: 'High-energy lounge seating positioned close to the central mixology bar.',
    reservationType: 'Group Table'
  }
];

/**
 * Celebration & Corporate Enquiry Section (#celebrate)
 * - `showSection`: Owner-controlled visibility flag for demonstrating the section.
 * - `confirmedForLaunch`: Launch safety gate. Must remain false until BALLR Pune
 *   management confirms celebration and corporate hosting offerings for public launch.
 * - Categories represent proposed enquiry types (requests for information only),
 *   never fixed packages, pricing, capacity guarantees, or confirmed bookings.
 */
export const CELEBRATION_ENQUIRIES = {
  showSection: true,
  confirmedForLaunch: false,
  eyebrow: 'Celebrate at BALLR',
  headingLine1: 'MAKE IT A NIGHT',
  headingLine2: 'TO REMEMBER.',
  summary:
    'Share your occasion details with our concierge desk to request availability and venue options—not a fixed package or confirmed reservation.',
  disclaimer:
    'Enquiry categories are requests for information and availability only. Submissions do not confirm a booking, package, pricing, or event arrangement.',
  categories: [
    {
      id: 'birthday-celebration',
      index: '01',
      kicker: 'Milestone Evenings',
      title: 'Birthday Celebrations',
      enquiryType: 'Birthday Celebration',
      description:
        'Planning a milestone evening in Kalyani Nagar? Share your preferred date and guest count to enquire about venue options and availability.',
      ctaLabel: 'Enquire for Birthday',
      featured: true
    },
    {
      id: 'private-party',
      index: '02',
      kicker: 'Social Gatherings',
      title: 'Private Parties',
      enquiryType: 'Private Party',
      description:
        'Organising a private group get-together after dark? Request information on group seating and hosting options from our concierge team.',
      ctaLabel: 'Enquire for Private Party',
      featured: true
    },
    {
      id: 'corporate-gathering',
      index: '03',
      kicker: 'Business & Team Nights',
      title: 'Corporate Gatherings',
      enquiryType: 'Corporate Gathering',
      description:
        'Coordinating a team evening, client night, or company celebration? Connect with our desk to request availability and applicable hosting details.',
      ctaLabel: 'Enquire for Corporate',
      featured: true
    },
    {
      id: 'other-special-occasion',
      index: '04',
      kicker: 'Other Occasions',
      title: 'Other Special Occasions',
      enquiryType: 'Other Special Occasion',
      description:
        'Planning an anniversary, farewell, or another custom occasion? Send your details to explore available evening options.',
      ctaLabel: 'Enquire for Special Occasion',
      featured: false
    }
  ]
};



