// Les objets interactifs du bureau. Chaque objet ouvre une section.
// Les textes affichés sur les objets viennent du dossier data/.
import * as THREE from 'three';
import { PALETTE, CSS } from './palette.js';
import { DESK_Y } from './room.js';
import { mat, box, cyl, canvasTexture, wrapText, SERIF, SANS } from './helpers.js';
import { drawGrid, drawReturns } from './rlSim.js';

const WALL_Z = -0.62;

/**
 * @returns {Array<{id:string, group:THREE.Group, mode:'lift'|'wall', focus:{pos:number[], target:number[]}, update?:Function}>}
 */
export function buildObjects(scene, data, sim, photoUrl) {
  const objects = [];
  const add = (id, group, mode, focus, update) => { scene.add(group); objects.push({ id, group, mode, focus, update }); };
  const charcoal = () => mat(PALETTE.charcoal, { roughness: 0.45, metalness: 0.25 });

  // ---------- Écran : agent de RL en direct → Projet professionnel ----------
  {
    const g = new THREE.Group(); g.position.set(0.05, DESK_Y, -0.27);
    g.add(box(0.22, 0.012, 0.14, charcoal(), 0, 0.006, 0));
    g.add(box(0.03, 0.2, 0.025, charcoal(), 0, 0.11, -0.03));
    g.add(box(0.64, 0.38, 0.022, charcoal(), 0, 0.32, 0));
    const tex = canvasTexture(768, 440, () => {});
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.344), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    screen.position.set(0, 0.32, 0.0115); g.add(screen);
    let t = 0;
    const draw = () => {
      const { g: c, canvas } = tex.userData, w = canvas.width, h = canvas.height;
      c.fillStyle = CSS.charcoal; c.fillRect(0, 0, w, h);
      c.fillStyle = '#3a3640'; c.fillRect(0, 0, w, 36);
      c.fillStyle = CSS.cream; c.font = `500 18px ${SANS}`; c.textBaseline = 'middle'; c.textAlign = 'left';
      c.fillText('train_agent.py · Q-learning', 22, 18);
      c.fillStyle = CSS.accent; c.textAlign = 'right'; c.fillText('● en direct', w - 20, 18);
      const cs = 52, ox = 22, oy = 58;
      drawGrid(sim, c, ox, oy, cs);
      const sx = ox + cs * sim.W + 30;
      c.textAlign = 'left'; c.textBaseline = 'top';
      [['ÉPISODE', sim.episode], ['EXPLORATION ε', sim.eps.toFixed(2)], ['SUCCÈS', `${sim.successRate()} %`]].forEach(([k, v], i) => {
        c.fillStyle = '#a49c92'; c.font = `500 14px ${SANS}`; c.fillText(k, sx, oy + i * 72);
        c.fillStyle = CSS.cream; c.font = `600 30px ${SANS}`; c.fillText(String(v), sx, oy + 20 + i * 72);
      });
      c.fillStyle = '#a49c92'; c.font = `500 14px ${SANS}`; c.fillText('RETOUR / ÉPISODE', sx, oy + 220);
      drawReturns(sim, c, sx, oy + 246, w - sx - 22, 60);
      tex.needsUpdate = true;
    };
    draw();
    add('rl', g, 'lift', { pos: [0.08, 1.1, 0.5], target: [0.05, 1.07, -0.27] }, (dt) => {
      t += dt; if (t > 1 / 30) { t = 0; draw(); }
    });
  }

  // ---------- Ordinateur portable → Projets ----------
  {
    const g = new THREE.Group(); g.position.set(-0.5, DESK_Y, 0.04); g.rotation.y = 0.35;
    const alu = mat(0xb9b3ab, { roughness: 0.35, metalness: 0.5 });
    g.add(box(0.34, 0.014, 0.23, alu, 0, 0.007, 0));
    g.add(box(0.3, 0.002, 0.1, charcoal(), 0, 0.015, -0.035));
    const lid = new THREE.Group(); lid.position.set(0, 0.014, -0.115); lid.rotation.x = -0.32; g.add(lid);
    lid.add(box(0.34, 0.22, 0.008, alu, 0, 0.11, 0));
    const tex = canvasTexture(640, 410, (c, w, h) => {
      c.fillStyle = CSS.charcoal; c.fillRect(0, 0, w, h);
      c.fillStyle = CSS.accent; c.font = `600 22px ${SANS}`; c.textBaseline = 'top';
      c.fillText('~/projets', 32, 28);
      let y = 78;
      data.projects.slice(0, 4).forEach((p) => {
        c.fillStyle = CSS.accent; c.fillRect(32, y + 8, 10, 10);
        c.fillStyle = CSS.cream; c.font = `600 30px ${SERIF}`; c.fillText(p.nom, 56, y);
        c.fillStyle = '#a49c92'; c.font = `400 18px ${SANS}`;
        c.fillText([p.annee, (p.technologies || []).slice(0, 3).join(' · ')].filter(Boolean).join('  —  '), 56, y + 40);
        y += 84;
      });
    });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.198), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    screen.position.set(0, 0.11, 0.0045); lid.add(screen);
    add('projets', g, 'lift', { pos: [-0.36, 1.03, 0.43], target: [-0.5, 0.86, -0.02] });
  }

  // ---------- Carnet et diplôme → Parcours scolaire ----------
  {
    const g = new THREE.Group(); g.position.set(0.5, DESK_Y, 0.1); g.rotation.y = -0.25;
    const cover = canvasTexture(256, 352, (c, w, h) => {
      c.fillStyle = CSS.accent; c.fillRect(0, 0, w, h);
      c.fillStyle = CSS.cream; c.font = `600 34px ${SERIF}`; c.textAlign = 'center';
      c.fillText('Parcours', w / 2, 120);
      c.font = `400 20px ${SANS}`; c.fillText(data.education.map((e) => e.debut).sort()[0] + ' → …', w / 2, 160);
      c.fillStyle = CSS.charcoal; c.fillRect(w - 40, 0, 12, h);
    });
    const paper = mat(PALETTE.cream, { roughness: 0.9 });
    const side = mat(PALETTE.accent, { roughness: 0.7 });
    const nb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.018, 0.22), [side, side, mat(0xffffff, { map: cover, roughness: 0.7 }), side, side, side]);
    nb.position.y = 0.009; g.add(nb);
    g.add(box(0.15, 0.012, 0.21, paper, 0.004, 0.005, 0));
    // diplôme roulé avec ruban
    const roll = cyl(0.016, 0.016, 0.24, paper, 0.03, 0.035, 0.02); roll.rotation.z = Math.PI / 2; roll.rotation.y = 0.5; g.add(roll);
    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.004, 8, 20), mat(PALETTE.accent));
    ribbon.position.copy(roll.position); ribbon.rotation.y = 0.5 + Math.PI / 2; g.add(ribbon);
    add('parcours', g, 'lift', { pos: [0.47, 1.08, 0.43], target: [0.5, 0.77, 0.1] });
  }

  // ---------- Carte de visite → Contact ----------
  {
    const g = new THREE.Group(); g.position.set(0.32, DESK_Y, 0.27); g.rotation.y = -0.15;
    g.add(box(0.1, 0.018, 0.035, mat(PALETTE.wood, { roughness: 0.5 }), 0, 0.009, 0));
    const p = data.profile;
    const tex = canvasTexture(512, 300, (c, w, h) => {
      c.fillStyle = CSS.cream; c.fillRect(0, 0, w, h);
      c.fillStyle = CSS.accent; c.fillRect(0, 0, 14, h);
      c.fillStyle = CSS.charcoal; c.font = `600 44px ${SERIF}`; c.textBaseline = 'top'; c.fillText(p.nom, 44, 40);
      c.fillStyle = CSS.charcoalSoft; c.font = `400 24px ${SANS}`; c.fillText(p.role || '', 44, 98);
      c.fillStyle = CSS.accent; c.fillRect(44, 146, 60, 3);
      c.fillStyle = CSS.charcoal; c.font = `400 22px ${SANS}`;
      [p.email, p.github && p.github.replace(/^https?:\/\//, ''), p.linkedin && 'LinkedIn'].filter(Boolean).forEach((l, i) => c.fillText(l, 44, 172 + i * 34));
    });
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.054, 0.002), [paper2(), paper2(), paper2(), paper2(), mat(0xffffff, { map: tex, roughness: 0.8 }), paper2()]);
    card.position.set(0, 0.044, 0.004); card.rotation.x = -0.35; g.add(card);
    add('contact', g, 'lift', { pos: [0.32, 0.93, 0.53], target: [0.32, 0.79, 0.27] });
  }
  function paper2() { return mat(PALETTE.cream, { roughness: 0.9 }); }

  // ---------- Cadre photo au mur → Bio ----------
  {
    const g = new THREE.Group(); g.position.set(-0.5, 1.42, WALL_Z + 0.012);
    g.add(box(0.27, 0.33, 0.02, mat(PALETTE.wood, { roughness: 0.5 })));
    const matte = new THREE.Mesh(new THREE.PlaneGeometry(0.23, 0.29), mat(PALETTE.cream, { roughness: 0.9 }));
    matte.position.z = 0.0105; g.add(matte);
    const photo = new THREE.TextureLoader().load(photoUrl); photo.colorSpace = THREE.SRGBColorSpace;
    const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.18), mat(0xffffff, { map: photo, roughness: 0.6 }));
    ph.position.set(0, 0.025, 0.011); g.add(ph);
    const name = canvasTexture(256, 48, (c, w, h) => {
      c.fillStyle = CSS.cream; c.fillRect(0, 0, w, h);
      c.fillStyle = CSS.charcoal; c.font = `italic 26px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(data.profile.nom, w / 2, h / 2);
    });
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.034), new THREE.MeshStandardMaterial({ map: name, roughness: 0.9 }));
    label.position.set(0, -0.105, 0.011); g.add(label);
    add('bio', g, 'wall', { pos: [-0.46, 1.4, -0.05], target: [-0.5, 1.42, WALL_Z] });
  }

  // ---------- Tableau en liège → Expériences ----------
  {
    const g = new THREE.Group(); g.position.set(0.1, 1.5, WALL_Z + 0.012);
    g.add(box(0.64, 0.42, 0.02, mat(PALETTE.wood, { roughness: 0.5 })));
    const cork = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.38), mat(new THREE.Color(PALETTE.wood).lerp(new THREE.Color(PALETTE.cream), 0.35), { roughness: 1 }));
    cork.position.z = 0.0105; g.add(cork);
    const pin = mat(PALETTE.accent, { roughness: 0.3 });
    const pinned = [...data.experiences.filter((x) => x.type === 'pro').slice(0, 2), ...data.experiences.filter((x) => x.type !== 'pro').slice(0, 1)];
    pinned.forEach((x, i) => {
      const tex = canvasTexture(256, 300, (c, w, h) => {
        c.fillStyle = i === 1 ? '#fbf6ef' : CSS.cream; c.fillRect(0, 0, w, h);
        c.fillStyle = CSS.accent; c.font = `600 16px ${SANS}`; c.textBaseline = 'top';
        c.fillText(x.type === 'bénévolat' ? 'BÉNÉVOLAT' : 'EXPÉRIENCE', 20, 20);
        c.fillStyle = CSS.charcoal; c.font = `600 26px ${SERIF}`;
        const y = wrapText(c, x.organisation, 20, 50, w - 40, 30, 3);
        c.fillStyle = CSS.charcoalSoft; c.font = `400 19px ${SANS}`;
        const y2 = wrapText(c, x.titre, 20, y + 6, w - 40, 24, 2);
        c.fillStyle = '#8a8178'; c.font = `400 17px ${SANS}`; c.fillText(x.dates || '', 20, y2 + 6);
      });
      const card = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.176), mat(0xffffff, { map: tex, roughness: 0.9 }));
      card.position.set(-0.19 + i * 0.19, (i % 2 ? -0.03 : 0.02), 0.012 + i * 0.001); card.rotation.z = [0.05, -0.04, 0.06][i];
      g.add(card);
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.009, 12, 8), pin); p.position.set(card.position.x, card.position.y + 0.075, 0.02); g.add(p);
    });
    add('experiences', g, 'wall', { pos: [0.1, 1.46, 0.24], target: [0.1, 1.48, WALL_Z] });
  }

  // ---------- Notes autocollantes → Compétences ----------
  {
    const g = new THREE.Group(); g.position.set(0.68, 1.42, WALL_Z + 0.004);
    const cats = [];
    data.skills.forEach((s) => { const c = cats.find((k) => k.name === s.category); if (c) c.n++; else cats.push({ name: s.category, n: 1 }); });
    const colors = [CSS.cream, '#f0c9a8', CSS.accent, '#e7d3b8', CSS.cream, '#f0c9a8'];
    cats.slice(0, 9).forEach((cat, i) => {
      const bg = colors[i % colors.length], dark = bg === CSS.accent;
      const tex = canvasTexture(200, 200, (c, w, h) => {
        c.fillStyle = bg; c.fillRect(0, 0, w, h);
        c.fillStyle = 'rgba(0,0,0,0.06)'; c.fillRect(0, 0, w, 26);
        c.fillStyle = dark ? CSS.cream : CSS.charcoal; c.font = `600 25px ${SERIF}`; c.textBaseline = 'top';
        const y = wrapText(c, cat.name, 16, 40, w - 32, 29, 3);
        c.font = `400 17px ${SANS}`; c.fillStyle = dark ? CSS.cream : CSS.charcoalSoft; c.fillText(`${cat.n} élément${cat.n > 1 ? 's' : ''}`, 16, y + 8);
      });
      const note = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), mat(0xffffff, { map: tex, roughness: 0.9 }));
      const col = i % 3, row = Math.floor(i / 3);
      note.position.set(-0.115 + col * 0.115, 0.06 - row * 0.115, 0.002 + i * 0.0005);
      note.rotation.z = ((i * 37) % 9 - 4) * 0.012;
      g.add(note);
    });
    add('competences', g, 'wall', { pos: [0.64, 1.4, -0.02], target: [0.68, 1.4, WALL_Z] });
  }

  // ---------- Clavier de piano → Loisirs (les touches jouent) ----------
  {
    const g = new THREE.Group(); g.position.set(0.05, DESK_Y, 0.06);
    g.add(box(0.4, 0.022, 0.12, charcoal(), 0, 0.011, 0));
    g.add(box(0.4, 0.012, 0.025, charcoal(), 0, 0.028, -0.048));
    g.add(box(0.06, 0.002, 0.006, mat(PALETTE.accent), 0.13, 0.035, -0.048));
    const white = mat(PALETTE.cream, { roughness: 0.35 }), black = mat(PALETTE.charcoal, { roughness: 0.35 });
    const whites = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24];
    const kw = 0.025, x0 = -((whites.length - 1) * kw) / 2;
    whites.forEach((semi, i) => {
      const k = box(kw - 0.002, 0.008, 0.085, white, x0 + i * kw, 0.026, 0.012);
      k.userData.note = 60 + semi; g.add(k);
    });
    [1, 3, 6, 8, 10, 13, 15, 18, 20, 22].forEach((semi) => {
      const wi = whites.findIndex((w) => w > semi);
      const k = box(0.014, 0.01, 0.05, black, x0 + (wi - 0.5) * kw, 0.032, -0.006);
      k.userData.note = 60 + semi; g.add(k);
    });
    add('loisirs', g, 'lift', { pos: [0.07, 1.02, 0.42], target: [0.05, 0.78, 0.05] });
  }

  return objects;
}
