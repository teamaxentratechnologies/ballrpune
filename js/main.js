/**
 * BALLR Pune — Main Application Script (Vanilla ES Module, v4.0.0)
 * BALLR 4.0 Signature Luxury Experience
 * Handles resilient Google Drive media hydration & fallbacks, single-active-video
 * viewport management, hero cinema crossfade + pause control, venue info strip,
 * editorial experience, upcoming events pre-fill, celebration & corporate enquiries,
 * FAQ accordion, accessible media modal, gallery lightbox, mobile menu + smart sticky
 * bar sync, dual-lock SEO/launch controls, and WhatsApp VIP enquiry handoff.
 */

import {
  BUSINESS_INFO,
  CELEBRATION_ENQUIRIES,
  DRIVE_URLS,
  EXPERIENCE_PILLARS,
  FAQ_ITEMS,
  HERO_SCENES,
  INTERNAL_NOTE_PATTERN,
  LAUNCH_AUTHORIZATION,
  LAUNCH_MODE,
  MAP_EMBED_CONFIRMED,
  MEDIA_HOST,
  MEDIA_IDS,
  MEDIA_IMAGE_SPECS,
  MIN_FAQ_ITEMS,
  MIN_INFO_ITEMS,
  SHOW_DEMO_NOTICE,
  SITE_ASSETS,
  UPCOMING_EVENTS,
  VIDEO_PLAYBACK_CONFIG,
  VIP_FALLBACK_ZONES,
  VIP_FLOOR_ZONES,
  buildImageSrcSet,
  isAuthorizedProductionLaunch,
  isValidProductionDomain,
  isValidPublicAssetUrl,
  resolveVideoSources
} from './config.js';
import {
  initAnchorNavigation,
  initPreloader,
  initScrollReveal,
  initScrollSystem,
  isLowCapabilityDevice,
  onReducedMotionChange,
  prefersReducedMotion,
  scrollToElement
} from './animations.js';
import { initExperimentalMotion } from './motion.js';

/**
 * Reusable focus-trap helper for accessible modal dialogs.
 */
function trapFocusInDialog(container, event) {
  if (event.key !== 'Tab') return;
  const focusable = Array.from(
    container.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => !el.hidden && el.offsetParent !== null);

  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  if (!container.contains(document.activeElement)) {
    event.preventDefault();
    first.focus();
    return;
  }

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

const mobileBarState = {
  vipInView: false,
  vipFormFocused: false,
  handoffOpen: false
};

/**
 * Keeps the sticky mobile action bar hidden and inert whenever
 * a modal, lightbox, mobile navigation drawer locks the page,
 * or the user is actively viewing/editing the VIP reservation section.
 */
function syncMobileActionBar() {
  const bar = document.getElementById('mobile-action-bar');
  if (!bar) return;
  const isLocked = document.body.classList.contains('is-locked');
  const hideForVip =
    mobileBarState.vipInView || mobileBarState.vipFormFocused || mobileBarState.handoffOpen;
  const isHidden = isLocked || hideForVip;

  bar.classList.toggle('is-hidden', isLocked);
  bar.classList.toggle('is-hidden-vip', !isLocked && hideForVip);
  bar.setAttribute('aria-hidden', String(isHidden));
  if ('inert' in bar) {
    bar.inert = isHidden;
  }
}

let lockedScrollY = 0;

function setBodyLocked(locked, extraClass = '', { restoreScroll = true } = {}) {
  const wasLocked = document.body.classList.contains('is-locked');
  if (locked && !wasLocked) {
    lockedScrollY = window.scrollY;
  }
  document.documentElement.classList.toggle('is-locked', locked);
  document.body.classList.toggle('is-locked', locked);
  if (extraClass) {
    document.body.classList.toggle(extraClass, locked);
  }
  if (!locked && wasLocked && restoreScroll && Math.abs(window.scrollY - lockedScrollY) > 2) {
    window.scrollTo({ top: lockedScrollY, behavior: 'auto' });
  }
  syncMobileActionBar();
}

const hiddenDraftItems = [];

function hasInternalNote(value) {
  if (typeof value !== 'string') return false;
  return INTERNAL_NOTE_PATTERN.test(value.trim());
}

function itemHasInternalNote(item) {
  if (!item || typeof item !== 'object') return false;
  return Object.values(item).some((val) => hasInternalNote(val));
}

function filterLaunchItems(items, sectionName, getLabel) {
  if (!Array.isArray(items)) return [];
  const launchReady = isAuthorizedProductionLaunch();

  return items.filter((item) => {
    if (itemHasInternalNote(item)) {
      if (!launchReady) {
        hiddenDraftItems.push(`[${sectionName}] ${getLabel(item)}`);
      }
      return false;
    }
    return true;
  });
}

function setSectionVisibility(sectionId, visible) {
  const section = document.getElementById(sectionId);
  if (section) section.hidden = !visible;

  document.querySelectorAll(`a[href="#${sectionId}"]`).forEach((link) => {
    const listItem = link.closest('li');
    if (listItem) {
      listItem.hidden = !visible;
    } else {
      link.hidden = !visible;
    }
  });
}

function getImageSpec(fileId) {
  return MEDIA_IMAGE_SPECS[fileId] || { width: 1200, height: 900, maxWidth: Infinity };
}

function shouldLoadBackgroundVideo({ allowMobileSlow = false } = {}) {
  if (prefersReducedMotion()) return false;
  const conn =
    typeof navigator !== 'undefined'
      ? navigator.connection || navigator.mozConnection || navigator.webkitConnection
      : null;
  if (conn?.saveData === true) return false;
  const effectiveType = typeof conn?.effectiveType === 'string' ? conn.effectiveType : '';
  if (/^(slow-2g|2g)$/i.test(effectiveType)) return false;
  if (!allowMobileSlow && effectiveType === '3g' && (window.innerWidth || 1280) < 768) {
    return false;
  }
  return true;
}

function canPrefetchMedia() {
  const conn =
    typeof navigator !== 'undefined'
      ? navigator.connection || navigator.mozConnection || navigator.webkitConnection
      : null;
  if (conn?.saveData === true) return false;
  const effectiveType = typeof conn?.effectiveType === 'string' ? conn.effectiveType : '';
  if (/^(slow-2g|2g|3g)$/i.test(effectiveType)) return false;
  return true;
}

/**
 * Marks an image as loaded and clears the charcoal placeholder loading state.
 */
function markImageLoaded(img) {
  if (!img) return;
  img.classList.remove('is-loading');
  img.classList.add('is-loaded');
  const frame = img.closest('.media-frame');
  const brand = img.closest('.brand-lockup');
  if (frame) frame.classList.remove('is-fallback');
  if (brand) brand.classList.remove('is-fallback');
}

/**
 * Activates the styled CSS fallback frame for an image that could not load.
 */
function activateImageFallbackState(img) {
  img.classList.remove('is-loading');
  const frame = img.closest('.media-frame');
  const brand = img.closest('.brand-lockup');
  if (frame) {
    frame.classList.add('is-fallback');
  } else if (brand) {
    brand.classList.add('is-fallback');
  } else {
    img.style.visibility = 'hidden';
  }
  if (typeof CustomEvent === 'function' && typeof img.dispatchEvent === 'function') {
    img.dispatchEvent(new CustomEvent('ballr:image-fallback'));
  }
}

/**
 * Attaches dynamic resilient Google Drive fallback handling and smooth load reveal to an <img>.
 * Reads the current `img.dataset.fileId` on each error so reused elements (lightbox,
 * modal image stage) always fall back using the currently displayed slide/item ID.
 */
const fallbackAttemptedUrls = new WeakMap();
const MAX_IMAGE_FALLBACK_STEPS = 3;

function attachImageFallback(img, fileId) {
  if (!img) return;
  if (fileId) {
    img.dataset.fileId = fileId;
  }
  img.dataset.fallbackStep = '0';
  img.dataset.retryQueued = '';
  fallbackAttemptedUrls.set(img, new Set());

  let needsInitialRetry = false;
  if (img.complete) {
    if (img.naturalWidth > 0) {
      markImageLoaded(img);
    } else if (img.getAttribute('src')) {
      needsInitialRetry = true;
    }
  }

  if (img.dataset.fallbackBound !== '1') {
    img.dataset.fallbackBound = '1';

    img.addEventListener('load', () => {
      if (img.naturalWidth > 0) {
        img.dataset.retryQueued = '';
        markImageLoaded(img);
      }
    });

    img.addEventListener('error', () => {
      const currentId = img.dataset.fileId;
      if (!currentId || hasInternalNote(currentId) || MEDIA_HOST.mode === 'cdn') {
        activateImageFallbackState(img);
        return;
      }

      let tried = fallbackAttemptedUrls.get(img);
      if (!tried) {
        tried = new Set();
        fallbackAttemptedUrls.set(img, tried);
      }
      const failedSrc = img.getAttribute('src');
      if (failedSrc) tried.add(failedSrc);

      const spec = getImageSpec(currentId);
      const getCandidateForStep = (stepNum) => {
        if (stepNum === 1) {
          const thumbWidth = Number.isFinite(spec.maxWidth) ? Math.min(1920, spec.maxWidth) : 1920;
          return DRIVE_URLS.thumbnailFallback(currentId, thumbWidth);
        }
        if (stepNum === 2) {
          return DRIVE_URLS.hdImage(currentId);
        }
        if (stepNum === 3) {
          return DRIVE_URLS.directFallback(currentId);
        }
        return '';
      };

      // Clear responsive srcset/sizes before applying single-URL fallbacks
      img.removeAttribute('srcset');
      img.removeAttribute('sizes');

      let step = Number(img.dataset.fallbackStep || '0');
      while (step < MAX_IMAGE_FALLBACK_STEPS) {
        step += 1;
        const candidateUrl = getCandidateForStep(step);
        if (candidateUrl && !tried.has(candidateUrl)) {
          tried.add(candidateUrl);
          img.dataset.fallbackStep = String(step);
          img.src = candidateUrl;
          return;
        }
      }

      img.dataset.fallbackStep = String(MAX_IMAGE_FALLBACK_STEPS);
      activateImageFallbackState(img);
    });
  }

  if (needsInitialRetry && img.dataset.retryQueued !== '1') {
    img.dataset.retryQueued = '1';
    window.setTimeout(() => img.dispatchEvent(new Event('error')), 0);
  }
}

/**
 * Assigns a new image source + responsive srcset/sizes clamped to natural maxWidth.
 */
function setResilientImageSource(
  img,
  fileId,
  {
    width = 1200,
    sizes = '100vw',
    useSrcSet = true,
    widths = [480, 800, 1200, 1600],
    lazyFade = true
  } = {}
) {
  if (!img) return;
  attachImageFallback(img, fileId);

  const spec = getImageSpec(fileId);
  const clampedWidth = Number.isFinite(spec.maxWidth) ? Math.min(width, spec.maxWidth) : width;

  img.dataset.fileId = fileId || '';
  img.dataset.fallbackStep = '0';
  img.style.visibility = '';
  img.decoding = 'async';

  const frame = img.closest('.media-frame');
  const brand = img.closest('.brand-lockup');
  if (frame) frame.classList.remove('is-fallback');
  if (brand) brand.classList.remove('is-fallback');

  if (!fileId || hasInternalNote(fileId)) {
    img.classList.remove('is-loading');
    img.removeAttribute('srcset');
    img.removeAttribute('sizes');
    img.removeAttribute('src');
    activateImageFallbackState(img);
    return;
  }

  if (lazyFade) {
    img.classList.remove('is-loaded');
    img.classList.add('is-loading');
  } else {
    img.classList.remove('is-loading');
  }

  if (useSrcSet) {
    img.sizes = sizes;
    img.srcset = buildImageSrcSet(fileId, widths, spec.maxWidth);
  } else {
    img.removeAttribute('srcset');
    img.removeAttribute('sizes');
  }

  img.src = DRIVE_URLS.sizedImage(fileId, clampedWidth);

  if (img.complete && img.naturalWidth > 0) {
    markImageLoaded(img);
  }
}

function hydrateStaticImages() {
  const staticConfigs = [
    { el: document.getElementById('preloader-logo'), id: MEDIA_IDS.logo, width: 240, useSrcSet: false },
    { el: document.getElementById('nav-logo'), id: MEDIA_IDS.logo, width: 240, useSrcSet: false },
    {
      el: document.getElementById('hero-fallback-img'),
      id: MEDIA_IDS.clubPhotos.clubImages1,
      width: 1200,
      sizes: '100vw',
      useSrcSet: true
    },
    {
      el: document.querySelector('.about-frame--primary img'),
      id: MEDIA_IDS.guestGallery[3].id,
      width: 800,
      sizes: '(max-width: 1024px) 92vw, 42vw',
      useSrcSet: true
    },
    {
      el: document.querySelector('.about-frame--secondary img'),
      id: MEDIA_IDS.guestGallery[5].id,
      width: 800,
      sizes: '(max-width: 1024px) 58vw, 24vw',
      useSrcSet: true
    },
    {
      el: document.querySelector('.hospitality-photo img'),
      id: MEDIA_IDS.hospitality.food1,
      width: 800,
      sizes: '(max-width: 768px) 92vw, 28vw',
      useSrcSet: true
    },
    {
      el: document.getElementById('bartender-fallback-img'),
      id: MEDIA_IDS.hospitality.bartenderLife,
      width: 800,
      sizes: '(max-width: 768px) 92vw, 25vw',
      widths: [480, 800, 960],
      useSrcSet: true
    },
    { el: document.querySelector('.footer-brand img'), id: MEDIA_IDS.logo, width: 240, useSrcSet: false }
  ];

  for (const item of staticConfigs) {
    if (!item.el) continue;
    attachImageFallback(item.el, item.id);
    item.el.decoding = 'async';
    if (MEDIA_HOST.mode === 'cdn') {
      const spec = getImageSpec(item.id);
      item.el.src = DRIVE_URLS.sizedImage(item.id, item.width || 480);
      if (item.useSrcSet) {
        item.el.sizes = item.sizes;
        item.el.srcset = buildImageSrcSet(item.id, item.widths || [480, 800, 1200, 1600], spec.maxWidth);
      }
    }
  }
}

/**
 * Single-Active-Video Viewport Manager:
 * - Never plays multiple inline/background videos simultaneously.
 * - Pauses off-screen videos, hidden tabs, and modal-background videos.
 * - Respects user pause state and prefers-reduced-motion strictly.
 */
const videoRegistry = new Map();
let activeVideoEl = null;
let viewportVideoObserver = null;
let userHeroPaused = false;

function selectActiveInlineVideo() {
  if (
    document.hidden ||
    document.body.classList.contains('is-modal-playing') ||
    prefersReducedMotion()
  ) {
    for (const [video] of videoRegistry) {
      video.pause();
    }
    activeVideoEl = null;
    return;
  }

  let bestVideo = null;
  let bestScore = -1;
  const vh = window.innerHeight || 1;
  const viewCenter = vh * 0.5;

  // Read phase: measure visible ready videos before invoking pause/play
  const candidates = [];
  for (const [video, state] of videoRegistry) {
    if (!state.visible || !state.ready || (state.isHero && userHeroPaused)) {
      continue;
    }
    const rect = video.getBoundingClientRect();
    candidates.push({ video, center: rect.top + rect.height * 0.5 });
  }

  for (const candidate of candidates) {
    const distance = Math.abs(candidate.center - viewCenter) / vh;
    const score = Math.max(0.01, 1.5 - distance);
    if (score > bestScore) {
      bestScore = score;
      bestVideo = candidate.video;
    }
  }

  // Write/media phase
  for (const [video] of videoRegistry) {
    if (video === bestVideo) {
      video.muted = true;
      video.defaultMuted = true;
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }

  activeVideoEl = bestVideo;
}

function registerManagedVideo(video, { isHero = false } = {}) {
  if (!video) return;
  videoRegistry.set(video, { visible: false, ready: false, isHero });

  if (!viewportVideoObserver && 'IntersectionObserver' in window) {
    viewportVideoObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const state = videoRegistry.get(entry.target);
          if (state) {
            state.visible = entry.isIntersecting;
          }
        }
        selectActiveInlineVideo();
      },
      { threshold: 0.25 }
    );
  }

  viewportVideoObserver?.observe(video);
}

