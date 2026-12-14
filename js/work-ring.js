export function initWorkRing(gsap, ScrollTrigger) {
  const ring = document.getElementById('ring');
  const spin = document.getElementById('ring-spin');
  const countEl = document.getElementById('ring-count');
  const cards = Array.from(document.querySelectorAll('#ring-spin .card'));

  if (!ring || !spin || !cards.length) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const total = cards.length;
  const stepAngle = 360 / total;
  const totalRot = -(total - 1) * stepAngle;

  const updateCards = (progress) => {
    const rotY = progress * totalRot;
    const ch = spin.offsetHeight || 400;
    const rise = ch * 0.34;
    const lift = -progress * (total - 1) * rise;

    spin.style.setProperty('--rot-y', rotY.toFixed(2));
    spin.style.setProperty('--lift', lift.toFixed(2));

    const activeFloat = progress * (total - 1);
    const activeIdx = Math.min(total - 1, Math.max(0, Math.round(activeFloat)));

    cards.forEach((card, i) => {
      const dist = Math.abs(i - activeFloat);
      const opacity = Math.max(0.22, 1 - dist * 0.55);
      const brightness = Math.max(0.48, 1 - dist * 0.35);
      card.style.opacity = opacity.toFixed(3);
      card.style.filter = `brightness(${brightness.toFixed(3)})`;
      card.style.pointerEvents = i === activeIdx ? 'auto' : 'none';
    });

    if (countEl) {
      const cur = String(activeIdx + 1).padStart(2, '0');
      const max = String(total).padStart(2, '0');
      countEl.textContent = `${cur} / ${max}`;
    }
  };

  updateCards(0);

  if (gsap && ScrollTrigger) {
    ScrollTrigger.create({
      trigger: ring,
      start: 'top top',
      end: () => `+=${window.innerHeight * 0.75 * (total - 1)}`,
      pin: true,
      scrub: 0.65,
      anticipatePin: 1,
      onUpdate: (self) => updateCards(self.progress)
    });
  }

  // Front-card cursor tilt
  cards.forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
      const y = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
      card.style.setProperty('--rx', (-y * 6).toFixed(2));
      card.style.setProperty('--ry', (x * 8).toFixed(2));
    });

    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--rx', '0');
      card.style.setProperty('--ry', '0');
    });
  });
}
