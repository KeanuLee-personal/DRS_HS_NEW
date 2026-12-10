/* =====================================================================
   DRS Hair Studio: site scripts
   ===================================================================== */

/* ===== BOOKING SETTINGS (edit these) =====
   WHATSAPP_NUMBER: international format, digits only, no + or spaces (27 = South Africa).
   OPENING_HOURS:   by day of the week (0 = Sunday ... 6 = Saturday). null = closed.
                    Used to build the day pills and time slots in the booking pop-up. */
const WHATSAPP_NUMBER = '27732437062';
const OPENING_HOURS = {
  0: null,               // Sunday: closed
  1: ['08:00', '17:00'], // Monday
  2: ['08:00', '17:00'], // Tuesday
  3: ['08:00', '17:00'], // Wednesday
  4: ['08:00', '17:00'], // Thursday
  5: ['08:00', '17:00'], // Friday
  6: ['08:00', '15:00']  // Saturday
};
const SLOT_MINUTES        = 30;  // gap between time options
const LAST_SLOT_BEFORE_CLOSE = 60;  // minutes before closing for the last time option
const SAME_DAY_NOTICE     = 60;  // minutes of notice for "Today" bookings

/* ===== REVIEWS SWITCH =====
   Keep false until the placeholder reviews in index.html (section "REVIEWS") are replaced
   with real ones. Set to true to show the section. */
const SHOW_REVIEWS = false;

/* ===== REVEAL ON SCROLL (original) ===== */
document.addEventListener('DOMContentLoaded', () => {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || els.length === 0) { els.forEach(e => e.classList.add('in')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });
  els.forEach(e => io.observe(e));
});


/* ===== CONFIG ===== */
const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE_POINTER   = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const HAS_GSAP       = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
const INTRO_KEY      = 'drs-intro-seen';   // sessionStorage flag: preloader plays once per visit

if (HAS_GSAP) gsap.registerPlugin(ScrollTrigger);


/* ===== SMOOTH SCROLL (Lenis) =====
   Desktop mouse/trackpad only. Phones keep native scrolling (smoother and lighter there),
   and it's skipped entirely for reduced motion. Exposed as window.drsLenis for later stages
   (e.g. the booking modal will pause it). */
let lenis = null;
if (HAS_GSAP && typeof window.Lenis !== 'undefined' && !REDUCED_MOTION && FINE_POINTER) {
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  // In-page anchor links (#services, #about, ...) glide via Lenis
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const hash = link.getAttribute('href');
    if (hash.length < 2) return;
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    e.preventDefault();
    lenis.scrollTo(target);
  });
}
window.drsLenis = lenis;


/* ===== PRELOADER =====
   Black screen -> logo wipes in -> line draws -> screen lifts to reveal the hero (~2.5s).
   Skippable with the Skip button or Escape. */
(function initPreloader() {
  const root = document.documentElement;
  const pre  = document.getElementById('preloader');
  if (!pre) return;

  // Already seen this visit (or reduced motion): the gate in <head> didn't show it
  if (!root.classList.contains('show-preloader')) { pre.remove(); return; }

  try { sessionStorage.setItem(INTRO_KEY, '1'); } catch (e) { /* private mode: fine */ }

  // If GSAP didn't load (offline / blocked CDN), get out of the way immediately
  if (!HAS_GSAP) { root.classList.remove('show-preloader'); pre.remove(); return; }

  const logo = pre.querySelector('.preloader-logo');
  const line = pre.querySelector('.preloader-line');
  const skip = pre.querySelector('.preloader-skip');

  // Pause the hero entrance + lock scrolling while the intro plays
  root.classList.add('intro-hold');
  root.style.overflow = 'hidden';
  if (lenis) lenis.stop();

  let done = false;
  const releaseHero = () => root.classList.remove('intro-hold');
  const onKey = (e) => { if (e.key === 'Escape') finish(); };

  const tl = gsap.timeline({ onComplete: finish });
  tl.fromTo(logo,
      { clipPath: 'inset(0 100% 0 0)', opacity: 0, scale: 0.96 },
      { clipPath: 'inset(0 0% 0 0)', opacity: 1, scale: 1, duration: 1.1, ease: 'power3.out' })
    .fromTo(line, { scaleX: 0 }, { scaleX: 1, duration: 1.1, ease: 'power2.inOut' }, 0.2)
    .to([logo, line], { y: -24, opacity: 0, duration: 0.45, ease: 'power2.in' }, 1.55)
    .to(pre, { yPercent: -100, duration: 0.9, ease: 'power4.inOut' }, 1.65)
    .call(releaseHero, null, 1.9);

  function finish() {
    if (done) return;
    done = true;
    tl.kill();
    releaseHero();
    root.classList.remove('show-preloader');
    root.style.overflow = '';
    document.removeEventListener('keydown', onKey);
    pre.remove();
    if (lenis) lenis.start();
    ScrollTrigger.refresh();
  }

  skip.addEventListener('click', finish);
  document.addEventListener('keydown', onKey);
  skip.focus({ preventScroll: true });
})();