function markManagedVideoReady(video, ready) {
  const state = videoRegistry.get(video);
  if (state) {
    state.ready = ready;
    selectActiveInlineVideo();
  }
}

document.addEventListener('visibilitychange', () => {
  selectActiveInlineVideo();
});

onReducedMotionChange((reduced) => {
  if (reduced && activeVideoEl) {
    activeVideoEl.pause();
  }
  selectActiveInlineVideo();
});

const failedVideoUrls = new Map();

function isPreferLowBandwidth() {
  const conn =
    typeof navigator !== 'undefined'
      ? navigator.connection || navigator.mozConnection || navigator.webkitConnection
      : null;
  if (conn?.saveData === true) return true;
  const effectiveType = typeof conn?.effectiveType === 'string' ? conn.effectiveType : '';
  if (/^(slow-2g|2g|3g)$/i.test(effectiveType)) return true;
  return (window.innerWidth || 1280) < 768;
}

function canPlayHlsNatively(videoEl) {
  if (!videoEl || typeof videoEl.canPlayType !== 'function') return false;
  return videoEl.canPlayType('application/vnd.apple.mpegurl') !== '';
}

function recordVideoFailure(url, reason) {
  if (!url) return;
  failedVideoUrls.set(url, { reason, at: Date.now() });
}

function clearVideoFailures(videoId) {
  if (!videoId) return;
  const sources = resolveVideoSources(videoId, {
    preferLowBandwidth: isPreferLowBandwidth(),
    crossOriginIsolated: typeof window !== 'undefined' && Boolean(window.crossOriginIsolated)
  });
  for (const s of sources) {
    failedVideoUrls.delete(s.url);
  }
}

function isVideoUrlInCooldown(url) {
  const entry = failedVideoUrls.get(url);
  if (!entry) return false;
  if (Date.now() - entry.at >= VIDEO_PLAYBACK_CONFIG.failureCooldownMs) {
    failedVideoUrls.delete(url);
    return false;
  }
  return true;
}

function describeMediaError(videoEl, { timedOut = false } = {}) {
  if (timedOut) {
    return {
      code: 'TIMEOUT',
      message: 'This video is taking too long to respond on your connection.',
      retryable: true
    };
  }
  const errCode = videoEl?.error?.code || 0;
  switch (errCode) {
    case 1: // MEDIA_ERR_ABORTED
      return {
        code: 'MEDIA_ERR_ABORTED',
        message: 'Video loading was interrupted before playback started.',
        retryable: true
      };
    case 2: // MEDIA_ERR_NETWORK
      return {
        code: 'MEDIA_ERR_NETWORK',
        message: 'A network interruption stopped the video stream.',
        retryable: true
      };
    case 3: // MEDIA_ERR_DECODE
      return {
        code: 'MEDIA_ERR_DECODE',
        message: 'This browser could not decode the video stream.',
        retryable: false
      };
    case 4: // MEDIA_ERR_SRC_NOT_SUPPORTED
      return {
        code: 'MEDIA_ERR_SRC_NOT_SUPPORTED',
        message: 'This video format or host response is not playable in this browser.',
        retryable: false
      };
    default:
      return {
        code: 'UNKNOWN',
        message: 'Unable to load this video right now.',
        retryable: true
      };
  }
}

function getVideoStreamCandidates(videoId, { ignoreFailures = false, videoEl = null } = {}) {
  if (!videoId) return [];
  const raw = resolveVideoSources(videoId, {
    preferLowBandwidth: isPreferLowBandwidth(),
    crossOriginIsolated: typeof window !== 'undefined' && Boolean(window.crossOriginIsolated)
  });

  const probeVideo =
    videoEl || (typeof document !== 'undefined' ? document.createElement('video') : null);
  const supportsHls = canPlayHlsNatively(probeVideo);

  const candidates = [];
  const seen = new Set();

  for (const entry of raw) {
    if (!entry?.url || seen.has(entry.url)) continue;
    if (entry.source === 'hls' && !supportsHls) continue;
    if (!ignoreFailures && isVideoUrlInCooldown(entry.url)) continue;
    seen.add(entry.url);
    candidates.push(entry);
  }

  return candidates;
}

/**
 * Hero Cinema Media Controller:
 * - Authentic ClubImages1 photograph renders immediately underneath (Priority 1 LCP).
 * - Primary muted video reveals cleanly only once first frame decodes (prevents black flash).
 * - Respects Save-Data, slow 2G/3G mobile networks, reduced motion, tab visibility & viewport.
 */
function initHeroMedia(modalController) {
  const primaryVideo = document.getElementById('hero-video');
  const secondaryVideo = document.getElementById('hero-video-secondary');
  const fallbackImg = document.getElementById('hero-fallback-img');
  const playbackBtn = document.getElementById('hero-playback-btn');
  const fullScreenBtn = document.getElementById('hero-fullscreen-btn');

  if (!primaryVideo || !fallbackImg) return;

  const primaryScene = HERO_SCENES[0];
  let activeSceneIdx = 0;
  let loadTimer = null;
  let retryTimer = null;
  let streamStarted = false;

  // Keep existing #hero-fallback-img src intact when in Drive mode to preserve critical preload
  attachImageFallback(fallbackImg, primaryScene.fallbackPhotoId);
  primaryVideo.removeAttribute('poster');
  primaryVideo.classList.remove('is-ready');

  const clearHeroTimers = () => {
    if (loadTimer) {
      window.clearTimeout(loadTimer);
      loadTimer = null;
    }
    if (retryTimer) {
      window.clearTimeout(retryTimer);
      retryTimer = null;
    }
  };

  const updatePlaybackUi = () => {
    if (!playbackBtn) return;
    if (prefersReducedMotion()) {
      playbackBtn.hidden = true;
      return;
    }
    playbackBtn.setAttribute('aria-pressed', String(userHeroPaused));
    playbackBtn.textContent = userHeroPaused ? 'Play Video' : 'Pause Video';
    playbackBtn.setAttribute(
      'aria-label',
      userHeroPaused ? 'Play background video' : 'Pause background video'
    );
  };

  const allowBackgroundVideo = shouldLoadBackgroundVideo({ allowMobileSlow: false });
  if (!allowBackgroundVideo) {
    userHeroPaused = true;
    if (playbackBtn && !prefersReducedMotion()) {
      playbackBtn.hidden = false;
      updatePlaybackUi();
    }
  }

  const detachVideoHandlers = (videoEl) => {
    videoEl.onloadedmetadata = null;
    videoEl.onprogress = null;
    videoEl.onloadeddata = null;
    videoEl.oncanplay = null;
    videoEl.onplaying = null;
    videoEl.onwaiting = null;
    videoEl.onstalled = null;
    videoEl.onerror = null;
  };

  const handleFailure = (videoEl) => {
    clearHeroTimers();
    detachVideoHandlers(videoEl);
    videoEl.classList.remove('is-ready');
    markManagedVideoReady(videoEl, false);
    videoEl.pause();
    videoEl.removeAttribute('src');
    videoEl.load();
    // Keep hero poster permanently visible; allow user to open modal or retry via Play Video
    if (playbackBtn && videoEl === primaryVideo && !prefersReducedMotion()) {
      userHeroPaused = true;
      playbackBtn.hidden = false;
      updatePlaybackUi();
    }
  };

  const revealHeroVideo = (videoEl) => {
    if (prefersReducedMotion()) return;
    if (videoEl.readyState < 2) return;
    if (videoEl.classList.contains('is-ready')) return;
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (videoEl.getAttribute('src') && videoEl.readyState >= 2 && !prefersReducedMotion()) {
          videoEl.classList.add('is-ready');
        }
      });
    });
  };

  const attachHeroStream = (videoEl, scene, { ignoreFailures = false } = {}) => {
    if (videoEl === primaryVideo) {
      streamStarted = true;
    }
    const candidates = getVideoStreamCandidates(scene.videoId, {
      ignoreFailures,
      videoEl
    });
    if (candidates.length === 0) {
      handleFailure(videoEl);
      return;
    }

    let candidateIdx = 0;
    let activeCandidate = null;
    let attemptStartedAt = Date.now();
    let lastProgressAt = Date.now();
    let transientRetriesUsed = 0;

    const noteProgress = () => {
      lastProgressAt = Date.now();
    };

    const onMetadataLoaded = () => {
      noteProgress();
      if (prefersReducedMotion()) {
        videoEl.pause();
        return;
      }
      videoEl.muted = true;
      videoEl.defaultMuted = true;
    };

    const markReady = () => {
      clearHeroTimers();
      if (activeCandidate?.url) {
        failedVideoUrls.delete(activeCandidate.url);
      }
      if (prefersReducedMotion()) {
        videoEl.pause();
        return;
      }
      videoEl.muted = true;
      videoEl.defaultMuted = true;
      revealHeroVideo(videoEl);
      markManagedVideoReady(videoEl, true);
      if (playbackBtn && !prefersReducedMotion()) {
        playbackBtn.hidden = false;
        updatePlaybackUi();
      }
    };

    const scheduleStallCheck = (delayMs) => {
      if (loadTimer) {
        window.clearTimeout(loadTimer);
        loadTimer = null;
      }
      if (videoEl !== primaryVideo) return;
      loadTimer = window.setTimeout(() => {
        if (videoEl.classList.contains('is-ready') || videoEl.readyState >= 2) return;
        if (
          userHeroPaused ||
          prefersReducedMotion() ||
          document.hidden ||
          document.body.classList.contains('is-modal-playing')
        ) {
          scheduleStallCheck(VIDEO_PLAYBACK_CONFIG.heroProgressGraceMs);
          return;
        }
        const now = Date.now();
        const idleForMs = now - lastProgressAt;
        const totalMs = now - attemptStartedAt;
        // Extend timeout while bytes or metadata are actively arriving, up to max ceiling
        if (
          totalMs < VIDEO_PLAYBACK_CONFIG.heroMaxLoadMs &&
          idleForMs < VIDEO_PLAYBACK_CONFIG.heroProgressGraceMs
        ) {
          const remaining = VIDEO_PLAYBACK_CONFIG.heroMaxLoadMs - totalMs;
          scheduleStallCheck(Math.min(VIDEO_PLAYBACK_CONFIG.heroProgressGraceMs, remaining));
          return;
        }
        onCandidateFailed({ timedOut: true });
      }, delayMs);
    };

    const loadCandidate = (candidate) => {
      activeCandidate = candidate;
      attemptStartedAt = Date.now();
      lastProgressAt = Date.now();
      if (candidate.crossOrigin) {
        videoEl.crossOrigin = candidate.crossOrigin;
      } else {
        videoEl.removeAttribute('crossorigin');
      }

      videoEl.muted = true;
      videoEl.defaultMuted = true;
      videoEl.preload = VIDEO_PLAYBACK_CONFIG.heroPreload;
      videoEl.src = candidate.url;
      videoEl.load();

      scheduleStallCheck(VIDEO_PLAYBACK_CONFIG.heroInitialTimeoutMs);
    };

    const onCandidateFailed = ({ timedOut = false } = {}) => {
      clearHeroTimers();
      const errInfo = describeMediaError(videoEl, { timedOut });

      if (
        activeCandidate &&
        errInfo.retryable &&
        transientRetriesUsed < VIDEO_PLAYBACK_CONFIG.maxTransientRetries
      ) {
        transientRetriesUsed += 1;
        retryTimer = window.setTimeout(() => {
          if (videoEl === primaryVideo && (userHeroPaused || prefersReducedMotion())) return;
          loadCandidate(activeCandidate);
        }, VIDEO_PLAYBACK_CONFIG.retryDelayMs);
        return;
      }

      if (activeCandidate?.url) {
        recordVideoFailure(activeCandidate.url, errInfo.code);
      }

      transientRetriesUsed = 0;
      if (candidateIdx >= candidates.length) {
        handleFailure(videoEl);
        return;
      }
      loadCandidate(candidates[candidateIdx++]);
    };

    const tryNextStream = () => {
      if (candidateIdx >= candidates.length) {
        handleFailure(videoEl);
        return;
      }
      transientRetriesUsed = 0;
      loadCandidate(candidates[candidateIdx++]);
    };

    videoEl.onloadedmetadata = onMetadataLoaded;
    videoEl.onprogress = noteProgress;
    videoEl.onwaiting = () => {
      if (videoEl.readyState < 2) {
        scheduleStallCheck(VIDEO_PLAYBACK_CONFIG.heroProgressGraceMs);
      }
    };
    videoEl.onstalled = () => {
      if (videoEl.readyState < 2) {
        scheduleStallCheck(VIDEO_PLAYBACK_CONFIG.heroProgressGraceMs);
      }
    };
    videoEl.onloadeddata = markReady;
    videoEl.oncanplay = markReady;
    videoEl.onplaying = markReady;
    videoEl.onerror = () => onCandidateFailed({ timedOut: false });

    tryNextStream();

    if (videoEl.readyState >= 1) {
      onMetadataLoaded();
    }
    if (videoEl.readyState >= 2) {
      markReady();
    }
    registerManagedVideo(videoEl, { isHero: true });
  };

  const startPrimaryAfterPoster = () => {
    if (streamStarted || !allowBackgroundVideo || userHeroPaused || prefersReducedMotion()) return;
    if (document.hidden || document.body.classList.contains('is-modal-playing')) {
      const resumeWhenVisible = () => {
        if (
          !document.hidden &&
          !document.body.classList.contains('is-modal-playing') &&
          !streamStarted &&
          !userHeroPaused &&
          !prefersReducedMotion()
        ) {
          document.removeEventListener('visibilitychange', resumeWhenVisible);
          attachHeroStream(primaryVideo, primaryScene);
        }
      };
      document.addEventListener('visibilitychange', resumeWhenVisible);
      return;
    }
    attachHeroStream(primaryVideo, primaryScene);
  };

  if (allowBackgroundVideo) {
    // Prioritize Hero LCP poster image first before beginning 6.95 MB background video fetch
    if (fallbackImg.complete) {
      startPrimaryAfterPoster();
    } else {
      let posterCeilingTimer = null;
      const triggerHeroStreamOnce = () => {
        if (posterCeilingTimer) {
          window.clearTimeout(posterCeilingTimer);
          posterCeilingTimer = null;
        }
        startPrimaryAfterPoster();
      };
      fallbackImg.addEventListener('load', triggerHeroStreamOnce, { once: true });
      fallbackImg.addEventListener('error', triggerHeroStreamOnce, { once: true });
      posterCeilingTimer = window.setTimeout(triggerHeroStreamOnce, 1200);
    }

    if (HERO_SCENES.length > 1 && secondaryVideo) {
      let crossfading = false;
      primaryVideo.loop = false;
      secondaryVideo.loop = false;

      const scheduleCrossfade = () => {
        if (crossfading || userHeroPaused || !shouldLoadBackgroundVideo({ allowMobileSlow: false })) {
          return;
        }
        const nextIdx = (activeSceneIdx + 1) % HERO_SCENES.length;
        const nextScene = HERO_SCENES[nextIdx];
        const incoming = activeSceneIdx % 2 === 0 ? secondaryVideo : primaryVideo;
        const outgoing = activeSceneIdx % 2 === 0 ? primaryVideo : secondaryVideo;

        crossfading = true;
        attachHeroStream(incoming, nextScene);
        incoming.addEventListener(
          'canplay',
          () => {
            revealHeroVideo(incoming);
            outgoing.classList.remove('is-ready');
            markManagedVideoReady(outgoing, false);
            activeSceneIdx = nextIdx;
            crossfading = false;
          },
          { once: true }
        );
      };

      primaryVideo.addEventListener('ended', scheduleCrossfade);
      secondaryVideo.addEventListener('ended', scheduleCrossfade);
    }
  }

  window.addEventListener('pagehide', () => {
    clearHeroTimers();
    primaryVideo.pause();
    secondaryVideo?.pause();
  });

  playbackBtn?.addEventListener('click', () => {
    if (prefersReducedMotion()) return;
    userHeroPaused = !userHeroPaused;
    updatePlaybackUi();
    if (!userHeroPaused && !primaryVideo.getAttribute('src')) {
      clearVideoFailures(primaryScene.videoId);
      attachHeroStream(primaryVideo, primaryScene, { ignoreFailures: true });
      return;
    }
    selectActiveInlineVideo();
  });

  fullScreenBtn?.addEventListener('click', () => {
    const activeScene = HERO_SCENES[activeSceneIdx] || primaryScene;
    modalController.openMedia(
      {
        id: 'hero-main-film',
        title: 'THE NIGHT BELONGS TO BALLR',
        subtitle: 'BALLR Pune Main Room',
        format: 'Feature Film',
        type: 'video',
        videoId: activeScene.videoId,
        thumbnailId: activeScene.fallbackPhotoId,
        description: 'Experience nightlife without limits at BALLR Pune, Kalyani Nagar.'
      },
      fullScreenBtn
    );
  });
}

