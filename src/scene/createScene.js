// Moteur de la scène : rendu, caméra, orbite bornée, survol, clic et transitions.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { PALETTE } from './palette.js';
import { buildRoom } from './room.js';
import { buildObjects } from './objects.js';
import { playNote } from './sound.js';

const HOME = { pos: new THREE.Vector3(0.38, 1.42, 1.78), target: new THREE.Vector3(0.05, 1.02, -0.2) };
const DURATION = 1000; // ms

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { return false; }
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {object} data      données validées
 * @param {object} sim       agent de Q-learning
 * @param {{reducedMotion:boolean, photoUrl:string, onSelect:(id:string)=>void, onHover:(id:string|null, x:number, y:number)=>void}} opts
 */
export function createScene(canvas, data, sim, opts) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.cream);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.02, 30);
  camera.position.copy(HOME.pos);

  buildRoom(scene);
  const objects = buildObjects(scene, data, sim, opts.photoUrl);
  const byId = Object.fromEntries(objects.map((o) => [o.id, o]));

  // ombres + matériaux propres à chaque objet (pour la mise en évidence)
  scene.traverse((o) => { if (o.isMesh && !o.material.isMeshBasicMaterial) { o.castShadow = true; o.receiveShadow = true; } });
  const pickables = [];
  objects.forEach((obj) => {
    obj.materials = [];
    obj.hover = 0;
    obj.base = obj.group.position.clone();
    obj.group.traverse((m) => {
      if (!m.isMesh) return;
      m.userData.objectId = obj.id;
      pickables.push(m);
      const list = Array.isArray(m.material) ? m.material : [m.material];
      const cloned = list.map((mt) => {
        const c = mt.clone();
        if (c.emissive) obj.materials.push(c);
        return c;
      });
      m.material = Array.isArray(m.material) ? cloned : cloned[0];
    });
  });

  // ---------- orbite bornée ----------
  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(HOME.target);
  Object.assign(controls, {
    enableDamping: !opts.reducedMotion, dampingFactor: 0.08, enablePan: false,
    minDistance: 1.0, maxDistance: 2.6,
    minPolarAngle: 0.95, maxPolarAngle: 1.52,
    minAzimuthAngle: -0.75, maxAzimuthAngle: 0.75,
    rotateSpeed: 0.6, zoomSpeed: 0.7,
  });
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE };
  controls.update();

  // ---------- transitions de caméra ----------
  let tween = null;
  let focused = null;
  const saved = { pos: HOME.pos.clone(), target: HOME.target.clone() };

  function moveTo(pos, target) {
    return new Promise((resolve) => {
      if (opts.reducedMotion) {
        camera.position.copy(pos); controls.target.copy(target); camera.lookAt(target);
        resolve(); return;
      }
      tween = { from: camera.position.clone(), fromT: controls.target.clone(), to: pos.clone(), toT: target.clone(), start: performance.now(), resolve };
    });
  }

  async function focus(id, { distanceScale = 1 } = {}) {
    const obj = byId[id];
    if (!obj) return;
    if (!focused) { saved.pos.copy(camera.position); saved.target.copy(controls.target); }
    focused = id;
    controls.enabled = false;
    const target = new THREE.Vector3(...obj.focus.target);
    const pos = new THREE.Vector3(...obj.focus.pos).sub(target).multiplyScalar(distanceScale).add(target);
    await moveTo(pos, target);
  }

  async function home() {
    if (!focused) return;
    focused = null;
    await moveTo(saved.pos, saved.target);
    if (!focused) { controls.enabled = true; controls.update(); }
  }

  // décalage horizontal quand le panneau est ouvert (l'objet reste visible à gauche)
  let offset = 0, offsetTarget = 0;
  function setPanelOffset(px) { offsetTarget = px; if (opts.reducedMotion) offset = px; }

  // ---------- survol et clic ----------
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hovered = null, down = null, lastHit = null;

  function pick(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    lastHit = hit ? hit.object : null;
    return hit ? hit.object.userData.objectId : null;
  }
  function setHovered(id, e) {
    hovered = id;
    canvas.style.cursor = id ? 'pointer' : 'grab';
    opts.onHover(id, e ? e.clientX : 0, e ? e.clientY : 0);
  }
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') setHovered(pick(e), e); });
  canvas.addEventListener('pointerleave', () => setHovered(null));
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const id = pick(e);
    if (lastHit && lastHit.userData.note) { playNote(lastHit.userData.note); pressKey(lastHit); }
    if (id && id !== focused) opts.onSelect(id);
  });

  // touche enfoncée brièvement
  const pressed = new Map();
  function pressKey(k) { if (!pressed.has(k)) pressed.set(k, { y0: k.position.y, t: 0 }); else pressed.get(k).t = 0; }

  // ---------- redimensionnement ----------
  let W = 1, H = 1, started = false;
  const HOME_POS = HOME.pos.clone();
  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    // sur écran étroit, la caméra recule pour garder le bureau dans le cadre
    camera.fov = camera.aspect < 1 ? Math.min(75, (40 / Math.max(camera.aspect, 0.45)) * 0.85) : 40;
    camera.updateProjectionMatrix();
    // vue d'ensemble plus lointaine sur écran étroit
    const s = camera.aspect < 0.8 ? 1.22 : 1;
    HOME_POS.copy(HOME.pos).sub(HOME.target).multiplyScalar(s).add(HOME.target);
    controls.maxDistance = 2.6 * s;
    if (!focused && !tween && !started) { camera.position.copy(HOME_POS); controls.update(); }
  }
  window.addEventListener('resize', resize);
  resize();
  saved.pos.copy(camera.position);
  canvas.addEventListener('pointerdown', () => { started = true; }, { once: true });

  // ---------- boucle ----------
  const clock = new THREE.Clock();
  const accent = new THREE.Color(PALETTE.accent);
  let running = true;
  function frame() {
    if (!running) return;
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);

    if (tween) {
      const t = Math.min(1, (performance.now() - tween.start) / DURATION), e = easeInOutCubic(t);
      camera.position.lerpVectors(tween.from, tween.to, e);
      controls.target.lerpVectors(tween.fromT, tween.toT, e);
      camera.lookAt(controls.target);
      if (t >= 1) { const r = tween.resolve; tween = null; r(); }
    } else if (controls.enabled) controls.update();
    else camera.lookAt(controls.target);

    const k = 1 - Math.exp(-dt * 6);
    offset += (offsetTarget - offset) * k;
    if (Math.abs(offset) > 0.5) camera.setViewOffset(W, H, offset, 0, W, H); else camera.clearViewOffset();

    const hk = opts.reducedMotion ? 1 : 1 - Math.exp(-dt * 12);
    objects.forEach((o) => {
      const target = hovered === o.id || focused === o.id ? 1 : 0;
      o.hover += (target - o.hover) * hk;
      if (o.mode === 'lift') o.group.position.y = o.base.y + o.hover * 0.012;
      else o.group.position.z = o.base.z + o.hover * 0.008;
      o.materials.forEach((m) => { m.emissive.copy(accent); m.emissiveIntensity = o.hover * 0.28; });
      if (o.update) o.update(dt);
    });

    pressed.forEach((p, k) => {
      p.t += dt;
      k.position.y = p.y0 - Math.max(0, 1 - p.t * 5) * 0.004;
      if (p.t > 0.2) { k.position.y = p.y0; pressed.delete(k); }
    });

    renderer.render(scene, camera);
  }
  frame();

  return {
    focus, home, setPanelOffset,
    get focused() { return focused; },
    dispose() { running = false; renderer.dispose(); },
  };
}
