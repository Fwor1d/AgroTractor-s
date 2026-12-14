import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { kirovets } from './kirovets.js';
import { tractor } from './tractor.js';

function expo(t) {
  if (t <= 0 || t >= 1) return T.MathUtils.clamp(t, 0, 1);
  return t < 0.5 ? 2 ** (20 * t - 11) : 1 - 2 ** (9 - 20 * t);
}

export function mount(canvas, { hover, pick, fail, exterior }) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-4, 4, 3, -3, 0.1, 80);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minZoom = 0.65;
  controls.maxZoom = 4;
  controls.maxPolarAngle = Math.PI * 0.493;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const model = exterior ? kirovets() : tractor();
  scene.add(model.root, new T.HemisphereLight(0xf2faff, 0xcbd7ff, 1.64));
  for (const [x, y, z, power] of [
    [4, 7, 3, 2.12],
    [-4, 5, -4, 2.6],
  ]) {
    const light = new T.DirectionalLight(0xffffff, power);
    light.position.set(x, y, z);
    scene.add(light);
  }
  const grid = new T.GridHelper(40, 50, 0x8ba5b4, 0x8ba5b4);
  grid.material.transparent = true;
  grid.material.opacity = 0.12;
  scene.add(grid);
  scene.fog = new T.Fog(0x1b2529, 15, 26);
  const shadow = document.createElement('canvas');
  shadow.width = shadow.height = 128;
  const ctx = shadow.getContext('2d');
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, '#000e');
  gradient.addColorStop(0.55, '#0009');
  gradient.addColorStop(1, '#0000');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const shade = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(shadow),
    transparent: true,
    depthWrite: false,
  });
  for (const [x, z, w, h] of [
    [0, 0, 7, 4],
    ...[-1.36, 1.57].flatMap((x) => [-0.96, 0.96].map((z) => [x, z, 1.9, 1])),
  ]) {
    const ground = new T.Mesh(new T.PlaneGeometry(w, h), shade);
    ground.position.set(x, 0.006, z);
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);
  }

  // All offsets are measured from the assembled pose, including on reversal.
  const moves = exterior
    ? []
    : [
        [model.grille, 350, 2.42, 0, -0.52],
        [model.radiator, 500, 1.32, 0.29, -0.23],
        [model.belt, 650, 1.55, 1.04, 1.32],
        [model.filter, 790, 0.24, 0.63, 1.09],
        [model.battery, 880, 0.1, 0.54, 1.22],
      ].map(([node, start, ...delta]) => ({
        node,
        start,
        base: node.position.clone(),
        offset: new T.Vector3(...delta),
      }));
  const duration = 1450;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let time = 0,
    goal = 0,
    last = 0,
    frame = 0,
    selected = null,
    over = '',
    down;
  let flight = 0,
    pending = null;
  const direction = new T.Vector3(8, 4.65, 11).normalize().multiplyScalar(14);
  const draw = () => renderer.render(scene, camera);
  const center = (t) =>
    exterior ? new T.Vector3(0, 1.79, 0) : new T.Vector3(0.07 + t * 0.91, 1.31 + t * 0.36, 0);
  function frameModel(reset = false, preserveTarget = false) {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    const t = expo(time / duration);
    const half = exterior ? Math.max(3.21, (4.2 * h) / w) : Math.max(2.66 + t * 0.19, ((3.34 + 1.06 * t) * h) / w);
    camera.top = half;
    camera.bottom = -half;
    camera.right = (half * w) / h;
    camera.left = -camera.right;
    const target = center(t);
    if (!preserveTarget) {
      camera.position.sub(controls.target).add(target);
      controls.target.copy(target);
    }
    if (reset) {
      camera.position.copy(target).add(direction);
      camera.zoom = 1;
    }
    camera.updateProjectionMatrix();
    controls.update();
    draw();
  }
  function resize() {
    const size = renderer.getSize(new T.Vector2());
    if (size.x === canvas.clientWidth && size.y === canvas.clientHeight) return;
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    frameModel(false, true);
  }
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  frameModel(true);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  controls.addEventListener('change', () => {
    if (!frame && !flight) draw();
  });

  const meshes = [];
  model.root.traverse((m) => {
    if (!m.isMesh) return;
    meshes.push(m);
    m.userData.id = m.parent.userData.part;
  });
  function highlight() {
    for (const m of meshes) {
      if (!m.material.emissive) continue;
      const id = m.userData.id;
      const active = id && (over || selected) === id;
      m.material.emissive.setHex(active ? (over ? 0x956009 : id === 'hood' ? 0x002443 : 0x106c59) : 0);
    }
    draw();
  }
  // Camera moves start only once the assemblies are at rest.
  function focus(id) {
    pending = id;
    if (frame) return;
    pending = null;
    point(null);
    cancelAnimationFrame(flight);
    const expanded = time / duration;
    const target = center(expanded);
    const offset = direction.clone();
    let zoom = 1;
    if (id === 'tire') {
      target.set(1.57, 0.69, 0.96);
      offset.set(4, 2, 12);
      zoom = 1.85;
    } else if (id && id !== 'overview' && id !== 'hood') {
      const node = model.root.children.find((child) => child.userData.part === id);
      if (!node) return;
      target.copy(node.position);
      if (id === 'engine') offset.set(5, 2, 12);
      else if (id === 'pivot') offset.set(-2, 1, 12);
      else if (id === 'nose') offset.set(12, 3, 6);
      else if (id === 'radiator') offset.set(8, 4, -10);
      else if (id === 'belt') offset.set(12, 3, 6);
      else offset.set(5, 4, 12);
      zoom = exterior ? 1.78 : id === 'engine' ? 1.85 : 2.6;
    }
    const start = performance.now();
    const origin = controls.target.clone();
    const from = new T.Spherical().setFromVector3(camera.position.clone().sub(origin));
    const to = new T.Spherical().setFromVector3(offset);
    const angle = Math.atan2(Math.sin(to.theta - from.theta), Math.cos(to.theta - from.theta));
    const initialZoom = camera.zoom;
    function tick(now) {
      const t = reduced.matches ? 1 : T.MathUtils.smoothstep(now - start, 0, 570);
      controls.target.lerpVectors(origin, target, t);
      camera.position
        .setFromSphericalCoords(14, T.MathUtils.lerp(from.phi, to.phi, t), from.theta + angle * t)
        .add(controls.target);
      camera.zoom = T.MathUtils.lerp(initialZoom, zoom, t);
      camera.updateProjectionMatrix();
      controls.update();
      draw();
      flight = t < 1 ? requestAnimationFrame(tick) : 0;
    }
    tick(start);
  }
  function stopFlight() {
    cancelAnimationFrame(flight);
    flight = 0;
  }
  controls.addEventListener('start', stopFlight);
  function animate(now) {
    const step = Math.max(0, now - last);
    last = now;
    time = reduced.matches ? goal : goal ? Math.min(duration, time + step) : Math.max(0, time - step);
    model.hood.rotation.z = 0.815 * expo(time / 665);
    for (const { node, base, offset, start } of moves) {
      node.position.copy(base).addScaledVector(offset, expo((time - start) / 570));
    }
    model.belt.rotation.y = -0.53 * expo((time - 650) / 570);
    controls.enabled = time === goal;
    frameModel();
    frame = time === goal ? 0 : requestAnimationFrame(animate);
    if (!frame && pending) focus(pending);
  }
  const ray = new T.Raycaster();
  function hit(e) {
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      { x: (2 * (e.clientX - rect.left)) / rect.width - 1, y: 1 - (2 * (e.clientY - rect.top)) / rect.height },
      camera,
    );
    return ray.intersectObjects(meshes, false)[0]?.object.userData.id;
  }
  function point(id, e) {
    if (over !== id) {
      over = id;
      canvas.style.cursor = id ? 'pointer' : 'grab';
      highlight();
    }
    hover(id ? { id, x: e.clientX, y: e.clientY } : null);
  }
  const events = {
    pointerdown(e) {
      if (!e.isPrimary || e.button !== 0 || frame) {
        down = null;
        return;
      }
      down = [e.clientX, e.clientY];
      point(null);
    },
    pointermove(e) {
      if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) down = null;
      if (!frame && !e.buttons && e.pointerType === 'mouse') point(hit(e), e);
    },
    pointerup(e) {
      if (down && !frame && Math.hypot(e.clientX - down[0], e.clientY - down[1]) <= 5) {
        const id = hit(e);
        if (id) pick(id);
      }
      down = null;
    },
    pointercancel() {
      down = null;
    },
    pointerleave() {
      point(null);
    },
    wheel() {
      point(null);
    },
    webglcontextlost: fail,
  };
  for (const [name, fn] of Object.entries(events)) canvas.addEventListener(name, fn);
  return {
    focus,
    select(id) {
      if (selected === id) return;
      selected = id;
      highlight();
    },
    open(value) {
      if (exterior) return;
      goal = value ? duration : 0;
      if (frame || time === goal) return;
      pending = null;
      stopFlight();
      frameModel(true);
      point(null);
      last = performance.now();
      frame = requestAnimationFrame(animate);
    },
    dispose() {
      cancelAnimationFrame(frame);
      stopFlight();
      controls.removeEventListener('start', stopFlight);
      observer.disconnect();
      controls.dispose();
      for (const [name, fn] of Object.entries(events)) canvas.removeEventListener(name, fn);
      scene.traverse((m) => {
        m.geometry?.dispose();
        m.material?.map?.dispose();
        m.material?.dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