/**
 * Renders Venue Essential Info Strip directly below the Hero.
 * Hides internal-note items (and hides the whole strip unless >= MIN_INFO_ITEMS remain).
 */
function renderVenueInfoStrip() {
  const strip = document.getElementById('venue-info-strip');
  const container = document.getElementById('venue-info-strip-grid');
  if (!strip || !container) return;

  const resolvedItems = BUSINESS_INFO.venueInfo.map((item) =>
    item.key === 'agePolicy' ? { ...item, value: BUSINESS_INFO.agePolicy } : item
  );
  const visibleItems = filterLaunchItems(resolvedItems, 'Info Strip', (item) => item.label);

  container.innerHTML = '';

  if (visibleItems.length < MIN_INFO_ITEMS) {
    strip.hidden = true;
    hiddenDraftItems.push(
      `[Info Strip] info strip hidden: ${visibleItems.length} of ${MIN_INFO_ITEMS} required items confirmed`
    );
    return;
  }

  strip.hidden = false;

  visibleItems.forEach((item) => {
    const cell = document.createElement('div');
    cell.className = 'info-strip__item';

    const label = document.createElement('span');
    label.className = 'info-strip__label';
    label.textContent = item.label;

    const value = document.createElement('span');
    value.className = 'info-strip__value';
    value.textContent = item.value;

    cell.appendChild(label);
    cell.appendChild(value);
    container.appendChild(cell);
  });
}

/**
 * Renders Section 5 — The BALLR Experience (Luxury Editorial Composition)
 * Hides pillars with placeholder/internal-note media or text (and the whole section if none remain).
 */
function renderExperienceSection() {
  const section = document.getElementById('experience');
  const container = document.getElementById('experience-grid');
  if (!section || !container) return;

  const visiblePillars = filterLaunchItems(
    EXPERIENCE_PILLARS,
    'Experience',
    (pillar) => pillar.title
  );

  container.innerHTML = '';

  const hasPillars = visiblePillars.length > 0;
  setSectionVisibility('experience', hasPillars);

  if (!hasPillars) {
    hiddenDraftItems.push(
      `[Experience] experience section hidden: 0 of ${EXPERIENCE_PILLARS.length} pillars confirmed`
    );
    return;
  }

  visiblePillars.forEach((pillar, idx) => {
    const article = document.createElement('article');
    const layoutClass =
      idx === 0 || idx === 3 ? 'experience-item--lead' : 'experience-item--offset';
    article.className = `experience-item ${layoutClass} reveal-on-scroll`;

    const figure = document.createElement('figure');
    figure.className = 'experience-item__media media-frame reveal-curtain';
    if (idx % 2 === 1) {
      figure.style.setProperty('--reveal-delay', '120ms');
    }

    const img = document.createElement('img');
    img.className = 'media-frame__img';
    img.alt = pillar.alt;
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    img.width = 1400;
    img.height = idx === 0 || idx === 3 ? 875 : 1050;
    setResilientImageSource(img, pillar.photoId, {
      width: 1200,
      sizes:
        idx === 0 || idx === 3
          ? '(max-width: 768px) 92vw, 56vw'
          : '(max-width: 768px) 92vw, 40vw',
      useSrcSet: true
    });

    figure.appendChild(img);

    const body = document.createElement('div');
    body.className = 'experience-item__body';

    const meta = document.createElement('div');
    meta.className = 'experience-item__meta';
    const idxSpan = document.createElement('span');
    idxSpan.textContent = pillar.index;
    const sepSpan = document.createElement('span');
    sepSpan.setAttribute('aria-hidden', 'true');
    sepSpan.textContent = '/';
    const catSpan = document.createElement('span');
    catSpan.textContent = pillar.category;
    meta.append(idxSpan, sepSpan, catSpan);

    const heading = document.createElement('h3');
    heading.className = 'experience-item__title';
    heading.textContent = pillar.title;

    const desc = document.createElement('p');
    desc.className = 'experience-item__desc';
    desc.textContent = pillar.description;

    body.appendChild(meta);
    body.appendChild(heading);
    body.appendChild(desc);

    article.appendChild(figure);
    article.appendChild(body);
    container.appendChild(article);
  });
}

/**
 * Accessible Event Video & Highlight Modal Controller
 */
