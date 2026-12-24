/**
 * BALLR Pune — Experimental Motion & Interaction System (js/motion.js)
 * Centralized, reusable kinetic primitives built on GPU transform/opacity only:
 * - Precision custom reticle cursor (desktop fine pointer only)
 * - Magnetic CTA buttons with damped spring return
 * - 3D perspective card tilt with pointer-tracked specular hairline (--mx, --my)
 * - Sliding champagne-gold active navigation indicator synced with scrollSystem
 * - Accessibility-safe split-character / word display text reveal
 * - Scroll-velocity reactive editorial marquee strip
 * - Interactive acoustic-horizon waveform canvas divider
 * - Subtle preloader kinetic progress counter (00 -> 100)
 */

import { isLowCapabilityDevice, onReducedMotionChange, prefersReducedMotion } from './animations.js';

function isFineDesktopPointer() {
  if (typeof window === 'undefined' || !('matchMedia' in window)) return false;
  return (
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    window.innerWidth >= 1024 &&
    !prefersReducedMotion() &&
    !isLowCapabilityDevice()
  );
}

/**
 * Accessibility-safe character splitter for display hero & section headlines.
 * Preserves full screen-reader text via aria-label while wrapping visual glyphs
 * in aria-hidden spans for staggered kinetic reveal.
 */
export function splitDisplayText() {
  if (prefersReducedMotion() || isLowCapabilityDevice()) return;
  const lines = document.querySelectorAll('.hero-line');
  lines.forEach((line, lineIdx) => {
    if (line.dataset.splitDone === '1') return;
    const raw = (line.textContent || '').trim();
    if (!raw || raw.length > 28) return;
    line.dataset.splitDone = '1';
    line.setAttribute('aria-label', raw);
    const frag = document.createDocumentFragment();
    Array.from(raw).forEach((ch, idx) => {
      const span = document.createElement('span');
      span.className = 'kinetic-char';
      span.setAttribute('aria-hidden', 'true');
      span.style.setProperty('--char-i', String(idx + lineIdx * 4));
      span.textContent = ch === ' ' ? '\u00a0' : ch;
      frag.appendChild(span);
    });
    line.replaceChildren(frag);
  });
}

/**
 * Lightweight preloader counter (00 -> 100) synchronized with existing preloader cap.
 */
export function initPreloaderCounter() {
  const counterEl = document.getElementById('preloader-counter');
  if (!counterEl) return;
  if (prefersReducedMotion()) {
    counterEl.textContent = '100';
    return;
  }
  const start = performance.now();
  const duration = 640;
  let rafId = 0;

  const tick = (now) => {
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    counterEl.textContent = String(Math.round(eased * 100)).padStart(2, '0');
    if (progress < 1) {
      rafId = window.requestAnimationFrame(tick);
    }
  };
  rafId = window.requestAnimationFrame(tick);

  window.setTimeout(() => {
    if (rafId) window.cancelAnimationFrame(rafId);
    counterEl.textContent = '100';
  }, duration + 60);
}

/**
 * Sliding Champagne-Gold active navigation underline indicator.
 * Uses MutationObserver on .site-nav__link class changes so it stays strictly synced
 * with the single unified scrollSystem without adding a duplicate scroll listener.
 */
