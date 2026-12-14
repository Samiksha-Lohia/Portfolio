import { initCursor } from './cursor.js';
import { initHeroGL } from './hero-gl.js';
import { initWorkRing } from './work-ring.js';
import { initToolboxPhysics } from './toolbox-physics.js';

const GREETINGS = ['Hello', 'नमस्ते', 'Bonjour', 'Ciao', 'Olá', 'こんにちは', 'Hallå', 'Guten Tag'];
const HERO_ROLES = ['Full-Stack Development', 'Backend & System Design', 'AI & LLM Applications'];
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789//';

function fitHero() {
  const el = document.getElementById('hero-name');
  if (!el) return;
  el.style.setProperty('--fit', '100px');
  const gut = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gut')) || 32;
  const avail = Math.max(240, window.innerWidth - gut * 2);
  const ratio = avail / Math.max(el.scrollWidth, 1);
  const next = Math.min(220, Math.max(46, Math.floor(100 * ratio)));
  el.style.setProperty('--fit', `${next}px`);
}

function splitWords(el) {
  const text = el.textContent.trim();
  if (!text) return [];
  el.setAttribute('aria-label', text);
  el.textContent = '';

  const inners = [];
  const words = text.split(/\s+/);
  words.forEach((word, i) => {
    const wrap = document.createElement('span');
    wrap.className = 'w-wrap';
    wrap.setAttribute('aria-hidden', 'true');

    const inner = document.createElement('span');
    inner.className = 'w-inner';
    inner.textContent = word;

    wrap.appendChild(inner);
    el.appendChild(wrap);
    if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    inners.push(inner);
  });
  return inners;
}

function splitReadWords(el) {
  const text = el.textContent.trim();
  if (!text) return [];
  const words = text.split(/\s+/);
  el.textContent = '';
  return words.map((word, i) => {
    const span = document.createElement('span');
    span.setAttribute('data-word', '');
    span.textContent = word;
    el.appendChild(span);
    if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    return span;
  });
}

function decodeText(el) {
  const target = el.getAttribute('data-decode') || el.textContent;
  let frame = 0;
  const total = 18;
  const timer = window.setInterval(() => {
    frame += 1;
    const progress = frame / total;
    el.textContent = target
      .split('')
      .map((ch, idx) => {
        if (ch === ' ') return ' ';
        if (idx / target.length < progress) return ch;
        return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      })
      .join('');
    if (frame >= total) {
      el.textContent = target;
      window.clearInterval(timer);
    }
  }, 28);
}

function initTypewriter() {
  const el = document.getElementById('hero-type');
  if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let roleIdx = 0;
  let charIdx = HERO_ROLES[0].length;
  let deleting = true;

  const step = () => {
    const word = HERO_ROLES[roleIdx];
    if (deleting) {
      charIdx -= 1;
      el.textContent = word.slice(0, charIdx);
      if (charIdx <= 0) {
        deleting = false;
        roleIdx = (roleIdx + 1) % HERO_ROLES.length;
        window.setTimeout(step, 320);
        return;
      }
      window.setTimeout(step, 26);
    } else {
      charIdx += 1;
      el.textContent = word.slice(0, charIdx);
      if (charIdx >= word.length) {
        deleting = true;
        window.setTimeout(step, 1800);
        return;
      }
      window.setTimeout(step, 46);
    }
  };

  window.setTimeout(step, 1900);
}

function initCopyEmail() {
  const btn = document.getElementById('copy-email');
  const status = document.getElementById('copy-status');
  if (!btn) return;

  let timer = null;
  btn.addEventListener('click', async () => {
    const email = btn.getAttribute('data-email');
    if (!email) return;

    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(email);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      const ta = document.createElement('textarea');
      ta.value = email;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      ta.remove();
    }

    btn.textContent = ok ? 'Copied!' : 'Copy email';
    if (status) status.textContent = ok ? 'Copied to clipboard' : 'Copy manually';
    if (timer) window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      btn.textContent = 'Copy email';
      if (status) status.textContent = '';
    }, 2200);
  });
}