function createMediaModalController() {
  const modal = document.getElementById('media-modal');
  const dialog = modal?.querySelector('.modal__dialog');
  const stage = document.getElementById('media-modal-stage');
  const kicker = document.getElementById('media-modal-kicker');
  const title = document.getElementById('media-modal-title');
  const desc = document.getElementById('media-modal-desc');
  const closeBtn = document.getElementById('media-modal-close');
  const fullScreenBtn = document.getElementById('media-modal-fullscreen-btn');

  if (!modal || !dialog || !stage || !kicker || !title || !desc || !closeBtn) {
    return { openMedia: () => {} };
  }

  let lastTrigger = null;
  let currentItem = null;
  let streamCandidates = [];
  let streamIdx = 0;
  let transientRetriesUsed = 0;
  let stageSessionId = 0;
  let closeCleanupTimer = null;
  let videoTimeoutTimer = null;
  let bufferingNoticeTimer = null;
  let retryTimer = null;

  const clearStageTimers = () => {
    window.clearTimeout(videoTimeoutTimer);
    window.clearTimeout(bufferingNoticeTimer);
    window.clearTimeout(retryTimer);
    videoTimeoutTimer = null;
    bufferingNoticeTimer = null;
    retryTimer = null;
  };

  const teardownStageMedia = () => {
    stageSessionId += 1;
    clearStageTimers();

    const existingVideo = stage.querySelector('video');
    if (existingVideo) {
      existingVideo.onloadstart = null;
      existingVideo.onloadedmetadata = null;
      existingVideo.onprogress = null;
      existingVideo.onloadeddata = null;
      existingVideo.oncanplay = null;
      existingVideo.oncanplaythrough = null;
      existingVideo.onplaying = null;
      existingVideo.onwaiting = null;
      existingVideo.onstalled = null;
      existingVideo.onpause = null;
      existingVideo.onended = null;
      existingVideo.onabort = null;
      existingVideo.onerror = null;
      existingVideo.pause();
      existingVideo.removeAttribute('src');
      existingVideo.load();
    }
  };

  const renderPosterFallback = (errorInfo = null) => {
    teardownStageMedia();
    stage.innerHTML = '';
    if (fullScreenBtn) fullScreenBtn.hidden = true;

    const thumbId = currentItem.thumbnailId || currentItem.videoId;
    const thumbSpec = getImageSpec(thumbId);

    const wrapper = document.createElement('div');
    wrapper.className = 'modal__fallback';

    const img = document.createElement('img');
    img.alt = currentItem.title;
    img.referrerPolicy = 'no-referrer';
    img.width = thumbSpec.width;
    img.height = thumbSpec.height;
    setResilientImageSource(img, thumbId, {
      width: Math.min(1200, thumbSpec.maxWidth || 1200),
      sizes: '(max-width: 768px) 96vw, 90vw',
      useSrcSet: true,
      lazyFade: false
    });

    const overlay = document.createElement('div');
    overlay.className = 'modal__fallback-overlay';

    const message = document.createElement('p');
    message.className = 'modal__fallback-text';
    message.textContent =
      errorInfo?.message || 'Unable to load this video right now. Please try again.';

    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'btn btn--primary btn--sm';
    retryBtn.textContent = 'Retry Video';
    retryBtn.addEventListener('click', () => {
      if (!currentItem) return;
      clearVideoFailures(currentItem.videoId);
      streamCandidates = getVideoStreamCandidates(currentItem.videoId, { ignoreFailures: true });
      streamIdx = 0;
      transientRetriesUsed = 0;
      renderStage();
    });

    overlay.appendChild(message);
    overlay.appendChild(retryBtn);
    wrapper.appendChild(img);
    wrapper.appendChild(overlay);
    stage.appendChild(wrapper);
  };

  const renderStage = () => {
    if (!currentItem) return;
    teardownStageMedia();
    stage.innerHTML = '';
    const session = stageSessionId;

    if (currentItem.type === 'photo') {
      if (fullScreenBtn) fullScreenBtn.hidden = true;
      const spec = getImageSpec(currentItem.photoId);
      const img = document.createElement('img');
      img.alt = currentItem.title;
      img.referrerPolicy = 'no-referrer';
      img.width = spec.width;
      img.height = spec.height;
      setResilientImageSource(img, currentItem.photoId, {
        width: Math.min(1600, spec.maxWidth || 1600),
        sizes: '(max-width: 768px) 96vw, 90vw',
        useSrcSet: true,
        lazyFade: false
      });
      stage.appendChild(img);
      return;
    }

    if (streamIdx >= streamCandidates.length) {
      const lastError =
        streamCandidates.length === 0
          ? {
              code: 'NO_CANDIDATE',
              message: 'This video could not be reached on your connection. Tap Retry to try again.',
              retryable: true
            }
          : null;
      renderPosterFallback(lastError);
      return;
    }

    if (fullScreenBtn) fullScreenBtn.hidden = false;

    const candidate = streamCandidates[streamIdx];
    const thumbId = currentItem.thumbnailId || currentItem.videoId;
    const thumbSpec = getImageSpec(thumbId);

    const video = document.createElement('video');
    video.controls = true;
    video.autoplay = true;
    video.muted = false;
    video.defaultMuted = false;
    video.volume = 1;
    video.playsInline = true;
    video.disablePictureInPicture = true;
    video.setAttribute('controlsList', 'nodownload');
    video.preload = VIDEO_PLAYBACK_CONFIG.modalPreload;
    if (candidate.crossOrigin) {
      video.crossOrigin = candidate.crossOrigin;
    }
    video.poster = DRIVE_URLS.sizedImage(thumbId, Math.min(1200, thumbSpec.maxWidth || 1200));

    // Loading / buffering status pill (pointer-events: none so native controls remain usable)
    const statusEl = document.createElement('div');
    statusEl.className = 'modal__stage-status';
    statusEl.setAttribute('role', 'status');
    statusEl.setAttribute('aria-live', 'polite');

    const spinner = document.createElement('span');
    spinner.className = 'modal__spinner';
    spinner.setAttribute('aria-hidden', 'true');

    const statusText = document.createElement('span');
    statusText.textContent = 'Loading video…';

    statusEl.appendChild(spinner);
    statusEl.appendChild(statusText);

    // Shown ONLY when autoplay is blocked by browser policy (NotAllowedError) — never as an error
    const playPrompt = document.createElement('button');
    playPrompt.type = 'button';
    playPrompt.className = 'btn btn--primary modal__play-prompt';
    playPrompt.hidden = true;
    playPrompt.textContent = 'Tap to Play';
    playPrompt.setAttribute('aria-label', `Play ${currentItem.title}`);
    playPrompt.addEventListener('click', () => {
      playPrompt.hidden = true;
      setStatusVisible(true, 'Starting playback…');
      const resumePromise = video.play();
      if (resumePromise && typeof resumePromise.catch === 'function') {
        resumePromise.catch((err) => {
          if (session !== stageSessionId || !modal.classList.contains('is-open')) return;
          if (err?.name === 'NotAllowedError') {
            setStatusVisible(false);
            playPrompt.hidden = false;
          } else if (err?.name !== 'AbortError') {
            handleCandidateFailure({ timedOut: false });
          }
        });
      }
    });

    const setStatusVisible = (visible, text = '') => {
      if (text) statusText.textContent = text;
      statusEl.hidden = !visible;
    };

    let attemptStartedAt = Date.now();
    let lastProgressAt = Date.now();
    let hasDecodedFrame = false;

    const isStale = () => session !== stageSessionId || !modal.classList.contains('is-open');

    const noteProgress = () => {
      lastProgressAt = Date.now();
    };

    const clearTimeoutGuard = () => {
      window.clearTimeout(videoTimeoutTimer);
      videoTimeoutTimer = null;
    };

    const scheduleBufferingNotice = (text) => {
      window.clearTimeout(bufferingNoticeTimer);
      bufferingNoticeTimer = window.setTimeout(() => {
        if (isStale() || !playPrompt.hidden) return;
        if (video.readyState < 3 && !video.paused) {
          setStatusVisible(true, text);
        }
      }, VIDEO_PLAYBACK_CONFIG.modalBufferingNoticeMs);
    };

    const scheduleStallTimeout = (delayMs) => {
      clearTimeoutGuard();
      videoTimeoutTimer = window.setTimeout(() => {
        if (isStale() || hasDecodedFrame || video.readyState >= 2) return;
        const now = Date.now();
        const idleForMs = now - lastProgressAt;
        const totalMs = now - attemptStartedAt;
        // Never kill a video that is actively receiving bytes/progress, up to max ceiling
        if (
          totalMs < VIDEO_PLAYBACK_CONFIG.modalMaxLoadMs &&
          idleForMs < VIDEO_PLAYBACK_CONFIG.modalProgressGraceMs
        ) {
          setStatusVisible(true, 'Still buffering on this connection…');
          const remaining = VIDEO_PLAYBACK_CONFIG.modalMaxLoadMs - totalMs;
          scheduleStallTimeout(Math.min(VIDEO_PLAYBACK_CONFIG.modalProgressGraceMs, remaining));
          return;
        }
        handleCandidateFailure({ timedOut: true });
      }, delayMs);
    };

    const handleCandidateFailure = ({ timedOut = false } = {}) => {
      clearStageTimers();
      if (isStale()) return;

      const errorInfo = describeMediaError(video, { timedOut });

      // Single smart retry for transient network / timeout failures (no infinite loops)
      if (
        errorInfo.retryable &&
        transientRetriesUsed < VIDEO_PLAYBACK_CONFIG.maxTransientRetries
      ) {
        transientRetriesUsed += 1;
        setStatusVisible(true, 'Connection interrupted — retrying…');
        retryTimer = window.setTimeout(() => {
          if (isStale()) return;
          renderStage();
        }, VIDEO_PLAYBACK_CONFIG.retryDelayMs);
        return;
      }

      recordVideoFailure(candidate.url, errorInfo.code);
      transientRetriesUsed = 0;

      if (streamIdx + 1 < streamCandidates.length) {
        streamIdx += 1;
        renderStage();
        return;
      }

      renderPosterFallback(errorInfo);
    };

    video.onloadstart = () => {
      noteProgress();
      if (!hasDecodedFrame) {
        setStatusVisible(true, 'Loading video…');
      }
    };
    video.onloadedmetadata = () => {
      noteProgress();
    };
    video.onprogress = () => {
      noteProgress();
    };
    video.onloadeddata = () => {
      hasDecodedFrame = true;
      clearTimeoutGuard();
      failedVideoUrls.delete(candidate.url);
    };
    video.oncanplay = () => {
      hasDecodedFrame = true;
      clearTimeoutGuard();
      window.clearTimeout(bufferingNoticeTimer);
      bufferingNoticeTimer = null;
      failedVideoUrls.delete(candidate.url);
      setStatusVisible(false);
    };
    video.oncanplaythrough = () => {
      hasDecodedFrame = true;
      clearTimeoutGuard();
      window.clearTimeout(bufferingNoticeTimer);
      bufferingNoticeTimer = null;
      setStatusVisible(false);
    };
    video.onplaying = () => {
      hasDecodedFrame = true;
      clearTimeoutGuard();
      window.clearTimeout(bufferingNoticeTimer);
      bufferingNoticeTimer = null;
      failedVideoUrls.delete(candidate.url);
      playPrompt.hidden = true;
      setStatusVisible(false);
    };
    video.onwaiting = () => {
      if (isStale()) return;
      if (playPrompt.hidden) {
        scheduleBufferingNotice('Buffering…');
        if (!hasDecodedFrame) {
          scheduleStallTimeout(VIDEO_PLAYBACK_CONFIG.modalProgressGraceMs);
        }
      }
    };
    video.onstalled = () => {
      if (isStale()) return;
      if (playPrompt.hidden) {
        scheduleBufferingNotice('Waiting for connection…');
        if (!hasDecodedFrame) {
          scheduleStallTimeout(VIDEO_PLAYBACK_CONFIG.modalProgressGraceMs);
        }
      }
    };
    video.onpause = () => {
      if (hasDecodedFrame) {
        setStatusVisible(false);
      }
    };
    video.onended = () => {
      setStatusVisible(false);
    };
    video.onerror = () => handleCandidateFailure({ timedOut: false });

    video.src = candidate.url;
    stage.appendChild(video);
    stage.appendChild(statusEl);
    stage.appendChild(playPrompt);

    scheduleStallTimeout(VIDEO_PLAYBACK_CONFIG.modalInitialTimeoutMs);

    const playAttempt = video.play();
    if (playAttempt && typeof playAttempt.catch === 'function') {
      playAttempt.catch((err) => {
        if (isStale()) return;
        // AbortError happens normally during fast close or source swap
        if (err?.name === 'AbortError') return;
        // Autoplay restriction is NOT a stream failure — keep video + controls ready
        if (err?.name === 'NotAllowedError') {
          clearTimeoutGuard();
          window.clearTimeout(bufferingNoticeTimer);
          bufferingNoticeTimer = null;
          setStatusVisible(false);
          playPrompt.hidden = false;
        }
      });
    }
  };

  if ('inert' in modal) {
    modal.inert = !modal.classList.contains('is-open');
  }

  const closeModal = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    teardownStageMedia();
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if ('inert' in modal) modal.inert = true;
    setBodyLocked(false, 'is-modal-playing');
    currentItem = null;
    streamCandidates = [];
    streamIdx = 0;
    transientRetriesUsed = 0;
    selectActiveInlineVideo();

    window.clearTimeout(closeCleanupTimer);
    closeCleanupTimer = window.setTimeout(() => {
      if (!modal.classList.contains('is-open')) {
        stage.innerHTML = '';
      }
    }, 300);

    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
  };

  const openMedia = (item, triggerEl = null) => {
    window.clearTimeout(closeCleanupTimer);
    lastTrigger = triggerEl;
    currentItem = item;
    streamCandidates =
      item.type === 'video' ? getVideoStreamCandidates(item.videoId, { ignoreFailures: true }) : [];
    streamIdx = 0;
    transientRetriesUsed = 0;

    kicker.textContent = `${item.format} · ${item.subtitle}`;
    title.textContent = item.title;
    desc.textContent = item.description;

    setBodyLocked(true, 'is-modal-playing');
    selectActiveInlineVideo();

    if ('inert' in modal) modal.inert = false;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    renderStage();
    closeBtn.focus();
  };

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden || !modal.classList.contains('is-open')) return;
    const activeVideo = stage.querySelector('video');
    if (activeVideo && !activeVideo.paused) {
      activeVideo.pause();
    }
  });

  fullScreenBtn?.addEventListener('click', () => {
    const activeEl = stage.querySelector('video') || stage;
    if (activeEl && typeof activeEl.requestFullscreen === 'function') {
      activeEl.requestFullscreen().catch(() => {});
    }
  });

  closeBtn.addEventListener('click', closeModal);
  modal.querySelectorAll('[data-close-modal]').forEach((el) => {
    el.addEventListener('click', closeModal);
  });

  document.addEventListener('keydown', (event) => {
    if (!modal.classList.contains('is-open')) return;
    if (event.key === 'Escape') {
      closeModal();
      return;
    }
    trapFocusInDialog(dialog, event);
  });

  return { openMedia };
}

/**
 * Renders "This Week at BALLR" upcoming strip at the top of the Events section.
 * Hides cleanly if UPCOMING_EVENTS is empty.
 */
function renderUpcomingEvents(onBookEvent) {
  const wrapper = document.getElementById('upcoming-events-block');
  const list = document.getElementById('upcoming-events-list');
  if (!wrapper || !list) return;

  const visibleEvents = filterLaunchItems(UPCOMING_EVENTS, 'This Week at BALLR', (ev) => ev.title);
  const hasEvents = visibleEvents.length > 0;

  setSectionVisibility('events', hasEvents);

  if (!hasEvents) {
    wrapper.hidden = true;
    list.innerHTML = '';
    if (!LAUNCH_MODE && UPCOMING_EVENTS.length > 0) {
      hiddenDraftItems.push(
        `[This Week at BALLR] weekly schedule hidden: 0 of ${UPCOMING_EVENTS.length} upcoming events confirmed`
      );
    }
    return;
  }

  wrapper.hidden = false;
  list.innerHTML = '';

  visibleEvents.forEach((ev, idx) => {
    const row = document.createElement('article');
    row.className = 'upcoming-row stagger-item';
    row.style.setProperty('--stagger-i', String(idx));

    const dateCol = document.createElement('div');
    dateCol.className = 'upcoming-row__date';

    const daySpan = document.createElement('span');
    daySpan.className = 'upcoming-row__day';
    daySpan.textContent = ev.day;

    const numSpan = document.createElement('span');
    numSpan.className = 'upcoming-row__num';
    numSpan.textContent = ev.displayDate;

    dateCol.appendChild(daySpan);
    dateCol.appendChild(numSpan);

    const infoCol = document.createElement('div');
    infoCol.className = 'upcoming-row__info';

    const titleEl = document.createElement('h3');
    titleEl.className = 'upcoming-row__title';
    titleEl.textContent = ev.title;

    const metaEl = document.createElement('p');
    metaEl.className = 'upcoming-row__meta';
    metaEl.textContent = `${ev.artist} · ${ev.entryNote}`;

    infoCol.appendChild(titleEl);
    infoCol.appendChild(metaEl);

    const actionCol = document.createElement('div');
    actionCol.className = 'upcoming-row__action';

    const bookBtn = document.createElement('button');
    bookBtn.type = 'button';
    bookBtn.className = 'btn btn--outline-gold btn--sm';
    bookBtn.textContent = 'Book';
    bookBtn.setAttribute('aria-label', `Book table or entry for ${ev.title} on ${ev.displayDate}`);
    bookBtn.addEventListener('click', () => {
      onBookEvent({
        date: ev.isoDate,
        reservationType: ev.reservationType
      });
    });

    actionCol.appendChild(bookBtn);

    row.appendChild(dateCol);
    row.appendChild(infoCol);
    row.appendChild(actionCol);
    list.appendChild(row);
  });
}

/**
 * Section 7 — Hospitality Mixology Reel (Poster-First, User-Initiated Playback)
 * Avoids fetching the ~7.96 MB BartenderLife.mp4 file when scrolling near #hospitality;
 * full native on-site playback + retry fallback launches only on explicit user click.
 */
function initHospitalityMedia(modalController) {
  const inlineVideo = document.getElementById('bartender-inline-video');
  const openBtn = document.getElementById('open-bartender-btn');
  const overlayBtn = document.getElementById('bartender-play-overlay');

  if (inlineVideo) {
    inlineVideo.removeAttribute('src');
    inlineVideo.preload = 'none';
  }

  const bartenderItem = {
    id: 'bartender-life',
    title: 'Behind the Bar',
    subtitle: 'BALLR Mixology Reel',
    format: 'Hospitality Film',
    type: 'video',
    videoId: MEDIA_IDS.hospitality.bartenderLife,
    thumbnailId: MEDIA_IDS.hospitality.bartenderLife,
    description:
      'Signature pours, crafted cocktails, and precision bar theatre at BALLR Pune.'
  };

  openBtn?.addEventListener('click', () => modalController.openMedia(bartenderItem, openBtn));
  overlayBtn?.addEventListener('click', () =>
    modalController.openMedia(bartenderItem, overlayBtn)
  );
}

