// Validation de la structure des fichiers de données.
// Chaque fonction renvoie une liste de messages lisibles (vide = tout va bien).

export const EVIDENCE_TYPES = ['cours', 'formation', 'certification', 'projet', 'expérience', 'bénévolat'];
export const EXPERIENCE_TYPES = ['pro', 'bénévolat'];

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isStr = (v) => typeof v === 'string' && v.trim() !== '';
const isStrOrNull = (v) => v === null || v === undefined || typeof v === 'string';
const isYear = (v) => Number.isInteger(v) && v > 1900 && v < 2200;
const isUrl = (v) => typeof v === 'string' && /^(https?:\/\/|mailto:)/.test(v);
const fmt = (v) => (v === undefined ? 'absent' : JSON.stringify(v));

function where(file, index, name) {
  const label = name ? ` « ${name} »` : '';
  return index === undefined ? file : `${file}, élément n°${index + 1}${label}`;
}

function checkEvidence(errors, ctx, evidence) {
  if (!Array.isArray(evidence)) {
    errors.push(`${ctx} : « evidence » doit être une liste (reçu ${fmt(evidence)}).`);
    return;
  }
  evidence.forEach((e, j) => {
    const c = `${ctx}, justification n°${j + 1}`;
    if (!isObj(e)) return errors.push(`${c} : doit être un objet { type, source, detail }.`);
    if (!EVIDENCE_TYPES.includes(e.type)) errors.push(`${c} : « type » doit valoir ${EVIDENCE_TYPES.join(', ')} (reçu ${fmt(e.type)}).`);
    if (!isStr(e.source)) errors.push(`${c} : « source » est obligatoire (ex. « Piano Transcriber »).`);
    if (!isStrOrNull(e.detail)) errors.push(`${c} : « detail » doit être un texte.`);
  });
}

export function validateProfile(p) {
  const errors = [];
  const f = 'profile.md';
  if (!isObj(p)) return [`${f} : contenu illisible.`];
  if (!isStr(p.nom)) errors.push(`${f} : le champ « nom » est obligatoire dans l'en-tête.`);
  ['github', 'linkedin'].forEach((k) => {
    if (p[k] && !isUrl(p[k])) errors.push(`${f} : « ${k} » doit être une URL complète commençant par https:// (reçu ${fmt(p[k])}).`);
  });
  if (p.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.email)) errors.push(`${f} : « email » n'a pas un format valide (reçu ${fmt(p.email)}).`);
  return errors;
}

export function validateSkills(list) {
  const f = 'skills.json';
  if (!Array.isArray(list)) return [`${f} : le fichier doit contenir une liste [ ... ].`];
  const errors = [];
  list.forEach((s, i) => {
    const ctx = where(f, i, s && s.name);
    if (!isObj(s)) return errors.push(`${ctx} : doit être un objet.`);
    if (!isStr(s.name)) errors.push(`${ctx} : « name » est obligatoire.`);
    if (!isStr(s.category)) errors.push(`${ctx} : « category » est obligatoire.`);
    if ('level' in s) errors.push(`${ctx} : « level » n'est pas utilisé, justifie plutôt la compétence dans « evidence ».`);
    checkEvidence(errors, ctx, s.evidence);
  });
  return errors;
}

export function validateEducation(list) {
  const f = 'education.json';
  if (!Array.isArray(list)) return [`${f} : le fichier doit contenir une liste [ ... ].`];
  const errors = [];
  list.forEach((e, i) => {
    const ctx = where(f, i, e && e.diplome);
    if (!isObj(e)) return errors.push(`${ctx} : doit être un objet.`);
    if (!isStr(e.etablissement)) errors.push(`${ctx} : « etablissement » est obligatoire.`);
    if (!isStr(e.diplome)) errors.push(`${ctx} : « diplome » est obligatoire.`);
    if (!isYear(e.debut)) errors.push(`${ctx} : « debut » doit être une année (ex. 2025), reçu ${fmt(e.debut)}.`);
    if (e.fin !== null && e.fin !== undefined && !isYear(e.fin)) errors.push(`${ctx} : « fin » doit être une année ou null (en cours), reçu ${fmt(e.fin)}.`);
    if (isYear(e.debut) && isYear(e.fin) && e.fin < e.debut) errors.push(`${ctx} : « fin » (${e.fin}) est avant « debut » (${e.debut}).`);
    if (!isStrOrNull(e.description)) errors.push(`${ctx} : « description » doit être un texte ou null.`);
    if (e.cours !== undefined && (!Array.isArray(e.cours) || !e.cours.every(isStr))) errors.push(`${ctx} : « cours » doit être une liste de textes.`);
  });
  return errors;
}