/* ===== HERO SCROLL =====
   The giant DRS wordmark drifts up, shrinks slightly and fades as you scroll.
   On desktop the background photo also gets a gentle parallax; on phones it
   pushes in and dims. Nothing runs
   for reduced motion. Transform/opacity only, so no layout work while scrolling. */
if (HAS_GSAP) {
  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.to('.hero-wordmark-wrap', {
      yPercent: -35, scale: 0.92, opacity: 0, ease: 'none',
      scrollTrigger: { trigger: '#top', start: 'top top', end: 'bottom top', scrub: true }
    });
  });

  // Same condition as the "hero" screen in tailwind.config.js (when .hero-media is shown)
  mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference), (min-width: 768px) and (orientation: landscape) and (min-height: 500px) and (prefers-reduced-motion: no-preference)', () => {
    gsap.to('.hero-media', {
      yPercent: 12, ease: 'none',
      scrollTrigger: { trigger: '#top', start: 'top top', end: 'bottom top', scrub: true }
    });
  });

  // Phones/tablets: the hero photo pushes in slightly and dims as it scrolls away,
  // handing over to the services photo that grows in further down.
  mm.add('(max-width: 1023.98px) and (prefers-reduced-motion: no-preference)', () => {
    gsap.to('.hero-photo-phone', {
      scale: 1.12, opacity: 0.35, ease: 'none', transformOrigin: '50% 40%',
      scrollTrigger: { trigger: '#top', start: 'top top', end: 'bottom top', scrub: true }
    });
  });
}


/* ===== FLOATING BOOK PILL =====
   Phones (with motion): the hero's "Book now" button turns into the pill. As the
   button scrolls up to the pill's spot under the nav, it docks there and shrinks
   into the pill; scrolling back up sends the pill back into the button.
   Elsewhere (reduced motion, or if the hero button is missing) the pill simply
   fades in once the hero has scrolled behind the nav. On tablet/desktop the pill
   is hidden (md:hidden) because the nav already has "Book Appointment".
   IntersectionObservers only, no scroll listener. */