/**
 * Section 8 — Guest Gallery Masonry & Accessible Lightbox
 */
function initGuestGalleryAndLightbox() {
  const grid = document.getElementById('guest-gallery-grid');
  const lightbox = document.getElementById('lightbox');
  const container = lightbox?.querySelector('.lightbox__container');
  const lightboxMedia = document.getElementById('lightbox-media');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxStatus = document.getElementById('lightbox-status');
  const lightboxStatusText = document.getElementById('lightbox-status-text');
  const lightboxRetryBtn = document.getElementById('lightbox-retry-btn');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxCounter = document.getElementById('lightbox-counter');
  const closeBtn = document.getElementById('lightbox-close');
  const prevBtn = document.getElementById('lightbox-prev');
  const nextBtn = document.getElementById('lightbox-next');

  if (!grid || !lightbox || !container || !lightboxImg || !lightboxCaption || !lightboxCounter) {
    return;
  }

  const photos = MEDIA_IDS.guestGallery;
  if (!Array.isArray(photos) || photos.length === 0) return;

  let currentIdx = 0;
  let lastTrigger = null;
  let slideRequestId = 0;
  let loadingDelayTimer = null;
  let switchTimer = null;
  let prefetchTimer = null;
  const prefetchedUrls = new Set();

  const clearTimers = () => {
    window.clearTimeout(loadingDelayTimer);
    window.clearTimeout(switchTimer);
    window.clearTimeout(prefetchTimer);
    loadingDelayTimer = null;
    switchTimer = null;
    prefetchTimer = null;
  };

  const setLightboxLoadingState = (loading) => {
    lightboxMedia?.classList.toggle('is-loading', loading);
    if (loading) {
      lightboxMedia?.classList.remove('has-error');
      if (lightboxRetryBtn) lightboxRetryBtn.hidden = true;
      if (lightboxStatus && lightboxStatusText) {
        lightboxStatusText.textContent = 'Loading photograph…';
        lightboxStatus.hidden = false;
      }
    } else if (!lightboxMedia?.classList.contains('has-error') && lightboxStatus) {
      lightboxStatus.hidden = true;
    }
  };

  const setLightboxErrorState = () => {
    window.clearTimeout(loadingDelayTimer);
    loadingDelayTimer = null;
    lightboxImg.classList.remove('is-switching');
    lightboxMedia?.classList.remove('is-loading');
    lightboxMedia?.classList.add('has-error');
    if (lightboxStatus && lightboxStatusText) {
      lightboxStatusText.textContent = 'Photograph unavailable on this connection.';
      lightboxStatus.hidden = false;
    }
    if (lightboxRetryBtn) {
      lightboxRetryBtn.hidden = false;
    }
  };

  const resetLightboxStatus = () => {
    window.clearTimeout(loadingDelayTimer);
    loadingDelayTimer = null;
    lightboxMedia?.classList.remove('is-loading', 'has-error');
    if (lightboxStatus) lightboxStatus.hidden = true;
    if (lightboxStatusText) lightboxStatusText.textContent = '';
    if (lightboxRetryBtn) lightboxRetryBtn.hidden = true;
  };

  const getLightboxTargetWidth = (item) => {
    const maxW = item.maxWidth || 1440;
    const vw = typeof window !== 'undefined' ? window.innerWidth || 1280 : 1280;
    const target = vw <= 768 ? 800 : vw <= 1280 ? 1200 : 1440;
    return Math.min(target, maxW);
  };

  const prefetchAdjacentSlides = (index) => {
    window.clearTimeout(prefetchTimer);
    prefetchTimer = null;
    if (!lightbox.classList.contains('is-open') || !canPrefetchMedia() || photos.length < 2) {
      return;
    }

    prefetchTimer = window.setTimeout(() => {
      if (!lightbox.classList.contains('is-open') || !canPrefetchMedia()) return;
      const adjacentIndices = [
        (index + 1) % photos.length,
        (index - 1 + photos.length) % photos.length
      ];
      const uniqueIndices = adjacentIndices.filter((idx, pos) => adjacentIndices.indexOf(idx) === pos);

      uniqueIndices.forEach((adjIdx) => {
        const item = photos[adjIdx];
        if (!item?.id) return;
        const url = DRIVE_URLS.sizedImage(item.id, getLightboxTargetWidth(item));
        if (!url || prefetchedUrls.has(url)) return;
        prefetchedUrls.add(url);
        if (typeof Image === 'function') {
          const preloader = new Image();
          preloader.referrerPolicy = 'no-referrer';
          preloader.decoding = 'async';
          preloader.src = url;
        }
      });
    }, 180);
  };

  const updateLightboxSlide = (animateSwitch = false) => {
    const item = photos[currentIdx];
    if (!item) return;

    clearTimers();
    const requestId = ++slideRequestId;
    resetLightboxStatus();

    if (animateSwitch && !prefersReducedMotion()) {
      lightboxImg.classList.add('is-switching');
    } else {
      lightboxImg.classList.remove('is-switching');
    }

    const targetWidth = getLightboxTargetWidth(item);
    lightboxImg.width = item.width || 1440;
    lightboxImg.height = item.height || 1080;
    lightboxImg.alt = item.caption;
    lightboxCaption.textContent = item.caption;
    lightboxCounter.textContent = `${currentIdx + 1} / ${photos.length}`;

    setResilientImageSource(lightboxImg, item.id, {
      width: targetWidth,
      sizes: '(max-width: 768px) 94vw, 88vw',
      widths: [800, 1200, 1440],
      useSrcSet: true,
      lazyFade: false
    });

    const handleLoaded = () => {
      if (requestId !== slideRequestId) return;
      window.clearTimeout(loadingDelayTimer);
      loadingDelayTimer = null;
      resetLightboxStatus();
      lightboxImg.classList.remove('is-switching');
      prefetchAdjacentSlides(currentIdx);
    };

    const handleFallbackExhausted = () => {
      if (requestId !== slideRequestId) return;
      setLightboxErrorState();
    };

    if (lightboxImg.complete && lightboxImg.naturalWidth > 0) {
      if (animateSwitch && !prefersReducedMotion()) {
        switchTimer = window.setTimeout(handleLoaded, 70);
      } else {
        handleLoaded();
      }
    } else {
      loadingDelayTimer = window.setTimeout(() => {
        if (requestId === slideRequestId && !(lightboxImg.complete && lightboxImg.naturalWidth > 0)) {
          setLightboxLoadingState(true);
        }
      }, 120);

      const onLoadOnce = () => {
        lightboxImg.removeEventListener('ballr:image-fallback', onFallbackOnce);
        handleLoaded();
      };
      const onFallbackOnce = () => {
        lightboxImg.removeEventListener('load', onLoadOnce);
        handleFallbackExhausted();
      };
      lightboxImg.addEventListener('load', onLoadOnce, { once: true });
      lightboxImg.addEventListener('ballr:image-fallback', onFallbackOnce, { once: true });
    }
  };

  if ('inert' in lightbox) {
    lightbox.inert = !lightbox.classList.contains('is-open');
  }

  const openLightbox = (index, triggerEl) => {
    currentIdx = ((index % photos.length) + photos.length) % photos.length;
    lastTrigger = triggerEl || document.activeElement;
    updateLightboxSlide(false);
    if ('inert' in lightbox) lightbox.inert = false;
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    setBodyLocked(true);
    closeBtn?.focus({ preventScroll: true });
  };

  const closeLightbox = () => {
    clearTimers();
    slideRequestId += 1;
    resetLightboxStatus();
    lightboxImg.classList.remove('is-switching');
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    if ('inert' in lightbox) lightbox.inert = true;
    setBodyLocked(false);
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus({ preventScroll: true });
    }
    lastTrigger = null;
  };

  const showPrev = () => {
    currentIdx = (currentIdx - 1 + photos.length) % photos.length;
    updateLightboxSlide(true);
  };

  const showNext = () => {
    currentIdx = (currentIdx + 1) % photos.length;
    updateLightboxSlide(true);
  };

  attachImageFallback(lightboxImg, photos[0]?.id);

  grid.innerHTML = '';
  photos.forEach((photo, index) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'gallery-tile media-frame reveal-tile';
    tile.style.setProperty('--tile-i', String(index));
    tile.setAttribute(
      'aria-label',
      `Open guest photograph ${index + 1} of ${photos.length}: ${photo.caption}`
    );

    // Band 1: 5/7 (index 0,1), Band 2: 4/4/4 (index 2,3,4), Band 3: 7/5 (index 5,6)
    const desktopVw =
      index === 1 || index === 5 ? '58vw' : index === 0 || index === 6 ? '42vw' : '33vw';

    const img = document.createElement('img');
    img.className = 'media-frame__img';
    img.alt = photo.caption;
    img.loading = 'lazy';
    img.fetchPriority = 'low';
    img.referrerPolicy = 'no-referrer';
    img.width = photo.width || 1440;
    img.height = photo.height || 1080;
    setResilientImageSource(img, photo.id, {
      width: Math.min(800, photo.maxWidth || 800),
      sizes: `(max-width: 359px) 94vw, (max-width: 1024px) 48vw, ${desktopVw}`,
      widths: [480, 800],
      useSrcSet: true,
      lazyFade: true
    });

    const scrim = document.createElement('span');
    scrim.className = 'gallery-tile__scrim';

    const scrimIndex = document.createElement('span');
    scrimIndex.className = 'gallery-tile__index';
    scrimIndex.textContent = String(index + 1).padStart(2, '0');

    const scrimLabel = document.createElement('span');
    scrimLabel.className = 'gallery-tile__label';
    scrimLabel.textContent = 'View Photo';

    scrim.appendChild(scrimIndex);
    scrim.appendChild(scrimLabel);

    tile.appendChild(img);
    tile.appendChild(scrim);
    tile.addEventListener('click', () => openLightbox(index, tile));
    grid.appendChild(tile);
  });

  lightboxRetryBtn?.addEventListener('click', () => {
    updateLightboxSlide(false);
  });

  closeBtn?.addEventListener('click', closeLightbox);
  prevBtn?.addEventListener('click', showPrev);
  nextBtn?.addEventListener('click', showNext);

  lightbox.querySelectorAll('[data-close-lightbox]').forEach((el) => {
    el.addEventListener('click', closeLightbox);
  });

  document.addEventListener('keydown', (event) => {
    if (!lightbox.classList.contains('is-open')) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeLightbox();
      return;
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      showPrev();
      return;
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      showNext();
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      if (currentIdx !== 0) {
        currentIdx = 0;
        updateLightboxSlide(true);
      }
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      const lastIdx = photos.length - 1;
      if (currentIdx !== lastIdx) {
        currentIdx = lastIdx;
        updateLightboxSlide(true);
      }
      return;
    }
    trapFocusInDialog(container, event);
  });

  let touchStartX = 0;
  let touchStartY = 0;
  let trackingTouch = false;

  lightbox.addEventListener(
    'touchstart',
    (event) => {
      if (
        !lightbox.classList.contains('is-open') ||
        event.touches?.length > 1 ||
        (event.target && typeof event.target.closest === 'function' && event.target.closest('button'))
      ) {
        trackingTouch = false;
        return;
      }
      const touch = event.changedTouches?.[0] || event.touches?.[0];
      if (!touch) return;
      touchStartX = touch.clientX || 0;
      touchStartY = touch.clientY || 0;
      trackingTouch = true;
    },
    { passive: true }
  );

  lightbox.addEventListener(
    'touchcancel',
    () => {
      trackingTouch = false;
    },
    { passive: true }
  );

  lightbox.addEventListener(
    'touchend',
    (event) => {
      if (!trackingTouch || !lightbox.classList.contains('is-open')) {
        trackingTouch = false;
        return;
      }
      trackingTouch = false;
      const touch = event.changedTouches?.[0];
      if (!touch) return;
      const deltaX = (touch.clientX || 0) - touchStartX;
      const deltaY = (touch.clientY || 0) - touchStartY;
      if (Math.abs(deltaX) < 45 || Math.abs(deltaX) <= Math.abs(deltaY) * 1.2) return;
      if (deltaX > 0) showPrev();
      else showNext();
    },
    { passive: true }
  );
}

/**
 * Section 2 — Accessible Mobile Navigation Menu with Focus Trap
 */
function initMobileMenu() {
  const menu = document.getElementById('mobile-menu');
  const backdrop = menu?.querySelector('.mobile-menu__backdrop');
  const content = menu?.querySelector('.mobile-menu__content');
  const openBtn = document.getElementById('mobile-menu-btn');
  const closeBtn = document.getElementById('mobile-menu-close');

  if (!menu || !content || !openBtn || !closeBtn) return;

  if ('inert' in menu) {
    menu.inert = !menu.classList.contains('is-open');
  }

  const setMenuState = (open, restoreFocus = true, { restoreScroll = true } = {}) => {
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    if ('inert' in menu) menu.inert = !open;
    openBtn.setAttribute('aria-expanded', String(open));
    setBodyLocked(open, '', { restoreScroll });
    if (open) {
      closeBtn.focus();
    } else if (restoreFocus) {
      openBtn.focus();
    }
  };

  openBtn.addEventListener('click', () => setMenuState(true));
  closeBtn.addEventListener('click', () => setMenuState(false));
  backdrop?.addEventListener('click', () => setMenuState(false));

  menu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      setMenuState(false, false, { restoreScroll: false });
    });
  });

  document.addEventListener('keydown', (event) => {
    if (!menu.classList.contains('is-open')) return;
    if (event.key === 'Escape') {
      setMenuState(false);
      return;
    }
    trapFocusInDialog(content, event);
  });

  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    if (menu.classList.contains('is-open')) {
      setMenuState(false, false);
    }
    const modalOpen = document.getElementById('media-modal')?.classList.contains('is-open');
    const lightboxOpen = document.getElementById('lightbox')?.classList.contains('is-open');
    if (!modalOpen && !lightboxOpen && document.body.classList.contains('is-locked')) {
      setBodyLocked(false);
    } else {
      syncMobileActionBar();
    }
  });
}

