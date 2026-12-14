import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { tractor } from './tractor.js';

function expo(t) {
  if (t <= 0 || t >= 1) return T.MathUtils.clamp(t, 0, 1);
  return t < 0.5 ? 2 ** (20 * t - 11) : 1 - 2 ** (9 - 20 * t);
}

export function mount(canvas, { hover, pick, fail }) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-4, 4, 3, -3, 0.1, 80);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minZoom = 0.65;
  controls.maxZoom = 4;
  controls.maxPolarAngle = Math.PI * 0.493;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const model = tractor();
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
  scene.fog = new T.Fog(0x1c2934, 15, 26);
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
  const moves = [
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
    selected = '',
    over = '',
    down;
  const direction = new T.Vector3(8, 4.65, 11).normalize().multiplyScalar(14);
  const draw = () => renderer.render(scene, camera);
  function frameModel(reset = false) {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    const t = expo(time / duration);
    const half = Math.max(2.66 + t * 0.19, ((3.34 + 1.06 * t) * h) / w);
    camera.top = half;
    camera.bottom = -half;
    camera.right = (half * w) / h;
    camera.left = -camera.right;
    const target = new T.Vector3(0.07 + t * 0.91, 1.31 + t * 0.36, 0);
    camera.position.sub(controls.target).add(target);
    controls.target.copy(target);
    if (reset) {
      camera.position.copy(target).add(direction);
      camera.zoom = 1;
    }
    camera.updateProjectionMatrix();
    controls.update();
    draw();
  }
  function resize() {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    frameModel();
  }
  resize();
  frameModel(true);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  controls.addEventListener('change', draw);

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
    reset() {
      frameModel(true);
    },
    select(id) {
      selected = id;
      highlight();
    },
    open(value) {
      goal = value ? duration : 0;
      if (frame || time === goal) return;
      if (camera.zoom > 1) {
        camera.zoom = 1;
        camera.updateProjectionMatrix();
      }
      point(null);
      last = performance.now();
      frame = requestAnimationFrame(animate);
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      for (const [name, fn] of Object.entries(events)) canvas.removeEventListener(name, fn);
      scene.traverse((m) => {
        m.geometry?.dispose();
        m.material?.map?.dispose();
        m.material?.dispose();
      });
      renderer.dispose();
    },
  };
}
