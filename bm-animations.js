/**
 * bm-animations.js
 * Immersive Frame Experience — Forged.build-inspired
 * GSAP ScrollTrigger · Camera Movement · Depth Layers
 */

(function () {
  'use strict';

  const TOTAL_FRAMES = 9;

  /* ─────────────────────────────────────────
     1. LERP CURSOR
  ───────────────────────────────────────── */
  const dot  = document.getElementById('cursor-dot');
  const ring = document.getElementById('cursor-ring');

  if (dot && ring && window.matchMedia('(pointer:fine)').matches) {
    let mx = 0, my = 0, dx = 0, dy = 0, rx = 0, ry = 0;

    document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; });
    document.addEventListener('mousedown', () => document.body.classList.add('c-down'));
    document.addEventListener('mouseup',   () => document.body.classList.remove('c-down'));

    const hoverSel = 'a, button, .magnetic, .tilt-card, input, textarea, .fp-dot';
    document.addEventListener('mouseover', e => {
      if (e.target.closest(hoverSel)) document.body.classList.add('c-hover');
    });
    document.addEventListener('mouseout', e => {
      if (e.target.closest(hoverSel)) document.body.classList.remove('c-hover');
    });

    function lerp(a, b, t) { return a + (b - a) * t; }
    function tickCursor() {
      dx = lerp(dx, mx, 0.9); dy = lerp(dy, my, 0.9);
      dot.style.transform = `translate(${dx - 3}px, ${dy - 3}px)`;
      rx = lerp(rx, mx, 0.08); ry = lerp(ry, my, 0.08);
      ring.style.transform = `translate(${rx - 19}px, ${ry - 19}px)`;
      requestAnimationFrame(tickCursor);
    }
    tickCursor();
  }

  /* ─────────────────────────────────────────
     2. MAGNETIC BUTTONS
  ───────────────────────────────────────── */
  function initMagnetic() {
    document.querySelectorAll('.magnetic').forEach(el => {
      const strength = parseFloat(el.dataset.strength || 28);
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - r.left - r.width  / 2) * (strength / 100);
        const dy = (e.clientY - r.top  - r.height / 2) * (strength / 100);
        el.style.transform = `translate(${dx}px,${dy}px)`;
        el.style.transition = 'transform 0.08s ease';
      });
      el.addEventListener('mouseleave', () => {
        el.style.transform = '';
        el.style.transition = 'transform 0.6s cubic-bezier(0.34,1.56,0.64,1)';
      });
    });
  }

  /* ─────────────────────────────────────────
     3. 3D TILT CARDS
  ───────────────────────────────────────── */
  function initTilt() {
    document.querySelectorAll('.tilt-card').forEach(card => {
      card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width  - 0.5;
        const y = (e.clientY - r.top)  / r.height - 0.5;
        card.style.transform = `perspective(1000px) rotateX(${y * -7}deg) rotateY(${x * 7}deg) scale(1.02)`;
        card.style.transition = 'transform 0.08s ease';
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
        card.style.transition = 'transform 0.7s cubic-bezier(0.34,1.56,0.64,1)';
      });
    });
  }

  /* ─────────────────────────────────────────
     4. FRAME PROGRESS DOTS
  ───────────────────────────────────────── */
  function buildProgressDots() {
    const container = document.getElementById('fpDots');
    if (!container) return;
    for (let i = 0; i < TOTAL_FRAMES; i++) {
      const dot = document.createElement('div');
      dot.className = 'fp-dot' + (i === 0 ? ' active' : '');
      dot.dataset.frame = i;
      dot.title = `Frame ${i + 1}`;
      dot.addEventListener('click', () => scrollToFrame(i));
      container.appendChild(dot);
    }
  }

  function setActiveFrame(idx) {
    document.querySelectorAll('.fp-dot').forEach((d, i) => {
      d.classList.toggle('active', i === idx);
    });
  }

  window.scrollToFrame = function(idx) {
    const frame = document.getElementById('frame-' + idx);
    if (frame) frame.scrollIntoView({ behavior: 'smooth' });
  };

  /* ─────────────────────────────────────────
     5. GSAP SCROLL ANIMATIONS
  ───────────────────────────────────────── */
  function initGSAP() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;

    gsap.registerPlugin(ScrollTrigger);

    /* ── Frame 0 — Hero parallax zoom ── */
    const heroImg = document.getElementById('heroImg');
    if (heroImg) {
      gsap.to(heroImg, {
        scale: 1.15,
        ease: 'none',
        scrollTrigger: {
          trigger: '#frame-0',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        }
      });
    }

    /* Hero content pull-up on scroll */
    const heroContent = document.getElementById('heroContent');
    if (heroContent) {
      gsap.to(heroContent, {
        y: -80,
        opacity: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: '#frame-0',
          start: '40% top',
          end: 'bottom top',
          scrub: true,
        }
      });
    }

    /* ── EACH FRAME — camera-enter animation ── */
    document.querySelectorAll('.frame').forEach((frame, i) => {
      /* Background layer slow parallax */
      const bg = frame.querySelector('.frame-bg .frame-img');
      if (bg) {
        gsap.fromTo(bg,
          { scale: 1.1, y: '-6%' },
          {
            scale: 1.0,
            y: '6%',
            ease: 'none',
            scrollTrigger: {
              trigger: frame,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            }
          }
        );
      }

      /* Frame content fade-in on enter */
      const content = frame.querySelector('.frame-content');
      if (content && i > 0) {
        gsap.fromTo(content,
          { opacity: 0, y: 50 },
          {
            opacity: 1, y: 0,
            duration: 1.2,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: frame,
              start: 'top 70%',
              toggleActions: 'play none none reverse',
            }
          }
        );
      }

      /* Frame veil depth fade */
      const veil = frame.querySelector('.frame-veil');
      if (veil && i > 0) {
        gsap.fromTo(veil,
          { opacity: 0 },
          {
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: frame,
              start: 'top 80%',
              end: 'top 30%',
              scrub: true,
            }
          }
        );
      }

      /* Track active frame for progress dots */
      ScrollTrigger.create({
        trigger: frame,
        start: 'top 50%',
        end: 'bottom 50%',
        onEnter: () => setActiveFrame(i),
        onEnterBack: () => setActiveFrame(i),
      });
    });

    /* ── Frame 1 — split card reveal ── */
    const splitCard = document.querySelector('.split-img-card');
    if (splitCard) {
      ScrollTrigger.create({
        trigger: '#frame-1',
        start: 'top 60%',
        onEnter: () => splitCard.classList.add('revealed'),
        onLeaveBack: () => splitCard.classList.remove('revealed'),
      });
    }

    /* ── Frame 2 — offer heading cinematic scale ── */
    const offerH = document.querySelector('.offer-heading');
    if (offerH) {
      gsap.fromTo(offerH,
        { scale: .82, opacity: 0, y: 40 },
        {
          scale: 1, opacity: 1, y: 0,
          duration: 1.4, ease: 'power4.out',
          scrollTrigger: {
            trigger: '#frame-2',
            start: 'top 65%',
            toggleActions: 'play none none reverse',
          }
        }
      );
    }

    /* ── Frame 3 — product rows stagger ── */
    const rows = document.querySelectorAll('.product-row');
    if (rows.length) {
      ScrollTrigger.create({
        trigger: '#frame-3',
        start: 'top 60%',
        onEnter: () => {
          rows.forEach((row, idx) => {
            setTimeout(() => row.classList.add('row-in'), idx * 60);
          });
        }
      });
    }

    /* ── Frame 4 — product image reveal ── */
    const psCard = document.querySelector('.ps-img-card');
    if (psCard) {
      ScrollTrigger.create({
        trigger: '#frame-4',
        start: 'top 60%',
        onEnter: () => psCard.classList.add('revealed'),
        onLeaveBack: () => psCard.classList.remove('revealed'),
      });
    }

    /* ── Frame 5 — why cards ── */
    const whyCards = document.querySelectorAll('.why-card');
    if (whyCards.length) {
      ScrollTrigger.create({
        trigger: '#frame-5',
        start: 'top 60%',
        onEnter: () => {
          whyCards.forEach((c, i) => setTimeout(() => c.classList.add('card-in'), i * 150));
        }
      });
    }

    /* ── Stats counter ── */
    document.querySelectorAll('.stat-num[data-target]').forEach(el => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top 80%',
        once: true,
        onEnter: () => {
          const target = parseInt(el.dataset.target);
          let cur = 0;
          const step = target / 60;
          const t = setInterval(() => {
            cur += step;
            if (cur >= target) { cur = target; clearInterval(t); }
            el.textContent = Math.floor(cur).toLocaleString('en-IN');
          }, 20);
        }
      });
    });

    /* ── Nav header scrolled state ── */
    const nav = document.getElementById('site-nav');
    if (nav) {
      ScrollTrigger.create({
        start: 'top -80',
        onUpdate: self => nav.classList.toggle('scrolled', self.scroll() > 80),
      });
    }

    /* ── Horizontal scroll testimonials touch ── */
    const testiTrack = document.getElementById('testiTrack');
    if (testiTrack) {
      let startX = 0;
      testiTrack.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
      testiTrack.addEventListener('touchend', e => {
        const diff = startX - e.changedTouches[0].clientX;
        if (Math.abs(diff) > 40) testiScroll(diff > 0 ? 1 : -1);
      }, { passive: true });
    }
  }

  /* ─────────────────────────────────────────
     6. HERO MOUSE PARALLAX
  ───────────────────────────────────────── */
  function initHeroParallax() {
    const hero = document.getElementById('frame-0');
    if (!hero) return;
    const img = document.getElementById('heroImg');
    const content = document.getElementById('heroContent');
    let tx = 0, ty = 0, bx = 0, by = 0, cx = 0, cy = 0;

    hero.addEventListener('mousemove', e => {
      const r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left - r.width  / 2) / (r.width  / 2);
      ty = (e.clientY - r.top  - r.height / 2) / (r.height / 2);
    });
    hero.addEventListener('mouseleave', () => { tx = 0; ty = 0; });

    function tick() {
      bx += (tx - bx) * 0.04; by += (ty - by) * 0.04;
      cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
      if (img) img.style.transform = `scale(1.04) translate(${bx * 20}px,${by * 20}px)`;
      if (content) content.style.transform = `translate(${cx * -6}px,${cy * -6}px)`;
      requestAnimationFrame(tick);
    }
    tick();
  }

  /* ─────────────────────────────────────────
     7. HOVER IMAGE PREVIEW
  ───────────────────────────────────────── */
  function initHoverPreview() {
    const preview = document.getElementById('hoverPreview');
    const previewImg = document.getElementById('hoverPreviewImg');
    if (!preview || !previewImg) return;

    let px = 0, py = 0, vpx = 0, vpy = 0;
    document.addEventListener('mousemove', e => { px = e.clientX; py = e.clientY; });

    function lerp(a, b, t) { return a + (b - a) * t; }
    function tickP() {
      vpx = lerp(vpx, px, 0.08); vpy = lerp(vpy, py, 0.08);
      preview.style.left = (vpx + 28) + 'px';
      preview.style.top  = (vpy - 140) + 'px';
      requestAnimationFrame(tickP);
    }
    tickP();

    document.querySelectorAll('.product-row[data-img]').forEach(row => {
      row.addEventListener('mouseenter', () => {
        previewImg.src = row.dataset.img;
        preview.classList.add('visible');
      });
      row.addEventListener('mouseleave', () => preview.classList.remove('visible'));
    });
  }

  /* ─────────────────────────────────────────
     8. PAGE TRANSITIONS
  ───────────────────────────────────────── */
  function initPageTransitions() {
    // Fix black screen on back button (bfcache)
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) {
        document.body.style.transition = 'none';
        document.body.style.opacity = '1';
      }
    });
    document.querySelectorAll('a[href]').forEach(link => {
      const href = link.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto') || href.startsWith('tel')) return;
      if (link.target === '_blank') return;
      link.addEventListener('click', e => {
        e.preventDefault();
        document.body.style.transition = 'opacity .45s ease';
        document.body.style.opacity = '0';
        setTimeout(() => { window.location.href = href; }, 480);
      });
    });

    document.body.style.opacity = '0';
    requestAnimationFrame(() => {
      document.body.style.transition = 'opacity .6s ease';
      document.body.style.opacity = '1';
    });
  }

  /* ─────────────────────────────────────────
     9. LOADER
  ───────────────────────────────────────── */
  function initLoader() {
    const loader = document.getElementById('loader');
    const fill   = document.getElementById('loaderFill');
    const count  = document.getElementById('loaderCount');
    if (!loader) { onLoaderDone(); return; }

    let pct = 0;
    const iv = setInterval(() => {
      pct += Math.random() * 14 + 4;
      if (pct >= 100) { pct = 100; clearInterval(iv); }
      if (fill) fill.style.width = pct + '%';
      if (count) count.textContent = Math.floor(pct);
      if (pct >= 100) {
        setTimeout(() => {
          loader.classList.add('hidden');
          onLoaderDone();
        }, 300);
      }
    }, 50);
  }

  function onLoaderDone() {
    /* Trigger hero title word reveal */
    const title = document.querySelector('.hero-title');
    if (title) title.classList.add('revealed');

    initGSAP();
    initHeroParallax();
    initHoverPreview();
    initMagnetic();
    initTilt();
    initPageTransitions();
  }

  /* ─────────────────────────────────────────
     10. TESTIMONIAL NAV
  ───────────────────────────────────────── */
  window.testiScroll = function(dir) {
    const track = document.getElementById('testiTrack');
    if (!track) return;
    const cardW = (track.querySelector('.testi-card')?.offsetWidth || 360) + 24;
    track.scrollBy({ left: dir * cardW, behavior: 'smooth' });
  };

  /* ─────────────────────────────────────────
     BOOT
  ───────────────────────────────────────── */
  buildProgressDots();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLoader);
  } else {
    initLoader();
  }

})();