export function isCelebrationSectionVisible() {
  if (!CELEBRATION_ENQUIRIES || CELEBRATION_ENQUIRIES.showSection !== true) {
    return false;
  }
  if (LAUNCH_MODE && CELEBRATION_ENQUIRIES.confirmedForLaunch !== true) {
    return false;
  }
  return Array.isArray(CELEBRATION_ENQUIRIES.categories) && CELEBRATION_ENQUIRIES.categories.length > 0;
}

export function isCelebrationEnquiryType(reservationType) {
  if (!reservationType || !Array.isArray(CELEBRATION_ENQUIRIES?.categories)) return false;
  return CELEBRATION_ENQUIRIES.categories.some((cat) => cat.enquiryType === reservationType);
}

export function buildVipWhatsAppEnquiry({
  fullName,
  rawPhone,
  preferredDate,
  arrivalTime,
  guestCount,
  reservationType,
  chosenZone = null,
  hasConfirmedFloorPlan = false,
  optionalMsg = ''
}) {
  const isCelebration = isCelebrationEnquiryType(reservationType);

  let lines;
  if (isCelebration) {
    lines = [
      'Hello BALLR Pune,',
      '',
      'I would like to enquire about hosting a celebration.',
      '',
      `Enquiry type: ${reservationType}`,
      `Name: ${fullName}`,
      `Phone: ${rawPhone}`,
      `Preferred date: ${preferredDate}`,
      `Arrival time: ${arrivalTime}`,
      `Number of guests: ${guestCount}`
    ];

    if (chosenZone) {
      const zoneSuffix =
        hasConfirmedFloorPlan && chosenZone.tables ? ` (${chosenZone.tables})` : '';
      lines.push(`Preferred seating zone: ${chosenZone.name}${zoneSuffix}`);
    }

    lines.push(`Additional requirements: ${optionalMsg || 'None'}`);
    lines.push('');
    lines.push(
      'Please share availability and applicable details (subject to confirmation by BALLR Pune management).'
    );
  } else {
    const introLine =
      reservationType === 'General Enquiry'
        ? 'I would like to submit a general enquiry for BALLR Pune:'
        : 'I would like to enquire about a reservation at BALLR Pune:';

    lines = [
      'Hello BALLR Pune Team,',
      '',
      introLine,
      '',
      `Enquiry Category: ${reservationType}`,
      `Name: ${fullName}`,
      `Phone: ${rawPhone}`,
      `Preferred Date: ${preferredDate}`,
      `Preferred Arrival Time: ${arrivalTime}`,
      `Number of Guests: ${guestCount}`
    ];

    if (chosenZone) {
      const zoneSuffix =
        hasConfirmedFloorPlan && chosenZone.tables ? ` (${chosenZone.tables})` : '';
      lines.push(`Seating Preference: ${chosenZone.name}${zoneSuffix}`);
    }

    if (optionalMsg) {
      lines.push(`Additional Requirements: ${optionalMsg}`);
    }

    lines.push('');
    lines.push(
      'Please share availability and applicable details (subject to confirmation by BALLR Pune management).'
    );
  }

  const formattedText = lines.join('\n');
  const waUrl = `${BUSINESS_INFO.whatsappBaseUrl}?text=${encodeURIComponent(formattedText)}`;
  return { isCelebration, formattedText, waUrl };
}

/**
 * Section 8B — Celebrate at BALLR (Celebration & Corporate Enquiry Section)
 * Renders centralized enquiry categories from js/config.js with owner & launch gating.
 */
function renderCelebrateSection(onSelectCategory) {
  const section = document.getElementById('celebrate');
  const grid = document.getElementById('celebrate-grid');
  const otherWrap = document.getElementById('celebrate-other');
  const eyebrowEl = document.getElementById('celebrate-eyebrow');
  const line1El = document.getElementById('celebrate-heading-line-1');
  const line2El = document.getElementById('celebrate-heading-line-2');
  const summaryEl = document.getElementById('celebrate-summary');
  const disclaimerEl = document.getElementById('celebrate-disclaimer');

  if (!section || !grid) return;

  const visible = isCelebrationSectionVisible();
  setSectionVisibility('celebrate', visible);

  if (!CELEBRATION_ENQUIRIES?.confirmedForLaunch && !LAUNCH_MODE) {
    hiddenDraftItems.push(
      '[Celebrate at BALLR] proposed enquiry categories active in preview only (confirmedForLaunch is false — auto-hidden when LAUNCH_MODE is true)'
    );
  }

  if (!visible) {
    grid.innerHTML = '';
    if (otherWrap) {
      otherWrap.innerHTML = '';
      otherWrap.hidden = true;
    }
    return;
  }

  if (eyebrowEl && CELEBRATION_ENQUIRIES.eyebrow) {
    eyebrowEl.textContent = CELEBRATION_ENQUIRIES.eyebrow;
  }
  if (line1El && CELEBRATION_ENQUIRIES.headingLine1) {
    line1El.textContent = CELEBRATION_ENQUIRIES.headingLine1;
  }
  if (line2El && CELEBRATION_ENQUIRIES.headingLine2) {
    line2El.textContent = CELEBRATION_ENQUIRIES.headingLine2;
  }
  if (summaryEl && CELEBRATION_ENQUIRIES.summary) {
    summaryEl.textContent = CELEBRATION_ENQUIRIES.summary;
  }
  if (disclaimerEl && CELEBRATION_ENQUIRIES.disclaimer) {
    disclaimerEl.textContent = CELEBRATION_ENQUIRIES.disclaimer;
  }

  const categories = CELEBRATION_ENQUIRIES.categories || [];
  const featuredCategories = categories.filter((cat) => cat.featured !== false).slice(0, 3);
  const additionalCategories = categories.filter((cat) => cat.featured === false);

  grid.innerHTML = '';
  featuredCategories.forEach((cat, idx) => {
    const card = document.createElement('article');
    card.className = 'celebrate-card stagger-item';
    card.style.setProperty('--stagger-i', String(idx));

    const meta = document.createElement('div');
    meta.className = 'celebrate-card__meta';
    const indexSpan = document.createElement('span');
    indexSpan.textContent = cat.index;
    const sepSpan = document.createElement('span');
    sepSpan.setAttribute('aria-hidden', 'true');
    sepSpan.textContent = '/';
    const kickerSpan = document.createElement('span');
    kickerSpan.textContent = cat.kicker;
    meta.append(indexSpan, sepSpan, kickerSpan);

    const heading = document.createElement('h3');
    heading.className = 'celebrate-card__title';
    heading.textContent = cat.title;

    const desc = document.createElement('p');
    desc.className = 'celebrate-card__desc';
    desc.textContent = cat.description;

    const footer = document.createElement('div');
    footer.className = 'celebrate-card__footer';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn--vip-outline btn--sm';
    btn.dataset.celebrateCategory = cat.id;
    btn.dataset.enquiryType = cat.enquiryType;
    btn.textContent = cat.ctaLabel;
    btn.setAttribute('aria-label', `${cat.ctaLabel} — preselect ${cat.enquiryType} in concierge form`);
    btn.addEventListener('click', () => {
      onSelectCategory({ reservationType: cat.enquiryType });
    });

    footer.appendChild(btn);
    card.append(meta, heading, desc, footer);
    grid.appendChild(card);
  });

  if (otherWrap) {
    otherWrap.innerHTML = '';
    const extraCat = additionalCategories[0];
    if (extraCat) {
      otherWrap.hidden = false;

      const copyDiv = document.createElement('div');
      copyDiv.className = 'celebrate-other__copy';

      const kicker = document.createElement('span');
      kicker.className = 'celebrate-other__kicker';
      kicker.textContent = `${extraCat.index} / ${extraCat.kicker}`;

      const title = document.createElement('h3');
      title.className = 'celebrate-other__title';
      title.textContent = extraCat.title;

      const desc = document.createElement('p');
      desc.className = 'celebrate-other__desc';
      desc.textContent = extraCat.description;

      copyDiv.append(kicker, title, desc);

      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.className = 'btn btn--secondary btn--sm';
      actionBtn.dataset.celebrateCategory = extraCat.id;
      actionBtn.dataset.enquiryType = extraCat.enquiryType;
      actionBtn.textContent = extraCat.ctaLabel;
      actionBtn.setAttribute(
        'aria-label',
        `${extraCat.ctaLabel} — preselect ${extraCat.enquiryType} in concierge form`
      );
      actionBtn.addEventListener('click', () => {
        onSelectCategory({ reservationType: extraCat.enquiryType });
      });

      otherWrap.append(copyDiv, actionBtn);
    } else {
      otherWrap.hidden = true;
    }
  }
}

/**
 * Section 9 — VIP Table & Celebration WhatsApp Enquiry Form
 * Includes Indian mobile phone validation, arrival time selector, and pre-fill support.
 */