(function initBookPill() {
  const pill = document.getElementById('book-pill');
  const hero = document.getElementById('top');
  const heroBtn = document.getElementById('hero-book');
  if (!pill || !hero || !('IntersectionObserver' in window)) return;

  const SLOT = 84;   // the pill's top edge (styles.css .book-pill top)
  const phoneMQ = window.matchMedia('(max-width: 767.98px)');
  const morphing = () => !!heroBtn && !REDUCED_MOTION && phoneMQ.matches && !!pill.animate;

  let shown = false, anim = null;

  const setVisible = (visible) => {
    pill.classList.toggle('is-visible', visible);
    pill.setAttribute('aria-hidden', visible ? 'false' : 'true');
    pill.tabIndex = visible ? 0 : -1;
  };

  // Keyframe describing the hero button's box, relative to the pill's resting place
  const btnFrame = (pr) => {
    const br = heroBtn.getBoundingClientRect();
    const dx = (br.left + br.width / 2) - (pr.left + pr.width / 2);
    const dy = br.top - pr.top;
    return { transform: `translate(calc(-50% + ${dx}px), ${dy}px)`, width: `${br.width}px`, height: `${br.height}px` };
  };

  function dock() {             // button -> pill
    if (shown) return; shown = true;
    if (anim) anim.cancel();
    pill.classList.add('is-morphing');
    setVisible(true);
    const pr = pill.getBoundingClientRect();
    const to = { transform: 'translate(-50%, 0)', width: `${pr.width}px`, height: `${pr.height}px` };
    heroBtn.style.visibility = 'hidden';
    anim = pill.animate([btnFrame(pr), to], { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    anim.onfinish = () => { anim = null; pill.classList.remove('is-morphing'); };
  }

  function undock() {           // pill -> button
    if (!shown) return; shown = false;
    if (anim) anim.cancel();
    pill.classList.add('is-morphing');
    const pr = pill.getBoundingClientRect();
    const from = { transform: 'translate(-50%, 0)', width: `${pr.width}px`, height: `${pr.height}px` };
    anim = pill.animate([from, btnFrame(pr)], { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    anim.onfinish = () => {
      anim = null;
      setVisible(false);
      heroBtn.style.visibility = '';
      requestAnimationFrame(() => pill.classList.remove('is-morphing'));
    };
  }

  // Morph mode: watch the hero button reaching the pill's slot
  if (heroBtn) {
    new IntersectionObserver(([entry]) => {
      if (!morphing()) return;
      if (entry.boundingClientRect.top < SLOT) dock(); else undock();
    }, { rootMargin: `-${SLOT}px 0px 0px 0px`, threshold: [0, 1] }).observe(heroBtn);
  }

  // Simple mode: fade in once the hero is behind the nav
  new IntersectionObserver(([entry]) => {
    if (morphing()) return;
    heroBtn && (heroBtn.style.visibility = '');
    shown = !entry.isIntersecting;
    setVisible(shown);
  }, { rootMargin: `-${SLOT}px 0px 0px 0px` }).observe(hero);
})();


/* ===== NAV: UNDERLINE THE SECTION YOU'RE IN =====
   A thin band across the middle of the screen decides which section you're in.
   Featured + the full menu both count as "Services". Sections without a nav link
   (hero, statement, banner…) clear the underline. Styles: styles.css .nav-link. */
(function initNavActive() {
  const links = [...document.querySelectorAll('[data-nav-link]')];
  if (!links.length || !('IntersectionObserver' in window)) return;
  const NAV_FOR = { featured: 'services', services: 'services', about: 'about', visit: 'visit', policies: 'policies' };

  const setActive = (target) => links.forEach((a) => {
    const on = a.getAttribute('href') === `#${target}`;
    a.classList.toggle('is-active', on);
    if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
  });

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) setActive(NAV_FOR[e.target.id] || null); });
  }, { rootMargin: '-45% 0px -54% 0px' });
  document.querySelectorAll('main section[id], body > section[id]').forEach((sec) => io.observe(sec));
})();


/* ===== STATEMENT: SCROLL-LINKED WORD REVEAL =====
   Splits the sentence into word spans (keeping nested italics), then brightens
   them one by one as you scroll. Desktop also un-blurs each word; phones skip the
   blur (cheaper). Reduced motion: the sentence simply stays fully visible. */
function splitWords(el) {
  const words = [];
  const walk = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const span = document.createElement('span');
          span.className = 'sr-word';
          span.textContent = part;
          frag.appendChild(span);
          words.push(span);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        walk(child);
      }
    });
  };
  walk(el);
  return words;
}

(function initStatementReveal() {
  const statement = document.querySelector('[data-scroll-reveal]');
  if (!statement || !HAS_GSAP) return;
  const words = splitWords(statement);

  gsap.matchMedia().add(
    { motion: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 768px)' },
    (ctx) => {
      if (!ctx.conditions.motion) return;
      const blur = ctx.conditions.wide;
      gsap.fromTo(words,
        { opacity: 0.15, filter: blur ? 'blur(6px)' : 'none' },
        { opacity: 1, filter: blur ? 'blur(0px)' : 'none', ease: 'none', stagger: 0.1,
          scrollTrigger: { trigger: statement, start: 'top 85%', end: 'bottom 45%', scrub: true } });
    }
  );
})();


/* ===== FEATURED SERVICES CAROUSEL =====
   One service at a time, with neighbours faded either side. It loops round.
   Controls: arrow buttons (either side of the photo), Left/Right keys (when the
   carousel has focus), swipe/drag, or click a side item. It also auto-advances. Moves are CSS transitions driven by --pos. */
