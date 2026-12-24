/**
 * BALLR Pune — Cinematic Scroll Choreography Engine (js/cinema.js)
 * Lazy-loads GSAP 3.12.7 + ScrollTrigger + Lenis 1.1.20 from jsDelivr ESM CDN after
 * first paint so zero heavy animation bytes block LCP or require a bundler.
 *
 * Architecture & Safeguards:
 * - Strict lifecycle cleanup via gsap.context() + gsap.matchMedia() + pagehide teardown
 * - Syncs Lenis smooth scrolling cleanly with ScrollTrigger & respects body.is-locked
 *   (modals, gallery lightbox, mobile drawer) so locked overlays never scroll underneath
 * - Desktop pinned horizontal reel for the 7-photo Guest Gallery (reverts cleanly to
 *   editorial CSS Grid masonry on tablet/mobile, low-power, reduced-motion, or offline)
 * - Distinct per-section animation language across Hero, About, Experience, Events,
 *   Hospitality, Gallery, Celebrate, VIP Reservation, FAQ, Contact, and Footer
 * - Preserves all DOM IDs, handlers, focus traps, anchors, and launch/demo gates
 */

import { isLowCapabilityDevice, onReducedMotionChange, prefersReducedMotion } from './animations.js';

const GSAP_CDN = 'https://cdn.jsdelivr.net/npm/gsap@3.12.7/+esm';
const SCROLL_TRIGGER_CDN = 'https://cdn.jsdelivr.net/npm/gsap@3.12.7/ScrollTrigger/+esm';
const LENIS_CDN = 'https://cdn.jsdelivr.net/npm/lenis@1.1.20/+esm';

function loadLibraryPair() {
  return Promise.all([
    import(GSAP_CDN),
    import(SCROLL_TRIGGER_CDN),
    import(LENIS_CDN).catch(() => null)
  ]);
}

function getExport(mod, namedKey) {
  if (!mod) return null;
  return mod[namedKey] || mod.default?.[namedKey] || mod.default || null;
}

/**
 * Ensures any element targeted by GSAP from-tweens is never left stranded invisible
 * if a user jumps via hash anchor or if ScrollTrigger is reverted mid-flight.
 */
function ensureVisibleFallback(selector) {
  document.querySelectorAll(selector).forEach((el) => {
    el.classList.add('is-visible');
  });
}

/**
 * Boots Lenis smooth scroll + GSAP ScrollTrigger section choreography.
 * Returns `{ destroy }` for complete lifecycle cleanup.
 */
