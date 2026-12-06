// La pièce et le mobilier décoratif (non cliquable).
import * as THREE from 'three';
import { PALETTE } from './palette.js';
import { mat, box, cyl, canvasTexture } from './helpers.js';

export const DESK_Y = 0.75;

export function buildRoom(scene) {
  const shade = (hex, k) => new THREE.Color(hex).multiplyScalar(k);

  // ---- lumières : douce lumière du jour par la fenêtre + remplissage chaud ----
  scene.add(new THREE.HemisphereLight(0xfff3e4, 0x8c6f55, 1.1));
  const sun = new THREE.DirectionalLight(0xffe0bd, 2.4);
  sun.position.set(-2.6, 2.7, 1.3);
  sun.target.position.set(0.1, 0.75, -0.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -1.5, right: 1.5, top: 1.7, bottom: -0.5, near: 0.5, far: 7 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  // ---- sol et murs ----
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), mat(shade(PALETTE.wood, 0.78), { roughness: 0.85 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const wallMat = mat(PALETTE.cream, { roughness: 0.95 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.2), wallMat);
  back.position.set(0, 1.6, -0.62); back.receiveShadow = true; scene.add(back);
  const left = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.2), mat(shade(PALETTE.cream, 0.93), { roughness: 0.95 }));
  left.rotation.y = Math.PI / 2; left.position.set(-1.35, 1.6, 2.38); left.receiveShadow = true; scene.add(left);
  scene.add(box(6, 0.08, 0.015, mat(shade(PALETTE.cream, 0.85)), 0, 0.04, -0.612)); // plinthe

  // ---- fenêtre (lumière du jour) ----
  const sky = canvasTexture(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#f7d9b8'); gr.addColorStop(1, '#fdf1e2');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const s = g.createRadialGradient(70, 80, 0, 70, 80, 90);
    s.addColorStop(0, 'rgba(255,250,235,1)'); s.addColorStop(1, 'rgba(255,250,235,0)');
    g.fillStyle = s; g.fillRect(0, 0, w, h);
  });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.85), new THREE.MeshBasicMaterial({ map: sky, toneMapped: false }));
  win.rotation.y = Math.PI / 2; win.position.set(-1.345, 1.45, 0.25); scene.add(win);
  const frame = mat(PALETTE.cream, { roughness: 0.6 });
  scene.add(box(0.04, 0.04, 0.98, frame, -1.33, 1.885, 0.25), box(0.06, 0.04, 1.02, frame, -1.32, 1.015, 0.25));
  scene.add(box(0.04, 0.9, 0.04, frame, -1.33, 1.45, -0.22), box(0.04, 0.9, 0.04, frame, -1.33, 1.45, 0.72), box(0.03, 0.85, 0.025, frame, -1.335, 1.45, 0.25));

  // ---- bureau ----
  const wood = mat(PALETTE.wood, { roughness: 0.55 });
  const charcoal = mat(PALETTE.charcoal, { roughness: 0.5, metalness: 0.2 });
  scene.add(box(1.7, 0.04, 0.8, wood, 0, DESK_Y - 0.02, -0.02));
  [[-0.81, -0.38], [-0.81, 0.34]].forEach(([x, z]) => scene.add(box(0.04, DESK_Y - 0.04, 0.04, charcoal, x, (DESK_Y - 0.04) / 2, z)));
  scene.add(box(0.42, DESK_Y - 0.06, 0.74, wood, 0.62, (DESK_Y - 0.06) / 2, -0.02)); // caisson
  [0.18, 0.42].forEach((y) => scene.add(box(0.3, 0.012, 0.01, charcoal, 0.62, y, 0.355))); // poignées

  // ---- chaise ----
  const chair = new THREE.Group(); chair.position.set(-0.05, 0, 0.82); chair.rotation.y = 0.2;
  chair.add(cyl(0.025, 0.025, 0.42, charcoal, 0, 0.23, 0));
  for (let i = 0; i < 5; i++) { const l = box(0.26, 0.02, 0.03, charcoal, 0, 0.03, 0); l.rotation.y = (i * Math.PI * 2) / 5; l.translateX(0.13); chair.add(l); }
  chair.add(box(0.46, 0.06, 0.44, mat(shade(PALETTE.charcoal, 1.25), { roughness: 0.8 }), 0, 0.46, 0));
  chair.add(box(0.44, 0.46, 0.05, mat(shade(PALETTE.charcoal, 1.25), { roughness: 0.8 }), 0, 0.74, 0.22));
  scene.add(chair);

  // ---- lampe de bureau ----
  const lamp = new THREE.Group(); lamp.position.set(-0.72, DESK_Y, -0.3);
  lamp.add(cyl(0.07, 0.08, 0.02, charcoal, 0, 0.01, 0));
  const arm1 = cyl(0.008, 0.008, 0.36, charcoal, 0.05, 0.18, 0); arm1.rotation.z = -0.3; lamp.add(arm1);
  const arm2 = cyl(0.008, 0.008, 0.26, charcoal, 0.17, 0.38, 0.02); arm2.rotation.z = -1.15; lamp.add(arm2);
  const shadeMesh = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.11, 24, 1, true), mat(PALETTE.charcoal, { side: THREE.DoubleSide, roughness: 0.4 }));
  shadeMesh.position.set(0.3, 0.4, 0.03); shadeMesh.rotation.z = 0.75; lamp.add(shadeMesh);
  const bulb = new THREE.PointLight(0xffc48a, 0.6, 1.4, 2); bulb.position.set(0.3, 0.36, 0.03); lamp.add(bulb);
  scene.add(lamp);

  // ---- tasse et pot à crayons ----
  const cream = mat(PALETTE.cream, { roughness: 0.35 });
  const mug = new THREE.Group(); mug.position.set(0.43, DESK_Y, -0.2);
  mug.add(cyl(0.038, 0.034, 0.09, cream, 0, 0.045, 0));
  mug.add(cyl(0.034, 0.034, 0.005, mat(0x4a2e1c), 0, 0.085, 0));
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 8, 16), cream); handle.position.set(0.042, 0.045, 0); mug.add(handle);
  scene.add(mug);
  const pens = new THREE.Group(); pens.position.set(0.66, DESK_Y, -0.28);
  pens.add(cyl(0.035, 0.035, 0.1, charcoal, 0, 0.05, 0));
  [[PALETTE.accent, 0.012, 0.1], [PALETTE.wood, -0.01, -0.15], [PALETTE.cream, 0.0, 0.2]].forEach(([c, dx, rz]) => {
    const p = cyl(0.004, 0.004, 0.16, mat(c), dx, 0.13, 0.005); p.rotation.z = rz; pens.add(p);
  });
  scene.add(pens);

  return { sun };
}
