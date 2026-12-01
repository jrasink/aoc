import fs from 'node:fs/promises';
import path from 'node:path';
import { outputFile, listDays, pad } from './paths.js';

const normalise = (result) => (typeof result === 'bigint' ? String(result) : result);

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export const readResult = async (root, year, day, part) => {
  try {
    return JSON.parse(await fs.readFile(outputFile(root, year, day, part), 'utf8'));
  } catch (e) {
    if (e.code === 'ENOENT') return null;
    throw e;
  }
};

export const record = async (root, { year, day, part }, { time, result }) => {
  const next = { time, result: normalise(result) };
  const previous = await readResult(root, year, day, part);

  // An unsolved part returns nothing: there is no answer to record or to replace.
  if (next.result === undefined) {
    return { written: false, changed: false, previous };
  }

  const differs = previous !== null && !same(previous.result, next.result);
  const changed = differs && previous.result !== undefined;
  const written = previous === null || differs || time < previous.time;

  if (written) {
    const file = outputFile(root, year, day, part);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, JSON.stringify(next, null, 4));
  }

  return { written, changed, previous };
};

export const formatTime = (ms) => (ms < 1000 ? `${ms.toFixed(1)} ms` : `${(ms / 1000).toFixed(2)} s`);

export const formatResult = (result) => {
  const value = normalise(result);
  return typeof value === 'string' ? value : JSON.stringify(value) ?? '-';
};

export const statsTable = async (root, year) => {
  const days = await listDays(root, year);
  if (!days.length) {
    return `No days found for ${year}.`;
  }

  let total = 0;
  const cells = (r) => {
    if (r === null) return ['-', '-'];
    total += r.time;
    return [formatResult(r.result), formatTime(r.time)];
  };

  const rows = [['day', 'part 1', 'time', 'part 2', 'time']];
  for (const day of days) {
    rows.push([pad(day), ...cells(await readResult(root, year, day, 1)), ...cells(await readResult(root, year, day, 2))]);
  }
  rows.push(['total', '', '', '', formatTime(total)]);

  const widths = rows[0].map((_, i) => Math.max(...rows.map((r) => r[i].length)));
  const align = (text, i) => (i === 2 || i === 4 ? text.padStart(widths[i]) : text.padEnd(widths[i]));
  return rows.map((r) => r.map(align).join('  ').trimEnd()).join('\n');
};