export function validateProjects(list) {
  const f = 'projects.json';
  if (!Array.isArray(list)) return [`${f} : le fichier doit contenir une liste [ ... ].`];
  const errors = [];
  list.forEach((p, i) => {
    const ctx = where(f, i, p && p.nom);
    if (!isObj(p)) return errors.push(`${ctx} : doit être un objet.`);
    if (!isStr(p.nom)) errors.push(`${ctx} : « nom » est obligatoire.`);
    if (!isStrOrNull(p.description)) errors.push(`${ctx} : « description » doit être un texte ou null.`);
    if (p.annee !== null && p.annee !== undefined && !isYear(p.annee)) errors.push(`${ctx} : « annee » doit être une année ou null, reçu ${fmt(p.annee)}.`);
    if (!Array.isArray(p.technologies) || !p.technologies.every(isStr)) errors.push(`${ctx} : « technologies » doit être une liste de textes.`);
    if (p.points !== undefined && (!Array.isArray(p.points) || !p.points.every(isStr))) errors.push(`${ctx} : « points » doit être une liste de textes.`);
    if (p.url !== null && p.url !== undefined && !isUrl(p.url)) errors.push(`${ctx} : « url » doit commencer par https:// (reçu ${fmt(p.url)}).`);
  });
  return errors;
}

export function validateExperiences(list) {
  const f = 'experiences.json';
  if (!Array.isArray(list)) return [`${f} : le fichier doit contenir une liste [ ... ].`];
  const errors = [];
  list.forEach((x, i) => {
    const ctx = where(f, i, x && x.titre);
    if (!isObj(x)) return errors.push(`${ctx} : doit être un objet.`);
    if (!isStr(x.titre)) errors.push(`${ctx} : « titre » est obligatoire.`);
    if (!isStr(x.organisation)) errors.push(`${ctx} : « organisation » est obligatoire.`);
    if (!EXPERIENCE_TYPES.includes(x.type)) errors.push(`${ctx} : « type » doit valoir ${EXPERIENCE_TYPES.join(' ou ')} (reçu ${fmt(x.type)}).`);
    if (!Array.isArray(x.missions) || !x.missions.every(isStr)) errors.push(`${ctx} : « missions » doit être une liste de textes.`);
    if (!Array.isArray(x.competences) || !x.competences.every(isStr)) errors.push(`${ctx} : « competences » doit être une liste de textes.`);
    ['dates', 'contexte', 'lienMetier', 'lieu'].forEach((k) => { if (!isStrOrNull(x[k])) errors.push(`${ctx} : « ${k} » doit être un texte ou null.`); });
  });
  return errors;
}

export function validateCareer(c) {
  const f = 'career.json';
  if (!isObj(c)) return [`${f} : le fichier doit contenir un objet { ... }.`];
  const errors = [];
  if (!isStr(c.objectif)) errors.push(`${f} : « objectif » est obligatoire.`);
  if (!isObj(c.metier)) errors.push(`${f} : « metier » doit être un objet { titre, description, domaines }.`);
  else {
    if (!isStr(c.metier.titre)) errors.push(`${f} : « metier.titre » est obligatoire.`);
    if (!Array.isArray(c.metier.domaines)) errors.push(`${f} : « metier.domaines » doit être une liste.`);
  }
  if (!Array.isArray(c.competencesRequises)) errors.push(`${f} : « competencesRequises » doit être une liste.`);
  else c.competencesRequises.forEach((r, i) => {
    const ctx = where(f + ' › competencesRequises', i, r && r.name);
    if (!isStr(r && r.name)) errors.push(`${ctx} : « name » est obligatoire.`);
    checkEvidence(errors, ctx, r && r.evidence);
  });
  if (!Array.isArray(c.plan)) errors.push(`${f} : « plan » doit être une liste (éventuellement vide).`);
  return errors;
}

export function validateHobbies(list) {
  const f = 'hobbies.json';
  if (!Array.isArray(list)) return [`${f} : le fichier doit contenir une liste [ ... ].`];
  const errors = [];
  list.forEach((h, i) => {
    const ctx = where(f, i, h && h.name);
    if (!isObj(h)) return errors.push(`${ctx} : doit être un objet.`);
    if (!isStr(h.name)) errors.push(`${ctx} : « name » est obligatoire.`);
    if (!isStrOrNull(h.description)) errors.push(`${ctx} : « description » doit être un texte ou null.`);
    checkEvidence(errors, ctx, h.evidence);
  });
  return errors;
}

/** Vérifie les références croisées : chaque compétence citée dans une expérience doit exister. */
export function validateLinks(data) {
  const names = new Set((data.skills || []).map((s) => s.name));
  const errors = [];
  (data.experiences || []).forEach((x, i) => (x.competences || []).forEach((c) => {
    if (!names.has(c)) errors.push(`${where('experiences.json', i, x.titre)} : la compétence « ${c} » n'existe pas dans skills.json.`);
  }));
  return errors;
}
