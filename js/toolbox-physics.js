export function initToolboxPhysics() {
  const section = document.getElementById('toolbox');
  const bin = document.getElementById('play-bin');
  const shakeBtn = document.getElementById('shake-btn');
  const pills = Array.from(document.querySelectorAll('#play-static .pill'));

  if (!section || !bin || !pills.length) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;

  let initialized = false;

  const observer = new IntersectionObserver(
    async (entries) => {
      if (!entries.some((e) => e.isIntersecting) || initialized) return;
      initialized = true;
      observer.disconnect();

      try {
        const mod = await import('https://cdn.jsdelivr.net/npm/matter-js@0.19.0/+esm');
        const Matter = mod.default || mod;
        bootPhysics(Matter, { bin, pills, shakeBtn });
      } catch (err) {
        console.warn('Matter.js failed to load; keeping static pill layout.', err);
      }
    },
    { rootMargin: '250px 0px', threshold: 0.01 }
  );

  observer.observe(section);
}

function bootPhysics(Matter, { bin, pills, shakeBtn }) {
  const { Engine, World, Bodies, Body, Runner, Mouse, MouseConstraint } = Matter;

  // Measure pill dimensions before switching bin to absolute live mode
  const sizes = pills.map((el) => ({
    el,
    w: el.offsetWidth || 100,
    h: el.offsetHeight || 40
  }));

  bin.classList.add('is-live');

  const engine = Engine.create({ gravity: { x: 0, y: 1.05 } });
  const runner = Runner.create();

  let w = bin.clientWidth || 720;
  let h = bin.clientHeight || 460;
  const wallT = 80;

  const buildWalls = () => {
    w = bin.clientWidth || 720;
    h = bin.clientHeight || 460;
    return [
      Bodies.rectangle(w / 2, h + wallT / 2, w + 160, wallT, { isStatic: true }),
      Bodies.rectangle(w / 2, -260, w + 160, wallT, { isStatic: true }),
      Bodies.rectangle(-wallT / 2, h / 2 - 80, wallT, h + 400, { isStatic: true }),
      Bodies.rectangle(w + wallT / 2, h / 2 - 80, wallT, h + 400, { isStatic: true })
    ];
  };

  let walls = buildWalls();
  World.add(engine.world, walls);

  const pairs = sizes.map(({ el, w: pw, h: ph }, i) => {
    const cols = Math.max(3, Math.floor(w / 140));
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = Math.min(w - pw / 2 - 14, Math.max(pw / 2 + 14, (w / cols) * (col + 0.5) + (Math.random() - 0.5) * 30));
    const y = -30 - row * 56 - Math.random() * 25;

    const body = Bodies.rectangle(x, y, pw, ph, {
      chamfer: { radius: Math.min(18, ph / 2 - 1) },
      restitution: 0.45,
      friction: 0.08,
      frictionAir: 0.012
    });

    return { el, body, pw, ph };
  });

  World.add(engine.world, pairs.map((p) => p.body));

  const mouse = Mouse.create(bin);
  mouse.pixelRatio = 1;
  // Remove wheel listeners so page scroll still works over the bin
  mouse.element.removeEventListener('mousewheel', mouse.mousewheel);
  mouse.element.removeEventListener('DOMMouseScroll', mouse.mousewheel);

  const mouseConstraint = MouseConstraint.create(engine, {
    mouse,
    constraint: { stiffness: 0.2, render: { visible: false } }
  });
  World.add(engine.world, mouseConstraint);

  // Ensure any dragged pill (e.g. Docker) releases cleanly even if pointer leaves bin
  const releaseDrag = () => {
    mouse.button = -1;
    mouseConstraint.constraint.bodyB = null;
    mouseConstraint.constraint.pointB = { x: 0, y: 0 };
  };
  window.addEventListener('pointerup', releaseDrag);
  window.addEventListener('mouseup', releaseDrag);
  window.addEventListener('pointercancel', releaseDrag);
  window.addEventListener('blur', releaseDrag);

  Runner.run(runner, engine);

  const sync = () => {
    for (const { el, body, pw, ph } of pairs) {
      const x = body.position.x - pw / 2;
      const y = body.position.y - ph / 2;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${body.angle.toFixed(3)}rad)`;
    }
    window.requestAnimationFrame(sync);
  };
  window.requestAnimationFrame(sync);

  shakeBtn?.addEventListener('click', () => {
    pairs.forEach(({ body }) => {
      Body.applyForce(body, body.position, {
        x: (Math.random() - 0.5) * 0.08,
        y: -0.06 - Math.random() * 0.06
      });
    });
  });

  window.addEventListener('resize', () => {
    World.remove(engine.world, walls);
    walls = buildWalls();
    World.add(engine.world, walls);
  });
}
