/**
 * BALLR Pune — Unified Preloader, Scroll Controller, Parallax & Reveal Engine (Phase 3)
 * Zero scroll hijacking; passive rAF pipeline; zero forced synchronous layout during scroll frames.
 */

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const PRELOADER_SESSION_KEY = 'ballr_preloader_seen';

const reducedMotionMql =
  typeof window !== 'undefined' && 'matchMedia' in window
    ? window.matchMedia(REDUCED_MOTION_QUERY)
    : null;

const reducedMotionListeners = new Set();

if (reducedMotionMql) {
  reducedMotionMql.addEventListener('change', (event) => {
    for (const listener of reducedMotionListeners) {
      listener(event.matches);
    }
  });
}

export function prefersReducedMotion() {
  return reducedMotionMql ? reducedMotionMql.matches : false;
}

export function onReducedMotionChange(listener) {
  if (typeof listener !== 'function') return () => {};
  reducedMotionListeners.add(listener);
  return () => reducedMotionListeners.delete(listener);
}

/**
 * Smoothly scrolls to a target element with accurate fixed-header clearance,
 * waiting one frame so any unlocked mobile menu state settles cleanly first.
 */
export function scrollToElement(targetEl, { extraOffset = 16 } = {}) {
  if (!targetEl) return;
  const behavior = prefersReducedMotion() ? 'auto' : 'smooth';

  window.requestAnimationFrame(() => {
    let top = 0;
    if (targetEl.id !== 'home') {
      const header = document.getElementById('site-header');
      const headerOffset = header ? header.offsetHeight + extraOffset : 96;
      const rect = targetEl.getBoundingClientRect();
      top = Math.max(0, Math.round(rect.top + window.scrollY - headerOffset));
    }
    window.scrollTo({ top, behavior });
  });
}

export function isLowCapabilityDevice() {
  if (typeof navigator === 'undefined') return false;
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (conn && conn.saveData) return true;
  if (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 2) return true;
  if (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 2) {
    return true;
  }
  return false;
}

if (typeof document !== 'undefined' && isLowCapabilityDevice()) {
  document.documentElement.classList.add('is-low-power');
}

export function initPreloader() {
  const preloader = document.getElementById('preloader');
  if (!preloader) {
    document.body.classList.add('is-entered');
    return;
  }

  let alreadySeen = false;
  try {
    alreadySeen = window.sessionStorage.getItem(PRELOADER_SESSION_KEY) === '1';
  } catch {
    alreadySeen = false;
  }

  if (alreadySeen || prefersReducedMotion()) {
    preloader.style.pointerEvents = 'none';
    preloader.classList.add('is-hidden');
    preloader.setAttribute('aria-hidden', 'true');
    document.body.classList.add('is-entered');
    return;
  }

  let dismissed = false;
  const dismiss = () => {
    if (dismissed) return;
    dismissed = true;
    try {
      window.sessionStorage.setItem(PRELOADER_SESSION_KEY, '1');
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }

    preloader.style.pointerEvents = 'none';
    preloader.classList.add('is-hidden');
    window.requestAnimationFrame(() => {
      document.body.classList.add('is-entered');
    });

    window.setTimeout(() => {
      preloader.setAttribute('aria-hidden', 'true');
    }, 340);
  };

  // Never block waiting on remote video/media: hard ceiling 700ms + 320ms exit (< 1.1s total)
  const logoEl = document.getElementById('preloader-logo');
  const maxTimer = window.setTimeout(dismiss, 700);

  if (logoEl && logoEl.complete) {
    window.setTimeout(() => {
      window.clearTimeout(maxTimer);
      dismiss();
    }, 520);
  } else {
    window.addEventListener(
      'load',
      () => {
        window.clearTimeout(maxTimer);
        window.setTimeout(dismiss, 220);
      },
      { once: true }
    );
  }

  // Ensure bfcache restoration or unexpected state never leaves preloader blocking page
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      window.clearTimeout(maxTimer);
      dismiss();
    }
  });
}

/**
 * Delegated smooth anchor handler for internal #section navigation.
 * Preserves native wheel, trackpad, touch, keyboard, and browser history navigation.
 */