function initVipForm() {
  const vipSection = document.getElementById('vip');
  const form = document.getElementById('vip-form');
  const nameInput = document.getElementById('guest-name');
  const phoneInput = document.getElementById('guest-phone');
  const dateInput = document.getElementById('preferred-date');
  const arrivalSelect = document.getElementById('arrival-time');
  const countInput = document.getElementById('guest-count');
  const typeSelect = document.getElementById('reservation-type');
  const celebrationGroup = document.getElementById('celebration-type-group');
  const zoneSelect = document.getElementById('table-zone');
  const messageInput = document.getElementById('guest-message');
  const submitBtn = document.getElementById('vip-submit-btn');

  const handoffBox = document.getElementById('vip-handoff');
  const handoffEyebrow = document.getElementById('vip-handoff-eyebrow');
  const handoffText = document.getElementById('vip-handoff-text');
  const whatsappLink = document.getElementById('vip-whatsapp-link');
  const resetBtn = document.getElementById('vip-reset-btn');

  // Floor plan interactive elements
  const vipLeadCopy = document.getElementById('vip-lead-copy');
  const floorPlanEyebrow = document.getElementById('floor-plan-eyebrow');
  const floorPlanTitle = document.getElementById('floor-plan-title');
  const floorPlanLegend = document.getElementById('floor-plan-legend');
  const floorCanvas = document.getElementById('floor-plan-canvas');
  const floorSvg = document.getElementById('vip-floor-svg');
  const zoneChipsWrap = document.getElementById('floor-zone-buttons');
  const zoneDetailsBox = document.getElementById('floor-zone-details');
  const zoneKicker = document.getElementById('zone-detail-kicker');
  const zoneTitle = document.getElementById('zone-detail-title');
  const zoneMeta = document.getElementById('zone-detail-meta');
  const zoneClearBtn = document.getElementById('zone-clear-btn');

  if (
    !form ||
    !nameInput ||
    !phoneInput ||
    !dateInput ||
    !arrivalSelect ||
    !countInput ||
    !typeSelect
  ) {
    return { prefill: () => {} };
  }

  // Sync Celebration & Corporate options in #reservation-type from js/config.js
  const celebrationEnabled = isCelebrationSectionVisible();
  if (celebrationGroup) {
    celebrationGroup.innerHTML = '';
    if (celebrationEnabled) {
      CELEBRATION_ENQUIRIES.categories.forEach((cat) => {
        const opt = document.createElement('option');
        opt.value = cat.enquiryType;
        opt.textContent = cat.enquiryType;
        celebrationGroup.appendChild(opt);
      });
      celebrationGroup.hidden = false;
      celebrationGroup.disabled = false;
    } else {
      celebrationGroup.hidden = true;
      celebrationGroup.disabled = true;
    }
  }

  const confirmedFloorZones = isAuthorizedProductionLaunch()
    ? VIP_FLOOR_ZONES.filter((zone) => {
        if (zone.confirmed !== true) {
          hiddenDraftItems.push(`[Floor Plan] ${zone.name} (unconfirmed)`);
          return false;
        }
        if (itemHasInternalNote(zone)) {
          hiddenDraftItems.push(`[Floor Plan] ${zone.name} (contains internal note)`);
          return false;
        }
        return true;
      })
    : [];

  const hasConfirmedFloorPlan = confirmedFloorZones.length > 0;
  if (!hasConfirmedFloorPlan && !isAuthorizedProductionLaunch()) {
    hiddenDraftItems.push(
      `[Floor Plan] interactive floor plan hidden: 0 of ${VIP_FLOOR_ZONES.length} zones confirmed`
    );
  }

  const activeZones = hasConfirmedFloorPlan ? confirmedFloorZones : VIP_FALLBACK_ZONES;
  const zonesById = new Map(activeZones.map((z) => [z.id, z]));
  let selectedZoneId = '';
  let lastAutoReservationType = '';

  if (floorCanvas) floorCanvas.hidden = !hasConfirmedFloorPlan;
  if (floorPlanLegend) floorPlanLegend.hidden = !hasConfirmedFloorPlan;
  if (vipLeadCopy) {
    vipLeadCopy.textContent = hasConfirmedFloorPlan
      ? 'Select your preferred table zone on the floor plan or submit details directly to our concierge desk.'
      : 'Choose your seating preference and send your details to our concierge desk.';
  }
  if (floorPlanEyebrow) {
    floorPlanEyebrow.textContent = hasConfirmedFloorPlan
      ? 'Main Room Schematic'
      : 'Seating Preference';
  }
  if (floorPlanTitle) {
    floorPlanTitle.textContent = hasConfirmedFloorPlan
      ? 'Tap a Zone to Select'
      : 'Choose a seating preference';
  }

  if (zoneSelect) {
    zoneSelect.innerHTML = '<option value="">Any / Concierge Recommendation</option>';
    activeZones.forEach((zone) => {
      const opt = document.createElement('option');
      opt.value = zone.id;
      opt.textContent = hasConfirmedFloorPlan
        ? `${zone.name} (${zone.tables} · ${zone.capacity})`
        : zone.name;
      zoneSelect.appendChild(opt);
    });
  }

  if (hasConfirmedFloorPlan && floorSvg) {
    floorSvg.querySelectorAll('.floor-zone[data-zone-id]').forEach((el) => {
      const zoneId = el.getAttribute('data-zone-id') || '';
      el.hidden = !zonesById.has(zoneId);
    });
  }

  const renderZoneChips = () => {
    if (!zoneChipsWrap) return;
    zoneChipsWrap.innerHTML = '';
    zoneChipsWrap.classList.toggle('floor-plan__chips--cards', !hasConfirmedFloorPlan);

    activeZones.forEach((zone) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = hasConfirmedFloorPlan
        ? 'floor-plan__chip'
        : 'floor-plan__chip floor-plan__chip--card';
      btn.dataset.zoneId = zone.id;
      btn.setAttribute('aria-pressed', 'false');

      if (hasConfirmedFloorPlan) {
        btn.textContent = zone.name;
      } else {
        const titleSpan = document.createElement('span');
        titleSpan.textContent = zone.name;
        const subSpan = document.createElement('span');
        subSpan.className = 'floor-plan__chip-sub';
        subSpan.textContent = zone.reservationType;
        btn.appendChild(titleSpan);
        btn.appendChild(subSpan);
      }

      btn.addEventListener('click', () => {
        applyZoneSelection(selectedZoneId === zone.id ? '' : zone.id, { syncType: true });
      });
      zoneChipsWrap.appendChild(btn);
    });
  };

  const applyZoneSelection = (zoneId, { syncType = true, syncSelect = true } = {}) => {
    selectedZoneId = zonesById.has(zoneId) ? zoneId : '';
    const zone = zonesById.get(selectedZoneId) || null;

    floorSvg?.classList.toggle('has-selection', Boolean(zone));
    zoneDetailsBox?.classList.toggle('is-active', Boolean(zone));

    floorSvg?.querySelectorAll('.floor-zone[data-zone-id]').forEach((el) => {
      const active = el.getAttribute('data-zone-id') === selectedZoneId;
      el.classList.toggle('is-selected', active);
      el.setAttribute('aria-pressed', String(active));
    });

    zoneChipsWrap?.querySelectorAll('.floor-plan__chip[data-zone-id]').forEach((btn) => {
      const active = btn.dataset.zoneId === selectedZoneId;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    if (zoneKicker && zoneTitle && zoneMeta && zoneClearBtn) {
      if (zone) {
        if (hasConfirmedFloorPlan) {
          zoneKicker.textContent = `Tables ${zone.tables} · ${zone.capacity}`;
          zoneTitle.textContent = zone.name;
          const spendNote =
            !zone.minimumSpend || hasInternalNote(zone.minimumSpend)
              ? ''
              : ` · ${zone.minimumSpend}`;
          zoneMeta.textContent = `${zone.sightline}${spendNote}.`;
        } else {
          zoneKicker.textContent = zone.reservationType;
          zoneTitle.textContent = zone.name;
          zoneMeta.textContent = zone.sightline;
        }
        zoneClearBtn.hidden = false;
      } else {
        zoneKicker.textContent = 'No Zone Selected';
        zoneTitle.textContent = hasConfirmedFloorPlan
          ? 'Select any zone above to lock your preference'
          : 'Select a seating preference above';
        zoneMeta.textContent = hasConfirmedFloorPlan
          ? 'Compare Stage-Front proximity, West/East VIP Decks, Royal Center Booths, or the Mixology Bar Lounge.'
          : 'Compare VIP Deck, Group Table, or Bar Lounge seating before sending your concierge request.';
        zoneClearBtn.hidden = true;
      }
    }

    if (syncSelect && zoneSelect) {
      zoneSelect.value = selectedZoneId;
    }

    if (syncType && zone) {
      if (!typeSelect.value || typeSelect.value === lastAutoReservationType) {
        typeSelect.value = zone.reservationType;
        lastAutoReservationType = zone.reservationType;
        setFieldError(typeSelect, 'error-reservation-type', '');
      }
    }
  };

  renderZoneChips();
  applyZoneSelection('', { syncType: false, syncSelect: true });

  if (hasConfirmedFloorPlan) {
    floorSvg?.querySelectorAll('.floor-zone[data-zone-id]').forEach((zoneEl) => {
      const id = zoneEl.getAttribute('data-zone-id') || '';
      if (!zonesById.has(id)) return;
      const handleActivate = () => {
        applyZoneSelection(selectedZoneId === id ? '' : id, { syncType: true });
      };
      zoneEl.addEventListener('click', handleActivate);
      zoneEl.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          handleActivate();
        }
      });
    });
  }

  zoneClearBtn?.addEventListener('click', () => {
    applyZoneSelection('', { syncType: false });
  });

  zoneSelect?.addEventListener('change', () => {
    applyZoneSelection(zoneSelect.value, { syncType: true, syncSelect: false });
  });

  const getTodayStr = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };
  dateInput.min = getTodayStr();

  const setFieldError = (input, errorId, message) => {
    const errEl = document.getElementById(errorId);
    const hasError = Boolean(message);
    input.classList.toggle('is-invalid', hasError);
    if (hasError) {
      input.setAttribute('aria-invalid', 'true');
    } else {
      input.removeAttribute('aria-invalid');
    }
    if (errEl) errEl.textContent = message;
  };

  const clearErrors = () => {
    setFieldError(nameInput, 'error-guest-name', '');
    setFieldError(phoneInput, 'error-guest-phone', '');
    setFieldError(dateInput, 'error-preferred-date', '');
    setFieldError(arrivalSelect, 'error-arrival-time', '');
    setFieldError(countInput, 'error-guest-count', '');
    setFieldError(typeSelect, 'error-reservation-type', '');
  };

  const isValidIndianMobile = (raw) => {
    const cleaned = raw.replace(/[\s()-]/g, '');
    return /^(?:\+?91|0)?[6-9]\d{9}$/.test(cleaned);
  };

  const isValidCalendarDate = (raw) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false;
    const [y, m, d] = raw.split('-').map(Number);
    if (m < 1 || m > 12 || d < 1 || d > 31) return false;
    const probe = new Date(y, m - 1, d);
    return (
      probe.getFullYear() === y &&
      probe.getMonth() === m - 1 &&
      probe.getDate() === d
    );
  };

  [
    [nameInput, 'error-guest-name', 'input'],
    [phoneInput, 'error-guest-phone', 'input'],
    [dateInput, 'error-preferred-date', 'change'],
    [arrivalSelect, 'error-arrival-time', 'change'],
    [countInput, 'error-guest-count', 'input'],
    [typeSelect, 'error-reservation-type', 'change']
  ].forEach(([field, errorId, primaryEvent]) => {
    const clearIfInvalid = () => {
      if (field.getAttribute('aria-invalid') === 'true') {
        setFieldError(field, errorId, '');
      }
    };
    field.addEventListener(primaryEvent, clearIfInvalid);
    if (primaryEvent !== 'input') {
      field.addEventListener('input', clearIfInvalid);
    }
  });

  let isSubmitting = false;

  if (vipSection && typeof IntersectionObserver === 'function') {
    const vipObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          mobileBarState.vipInView = entry.isIntersecting;
          syncMobileActionBar();
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -64px 0px' }
    );
    vipObserver.observe(vipSection);
  }

  form.addEventListener('focusin', () => {
    mobileBarState.vipFormFocused = true;
    syncMobileActionBar();
  });

  form.addEventListener('focusout', () => {
    window.setTimeout(() => {
      mobileBarState.vipFormFocused = form.contains(document.activeElement);
      syncMobileActionBar();
    }, 0);
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    clearErrors();

    const todayStr = getTodayStr();
    dateInput.min = todayStr;

    const fullName = nameInput.value.trim();
    const rawPhone = phoneInput.value.trim();
    const preferredDate = dateInput.value.trim();
    const arrivalTime = arrivalSelect.value;
    const rawGuestCount = countInput.value.trim();
    const guestCount = Number(rawGuestCount);
    const reservationType = typeSelect.value;
    const tableZoneVal = zoneSelect?.value || selectedZoneId;
    const chosenZone = zonesById.get(tableZoneVal) || null;
    const optionalMsg = messageInput?.value.trim() || '';

    let firstInvalidField = null;
    const markInvalid = (field, errorId, msg) => {
      setFieldError(field, errorId, msg);
      if (!firstInvalidField) firstInvalidField = field;
    };

    if (fullName.length < 2) {
      markInvalid(nameInput, 'error-guest-name', 'Please enter your full name.');
    }

    if (!isValidIndianMobile(rawPhone)) {
      markInvalid(
        phoneInput,
        'error-guest-phone',
        'Enter a valid 10-digit Indian mobile number.'
      );
    }

    if (!preferredDate) {
      markInvalid(dateInput, 'error-preferred-date', 'Please choose a preferred date.');
    } else if (!isValidCalendarDate(preferredDate)) {
      markInvalid(dateInput, 'error-preferred-date', 'Please enter a valid calendar date.');
    } else if (preferredDate < todayStr) {
      markInvalid(dateInput, 'error-preferred-date', 'Please choose today or a future date.');
    }

    if (!arrivalTime) {
      markInvalid(arrivalSelect, 'error-arrival-time', 'Please choose an arrival time.');
    }

    if (!/^\d+$/.test(rawGuestCount) || !Number.isInteger(guestCount) || guestCount < 1) {
      markInvalid(
        countInput,
        'error-guest-count',
        'Enter a valid number of guests (at least 1).'
      );
    }

    if (!reservationType) {
      markInvalid(typeSelect, 'error-reservation-type', 'Please select an enquiry category.');
    }

    if (firstInvalidField) {
      if (typeof firstInvalidField.focus === 'function') {
        firstInvalidField.focus();
      }
      return;
    }

    const { isCelebration, formattedText, waUrl } = buildVipWhatsAppEnquiry({
      fullName,
      rawPhone,
      preferredDate,
      arrivalTime,
      guestCount,
      reservationType,
      chosenZone,
      hasConfirmedFloorPlan,
      optionalMsg
    });

    if (handoffBox && handoffText && whatsappLink) {
      isSubmitting = true;
      if (submitBtn) submitBtn.disabled = true;
      if (handoffEyebrow) {
        handoffEyebrow.textContent = isCelebration
          ? 'Celebration Enquiry Preview · Not Yet Confirmed'
          : 'Enquiry Preview · Not Yet Confirmed';
      }
      handoffText.textContent = formattedText;
      whatsappLink.href = waUrl;
      form.hidden = true;
      handoffBox.hidden = false;
      mobileBarState.handoffOpen = true;
      syncMobileActionBar();
      if (typeof whatsappLink.focus === 'function') {
        whatsappLink.focus({ preventScroll: true });
      }
    }
  });

  resetBtn?.addEventListener('click', () => {
    isSubmitting = false;
    if (submitBtn) submitBtn.disabled = false;
    mobileBarState.handoffOpen = false;
    if (handoffBox) handoffBox.hidden = true;
    form.hidden = false;
    syncMobileActionBar();
    nameInput.focus();
  });

  const prefill = ({ date, reservationType } = {}) => {
    const todayStr = getTodayStr();
    dateInput.min = todayStr;
    isSubmitting = false;
    if (submitBtn) submitBtn.disabled = false;
    mobileBarState.handoffOpen = false;
    if (handoffBox) handoffBox.hidden = true;
    form.hidden = false;
    syncMobileActionBar();
    clearErrors();

    if (date) {
      dateInput.value = isValidCalendarDate(date) && date >= todayStr ? date : todayStr;
    }
    if (reservationType) {
      const hasOption = Array.from(typeSelect.options).some(
        (opt) =>
          opt.value === reservationType &&
          !opt.disabled &&
          !opt.parentElement?.disabled
      );
      if (hasOption) {
        typeSelect.value = reservationType;
      }
    }

    if (window.location.hash !== '#vip') {
      try {
        window.history.pushState(null, '', '#vip');
      } catch {
        // Ignore history restrictions in sandboxed origins
      }
    }

    scrollToElement(vipSection);
    window.setTimeout(() => {
      nameInput.focus({ preventScroll: true });
    }, 350);
  };

  return { prefill };
}

/**
 * Renders FAQ native <details>/<summary> accordion from config.
 * Hides FAQ section & its nav/footer links unless >= MIN_FAQ_ITEMS remain.
 */
function renderFaqSection() {
  const section = document.getElementById('faq');
  const container = document.getElementById('faq-list');
  if (!section || !container) return;

  const resolvedFaqs = FAQ_ITEMS.map((item) =>
    item.key === 'agePolicy' ? { ...item, answer: BUSINESS_INFO.agePolicy } : item
  );
  const visibleFaqs = filterLaunchItems(resolvedFaqs, 'FAQ', (item) => item.question);

  container.innerHTML = '';

  const showFaq = visibleFaqs.length >= MIN_FAQ_ITEMS;
  setSectionVisibility('faq', showFaq);

  if (!showFaq) {
    hiddenDraftItems.push(
      `[FAQ] FAQ section hidden: ${visibleFaqs.length} of ${MIN_FAQ_ITEMS} required items confirmed`
    );
    return;
  }

  visibleFaqs.forEach((item) => {
    const details = document.createElement('details');
    details.className = 'faq-item reveal-on-scroll';

    const summary = document.createElement('summary');
    summary.className = 'faq-item__summary';

    const questionText = document.createElement('span');
    questionText.textContent = item.question;

    const icon = document.createElement('span');
    icon.className = 'faq-item__icon';
    icon.setAttribute('aria-hidden', 'true');

    summary.appendChild(questionText);
    summary.appendChild(icon);

    const body = document.createElement('div');
    body.className = 'faq-item__body';

    const answer = document.createElement('p');
    answer.className = 'faq-item__answer';
    answer.textContent = item.answer;

    body.appendChild(answer);
    details.appendChild(summary);
    details.appendChild(body);
    container.appendChild(details);
  });
}

function initExternalLinks() {
  const showLinktree = Boolean(BUSINESS_INFO.linktreeAvailable && BUSINESS_INFO.linktreeUrl);
  document.querySelectorAll('[data-linktree-link]').forEach((el) => {
    el.hidden = !showLinktree;
  });

  if (!showLinktree && !LAUNCH_MODE) {
    hiddenDraftItems.push('[External Links] Linktree hidden: https://linktr.ee/Ballr.Pune returned 404');
  }
}

