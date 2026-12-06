// Charge le contenu du dossier data/ (intégré au build par Vite) et le valide.
import { parseAll } from './parse.js';

import profile from '../../data/profile.md?raw';
import skills from '../../data/skills.json?raw';
import education from '../../data/education.json?raw';
import projects from '../../data/projects.json?raw';
import experiences from '../../data/experiences.json?raw';
import career from '../../data/career.json?raw';
import hobbies from '../../data/hobbies.json?raw';

export function loadData() {
  return parseAll({
    'profile.md': profile,
    'skills.json': skills,
    'education.json': education,
    'projects.json': projects,
    'experiences.json': experiences,
    'career.json': career,
    'hobbies.json': hobbies,
  });
}