(function initFeaturedCarousel() {
  const root = document.querySelector('[data-fs]');
  if (!root) return;

  const track   = root.querySelector('.fs-track');
  const items   = [...root.querySelectorAll('.fs-item')];
  const current = root.querySelector('[data-fs-current]');
  const total   = root.querySelector('[data-fs-total]');
  const status  = root.querySelector('[data-fs-status]');
  const n = items.length;
  const pad = (i) => String(i).padStart(2, '0');
  let active = 0;

  function render(announce) {
    items.forEach((item, i) => {
      let pos = i - active;
      if (pos >  n / 2) pos -= n;   // shortest way round, so it loops
      if (pos < -n / 2) pos += n;
      const isActive = pos === 0;
      item.style.setProperty('--pos', pos);
      item.dataset.pos = isActive ? 'active' : Math.abs(pos) === 1 ? 'side' : 'far';
      item.setAttribute('aria-hidden', isActive ? 'false' : 'true');
      item.querySelectorAll('a, button').forEach((el) => { el.tabIndex = isActive ? 0 : -1; });
    });
    current.textContent = pad(active + 1);
    if (announce) status.textContent = `${items[active].dataset.name}, ${active + 1} of ${n}`;
  }
  let lastTouch = 0;   // when the visitor last tapped/swiped/clicked through (pauses auto-advance)
  const go = (i) => { active = (i + n) % n; render(true); lastTouch = Date.now(); };

  total.textContent = pad(n);
  root.querySelector('[data-fs-prev]').addEventListener('click', () => go(active - 1));
  root.querySelector('[data-fs-next]').addEventListener('click', () => go(active + 1));

  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft')  { e.preventDefault(); go(active - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(active + 1); }
  });

  // Click a faded side item to bring it to the centre
  items.forEach((item, i) => item.addEventListener('click', (e) => {
    if (i !== active) { e.preventDefault(); e.stopPropagation(); go(i); }   // don't open the booking pop-up
  }));

  // Swipe / drag (horizontal only; vertical page scrolling is left alone)
  let sx = null, sy = null, swiped = false;
  track.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; swiped = false; }, { passive: true });
  track.addEventListener('pointerup', (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    sx = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { swiped = true; go(active + (dx < 0 ? 1 : -1)); }
  }, { passive: true });
  track.addEventListener('pointercancel', () => { sx = null; }, { passive: true });
  // A swipe that ends on a link shouldn't also open it
  track.addEventListener('click', (e) => {
    if (swiped) { e.preventDefault(); e.stopPropagation(); swiped = false; }
  }, true);

  render(false);

  // Auto-advance: moves to the next service every few seconds while the carousel is
  // on screen. It holds off while someone is actively tapping through (any arrow,
  // swipe, key or side-photo click), during the grow-in, while focus is inside it,
  // and when the tab is hidden. Off entirely with reduced motion.
  const AUTO_MS = 4500, HOLD_MS = 9000;
  if (!REDUCED_MOTION && 'IntersectionObserver' in window) {
    let inView = false;
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; }, { threshold: 0.4 }).observe(root);
    setInterval(() => {
      if (!inView || document.hidden) return;
      if (Date.now() - lastTouch < HOLD_MS) return;
      if (root.matches(':focus-within')) return;
      if (parseFloat(getComputedStyle(root).getPropertyValue('--open') || '1') < 0.99) return;   // still growing in
      active = (active + 1) % n;
      render(false);   // no screen-reader announcement for automatic moves
    }, AUTO_MS);
  }

  // Desktop: the outlined SERVICES word drifts sideways as you scroll past
  if (HAS_GSAP) {
    gsap.matchMedia().add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo('.fs-bigword', { xPercent: -8 }, {
        xPercent: 8, ease: 'none',
        scrollTrigger: { trigger: '#featured', start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });
  }

  // Grow-in: the centre photo opens from a small window to full size, then the side
  // photos slide in (CSS vars --open / --side, see styles.css "Carousel grow-in").
  // Desktop follows the scroll (and reverses); phones/tablets play it once on arrival.
  if (HAS_GSAP) {
    const startIntro = () => { root.classList.add('is-intro'); };
    const endIntro = () => { root.classList.remove('is-intro'); };
    const mm = gsap.matchMedia();

    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      startIntro();
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: root, start: 'top 70%', end: 'top 5%', scrub: 0.6,
          onUpdate: (self) => (self.progress > 0.999 ? endIntro() : startIntro())
        }
      });
      tl.fromTo(root, { '--open': 0 }, { '--open': 1, ease: 'power2.out', duration: 0.7 }, 0)
        .fromTo(root, { '--side': 0 }, { '--side': 1, ease: 'power2.out', duration: 0.45 }, 0.55);
      return () => endIntro();
    });

    mm.add('(max-width: 1023.98px) and (prefers-reduced-motion: no-preference)', () => {
      startIntro();
      gsap.set(root, { '--open': 0, '--side': 0 });
      const tl = gsap.timeline({
        paused: true,
        onComplete: endIntro
      });
      tl.to(root, { '--open': 1, duration: 1.1, ease: 'expo.out' }, 0)
        .to(root, { '--side': 1, duration: 0.8, ease: 'power3.out' }, 0.45);
      const st = ScrollTrigger.create({ trigger: root, start: 'top 75%', once: true, onEnter: () => tl.play() });
      return () => { st.kill(); tl.kill(); gsap.set(root, { '--open': 1, '--side': 1 }); endIntro(); };
    });
  }
})();