function initISTClock() {
  const el = document.getElementById('ist-clock');
  if (!el) return;

  const update = () => {
    const now = new Date();
    const formatted = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).format(now);
    el.textContent = `Vadodara, IN · ${formatted} IST`;
  };

  update();
  window.setInterval(update, 30000);
}

function initIndexNav(onSceneChange) {
  const links = Array.from(document.querySelectorAll('.idx__link'));
  const marker = document.getElementById('idx-marker');
  const scenes = Array.from(document.querySelectorAll('[data-scene]'));

  const moveMarker = (activeLink) => {
    if (!marker || !activeLink) return;
    marker.style.width = `${activeLink.offsetWidth}px`;
    marker.style.transform = `translateX(${activeLink.offsetLeft - 4}px)`;
  };

  const setActive = (idx) => {
    links.forEach((l) => l.classList.remove('is-active'));
    const target = links[idx];
    if (target) {
      target.classList.add('is-active');
      moveMarker(target);
    }
    onSceneChange?.(idx);
  };

  if (links[0]) {
    requestAnimationFrame(() => moveMarker(links[0]));
  }
  window.addEventListener('resize', () => {
    const active = document.querySelector('.idx__link.is-active');
    if (active) moveMarker(active);
  });

  if ('IntersectionObserver' in window && scenes.length) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute('data-scene') || 0);
            setActive(idx);
          }
        });
      },
      { rootMargin: '-40% 0px -50% 0px', threshold: 0 }
    );
    scenes.forEach((s) => io.observe(s));
  }

  return setActive;
}

function runPreloader(onDone) {
  const pre = document.getElementById('preloader');
  const word = document.getElementById('pre-word');
  const curve = document.getElementById('pre-curve');

  if (!pre || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    pre?.classList.add('is-done');
    onDone?.();
    return;
  }

  const updateCurve = (bend = 220) => {
    if (!curve) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    curve.setAttribute('d', `M0 0 L${w} 0 L${w} ${h} Q${w / 2} ${h + bend} 0 ${h} L0 0 Z`);
  };
  updateCurve(220);

  let i = 0;
  const interval = window.setInterval(() => {
    i += 1;
    if (word && i < GREETINGS.length) {
      word.textContent = GREETINGS[i];
    } else {
      window.clearInterval(interval);
      updateCurve(0);
      pre.classList.add('is-done');
      onDone?.();
    }
  }, 115);

  // Hard fallback so preloader never blocks
  window.setTimeout(() => {
    window.clearInterval(interval);
    if (!pre.classList.contains('is-done')) {
      pre.classList.add('is-done');
      onDone?.();
    }
  }, 1500);
}

