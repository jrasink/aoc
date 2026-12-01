import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { codeFile, inputFile } from './paths.js';

export class MissingError extends Error {}

const missing = (root, file, year, day) =>
  new MissingError(`Missing ${path.relative(root, file)}. Create it with: aoc new ${year} ${day}`);

const readInput = async (root, file, year, day) => {
  try {
    return (await fs.readFile(file)).toString();
  } catch (e) {
    if (e.code === 'ENOENT') throw missing(root, file, year, day);
    throw e;
  }
};

const loadSolution = async (root, file, year, day) => {
  try {
    await fs.access(file);
  } catch {
    throw missing(root, file, year, day);
  }
  const { default: solve } = await import(pathToFileURL(file).href);
  return solve;
};

export const runPart = async (root, { year, day, part, test }) => {
  const input = await readInput(root, inputFile(root, year, day, test), year, day);
  const solve = await loadSolution(root, codeFile(root, year, day, part), year, day);

  const start = performance.now();
  const result = await solve(input);
  const time = Math.round((performance.now() - start) * 1000) / 1000;

  return { result, time };
};
