const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const FRAG = /* glsl */ `
  precision mediump float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uRes;
  uniform vec2 uMouse;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.02;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float aspect = uRes.x / max(uRes.y, 1.0);
    vec2 uv = (vUv - 0.5) * vec2(aspect, 1.0);
    vec2 m = (uMouse - 0.5) * vec2(aspect, 1.0);

    float d = length(uv - m);
    float pull = exp(-d * 2.1);

    vec2 q = vec2(
      fbm(uv * 1.45 + vec2(0.0, uTime * 0.06)),
      fbm(uv * 1.45 + vec2(5.2, -uTime * 0.05))
    );
    vec2 warp = uv + 0.42 * q + normalize(uv - m + 0.0001) * pull * 0.16;
    float f = fbm(warp * 1.9 + vec2(uTime * 0.04, -uTime * 0.03));

    float silk = smoothstep(0.24, 0.86, sin(f * 6.5 + warp.x * 2.2 - uTime * 0.25) * 0.5 + 0.5);

    vec3 bg = vec3(0.055, 0.055, 0.055); // #0E0E0E
    vec3 blue = vec3(0.322, 0.153, 1.0);  // #5227FF
    vec3 highlight = vec3(0.949, 0.937, 0.914); // #f2efe9

    vec3 col = bg;
    col += blue * silk * (0.34 + 0.24 * pull);
    col += highlight * pow(silk, 4.0) * (0.04 + 0.07 * pull);

    float vig = smoothstep(1.35, 0.22, length(vUv - 0.5));
    col = mix(bg, col, vig);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export async function initHeroGL() {
  const hero = document.getElementById('top');
  const canvas = document.getElementById('hero-gl');
  if (!hero || !canvas) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    canvas.remove();
    return;
  }

  const glCheck =
    canvas.getContext('webgl2', { alpha: false, antialias: false }) ||
    canvas.getContext('webgl', { alpha: false, antialias: false });
  if (!glCheck) {
    canvas.remove();
    return;
  }

  try {
    const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/+esm');

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uTime: { value: 0 },
      uRes: { value: new THREE.Vector2(1, 1) },
      uMouse: { value: new THREE.Vector2(0.62, 0.48) }
    };

    const material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms,
      depthWrite: false,
      depthTest: false
    });

    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

    const resize = () => {
      const w = hero.clientWidth || window.innerWidth;
      const h = hero.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      uniforms.uRes.value.set(w, h);
    };
    resize();
    window.addEventListener('resize', resize);

    let tx = 0.62;
    let ty = 0.48;
    let cx = 0.62;
    let cy = 0.48;

    hero.addEventListener('pointermove', (e) => {
      const rect = hero.getBoundingClientRect();
      tx = (e.clientX - rect.left) / Math.max(rect.width, 1);
      ty = 1.0 - (e.clientY - rect.top) / Math.max(rect.height, 1);
    });

    let visible = true;
    let rafId = null;
    let last = performance.now();

    const tick = (now) => {
      if (!visible || document.hidden) {
        rafId = null;
        return;
      }
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      uniforms.uTime.value += dt;

      cx += (tx - cx) * 0.075;
      cy += (ty - cy) * 0.075;
      uniforms.uMouse.value.set(cx, cy);

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(tick);
    };

    const start = () => {
      if (rafId !== null || !visible || document.hidden) return;
      last = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const stop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          visible = entries.some((entry) => entry.isIntersecting);
          if (visible) start();
          else stop();
        },
        { threshold: 0.02 }
      );
      io.observe(hero);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else start();
    });

    canvas.classList.add('is-ready');
    start();
  } catch (err) {
    console.warn('Hero WebGL fallback active:', err);
    canvas.remove();
  }
}
