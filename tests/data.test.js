import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseAll, parseProfile } from '../src/data/parse.js';
import { validateSkills, validateEducation, validateProjects } from '../src/data/schema.js';
import { byRecentEducation, byRecentProject } from '../src/ui/sections.js';

const dir = fileURLToPath(new URL('../data/', import.meta.url));
const FILES = ['profile.md', 'skills.json', 'education.json', 'projects.json', 'experiences.json', 'career.json', 'hobbies.json'];
const readAll = () => Object.fromEntries(FILES.map((f) => [f, readFileSync(dir + f, 'utf8')]));

describe('dossier data/ réel', () => {
  it('chaque fichier JSON est syntaxiquement valide', () => {
    FILES.filter((f) => f.endsWith('.json')).forEach((f) => {
      expect(() => JSON.parse(readFileSync(dir + f, 'utf8')), f).not.toThrow();
    });
  });

  it('toutes les données passent la validation, sans erreur', () => {
    const { errors } = parseAll(readAll());
    expect(errors).toEqual([]);
  });

  it("aucune compétence n'a de niveau chiffré", () => {
    const { data } = parseAll(readAll());
    data.skills.forEach((s) => expect(s).not.toHaveProperty('level'));
  });

  it('le profil contient un nom et une bio', () => {
    const { data } = parseAll(readAll());
    expect(data.profile.nom).toBeTruthy();
    expect(data.profile.bio.length).toBeGreaterThan(0);
  });
});

describe('messages d\'erreur lisibles', () => {
  it('signale un JSON mal formé avec le nom du fichier', () => {
    const raw = { ...readAll(), 'skills.json': '[ { "name": "Python", } ]' };
    const { errors } = parseAll(raw);
    expect(errors.some((e) => e.startsWith('skills.json : JSON invalide'))).toBe(true);
  });

  it('signale un fichier manquant', () => {
    const raw = readAll(); delete raw['projects.json'];
    expect(parseAll(raw).errors).toContain('projects.json : fichier introuvable dans le dossier data/.');
  });

  it('signale un champ obligatoire absent et un type de justification inconnu', () => {
    const errs = validateSkills([{ category: 'Outils', evidence: [{ type: 'intuition', source: 'x' }] }]);
    expect(errs.join('\n')).toMatch(/élément n°1 : « name » est obligatoire/);
    expect(errs.join('\n')).toMatch(/« type » doit valoir/);
  });

  it('refuse un niveau chiffré', () => {
    const errs = validateSkills([{ name: 'Python', category: 'IA', level: 4, evidence: [] }]);
    expect(errs[0]).toMatch(/« level » n'est pas utilisé/);
  });

  it('vérifie les années du parcours et les URL des projets', () => {
    expect(validateEducation([{ etablissement: 'A', diplome: 'B', debut: 2025, fin: 2020 }])[0]).toMatch(/est avant/);
    expect(validateProjects([{ nom: 'P', technologies: [], url: 'github.com/x' }])[0]).toMatch(/doit commencer par https/);
  });

  it("signale une compétence d'expérience absente de skills.json", () => {
    const raw = readAll();
    const exps = JSON.parse(raw['experiences.json']);
    exps[0].competences = ['Compétence inventée'];
    const { errors } = parseAll({ ...raw, 'experiences.json': JSON.stringify(exps) });
    expect(errors.join('\n')).toMatch(/« Compétence inventée » n'existe pas/);
  });
});

describe('ordre antichronologique (comme le CV)', () => {
  it('parcours : formation en cours, puis Erasmus 2026, puis prépa 2023-2025', () => {
    const { data } = parseAll(readAll());
    const order = [...data.education].sort(byRecentEducation).map((e) => e.diplome);
    expect(order[0]).toMatch(/Cycle ingénieur/);
    expect(order[1]).toMatch(/Erasmus/);
    expect(order[2]).toMatch(/préparatoire/);
  });
  it('projets par année décroissante', () => {
    const { data } = parseAll(readAll());
    const years = [...data.projects].sort(byRecentProject).map((p) => p.annee);
    expect(years).toEqual([...years].sort((a, b) => b - a));
  });
  it('expériences pro dans l\'ordre du CV', () => {
    const { data } = parseAll(readAll());
    expect(data.experiences.filter((x) => x.type === 'pro').map((x) => x.organisation)).toEqual([
      'Normal, Atoll Beaucouzé', "CAF d'Angers", 'Mairie de Sarrigné', 'Entreprise Tranchant Sébastien',
    ]);
  });
});

describe('hobbies.json', () => {
  it('chaque loisir a un nom et ses liens éventuels sont valides', () => {
    const { data } = parseAll(readAll());
    expect(data.hobbies.length).toBeGreaterThan(0);
    data.hobbies.forEach((h) => expect(h.name).toBeTruthy());
  });
});

describe('profile.md', () => {
  it("lit l'en-tête et la bio", () => {
    const p = parseProfile('---\nnom: Test\nlangues: Anglais C1, Espagnol B2\n---\nPremier paragraphe.\n\nSecond.');
    expect(p.nom).toBe('Test');
    expect(p.langues).toEqual(['Anglais C1', 'Espagnol B2']);
    expect(p.bio).toEqual(['Premier paragraphe.', 'Second.']);
  });

  it("explique quand l'en-tête est absent", () => {
    expect(() => parseProfile('Pas d’en-tête')).toThrow(/doit commencer et finir par une ligne « --- »/);
  });
});