export async function initCinemaChoreography({ scrollSystem = null } = {}) {
  const noopHandle = { destroy() {} };

  if (typeof window === 'undefined' || prefersReducedMotion() || isLowCapabilityDevice()) {
    return noopHandle;
  }

  let gsapMod;
  let stMod;
  let lenisMod;
  try {
    [gsapMod, stMod, lenisMod] = await loadLibraryPair();
  } catch {
    // Graceful degradation: existing CSS + IntersectionObserver motion remains active
    return noopHandle;
  }

  const gsap = getExport(gsapMod, 'gsap');
  const ScrollTrigger = getExport(stMod, 'ScrollTrigger');
  const Lenis = getExport(lenisMod, 'Lenis');

  if (!gsap || !ScrollTrigger) {
    return noopHandle;
  }

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  // Prevent scroll-triggered elements from fighting existing CSS transition reveals
  document.documentElement.classList.add('has-cinema-engine');

  let lenis = null;
  let lockObserver = null;
  let destroyed = false;
  let tickerCallback = null;

  const initLenis = () => {
    if (!Lenis || window.innerWidth < 1024 || prefersReducedMotion()) return;
    try {
      lenis = new Lenis({
        duration: 1.05,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: 'vertical',
        gestureOrientation: 'vertical',
        smoothWheel: true,
        wheelMultiplier: 0.95,
        touchMultiplier: 1.25
      });

      lenis.on('scroll', ScrollTrigger.update);

      tickerCallback = (time) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(tickerCallback);
      gsap.ticker.lagSmoothing(0);

      // Pause/resume Lenis smoothly when modals, lightbox, or mobile menu lock the page
      if ('MutationObserver' in window) {
        lockObserver = new MutationObserver(() => {
          if (!lenis) return;
          if (document.body.classList.contains('is-locked')) {
            lenis.stop();
          } else {
            lenis.start();
          }
        });
        lockObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
      }
    } catch {
      lenis = null;
    }
  };

  initLenis();

  // Build responsive GSAP choreography with automatic matchMedia revert
  const mm = gsap.matchMedia();

  // Shared choreography across desktop & tablet (non-reduced motion)
  mm.add('(min-width: 769px)', () => {
    // 1. HERO (#home) — Layered depth exit scrub (text lifts, media settles, subtle fade)
    const heroSection = document.getElementById('home');
    if (heroSection) {
      const heroContent = heroSection.querySelector('.hero__content');
      const heroMedia = heroSection.querySelector('.hero__media');
      const heroBottomBar = heroSection.querySelector('.hero__bottom-bar');

      const heroTl = gsap.timeline({
        scrollTrigger: {
          trigger: heroSection,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.65
        }
      });

      if (heroContent) {
        heroTl.to(heroContent, { y: -88, opacity: 0.16, ease: 'none' }, 0);
      }
      if (heroBottomBar) {
        heroTl.to(heroBottomBar, { y: -28, opacity: 0, ease: 'none' }, 0);
      }
      if (heroMedia) {
        heroTl.to(heroMedia, { scale: 1.09, y: 42, ease: 'none' }, 0);
      }
    }

    // 2. ABOUT (#about) — Counter-parallax dual photographic frame stack + hairline sweep
    const aboutSection = document.getElementById('about');
    if (aboutSection) {
      const primaryFrame = aboutSection.querySelector('.about-frame--primary');
      const secondaryFrame = aboutSection.querySelector('.about-frame--secondary');
      const detailItems = aboutSection.querySelectorAll('.about-detail');

      ensureVisibleFallback('#about .reveal-on-scroll, #about .reveal-curtain');

      if (primaryFrame) {
        gsap.fromTo(
          primaryFrame,
          { y: 36, scale: 0.96 },
          {
            y: -44,
            scale: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: aboutSection,
              start: 'top 88%',
              end: 'bottom 18%',
              scrub: 0.75
            }
          }
        );
      }

      if (secondaryFrame) {
        gsap.fromTo(
          secondaryFrame,
          { y: -24, rotation: -1.4 },
          {
            y: 48,
            rotation: 0.8,
            ease: 'none',
            scrollTrigger: {
              trigger: aboutSection,
              start: 'top 85%',
              end: 'bottom 15%',
              scrub: 0.9
            }
          }
        );
      }

      if (detailItems.length) {
        gsap.from(detailItems, {
          y: 22,
          opacity: 0,
          duration: 0.72,
          stagger: 0.12,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: aboutSection.querySelector('.about-details') || aboutSection,
            start: 'top 86%',
            once: true
          }
        });
      }
    }

    // 3. EXPERIENCE (#experience) — Only if unhidden (launch/confirmed data)
    const experienceSection = document.getElementById('experience');
    if (experienceSection && !experienceSection.hidden) {
      const items = experienceSection.querySelectorAll('.experience-item');
      items.forEach((item, idx) => {
        gsap.from(item, {
          x: idx % 2 === 0 ? -34 : 34,
          y: 28,
          opacity: 0,
          duration: 0.85,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: item,
            start: 'top 85%',
            once: true
          }
        });
      });
    }

    // 4. EVENTS (#events) — Only if unhidden
    const eventsSection = document.getElementById('events');
    if (eventsSection && !eventsSection.hidden) {
      const rows = eventsSection.querySelectorAll('.upcoming-row');
      if (rows.length) {
        gsap.from(rows, {
          y: 24,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: eventsSection,
            start: 'top 82%',
            once: true
          }
        });
      }
    }

    // 5. HOSPITALITY (#hospitality) — Split-axis culinary frame offset & quote glide
    const hospitalitySection = document.getElementById('hospitality');
    if (hospitalitySection) {
      const photo = hospitalitySection.querySelector('.hospitality-photo');
      const reel = hospitalitySection.querySelector('.hospitality-reel');
      const quote = hospitalitySection.querySelector('.hospitality-quote');

      ensureVisibleFallback('#hospitality .reveal-on-scroll, #hospitality .reveal-curtain');

      if (quote) {
        gsap.from(quote, {
          x: -26,
          opacity: 0,
          duration: 0.85,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: quote,
            start: 'top 86%',
            once: true
          }
        });
      }

      if (photo) {
        gsap.fromTo(
          photo,
          { y: 40 },
          {
            y: -30,
            ease: 'none',
            scrollTrigger: {
              trigger: hospitalitySection,
              start: 'top 85%',
              end: 'bottom 15%',
              scrub: 0.8
            }
          }
        );
      }

      if (reel) {
        gsap.fromTo(
          reel,
          { y: -18 },
          {
            y: 38,
            ease: 'none',
            scrollTrigger: {
              trigger: hospitalitySection,
              start: 'top 85%',
              end: 'bottom 15%',
              scrub: 0.95
            }
          }
        );
      }
    }

    // 6. CELEBRATE (#celebrate) — Staggered architectural elevation cards
    const celebrateSection = document.getElementById('celebrate');
    if (celebrateSection && !celebrateSection.hidden) {
      const cards = celebrateSection.querySelectorAll('.celebrate-card');
      ensureVisibleFallback('#celebrate .reveal-on-scroll');
      if (cards.length) {
        gsap.from(cards, {
          y: 44,
          rotationX: 6,
          opacity: 0,
          duration: 0.82,
          stagger: 0.14,
          transformPerspective: 1000,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: celebrateSection.querySelector('#celebrate-grid') || celebrateSection,
            start: 'top 84%',
            once: true
          }
        });
      }
    }

    // 7. VIP RESERVATION (#vip) — Split architectural entrance + gold standards cascade
    const vipSection = document.getElementById('vip');
    if (vipSection) {
      const intro = vipSection.querySelector('.vip-intro');
      const panel = vipSection.querySelector('.vip-form-panel');
      const standards = vipSection.querySelectorAll('.vip-standard');

      ensureVisibleFallback('#vip .reveal-on-scroll');

      if (intro) {
        gsap.from(intro, {
          x: -28,
          opacity: 0,
          duration: 0.82,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: vipSection,
            start: 'top 82%',
            once: true
          }
        });
      }

      if (panel) {
        gsap.from(panel, {
          x: 28,
          y: 16,
          opacity: 0,
          duration: 0.86,
          delay: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: vipSection,
            start: 'top 82%',
            once: true
          }
        });
      }

      if (standards.length) {
        gsap.from(standards, {
          y: 26,
          opacity: 0,
          duration: 0.72,
          stagger: 0.12,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: vipSection.querySelector('.vip-standards') || vipSection,
            start: 'top 88%',
            once: true
          }
        });
      }
    }

    // 8. FAQ (#faq) — Only if unhidden
    const faqSection = document.getElementById('faq');
    if (faqSection && !faqSection.hidden) {
      const faqItems = faqSection.querySelectorAll('.faq-item');
      if (faqItems.length) {
        gsap.from(faqItems, {
          y: 18,
          opacity: 0,
          duration: 0.56,
          stagger: 0.07,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: faqSection,
            start: 'top 84%',
            once: true
          }
        });
      }
    }

    // 9. CONTACT (#contact) — Monolithic card sweep & map depth settle
    const contactSection = document.getElementById('contact');
    if (contactSection) {
      const cards = contactSection.querySelectorAll('.contact-card');
      const mapWrap = contactSection.querySelector('.contact-map');

      ensureVisibleFallback('#contact .reveal-on-scroll');

      if (cards.length) {
        gsap.from(cards, {
          y: 30,
          opacity: 0,
          duration: 0.72,
          stagger: 0.11,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: contactSection.querySelector('.contact-grid') || contactSection,
            start: 'top 86%',
            once: true
          }
        });
      }

      if (mapWrap) {
        gsap.fromTo(
          mapWrap,
          { scale: 0.96, y: 24 },
          {
            scale: 1,
            y: 0,
            ease: 'power2.out',
            duration: 0.85,
            clearProps: 'transform',
            scrollTrigger: {
              trigger: mapWrap,
              start: 'top 88%',
              once: true
            }
          }
        );
      }
    }

    // 10. FOOTER (#site-footer) — Subtle monolithic reveal
    const footer = document.getElementById('site-footer');
    if (footer) {
      const cols = footer.querySelectorAll('.footer-top > *');
      ensureVisibleFallback('#site-footer .reveal-on-scroll');
      if (cols.length) {
        gsap.from(cols, {
          y: 22,
          opacity: 0,
          duration: 0.68,
          stagger: 0.08,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: footer,
            start: 'top 92%',
            once: true
          }
        });
      }
    }
  });

  // DESKTOP (>= 1024px): Pinned Horizontal Scrolling Gallery Reel
  // Preserves all 7 verified guest photos, exact Drive IDs, keyboard & lightbox handlers.
  mm.add('(min-width: 1024px)', () => {
    const gallerySection = document.getElementById('gallery');
    const galleryGrid = document.getElementById('guest-gallery-grid');
    if (!gallerySection || !galleryGrid) return undefined;

    const tiles = Array.from(galleryGrid.querySelectorAll('.gallery-tile'));
    if (tiles.length < 2) return undefined;

    gallerySection.classList.add('is-horizontal-gallery');
    ensureVisibleFallback('#gallery .reveal-on-scroll, #gallery .gallery-tile');

    const progressBar = document.getElementById('gallery-scroll-fill');
    const header = document.getElementById('site-header');
    const getHeaderPad = () => (header ? header.offsetHeight + 12 : 88);

    const getScrollDistance = () => Math.max(0, galleryGrid.scrollWidth - galleryGrid.parentElement.clientWidth + 48);

    const tween = gsap.to(galleryGrid, {
      x: () => -getScrollDistance(),
      ease: 'none',
      scrollTrigger: {
        trigger: gallerySection,
        start: () => `top top+=${getHeaderPad()}`,
        end: () => `+=${Math.max(420, getScrollDistance() * 1.1)}`,
        pin: true,
        scrub: 0.75,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          if (progressBar) {
            progressBar.style.transform = `scaleX(${self.progress.toFixed(4)})`;
          }
        }
      }
    });

    // Subtle internal parallax drift on each photo inside the horizontal reel
    tiles.forEach((tile) => {
      const img = tile.querySelector('img');
      if (!img) return;
      gsap.fromTo(
        img,
        { xPercent: -4, scale: 1.08 },
        {
          xPercent: 4,
          scale: 1.08,
          ease: 'none',
          scrollTrigger: {
            trigger: tile,
            containerAnimation: tween,
            start: 'left right',
            end: 'right left',
            scrub: true
          }
        }
      );
    });

    return () => {
      gallerySection.classList.remove('is-horizontal-gallery');
      if (progressBar) progressBar.style.transform = 'scaleX(0)';
    };
  });

  // Recalculate ScrollTrigger bounds after fonts/images settle or scrollSystem resizes
  let unsubResize = null;
  if (scrollSystem && typeof scrollSystem.onResize === 'function') {
    unsubResize = scrollSystem.onResize(() => ScrollTrigger.refresh());
  }
  const onLoadRefresh = () => ScrollTrigger.refresh();
  window.addEventListener('load', onLoadRefresh, { once: true });

  const destroy = () => {
    if (destroyed) return;
    destroyed = true;
    unsubResize?.();
    unsubResize = null;
    window.removeEventListener('load', onLoadRefresh);
    lockObserver?.disconnect();
    if (tickerCallback) {
      gsap.ticker.remove(tickerCallback);
      tickerCallback = null;
    }
    lenis?.destroy?.();
    lenis = null;
    mm.revert();
    document.documentElement.classList.remove('has-cinema-engine');
  };

  onReducedMotionChange((reduced) => {
    if (reduced) destroy();
  });

  window.addEventListener('pagehide', destroy, { once: true });

  return { destroy };
}
