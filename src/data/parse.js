// Analyse des fichiers bruts (texte) en objets JavaScript, avec erreurs lisibles.
import {
  validateProfile, validateSkills, validateEducation, validateProjects,
  validateExperiences, validateCareer, validateHobbies, validateLinks,
} from './schema.js';

const LIST_FIELDS = ['langues', 'interets'];

/** profile.md : en-tête « clé: valeur » entre deux lignes --- puis la bio en texte libre. */
export function parseProfile(md) {
  const text = String(md).replace(/\r\n/g, '\n');
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error("profile.md : l'en-tête doit commencer et finir par une ligne « --- ».");
  const meta = {};
  m[1].split('\n').forEach((line, i) => {
    if (!line.trim() || line.trim().startsWith('#')) return;
    const k = line.indexOf(':');
    if (k < 0) throw new Error(`profile.md, ligne ${i + 2} : « ${line.trim()} » doit avoir la forme « clé: valeur ».`);
    const key = line.slice(0, k).trim(), value = line.slice(k + 1).trim();
    meta[key] = LIST_FIELDS.includes(key) ? value.split(',').map((s) => s.trim()).filter(Boolean) : value;
  });
  const bio = m[2].trim().split(/\n\s*\n/).map((p) => p.replace(/\n/g, ' ').trim()).filter(Boolean);
  return { ...meta, bio };
}

function parseJson(name, raw) {
  try {
    return JSON.parse(raw);
  } catch (e) {
    // retrouve la ligne de l'erreur à partir de la position, si le moteur la donne
    const pos = Number((e.message.match(/position (\d+)/) || [])[1]);
    const line = Number.isFinite(pos) ? String(raw).slice(0, pos).split('\n').length : null;
    throw new Error(`${name} : JSON invalide${line ? ` vers la ligne ${line}` : ''} (${e.message}).`);
  }
}

/**
 * Transforme les textes bruts en données validées.
 * @param {Record<string,string>} raw  contenu des fichiers (profile.md, skills.json, ...)
 * @returns {{ data: object, errors: string[] }}
 */
export function parseAll(raw) {
  const errors = [];
  const data = {};
  const steps = [
    ['profile', 'profile.md', () => parseProfile(raw['profile.md']), validateProfile],
    ['skills', 'skills.json', () => parseJson('skills.json', raw['skills.json']), validateSkills],
    ['education', 'education.json', () => parseJson('education.json', raw['education.json']), validateEducation],
    ['projects', 'projects.json', () => parseJson('projects.json', raw['projects.json']), validateProjects],
    ['experiences', 'experiences.json', () => parseJson('experiences.json', raw['experiences.json']), validateExperiences],
    ['career', 'career.json', () => parseJson('career.json', raw['career.json']), validateCareer],
    ['hobbies', 'hobbies.json', () => parseJson('hobbies.json', raw['hobbies.json']), validateHobbies],
  ];
  for (const [key, file, parse, validate] of steps) {
    if (raw[file] === undefined) { errors.push(`${file} : fichier introuvable dans le dossier data/.`); continue; }
    try {
      data[key] = parse();
      errors.push(...validate(data[key]));
    } catch (e) {
      errors.push(e.message);
    }
  }
  if (!errors.length) errors.push(...validateLinks(data));
  return { data, errors };
}