export function initAnchorNavigation() {
  document.addEventListener('click', (event) => {
    const anchor = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
    if (!anchor) return;

    const href = anchor.getAttribute('href');
    if (!href || href === '#') return;

    const targetId = href.slice(1);
    const targetEl = document.getElementById(targetId);
    if (!targetEl || targetEl.hidden || targetEl.closest('[hidden]')) return;

    const fromMobileMenu = Boolean(anchor.closest('#mobile-menu'));

    event.preventDefault();
    if (targetId !== 'main-content' && window.location.hash !== href) {
      try {
        window.history.pushState(null, '', href);
      } catch {
        // Ignore history restrictions in sandboxed origins
      }
    }
    scrollToElement(targetEl);

    if (targetId === 'main-content' || fromMobileMenu) {
      if (!targetEl.hasAttribute('tabindex')) {
        targetEl.setAttribute('tabindex', '-1');
      }
      targetEl.focus({ preventScroll: true });
    }
  });

  window.addEventListener('popstate', () => {
    const hash = window.location.hash;
    if (!hash || hash === '#') return;
    const targetEl = document.getElementById(hash.slice(1));
    if (targetEl && !targetEl.hidden && !targetEl.closest('[hidden]')) {
      scrollToElement(targetEl);
    }
  });
}

/**
 * Unified passive scroll controller:
 * - Single passive scroll listener + rAF gate (zero duplicate listeners or idle polling)
 * - Cached layout bounds (zero getBoundingClientRect / scrollHeight reads during scroll frames)
 * - Diffed DOM writes to avoid redundant class/style mutations when stationary
 * - 2px Champagne Gold scroll progress bar via GPU scaleX()
 * - Flicker-free floating header + active section detection
 * - Edge-safe desktop parallax (translate3d + scale(1.07), max +/-11px, >= 1024px only)
 */