/* ===== STUDIO ETHOS =====
   1. The lounge photo opens like a blind (a strip across the middle widens to full height)
      while the photo inside settles from a slight zoom.
   2. Desktop: the portrait card rises in tilted and straightens over the photo's corner,
      then the two photos drift at slightly different speeds for depth.
   3. The heading lines rise from behind a hidden edge.
   4. The four value cards are "dealt" in one after another.
   Desktop photo moves follow the scroll; everything else plays once. Nothing runs for
   reduced motion, and nothing is hidden unless GSAP is running. */
(function initEthos() {
  const section = document.getElementById('about');
  if (!section || !HAS_GSAP) return;

  const blind = (el) => {
    const r = getComputedStyle(el).borderTopLeftRadius || '0px';
    return { closed: `inset(46% 0% 46% 0% round ${r})`, open: `inset(0% 0% 0% 0% round ${r})` };
  };
  const mm = gsap.matchMedia();

  // Heading lines + value cards (all sizes, play once)
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.from(section.querySelectorAll('.ethos-line > span'), {
      yPercent: 110, duration: 1, ease: 'power4.out', stagger: 0.14,
      scrollTrigger: { trigger: section.querySelector('h2'), start: 'top 85%', once: true }
    });

    const cards = gsap.utils.toArray(section.querySelectorAll('.ethos-card'));
    gsap.set(cards, { opacity: 0, y: 48, rotate: (i) => (i % 2 ? 3 : -3), transformOrigin: '50% 100%' });
    ScrollTrigger.batch(cards, {
      start: 'top 90%', once: true,
      onEnter: (batch) => gsap.to(batch, {
        opacity: 1, y: 0, rotate: 0, duration: 0.9, ease: 'power3.out', stagger: 0.12,
        clearProps: 'transform'
      })
    });
  });

  // Desktop: big photo blind + portrait card follow the scroll
  mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
    const photo = section.querySelector('.ethos-photo:not(.lg\\:hidden)');
    const portrait = section.querySelector('.ethos-portrait');
    if (!photo) return;
    const b = blind(photo);
    const tl = gsap.timeline({
      scrollTrigger: { trigger: photo, start: 'top 85%', end: 'center 50%', scrub: 0.6 }
    });
    tl.fromTo(photo, { clipPath: b.closed }, { clipPath: b.open, ease: 'power2.inOut', duration: 1 }, 0)
      .fromTo(photo.querySelector('img'), { scale: 1.25 }, { scale: 1, ease: 'power2.out', duration: 1 }, 0);
    if (portrait) {
      tl.fromTo(portrait, { y: 140, rotate: 7, opacity: 0 }, { y: 0, rotate: 0, opacity: 1, ease: 'power3.out', duration: 0.6 }, 0.55);
      // the quote fades up into the space beside it once it has landed
      const quote = section.querySelector('.ethos-quote');
      if (quote) tl.fromTo(quote, { y: 24, opacity: 0 }, { y: 0, opacity: 1, ease: 'power2.out', duration: 0.35 }, 0.8);
      // after it lands, drift for depth while the section scrolls past
      gsap.fromTo(portrait, { yPercent: 0 }, {
        yPercent: -10, ease: 'none',
        scrollTrigger: { trigger: section, start: 'center 50%', end: 'bottom top', scrub: true }
      });
    }
  });

  // Phones/tablets: the photo blind plays once as it arrives
  mm.add('(max-width: 1023.98px) and (prefers-reduced-motion: no-preference)', () => {
    const photo = section.querySelector('.ethos-photo.lg\\:hidden');
    if (!photo) return;
    const b = blind(photo);
    gsap.set(photo, { clipPath: b.closed });
    gsap.set(photo.querySelector('img'), { scale: 1.25 });
    const tl = gsap.timeline({ paused: true });
    tl.to(photo, { clipPath: b.open, duration: 1.1, ease: 'expo.out' }, 0)
      .to(photo.querySelector('img'), { scale: 1, duration: 1.4, ease: 'power3.out' }, 0);
    const st = ScrollTrigger.create({ trigger: photo, start: 'top 80%', once: true, onEnter: () => tl.play() });
    return () => { st.kill(); tl.kill(); };
  });
})();