function initContactMap() {
  const mapFrame = document.getElementById('contact-map-frame');
  const mapFallback = document.getElementById('contact-map-fallback');
  const mapBar = document.getElementById('contact-map-bar');
  const mapAddress = document.getElementById('contact-map-address');
  const mapDirections = document.getElementById('contact-map-directions');

  if (!mapFrame) return;

  if (mapAddress && BUSINESS_INFO.address) {
    mapAddress.textContent = BUSINESS_INFO.address;
  }
  if (mapDirections && BUSINESS_INFO.googleMapsUrl) {
    mapDirections.href = BUSINESS_INFO.googleMapsUrl;
  }

  const embedConfirmed =
    MAP_EMBED_CONFIRMED === true &&
    Boolean(BUSINESS_INFO.mapEmbedUrl) &&
    !hasInternalNote(BUSINESS_INFO.mapEmbedUrl);

  if (embedConfirmed) {
    mapFrame.src = BUSINESS_INFO.mapEmbedUrl;
    mapFrame.hidden = false;
    if (mapFallback) mapFallback.hidden = true;
    if (mapBar) mapBar.hidden = false;
    return;
  }

  mapFrame.hidden = true;
  mapFrame.removeAttribute('src');
  if (mapBar) mapBar.hidden = true;
  if (mapFallback) mapFallback.hidden = false;
  if (!LAUNCH_MODE) {
    hiddenDraftItems.push('[Contact Map] map iframe hidden: MAP_EMBED_CONFIRMED is false');
  }
}

function setHeadMeta(selector, createFn) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = createFn();
    document.head.appendChild(el);
  }
  return el;
}

function removeHeadNode(selector) {
  document.head.querySelectorAll(selector).forEach((el) => el.remove());
}

function syncSiteAssetsFromConfig() {
  if (isValidPublicAssetUrl(SITE_ASSETS.faviconUrl)) {
    const icon = setHeadMeta('link[rel="icon"]', () => {
      const link = document.createElement('link');
      link.rel = 'icon';
      return link;
    });
    icon.href = SITE_ASSETS.faviconUrl;
  }

  if (isValidPublicAssetUrl(SITE_ASSETS.appleTouchIconUrl)) {
    const touchIcon = setHeadMeta('link[rel="apple-touch-icon"]', () => {
      const link = document.createElement('link');
      link.rel = 'apple-touch-icon';
      return link;
    });
    touchIcon.href = SITE_ASSETS.appleTouchIconUrl;
  }

  const productionReady = isAuthorizedProductionLaunch();
  if (!productionReady) {
    removeHeadNode('#venue-jsonld');
    removeHeadNode('link[rel="canonical"]');
    removeHeadNode(
      'meta[property="og:url"], meta[property="og:image"], meta[property="og:image:width"], meta[property="og:image:height"], meta[property="og:image:type"], meta[property="og:image:alt"], meta[name="twitter:image"]'
    );
    const twitterCard = document.head.querySelector('meta[name="twitter:card"]');
    if (twitterCard) twitterCard.setAttribute('content', 'summary');
    hiddenDraftItems.push(
      '[SEO & Social] Canonical URL, og:url, 1200x630 og:image, and NightClub JSON-LD disabled until LAUNCH_AUTHORIZATION is complete'
    );
    return;
  }

  const siteUrl = LAUNCH_AUTHORIZATION.productionDomainUrl.trim();
  const canonical = setHeadMeta('link[rel="canonical"]', () => {
    const link = document.createElement('link');
    link.rel = 'canonical';
    return link;
  });
  canonical.href = siteUrl;

  const ogUrl = setHeadMeta('meta[property="og:url"]', () => {
    const meta = document.createElement('meta');
    meta.setAttribute('property', 'og:url');
    return meta;
  });
  ogUrl.setAttribute('content', siteUrl);

  const hasApprovedSocialImage =
    SITE_ASSETS.ogImageApproved === true && isValidPublicAssetUrl(SITE_ASSETS.ogImageUrl);

  if (hasApprovedSocialImage) {
    const ogImg = setHeadMeta('meta[property="og:image"]', () => {
      const meta = document.createElement('meta');
      meta.setAttribute('property', 'og:image');
      return meta;
    });
    ogImg.setAttribute('content', SITE_ASSETS.ogImageUrl);

    const ogImgWidth = setHeadMeta('meta[property="og:image:width"]', () => {
      const meta = document.createElement('meta');
      meta.setAttribute('property', 'og:image:width');
      return meta;
    });
    ogImgWidth.setAttribute('content', String(SITE_ASSETS.ogImageWidth || 1200));

    const ogImgHeight = setHeadMeta('meta[property="og:image:height"]', () => {
      const meta = document.createElement('meta');
      meta.setAttribute('property', 'og:image:height');
      return meta;
    });
    ogImgHeight.setAttribute('content', String(SITE_ASSETS.ogImageHeight || 630));

    if (SITE_ASSETS.ogImageMimeType) {
      const ogImgType = setHeadMeta('meta[property="og:image:type"]', () => {
        const meta = document.createElement('meta');
        meta.setAttribute('property', 'og:image:type');
        return meta;
      });
      ogImgType.setAttribute('content', SITE_ASSETS.ogImageMimeType);
    }

    if (SITE_ASSETS.ogImageAlt) {
      const ogImgAlt = setHeadMeta('meta[property="og:image:alt"]', () => {
        const meta = document.createElement('meta');
        meta.setAttribute('property', 'og:image:alt');
        return meta;
      });
      ogImgAlt.setAttribute('content', SITE_ASSETS.ogImageAlt);
    }

    const twitterImg = setHeadMeta('meta[name="twitter:image"]', () => {
      const meta = document.createElement('meta');
      meta.setAttribute('name', 'twitter:image');
      return meta;
    });
    twitterImg.setAttribute('content', SITE_ASSETS.ogImageUrl);

    const twitterCard = document.head.querySelector('meta[name="twitter:card"]');
    if (twitterCard) twitterCard.setAttribute('content', 'summary_large_image');
  } else {
    removeHeadNode(
      'meta[property="og:image"], meta[property="og:image:width"], meta[property="og:image:height"], meta[property="og:image:type"], meta[property="og:image:alt"], meta[name="twitter:image"]'
    );
    const twitterCard = document.head.querySelector('meta[name="twitter:card"]');
    if (twitterCard) twitterCard.setAttribute('content', 'summary');
  }

  const sameAs = [BUSINESS_INFO.instagramUrl];
  if (BUSINESS_INFO.linktreeAvailable && BUSINESS_INFO.linktreeUrl) {
    sameAs.push(BUSINESS_INFO.linktreeUrl);
  }

  const ldPayload = {
    '@context': 'https://schema.org',
    '@type': 'NightClub',
    name: BUSINESS_INFO.name,
    url: siteUrl,
    description:
      document.head.querySelector('meta[name="description"]')?.getAttribute('content') ||
      `${BUSINESS_INFO.name} in Kalyani Nagar, Pune.`,
    telephone: '+91-82982-95000',
    hasMap: BUSINESS_INFO.googleMapsUrl,
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Mulik Capital, Opposite Trump Towers, Kalyani Nagar',
      addressLocality: 'Pune',
      addressRegion: 'Maharashtra',
      postalCode: '411014',
      addressCountry: 'IN'
    },
    sameAs
  };

  if (hasApprovedSocialImage) {
    ldPayload.image = SITE_ASSETS.ogImageUrl;
  }

  const ldScript = setHeadMeta('#venue-jsonld', () => {
    const script = document.createElement('script');
    script.id = 'venue-jsonld';
    script.type = 'application/ld+json';
    return script;
  });
  ldScript.textContent = JSON.stringify(ldPayload, null, 2);
}

function initFooterAgePolicy() {
  const ageEl = document.getElementById('footer-age-policy');
  if (!ageEl) return;

  if (!BUSINESS_INFO.agePolicy || hasInternalNote(BUSINESS_INFO.agePolicy)) {
    ageEl.hidden = true;
    ageEl.textContent = '';
    if (!isAuthorizedProductionLaunch()) {
      hiddenDraftItems.push('[Footer] age policy line hidden: contains internal note');
    }
    return;
  }

  ageEl.hidden = false;
  ageEl.textContent = BUSINESS_INFO.agePolicy;
}

function initDemoNotice() {
  const demoNotice = document.getElementById('footer-demo-notice');
  if (!demoNotice) return;
  const canHideNotice = SHOW_DEMO_NOTICE === false && isAuthorizedProductionLaunch();
  demoNotice.hidden = canHideNotice;
  if (SHOW_DEMO_NOTICE === false && !canHideNotice) {
    hiddenDraftItems.push(
      '[Demo Guardrail] SHOW_DEMO_NOTICE was set false without full LAUNCH_AUTHORIZATION — disclaimer kept visible'
    );
  }
}

function emitLaunchWarnings() {
  const authorized = isAuthorizedProductionLaunch();
  if ((LAUNCH_MODE || SHOW_DEMO_NOTICE === false) && !authorized) {
    const pendingFlags = Object.entries(LAUNCH_AUTHORIZATION)
      .filter(([key, val]) =>
        key === 'productionDomainUrl' ? !isValidProductionDomain(val) : val !== true
      )
      .map(([key]) => key);
    console.warn(
      `[BALLR Pune] Launch safety lock blocked unconfirmed activation. Incomplete LAUNCH_AUTHORIZATION fields: ${pendingFlags.join(', ')}`
    );
  }
  if (authorized || hiddenDraftItems.length === 0) return;
  console.warn(
    `[BALLR Pune] Unofficial demonstration mode active — pending/hidden items:\n- ${hiddenDraftItems.join('\n- ')}`
  );
}

function initBackToTop() {
  const btn = document.getElementById('back-to-top');
  btn?.addEventListener('click', () => {
    if (window.location.hash && window.location.hash !== '#home') {
      try {
        window.history.pushState(null, '', '#home');
      } catch {
        // Ignore history restrictions in sandboxed origins
      }
    }
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth'
    });
  });
}

function initHero3DExperience(scrollSystem) {
  const mount = document.getElementById('hero-webgl-mount');
  if (!mount) return;
  const toggleBtn = document.getElementById('hero-3d-toggle-btn');

  let activeScene = null;
  let unsubScroll = null;
  let userPaused = false;
  let disposed = false;

  const syncToggle = (isActive) => {
    if (!toggleBtn) return;
    toggleBtn.hidden = false;
    toggleBtn.setAttribute('aria-pressed', String(!isActive));
    toggleBtn.textContent = isActive ? '3D Off' : '3D On';
    toggleBtn.setAttribute(
      'aria-label',
      isActive ? 'Resume 3D background visuals' : 'Pause 3D background visuals'
    );
  };

  const boot = () => {
    if (disposed || activeScene) return;
    import('./scene3d.js')
      .then(({ mountHeroSculpture }) => {
        if (disposed || typeof mountHeroSculpture !== 'function') return;
        return mountHeroSculpture(mount, {
          isReducedMotion: prefersReducedMotion,
          isLowPower: isLowCapabilityDevice
        });
      })
      .then((scene) => {
        if (!scene || disposed) {
          scene?.destroy?.();
          return;
        }
        activeScene = scene;
        if (scene.mode === 'webgl' || scene.mode === 'webgl-software') {
          document.documentElement.classList.add('has-webgl-hero');
        }
        if (scrollSystem && typeof scrollSystem.onScrollProgress === 'function') {
          unsubScroll = scrollSystem.onScrollProgress(({ scrollY, viewportH }) => {
            scene.setScroll(Math.min(1, Math.max(0, scrollY / Math.max(1, viewportH))));
          });
        }
        if (toggleBtn && !prefersReducedMotion()) {
          toggleBtn.hidden = false;
          toggleBtn.setAttribute('aria-pressed', 'true');
          toggleBtn.textContent = '3D On';
          toggleBtn.addEventListener('click', () => {
            userPaused = !userPaused;
            scene.setPaused(userPaused);
            syncToggle(userPaused);
          });
        }
      })
      .catch(() => {
        // Silently retain hero photography/video when optional 3D module is unavailable
      });
  };

  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(boot, { timeout: 900 });
  } else {
    window.setTimeout(boot, 250);
  }

  onReducedMotionChange((reduced) => {
    if (!activeScene) return;
    activeScene.setPaused(reduced || userPaused);
    if (toggleBtn) toggleBtn.hidden = reduced;
  });

  window.addEventListener(
    'pagehide',
    () => {
      disposed = true;
      unsubScroll?.();
      activeScene?.destroy?.();
      activeScene = null;
    },
    { once: true }
  );
}

function initCinemaExperience(scrollSystem) {
  let activeCinema = null;
  let disposed = false;

  const boot = () => {
    if (disposed || activeCinema) return;
    import('./cinema.js')
      .then(({ initCinemaChoreography }) => {
        if (disposed || typeof initCinemaChoreography !== 'function') return;
        return initCinemaChoreography({ scrollSystem });
      })
      .then((handle) => {
        if (!handle || disposed) {
          handle?.destroy?.();
          return;
        }
        activeCinema = handle;
      })
      .catch(() => {
        // Silently keep native CSS + IntersectionObserver animations when offline
      });
  };

  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(boot, { timeout: 650 });
  } else {
    window.setTimeout(boot, 180);
  }

  window.addEventListener(
    'pagehide',
    () => {
      disposed = true;
      activeCinema?.destroy?.();
      activeCinema = null;
    },
    { once: true }
  );
}

document.addEventListener('DOMContentLoaded', () => {
  syncSiteAssetsFromConfig();
  initPreloader();
  hydrateStaticImages();
  initMobileMenu();
  syncMobileActionBar();

  const modalController = createMediaModalController();
  const vipController = initVipForm();

  initHeroMedia(modalController);
  renderVenueInfoStrip();
  renderExperienceSection();
  renderUpcomingEvents((booking) => vipController.prefill(booking));
  initHospitalityMedia(modalController);
  initGuestGalleryAndLightbox();
  renderCelebrateSection((enquiry) => vipController.prefill(enquiry));
  renderFaqSection();
  initContactMap();
  initExternalLinks();
  initFooterAgePolicy();
  initDemoNotice();
  emitLaunchWarnings();
  initAnchorNavigation();
  initBackToTop();

  const scrollSystem = initScrollSystem();
  const revealController = initScrollReveal({ scrollSystem });
  scrollSystem.onResize(revealController.sweep);

  initExperimentalMotion({ scrollSystem });
  initHero3DExperience(scrollSystem);
  initCinemaExperience(scrollSystem);
});