export function initScrollSystem() {
  const header = document.getElementById('site-header');
  const progressBar = document.getElementById('scroll-progress-bar');
  const navLinks = Array.from(document.querySelectorAll('.site-nav__link'));
  const sections = Array.from(document.querySelectorAll('main > section[id]'));
  const parallaxTargets = Array.from(document.querySelectorAll('.parallax-img'));
  const resizeCallbacks = new Set();
  const scrollIdleCallbacks = new Set();
  const scrollProgressCallbacks = new Set();

  let sectionBounds = [];
  let parallaxMeta = [];
  let docScrollable = 1;
  let lastDocHeight = 0;
  let viewportH = window.innerHeight || 800;
  let viewportW = window.innerWidth || 1280;
  let headerOffset = 96;

  let lastRatio = -1;
  let lastScrolled = null;
  let lastActiveId = '';
  let lastScrollY = -1;

  const measureLayout = () => {
    viewportH = window.innerHeight || 800;
    viewportW = window.innerWidth || 1280;
    headerOffset = header ? header.offsetHeight + 16 : 96;

    const scrollTop = window.scrollY;
    lastDocHeight = document.documentElement.scrollHeight;
    docScrollable = Math.max(1, lastDocHeight - viewportH);

    sectionBounds = sections
      .filter((section) => !section.hidden)
      .map((section) => ({
        id: section.id,
        top: section.offsetTop,
        bottom: section.offsetTop + section.offsetHeight
      }));

    parallaxMeta = parallaxTargets.map((el) => {
      const rect = el.getBoundingClientRect();
      return {
        el,
        docTop: rect.top + scrollTop,
        height: rect.height || el.offsetHeight || 400,
        active: false
      };
    });
  };

  const resetParallax = () => {
    for (const meta of parallaxMeta) {
      if (meta.active || meta.el.style.transform) {
        meta.el.style.transform = '';
        meta.active = false;
      }
    }
  };

  const updateOnFrame = (force = false) => {
    const scrollY = window.scrollY;
    if (!force && scrollY === lastScrollY) return;
    lastScrollY = scrollY;

    // 1. Scroll progress bar (GPU scaleX only, 0 layout reads)
    if (progressBar) {
      const ratio = Math.min(1, Math.max(0, scrollY / docScrollable));
      if (
        Math.abs(ratio - lastRatio) > 0.0004 ||
        (ratio === 0 && lastRatio !== 0) ||
        (ratio === 1 && lastRatio !== 1)
      ) {
        lastRatio = ratio;
        progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
    }

    // 2. Floating header glass state (diffed to prevent flicker/re-writes)
    if (header) {
      const nextScrolled = scrollY > 40;
      if (nextScrolled !== lastScrolled) {
        lastScrolled = nextScrolled;
        header.classList.toggle('is-scrolled', nextScrolled);
      }
    }

    // 3. Active navigation section detection (uses cached sectionBounds & docScrollable)
    if (sectionBounds.length && navLinks.length) {
      const probe = scrollY + Math.min(headerOffset + 90, viewportH * 0.3);
      let activeId = '';

      if (scrollY >= docScrollable - 8) {
        activeId = sectionBounds[sectionBounds.length - 1].id;
      } else {
        for (const bound of sectionBounds) {
          if (probe >= bound.top - 2 && probe < bound.bottom) {
            activeId = bound.id;
            break;
          }
        }
      }

      if (activeId !== lastActiveId) {
        lastActiveId = activeId;
        for (const link of navLinks) {
          const target = link.getAttribute('href')?.replace('#', '');
          const isCurrent = target === activeId;
          link.classList.toggle('is-active', isCurrent);
          if (isCurrent) {
            link.setAttribute('aria-current', 'location');
          } else {
            link.removeAttribute('aria-current');
          }
        }
      }
    }

    // 4. Desktop-only GPU parallax (disabled on mobile, low-power devices, or reduced motion)
    if (parallaxMeta.length) {
      if (viewportW < 1024 || prefersReducedMotion() || isLowCapabilityDevice()) {
        resetParallax();
      } else {
        for (const meta of parallaxMeta) {
          const viewTop = meta.docTop - scrollY;
          const viewBottom = viewTop + meta.height;

          if (viewBottom < -80 || viewTop > viewportH + 80) {
            if (meta.active) {
              meta.el.style.transform = '';
              meta.active = false;
            }
            continue;
          }

          const progress = (viewTop + meta.height * 0.5 - viewportH * 0.5) / viewportH;
          const shift = Math.max(-11, Math.min(11, progress * -18));
          meta.el.style.transform = `translate3d(0, ${shift.toFixed(2)}px, 0) scale(1.07)`;
          meta.active = true;
        }
      }
    }

    // 5. Notify subscribers (3D hero, velocity marquee, acoustic divider) with zero extra listeners
    if (scrollProgressCallbacks.size > 0) {
      const payload = { scrollY, docScrollable, viewportH };
      for (const cb of scrollProgressCallbacks) {
        cb(payload);
      }
    }
  };

  let ticking = false;
  let scrollIdleTimer = null;
  const hasScrollEnd = 'onscrollend' in window;

  const flushScrollIdle = () => {
    window.clearTimeout(scrollIdleTimer);
    scrollIdleTimer = null;
    if (scrollIdleCallbacks.size === 0) return;
    for (const cb of Array.from(scrollIdleCallbacks)) {
      cb();
    }
  };

  const scheduleFrame = (force = false) => {
    if (force) lastScrollY = -1;
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(() => {
        updateOnFrame(force);
        ticking = false;
      });
    }
    if (!hasScrollEnd && scrollIdleCallbacks.size > 0) {
      window.clearTimeout(scrollIdleTimer);
      scrollIdleTimer = window.setTimeout(flushScrollIdle, 140);
    }
  };

  if (hasScrollEnd) {
    window.addEventListener('scrollend', flushScrollIdle, { passive: true });
  }

  const notifyResizeAndRefresh = () => {
    measureLayout();
    scheduleFrame(true);
    for (const cb of resizeCallbacks) {
      cb();
    }
  };

  let resizeTimer = null;
  window.addEventListener(
    'resize',
    () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(notifyResizeAndRefresh, 120);
    },
    { passive: true }
  );

  // Recalculate cached bounds only when page dimensions actually change
  if ('ResizeObserver' in window) {
    let bodyResizeRaf = null;
    const bodyObserver = new ResizeObserver(() => {
      if (bodyResizeRaf) return;
      bodyResizeRaf = window.requestAnimationFrame(() => {
        bodyResizeRaf = null;
        const nextDocH = document.documentElement.scrollHeight;
        const nextW = window.innerWidth || 1280;
        const nextH = window.innerHeight || 800;
        if (nextDocH === lastDocHeight && nextW === viewportW && nextH === viewportH) {
          return;
        }
        notifyResizeAndRefresh();
      });
    });
    bodyObserver.observe(document.body);
  }

  window.addEventListener('scroll', () => scheduleFrame(false), { passive: true });
  window.addEventListener('load', notifyResizeAndRefresh, { once: true });
  window.addEventListener(
    'pageshow',
    (event) => {
      if (event.persisted) {
        notifyResizeAndRefresh();
      }
    },
    { passive: true }
  );

  onReducedMotionChange((reduced) => {
    if (reduced) resetParallax();
    scheduleFrame(true);
  });

  measureLayout();
  updateOnFrame(true);

  return {
    refreshLayout: () => {
      notifyResizeAndRefresh();
    },
    onResize: (cb) => {
      if (typeof cb !== 'function') return () => {};
      resizeCallbacks.add(cb);
      return () => resizeCallbacks.delete(cb);
    },
    onScrollIdle: (cb) => {
      if (typeof cb !== 'function') return () => {};
      scrollIdleCallbacks.add(cb);
      return () => {
        scrollIdleCallbacks.delete(cb);
        if (scrollIdleCallbacks.size === 0 && scrollIdleTimer) {
          window.clearTimeout(scrollIdleTimer);
          scrollIdleTimer = null;
        }
      };
    },
    onScrollProgress: (cb) => {
      if (typeof cb !== 'function') return () => {};
      scrollProgressCallbacks.add(cb);
      cb({ scrollY: window.scrollY, docScrollable, viewportH });
      return () => scrollProgressCallbacks.delete(cb);
    }
  };
}

