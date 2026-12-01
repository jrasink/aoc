import fs from 'node:fs/promises';
import path from 'node:path';

export const pad = (day) => String(day).padStart(2, '0');

const dayDir = (root, year, day) => path.join(root, String(year), pad(day));

export const codeFile = (root, year, day, part) => path.join(dayDir(root, year, day), 'code', `part-${part}.js`);

export const inputFile = (root, year, day, test) => path.join(dayDir(root, year, day), 'input', test ? 'test' : 'real');

export const outputFile = (root, year, day, part) => path.join(dayDir(root, year, day), 'output', `part-${part}.json`);

const exists = (file) => fs.access(file).then(() => true, () => false);

const numberedFolders = async (dir, pattern) => {
  const entries = await fs.readdir(dir, { withFileTypes: true }).catch(() => []);
  return entries
    .filter((e) => e.isDirectory() && pattern.test(e.name))
    .map((e) => parseInt(e.name, 10))
    .sort((a, b) => a - b);
};

export const listYears = (root) => numberedFolders(root, /^\d{4}$/);

export const listDays = async (root, year) => {
  const days = await numberedFolders(path.join(root, String(year)), /^\d{2}$/);
  const hasCode = await Promise.all(days.map(async (day) =>
    await exists(codeFile(root, year, day, 1)) || await exists(codeFile(root, year, day, 2))));
  return days.filter((_, i) => hasCode[i]);
};
