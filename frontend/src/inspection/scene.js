import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

function expo(t) {
  if (t <= 0 || t >= 1) return T.MathUtils.clamp(t, 0, 1);
  return t < 0.5 ? 2 ** (20 * t - 11) : 1 - 2 ** (9 - 20 * t);
}

export function mount(canvas, { hover, pick, fail, build, internal }) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-4, 4, 3, -3, 0.1, 80);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minZoom = 0.65;
  controls.maxZoom = 4;
  controls.maxPolarAngle = Math.PI * 0.493;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const model = build();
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
    [0, 0, model.closed[3] * 2.1, 4],
    ...(model.axles || [-1.36, 1.57]).flatMap((x) => [-1, 1].map((z) => [x, z, 1.9, 1])),
  ]) {
    const ground = new T.Mesh(new T.PlaneGeometry(w, h), shade);
    ground.position.set(x, 0.006, z);
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);
  }

  // All offsets are measured from the assembled pose, including on reversal.
  // Each track has a start time, translation and optional rotation and duration.
  const moves = model.moves.map(([node, start, delta, rotation = [], span = 570]) => ({
    node,
    start,
    span,
    base: node.position.clone(),
    offset: new T.Vector3(...delta),
    angles: node.rotation.clone(),
    turn: new T.Vector3(...rotation),
  }));
  const duration = Math.max(...moves.map((move) => move.start + move.span));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let time = 0,
    goal = 0,
    last = 0,
    frame = 0,
    selected = null,
    over = '',
    down;
  let flight = 0,
    pending = null,
    returning = false;
  const direction = new T.Vector3(...(model.direction || [8, 4.65, 11])).normalize().multiplyScalar(14);
  const draw = () => renderer.render(scene, camera);
  // Pose framing: target x/y and minimum vertical/horizontal half extents.
  const extent = (axis, t) => T.MathUtils.lerp(model.closed[axis], model.expanded[axis], t);
  const center = (t) => new T.Vector3(extent(0, t), extent(1, t), 0);
  function frameModel(reset = false, preserveTarget = false) {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    const t = expo(time / duration);
    const half = Math.max(extent(2, t), (extent(3, t) * h) / w);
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
    if (m.userData.part) m.name = m.userData.part;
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
  function focus(id, then) {
    if (!then) pending = id;
    if (frame || (returning && !then)) return;
    if (!then) pending = null;
    point(null);
    cancelAnimationFrame(flight);
    const expanded = time / duration;
    const target = center(expanded);
    const offset = direction.clone();
    let zoom = 1;
    if (id !== 'overview' && id !== 'hood') {
      const node = model.root.getObjectByProperty('name', id);
      if (!node) return;
      const [scale, x, y, z, point] = model.views[id] || [2.6, 5, 4, 12];
      if (point) target.set(...point);
      else new T.Box3().setFromObject(node).getCenter(target);
      offset.set(x, y, z);
      zoom = scale;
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
      if (t === 1) then?.();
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
    for (const { node, base, offset, start, span, angles, turn } of moves) {
      const t = expo((time - start) / span);
      node.position.copy(base).addScaledVector(offset, t);
      // Clear the side opening before spreading the threshing components.
      if (model.sideBay?.includes(node)) {
        const spread = T.MathUtils.smoothstep(t, 0.32, 1);
        node.position.x = base.x + offset.x * spread;
        node.position.y = base.y + offset.y * spread;
      }
      node.rotation.set(angles.x + turn.x * t, angles.y + turn.y * t, angles.z + turn.z * t);
    }
    controls.enabled = time === goal;
    frameModel();
    frame = time === goal ? 0 : requestAnimationFrame(animate);
    if (!frame && pending) focus(pending);
  }
  const ray = new T.Raycaster();
  function hit(e) {
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      {
        x: (2 * (e.clientX - rect.left)) / rect.width - 1,
        y: 1 - (2 * (e.clientY - rect.top)) / rect.height,
      },
      camera,
    );
    const id = ray.intersectObjects(meshes, false)[0]?.object.userData.id;
    return internal.includes(id) && time !== duration ? undefined : id;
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
      if (!e.isPrimary || e.button !== 0 || returning || frame) {
        down = null;
        return;
      }
      down = [e.clientX, e.clientY];
      point(null);
    },
    pointermove(e) {
      if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) down = null;
      if (!frame && !returning && !flight && !e.buttons && e.pointerType === 'mouse') point(hit(e), e);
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
      goal = value ? duration : 0;
      if (!value) pending = null;
      if (returning || frame || time === goal) return;
      stopFlight();
      point(null);
      const startMotion = () => {
        returning = false;
        frameModel(true);
        last = performance.now();
        frame = requestAnimationFrame(animate);
      };
      const home = center(time / duration).add(direction);
      if (!reduced.matches && (camera.zoom !== 1 || camera.position.distanceTo(home) > 0.01)) {
        returning = true;
        controls.enabled = false;
        focus('overview', startMotion);
      } else startMotion();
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