/**
 * Refined single-fire IntersectionObserver for scroll entrances,
 * curtain photography reveals, staggered children, and gallery tiles.
 * Separates DOM reads from writes and hooks into the shared scrollSystem idle callback
 * so zero duplicate scroll listeners are attached.
 */
export function initScrollReveal({ scrollSystem = null } = {}) {
  const targets = Array.from(
    document.querySelectorAll('.reveal-on-scroll, .reveal-curtain, .reveal-tile, .reveal-stagger')
  ).filter((el) => !el.closest('[hidden]'));

  if (!targets.length) return { sweep: () => {} };

  const pending = new Set(targets);
  let observer = null;
  let unsubscribeIdle = null;

  const stopTracking = () => {
    observer?.disconnect();
    unsubscribeIdle?.();
    unsubscribeIdle = null;
    window.removeEventListener('hashchange', sweep);
    window.removeEventListener('popstate', sweep);
  };

  const revealBatch = (elements, obs = null) => {
    if (!elements.length) return;
    for (const el of elements) {
      el.classList.add('is-visible');
      pending.delete(el);
      obs?.unobserve(el);
    }
    if (pending.size === 0) {
      stopTracking();
    }
  };

  const revealAll = () => {
    revealBatch(Array.from(pending));
  };

  if (prefersReducedMotion() || isLowCapabilityDevice() || !('IntersectionObserver' in window)) {
    revealAll();
    return { sweep: () => {} };
  }

  function sweep() {
    if (pending.size === 0) return;
    const vh = window.innerHeight || 800;
    // Read phase: measure all pending rects before mutating any classes
    const readyToReveal = [];
    for (const el of pending) {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.98) {
        readyToReveal.push(el);
      }
    }
    // Write phase: batch class mutations cleanly
    revealBatch(readyToReveal, observer);
  }

  try {
    observer = new IntersectionObserver(
      (entries, obs) => {
        const ready = [];
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
            ready.push(entry.target);
          }
        }
        revealBatch(ready, obs);
      },
      {
        threshold: 0.02,
        rootMargin: '60px 0px -16px 0px'
      }
    );

    // Read phase before initial writes
    const vh = window.innerHeight || 800;
    const aboveFold = [];
    const belowFold = [];
    for (const el of targets) {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.96) {
        aboveFold.push(el);
      } else {
        belowFold.push(el);
      }
    }

    revealBatch(aboveFold);
    for (const el of belowFold) {
      observer.observe(el);
    }

    if (pending.size > 0) {
      if (scrollSystem && typeof scrollSystem.onScrollIdle === 'function') {
        unsubscribeIdle = scrollSystem.onScrollIdle(sweep);
      }
      window.addEventListener('hashchange', sweep, { passive: true });
      window.addEventListener('popstate', sweep, { passive: true });
    }
  } catch {
    revealAll();
  }

  // Failsafe: never leave scroll-gated elements invisible if an unexpected runtime error occurs
  window.addEventListener('error', revealAll, { once: true });

  onReducedMotionChange((reduced) => {
    if (reduced) {
      revealAll();
    }
  });

  return { sweep };
}