export function initNavIndicator() {
  const nav = document.querySelector('.site-nav');
  if (!nav) return;

  let indicator = document.getElementById('site-nav-indicator');
  if (!indicator) {
    indicator = document.createElement('span');
    indicator.id = 'site-nav-indicator';
    indicator.className = 'site-nav__indicator';
    indicator.setAttribute('aria-hidden', 'true');
    nav.appendChild(indicator);
  }

  const moveIndicator = () => {
    const active = nav.querySelector('.site-nav__link.is-active:not([hidden])');
    if (!active || active.offsetParent === null || window.innerWidth < 1024) {
      indicator.style.opacity = '0';
      return;
    }
    const navRect = nav.getBoundingClientRect();
    const linkRect = active.getBoundingClientRect();
    const x = linkRect.left - navRect.left;
    indicator.style.opacity = '1';
    indicator.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0) scaleX(${(linkRect.width / 100).toFixed(4)})`;
  };

  if ('MutationObserver' in window) {
    const mo = new MutationObserver(() => {
      window.requestAnimationFrame(moveIndicator);
    });
    mo.observe(nav, { attributes: true, subtree: true, attributeFilter: ['class', 'hidden'] });
  }

  window.addEventListener('resize', () => window.requestAnimationFrame(moveIndicator), {
    passive: true
  });
  window.addEventListener('load', moveIndicator, { once: true });
  moveIndicator();
}

/**
 * Precision two-layer architectural custom cursor (desktop fine pointer only).
 * Context labels triggered via [data-cursor] or element semantics.
 */
export function initCustomCursor() {
  if (!isFineDesktopPointer()) return () => {};
  const existing = document.getElementById('ballr-cursor');
  if (existing) return () => {};

  const cursor = document.createElement('div');
  cursor.id = 'ballr-cursor';
  cursor.className = 'ballr-cursor';
  cursor.setAttribute('aria-hidden', 'true');

  const dot = document.createElement('span');
  dot.className = 'ballr-cursor__dot';
  const ring = document.createElement('span');
  ring.className = 'ballr-cursor__ring';
  const label = document.createElement('span');
  label.className = 'ballr-cursor__label';
  ring.appendChild(label);
  cursor.append(dot, ring);
  document.body.appendChild(cursor);
  document.documentElement.classList.add('has-custom-cursor');

  let tx = -100;
  let ty = -100;
  let rx = -100;
  let ry = -100;
  let active = false;
  let rafId = 0;

  const render = () => {
    rx += (tx - rx) * 0.16;
    ry += (ty - ry) * 0.16;
    dot.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
    ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
    if (Math.abs(tx - rx) > 0.15 || Math.abs(ty - ry) > 0.15) {
      rafId = window.requestAnimationFrame(render);
    } else {
      rafId = 0;
    }
  };

  const resolveCursorLabel = (target) => {
    if (!(target instanceof Element)) return { state: '', text: '' };
    const tagged = target.closest('[data-cursor]');
    if (tagged) {
      return { state: 'is-labeled', text: tagged.getAttribute('data-cursor') || '' };
    }
    if (target.closest('.gallery-tile')) return { state: 'is-labeled', text: 'VIEW' };
    if (target.closest('#hero-fullscreen-btn, #bartender-play-overlay, #open-bartender-btn')) {
      return { state: 'is-labeled', text: 'PLAY' };
    }
    if (target.closest('.btn--vip, .celebrate-card__cta')) {
      return { state: 'is-labeled', text: 'ENQUIRE' };
    }
    if (target.closest('a, button, [role="button"], summary')) {
      return { state: 'is-hover', text: '' };
    }
    return { state: '', text: '' };
  };

  const onMove = (e) => {
    tx = e.clientX;
    ty = e.clientY;
    if (!active) {
      active = true;
      rx = tx;
      ry = ty;
      cursor.classList.add('is-visible');
    }
    if (!rafId) rafId = window.requestAnimationFrame(render);
  };

  const onOver = (e) => {
    const info = resolveCursorLabel(e.target);
    cursor.classList.toggle('is-hover', info.state === 'is-hover');
    cursor.classList.toggle('is-labeled', info.state === 'is-labeled');
    label.textContent = info.text;
  };

  const onDown = () => cursor.classList.add('is-down');
  const onUp = () => cursor.classList.remove('is-down');
  const onLeave = () => {
    active = false;
    cursor.classList.remove('is-visible', 'is-hover', 'is-labeled');
  };

  window.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('pointerover', onOver, { passive: true });
  document.addEventListener('pointerdown', onDown, { passive: true });
  document.addEventListener('pointerup', onUp, { passive: true });
  document.addEventListener('mouseleave', onLeave);

  const destroy = () => {
    if (rafId) window.cancelAnimationFrame(rafId);
    window.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerover', onOver);
    document.removeEventListener('pointerdown', onDown);
    document.removeEventListener('pointerup', onUp);
    document.removeEventListener('mouseleave', onLeave);
    document.documentElement.classList.remove('has-custom-cursor');
    cursor.remove();
  };

  onReducedMotionChange((reduced) => {
    if (reduced) destroy();
  });

  return destroy;
}

/**
 * Magnetic attraction physics on primary CTA buttons (desktop fine pointer only).
 */
export function initMagneticControls() {
  if (!isFineDesktopPointer()) return;
  const targets = document.querySelectorAll(
    '.hero__actions .btn, .header-actions__cta, .hospitality-actions .btn, .celebrate-card__cta, .vip-form__submit-wrap .btn, #back-to-top'
  );
  targets.forEach((el) => {
    if (el.dataset.magneticBound === '1') return;
    el.dataset.magneticBound = '1';
    el.classList.add('is-magnetic');

    const strength = 0.22;
    let rafId = 0;
    let lastEvent = null;

    const update = () => {
      rafId = 0;
      if (!lastEvent || prefersReducedMotion()) return;
      const rect = el.getBoundingClientRect();
      const dx = (lastEvent.clientX - (rect.left + rect.width * 0.5)) * strength;
      const dy = (lastEvent.clientY - (rect.top + rect.height * 0.5)) * strength;
      const clampedX = Math.max(-10, Math.min(10, dx));
      const clampedY = Math.max(-6, Math.min(6, dy));
      el.style.transform = `translate3d(${clampedX.toFixed(2)}px, ${clampedY.toFixed(2)}px, 0)`;
    };

    el.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType !== 'mouse') return;
        lastEvent = e;
        if (!rafId) rafId = window.requestAnimationFrame(update);
      },
      { passive: true }
    );

    el.addEventListener('pointerleave', () => {
      lastEvent = null;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      el.style.transform = '';
    });
  });
}

/**
 * Subtle 3D perspective card tilt + pointer-tracked specular sheen (--mx, --my).
 */
export function initTiltCards() {
  if (!isFineDesktopPointer()) return;
  const selector = '.celebrate-card, .contact-card, .gallery-tile, .about-frame, .hospitality-photo';
  const cards = document.querySelectorAll(selector);

  cards.forEach((card) => {
    if (card.dataset.tiltBound === '1') return;
    card.dataset.tiltBound = '1';
    card.classList.add('is-tilt-surface');

    const isPhoto = card.classList.contains('gallery-tile') || card.classList.contains('about-frame') || card.classList.contains('hospitality-photo');
    const maxDeg = isPhoto ? 3.2 : 4.2;
    let rafId = 0;
    let latestEvent = null;

    const applyTilt = () => {
      rafId = 0;
      if (!latestEvent || prefersReducedMotion()) return;
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = (latestEvent.clientX - rect.left) / rect.width;
      const py = (latestEvent.clientY - rect.top) / rect.height;
      const rx = (0.5 - py) * maxDeg * 2;
      const ry = (px - 0.5) * maxDeg * 2;
      card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      card.style.setProperty('--tilt-rx', `${rx.toFixed(2)}deg`);
      card.style.setProperty('--tilt-ry', `${ry.toFixed(2)}deg`);
      card.classList.add('is-tilting');
    };

    card.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType !== 'mouse') return;
        latestEvent = e;
        if (!rafId) rafId = window.requestAnimationFrame(applyTilt);
      },
      { passive: true }
    );

    card.addEventListener('pointerleave', () => {
      latestEvent = null;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      card.classList.remove('is-tilting');
      card.style.removeProperty('--tilt-rx');
      card.style.removeProperty('--tilt-ry');
    });
  });
}

/**
 * Scroll-velocity reactive horizontal editorial marquee strip.
 * Zero invented metrics/prices — pure brand & architectural keywords.
 */
export function initVelocityMarquee({ scrollSystem = null } = {}) {
  const track = document.getElementById('kinetic-marquee-track');
  if (!track || prefersReducedMotion() || isLowCapabilityDevice()) return;

  let offset = 0;
  let velocity = 0;
  let lastY = window.scrollY;
  let lastTime = performance.now();
  let halfWidth = Math.max(1, track.scrollWidth / 2);
  let rafId = 0;
  let inView = true;

  const updateBounds = () => {
    halfWidth = Math.max(1, track.scrollWidth / 2);
  };

  const onScroll = (payload) => {
    const nowY = payload && typeof payload.scrollY === 'number' ? payload.scrollY : window.scrollY;
    const delta = nowY - lastY;
    lastY = nowY;
    velocity += Math.max(-24, Math.min(24, delta * 0.25));
  };

  const tick = (now) => {
    rafId = 0;
    if (!inView || prefersReducedMotion() || document.hidden) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
    lastTime = now;
    velocity *= Math.exp(-6 * dt);
    const speed = 38 + Math.abs(velocity) * 16;
    const dir = velocity < -0.5 ? -1 : 1;
    offset += speed * dir * dt;
    if (offset >= halfWidth) offset -= halfWidth;
    if (offset < 0) offset += halfWidth;
    track.style.transform = `translate3d(${(-offset).toFixed(2)}px, 0, 0)`;
    rafId = window.requestAnimationFrame(tick);
  };

  const start = () => {
    if (!rafId && inView && !document.hidden && !prefersReducedMotion()) {
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    }
  };

  const observer =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            inView = entries[0]?.isIntersecting ?? true;
            if (inView) start();
            else if (rafId) {
              window.cancelAnimationFrame(rafId);
              rafId = 0;
            }
          },
          { threshold: 0.01 }
        )
      : null;
  observer?.observe(track);

  if (scrollSystem && typeof scrollSystem.onScrollProgress === 'function') {
    scrollSystem.onScrollProgress(onScroll);
  } else {
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  window.addEventListener('resize', updateBounds, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    } else start();
  });
  updateBounds();
  start();
}

/**
 * Interactive acoustic frequency-line canvas divider reacting smoothly to scroll
 * velocity and pointer position (pauses automatically when scrolled out of view).
 */
export function initAcousticHorizon({ scrollSystem = null } = {}) {
  const canvas = document.getElementById('acoustic-horizon-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 1;
  let height = 1;
  let inView = false;
  let rafId = 0;
  let phase = 0;
  let pointerX = 0.5;
  let scrollBoost = 0;
  let lastScrollY = window.scrollY;
  let lastTime = performance.now();

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, Math.round(rect.width || window.innerWidth));
    height = Math.max(1, Math.round(rect.height || 88));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  };

  const draw = () => {
    ctx.clearRect(0, 0, width, height);
    const midY = height * 0.5;
    const waves = [
      { amp: 14 + scrollBoost * 16, freq: 0.008, speed: 1.0, color: 'rgba(201, 169, 97, 0.58)', lw: 1.25 },
      { amp: 9 + scrollBoost * 11, freq: 0.013, speed: -1.35, color: 'rgba(231, 204, 137, 0.28)', lw: 1.0 },
      { amp: 6 + scrollBoost * 7, freq: 0.019, speed: 0.7, color: 'rgba(245, 245, 245, 0.14)', lw: 0.9 }
    ];

    for (const w of waves) {
      ctx.beginPath();
      ctx.strokeStyle = w.color;
      ctx.lineWidth = w.lw;
      for (let x = 0; x <= width; x += 6) {
        const norm = x / width;
        const envelope = Math.sin(norm * Math.PI);
        const focus = Math.exp(-Math.pow((norm - pointerX) * 4.2, 2));
        const amp = w.amp * (0.45 + envelope * 0.55) * (1 + focus * 0.65);
        const y =
          midY +
          Math.sin(x * w.freq + phase * w.speed) * amp +
          Math.cos(x * w.freq * 2.1 - phase * 0.8) * (amp * 0.22);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  };

  const onScroll = (payload) => {
    const nowY = payload && typeof payload.scrollY === 'number' ? payload.scrollY : window.scrollY;
    const dy = Math.abs(nowY - lastScrollY);
    lastScrollY = nowY;
    scrollBoost = Math.min(1.15, scrollBoost + dy * 0.008);
  };

  const onPointer = (e) => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    pointerX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  };

  const tick = (now) => {
    rafId = 0;
    if (!inView || prefersReducedMotion() || document.hidden) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
    lastTime = now;
    phase += dt * (1.2 + scrollBoost * 2.2);
    scrollBoost *= Math.exp(-4.5 * dt);
    draw();
    rafId = window.requestAnimationFrame(tick);
  };

  const start = () => {
    if (!rafId && inView && !prefersReducedMotion() && !document.hidden) {
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    }
  };

  const observer =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            inView = entries[0]?.isIntersecting ?? false;
            if (inView) start();
            else if (rafId) {
              window.cancelAnimationFrame(rafId);
              rafId = 0;
            }
          },
          { threshold: 0.02 }
        )
      : null;
  observer?.observe(canvas);

  window.addEventListener('resize', resize, { passive: true });
  if (scrollSystem && typeof scrollSystem.onScrollProgress === 'function') {
    scrollSystem.onScrollProgress(onScroll);
  } else {
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    } else start();
  });
  canvas.addEventListener('pointermove', onPointer, { passive: true });
  resize();
}

/**
 * Subtle SVG displacement hover distortion for editorial photography (desktop fine pointer only).
 * Zero idle CPU: only animates displacement scale smoothly while actively hovering an image.
 */
export function initImageDistortion() {
  if (!isFineDesktopPointer()) return;
  const disp = document.getElementById('ballr-liquid-disp');
  const turb = document.getElementById('ballr-liquid-turbulence');
  if (!disp || !turb) return;

  const frames = document.querySelectorAll('.about-frame, .hospitality-photo, .gallery-tile');
  let activeImg = null;
  let currentScale = 0;
  let targetScale = 0;
  let freqPhase = 0;
  let rafId = 0;

  const step = () => {
    rafId = 0;
    if (prefersReducedMotion()) {
      disp.setAttribute('scale', '0');
      if (activeImg) activeImg.style.filter = '';
      activeImg = null;
      return;
    }
    currentScale += (targetScale - currentScale) * 0.14;
    freqPhase += 0.045;
    disp.setAttribute('scale', currentScale.toFixed(2));
    const bx = (0.012 + Math.sin(freqPhase) * 0.003).toFixed(4);
    const by = (0.018 + Math.cos(freqPhase * 1.1) * 0.003).toFixed(4);
    turb.setAttribute('baseFrequency', `${bx} ${by}`);

    if (Math.abs(targetScale - currentScale) > 0.12 || targetScale > 0) {
      rafId = window.requestAnimationFrame(step);
    } else if (activeImg) {
      activeImg.style.filter = '';
      activeImg = null;
      disp.setAttribute('scale', '0');
    }
  };

  frames.forEach((frame) => {
    if (frame.dataset.distortBound === '1') return;
    frame.dataset.distortBound = '1';
    const img = frame.querySelector('img');
    if (!img) return;

    frame.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse' || prefersReducedMotion()) return;
      if (activeImg && activeImg !== img) activeImg.style.filter = '';
      activeImg = img;
      img.style.filter = 'url(#ballr-liquid-filter)';
      targetScale = 9;
      if (!rafId) rafId = window.requestAnimationFrame(step);
    });

    frame.addEventListener('pointerleave', () => {
      targetScale = 0;
      if (!rafId && activeImg) rafId = window.requestAnimationFrame(step);
    });
  });

  onReducedMotionChange((reduced) => {
    if (reduced) {
      targetScale = 0;
      currentScale = 0;
      disp.setAttribute('scale', '0');
      if (activeImg) {
        activeImg.style.filter = '';
        activeImg = null;
      }
    }
  });
}

/**
 * Orchestrates all reusable experimental motion subsystems cleanly.
 */
export function initExperimentalMotion({ scrollSystem = null } = {}) {
  splitDisplayText();
  initPreloaderCounter();
  initNavIndicator();
  initMagneticControls();
  initTiltCards();
  initImageDistortion();
  initVelocityMarquee({ scrollSystem });
  initAcousticHorizon({ scrollSystem });
  initCustomCursor();
}