/* ===== STUDIO ETHOS: PINNED TEXT COLUMN (laptops) =====
   Works out how far from the top the column should stick: 112px (just under the
   nav) if it fits, otherwise high enough that its bottom stays 24px above the
   bottom of the screen. Re-measured whenever the window or the column resizes. */
(function initEthosPin() {
  const col = document.querySelector('.ethos-pin');
  if (!col) return;
  const NAV_CLEAR = 112, BOTTOM_GAP = 24;
  const update = () => {
    const top = Math.min(NAV_CLEAR, window.innerHeight - col.offsetHeight - BOTTOM_GAP);
    col.style.setProperty('--ethos-top', `${Math.round(top)}px`);
  };
  update();
  window.addEventListener('resize', update, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(update).observe(col);
})();


/* ===== BOOKING POP-UP =====
   Any [data-book] link opens the pop-up instead of going straight to WhatsApp.
   A link can preselect a service with data-service="...". If Alpine hasn't loaded,
   the links keep working as plain WhatsApp links. */
document.addEventListener('click', (e) => {
  const trigger = e.target.closest('[data-book]');
  if (!trigger || !window.Alpine) return;
  e.preventDefault();
  window.dispatchEvent(new CustomEvent('open-booking', {
    detail: { service: trigger.dataset.service || '' }
  }));
});

// "08:00"-style string <-> minutes since midnight
const toMinutes = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const toTime    = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

// Time options for one day, from OPENING_HOURS (with notice for "Today")
function buildSlots(hours, now) {
  if (!hours) return [];
  const last = toMinutes(hours[1]) - LAST_SLOT_BEFORE_CLOSE;
  let start = toMinutes(hours[0]);
  if (now) {
    const soonest = now.getHours() * 60 + now.getMinutes() + SAME_DAY_NOTICE;
    start = Math.max(start, Math.ceil(soonest / SLOT_MINUTES) * SLOT_MINUTES);
  }
  const slots = [];
  for (let m = start; m <= last; m += SLOT_MINUTES) slots.push(toTime(m));
  return slots;
}

// Today, Tomorrow, then the next 5 days. Closed days (or today after hours) are disabled.
function buildBookingDays() {
  const now = new Date();
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const slots = buildSlots(OPENING_HOURS[d.getDay()], i === 0 ? now : null);
    const closed = slots.length === 0;
    days.push({
      key: d.toDateString(),
      top: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-ZA', { weekday: 'short' }),
      bottom: closed ? 'Closed' : d.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' }),
      long: d.toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long' }),
      slots,
      disabled: closed
    });
  }
  return days;
}

