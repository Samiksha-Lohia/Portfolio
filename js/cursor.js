export function initCursor() {
  const isFine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cursor = document.getElementById('cursor');
  const label = document.getElementById('cursor-label');

  if (!isFine || reduced || !cursor || !label) return;

  document.body.classList.add('has-cursor');

  let tx = -100;
  let ty = -100;
  let cx = -100;
  let cy = -100;
  let shown = false;

  const loop = () => {
    cx += (tx - cx) * 0.22;
    cy += (ty - cy) * 0.22;
    cursor.style.left = `${cx}px`;
    cursor.style.top = `${cy}px`;
    window.requestAnimationFrame(loop);
  };
  window.requestAnimationFrame(loop);

  document.addEventListener('pointermove', (e) => {
    tx = e.clientX;
    ty = e.clientY;
    if (!shown) {
      shown = true;
      cursor.classList.add('is-visible');
    }
  });

  document.addEventListener('pointerleave', () => {
    shown = false;
    cursor.classList.remove('is-visible');
  });

  const resetStates = () => {
    cursor.classList.remove('is-link', 'is-text', 'is-pill');
    label.textContent = '';
  };

  document.addEventListener('pointerover', (e) => {
    const pillTarget = e.target.closest('[data-cursor]');
    if (pillTarget) {
      resetStates();
      cursor.classList.add('is-pill');
      label.textContent = pillTarget.getAttribute('data-cursor') || '';
      return;
    }

    if (e.target.closest('a, button')) {
      resetStates();
      cursor.classList.add('is-link');
      return;
    }

    if (e.target.closest('h1, h2, .about__lede')) {
      resetStates();
      cursor.classList.add('is-text');
      return;
    }

    resetStates();
  });
}