async function initChoreography() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nav = document.getElementById('nav');

  if (reduced) {
    initWorkRing(null, null);
    return;
  }

  try {
    const [{ default: gsap }, { default: ScrollTrigger }, { default: Lenis }] = await Promise.all([
      import('https://cdn.jsdelivr.net/npm/gsap@3.12.5/+esm'),
      import('https://cdn.jsdelivr.net/npm/gsap@3.12.5/ScrollTrigger/+esm'),
      import('https://cdn.jsdelivr.net/npm/lenis@1.1.13/+esm')
    ]);

    gsap.registerPlugin(ScrollTrigger);

    // Lenis smooth scroll
    const lenis = new Lenis({
      lerp: 0.075,
      wheelMultiplier: 0.95,
      smoothWheel: true
    });

    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const href = anchor.getAttribute('href');
        if (!href || href === '#') return;
        const target = document.querySelector(href);
        if (target) {
          e.preventDefault();
          lenis.scrollTo(target, { offset: 0 });
        }
      });
    });

    // Split headings & scroll reveals
    const splitHeadings = Array.from(document.querySelectorAll('[data-split]'));
    splitHeadings.forEach((heading) => {
      const inners = splitWords(heading);
      if (!inners.length) return;
      gsap.set(inners, { yPercent: 110, opacity: 0 });
      gsap.to(inners, {
        yPercent: 0,
        opacity: 1,
        duration: 0.7,
        stagger: 0.06,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: heading,
          start: 'top 86%',
          once: true
        }
      });
    });

    // Scroll-scrubbed word-by-word bio reveal
    document.querySelectorAll('[data-read]').forEach((el) => {
      const words = splitReadWords(el);
      if (!words.length) return;
      gsap.set(words, { opacity: 0.22 });
      gsap.to(words, {
        opacity: 1,
        stagger: 0.04,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top 82%',
          end: 'bottom 52%',
          scrub: true
        }
      });
    });

    // Glyph decode labels
    document.querySelectorAll('[data-decode]').forEach((el) => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top 88%',
        once: true,
        onEnter: () => decodeText(el)
      });
    });

    // Animated counters
    document.querySelectorAll('[data-count]').forEach((el) => {
      const target = parseFloat(el.getAttribute('data-count') || '0');
      const decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
      const suffix = el.getAttribute('data-suffix') || '';
      const obj = { val: 0 };

      ScrollTrigger.create({
        trigger: el,
        start: 'top 88%',
        once: true,
        onEnter: () => {
          gsap.to(obj, {
            val: target,
            duration: 1.1,
            ease: 'power2.out',
            onUpdate: () => {
              el.textContent = `${obj.val.toFixed(decimals)}${suffix}`;
            }
          });
        }
      });
    });

    // Experience light panel scale-in + nav color inversion
    const expPanel = document.getElementById('experience');
    if (expPanel) {
      gsap.fromTo(
        expPanel,
        { scale: 0.88, borderRadius: 48 },
        {
          scale: 1,
          borderRadius: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: expPanel,
            start: 'top 90%',
            end: 'top 25%',
            scrub: true
          }
        }
      );

      ScrollTrigger.create({
        trigger: expPanel,
        start: 'top 60px',
        end: 'bottom 60px',
        onEnter: () => nav?.classList.add('on-light'),
        onLeave: () => nav?.classList.remove('on-light'),
        onEnterBack: () => nav?.classList.add('on-light'),
        onLeaveBack: () => nav?.classList.remove('on-light')
      });
    }

    // Experience hairline rule draw
    document.querySelectorAll('.xp__rule').forEach((rule) => {
      gsap.fromTo(
        rule,
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: 0.7,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: rule,
            start: 'top 88%',
            once: true
          }
        }
      );
    });

    // Magnetic buttons
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      document.querySelectorAll('[data-magnetic]').forEach((el) => {
        const xTo = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3.out' });
        const yTo = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3.out' });
        el.addEventListener('pointermove', (e) => {
          const rect = el.getBoundingClientRect();
          const dx = (e.clientX - rect.left - rect.width / 2) * 0.24;
          const dy = (e.clientY - rect.top - rect.height / 2) * 0.24;
          xTo(dx);
          yTo(dy);
        });
        el.addEventListener('pointerleave', () => {
          xTo(0);
          yTo(0);
        });
      });
    }

    // Scroll-velocity skew on headings
    const clampSkew = gsap.utils.clamp(-2.5, 2.5);
    const skewProxy = { skew: 0 };
    ScrollTrigger.create({
      onUpdate: (self) => {
        const skew = clampSkew(self.getVelocity() / -600);
        if (Math.abs(skew) > Math.abs(skewProxy.skew)) {
          skewProxy.skew = skew;
          gsap.to(skewProxy, {
            skew: 0,
            duration: 0.5,
            ease: 'power3.out',
            overwrite: true,
            onUpdate: () => {
              gsap.set(splitHeadings, { skewY: skewProxy.skew });
            }
          });
        }
      }
    });

    // Pinned 3D Work Ring
    initWorkRing(gsap, ScrollTrigger);
  } catch (err) {
    console.warn('GSAP/Lenis fallback active:', err);
    initWorkRing(null, null);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  fitHero();
  window.addEventListener('resize', fitHero);

  initCursor();
  initTypewriter();
  initCopyEmail();
  initISTClock();
  initIndexNav();

  runPreloader(() => {
    initHeroGL();
    initChoreography();
    initToolboxPhysics();
  });
});