document.addEventListener('alpine:init', () => {
  Alpine.data('bookingModal', () => ({
    isOpen: false,
    showErrors: false,
    service: '',
    day: null,       // index into days
    time: '',
    name: '',
    note: '',
    days: buildBookingDays(),
    clock: '',
    lastFocus: null,

    get displayNumber() {
      return '+' + WHATSAPP_NUMBER.replace(/^(\d{2})(\d{2})(\d{3})(\d{4})$/, '$1 $2 $3 $4');
    },
    get slots() { return this.day === null ? [] : this.days[this.day].slots; },
    get dayText() {
      if (this.day === null) return '';
      const d = this.days[this.day];
      return this.day <= 1 ? `${d.top} (${d.long})` : d.long;
    },
    get missing() {
      const m = [];
      if (!this.service) m.push('service');
      if (this.day === null) m.push('day');
      if (!this.time) m.push('time');
      if (!this.name.trim()) m.push('name');
      return m;
    },
    get ready() { return this.missing.length === 0; },

    // The message, used for both the live preview and WhatsApp. Gaps show as "…".
    get message() {
      const lines = [
        "Hi DRS Hair Studio, I'd like to book an appointment.",
        '',
        `Service: ${this.service || '…'}`,
        `Day: ${this.dayText || '…'}`,
        `Time: ${this.time || '…'}`,
        `Name: ${this.name.trim() || '…'}`
      ];
      if (this.note.trim()) lines.push('', `Note: ${this.note.trim()}`);
      lines.push('', 'Please let me know if this works. Thank you!');
      return lines.join('\n');
    },
    // Free-form chat: same WhatsApp number, just a greeting so the client can type their own message
    get chatUrl() { return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Hi DRS Hair Studio, ')}`; },
    get waUrl() { return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(this.message)}`; },

    open(detail = {}) {
      this.lastFocus = document.activeElement;
      // Refresh the dates in case the page has been open since yesterday
      const prevKey = this.day !== null ? this.days[this.day].key : null;
      this.days = buildBookingDays();
      const idx = this.days.findIndex((d) => d.key === prevKey && !d.disabled);
      this.day = idx === -1 ? null : idx;
      if (this.day === null || (this.time !== 'Any time' && !this.slots.includes(this.time))) this.time = '';
      if (detail.service) this.service = detail.service;
      this.showErrors = false;
      this.clock = new Date().toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' });

      this.isOpen = true;
      document.documentElement.style.overflow = 'hidden';
      if (window.drsLenis) window.drsLenis.stop();
      this.$nextTick(() => this.focusFirst());
    },

    close() {
      if (!this.isOpen) return;
      this.isOpen = false;
      document.documentElement.style.overflow = '';
      if (window.drsLenis) window.drsLenis.start();
      if (this.lastFocus && document.contains(this.lastFocus)) this.lastFocus.focus({ preventScroll: true });
    },

    selectDay(i) {
      if (this.days[i].disabled) return;
      this.day = i;
      if (this.time !== 'Any time' && !this.slots.includes(this.time)) this.time = '';
    },

    send(e) {
      if (!this.ready) { e.preventDefault(); this.showErrors = true; return; }
      // Let the link open WhatsApp in a new tab, then tidy up
      setTimeout(() => this.close(), 300);
    },

    // Focus the first thing that still needs filling in
    focusFirst() {
      const panel = this.$refs.panel;
      const target = !this.service ? panel.querySelector('#bk-service')
        : this.day === null ? panel.querySelector('.bk-day:not(:disabled)')
        : !this.time ? panel.querySelector('#bk-time')
        : panel.querySelector('#bk-name');
      (target || panel.querySelector('button')).focus({ preventScroll: true });
    },

    // Keep Tab / Shift+Tab inside the pop-up
    trapFocus(e) {
      const focusables = [...this.$refs.panel.querySelectorAll(
        'a[href], button:not([disabled]), select:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )].filter((el) => el.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }));
});


/* ===== REVIEWS SWITCH =====
   The section ships with the "hidden" attribute; it only appears when SHOW_REVIEWS is true. */
(function initReviews() {
  const section = document.getElementById('reviews');
  if (!section) return;
  if (!SHOW_REVIEWS) { section.remove(); return; }   // keep placeholders out of the page entirely
  section.hidden = false;
  if (HAS_GSAP) ScrollTrigger.refresh();
})();
