import fs from 'node:fs/promises';
import path from 'node:path';
import { codeFile, inputFile } from './paths.js';

const TEMPLATE = 'export default (input) => {\n\n}\n';
const USER_AGENT = 'aoc-local-runner';

const createIfAbsent = async (file, content) => {
  await fs.mkdir(path.dirname(file), { recursive: true });
  try {
    await fs.writeFile(file, content, { flag: 'wx' });
    return true;
  } catch (e) {
    if (e.code === 'EEXIST') return false;
    throw e;
  }
};

const download = async (file, { year, day }, { session, fetch }) => {
  if (!session || (await fs.stat(file)).size > 0) {
    return 'skipped';
  }
  try {
    const response = await fetch(`https://adventofcode.com/${year}/day/${day}/input`, {
      headers: { Cookie: `session=${session}`, 'User-Agent': USER_AGENT }
    });
    if (!response.ok) {
      return `HTTP ${response.status}`;
    }
    await fs.writeFile(file, (await response.text()).replace(/\n$/, ''));
    return 'ok';
  } catch (e) {
    return e.message;
  }
};

export const createDay = async (root, { year, day }, { session, fetch = globalThis.fetch } = {}) => {
  const real = inputFile(root, year, day, false);
  const files = [
    [codeFile(root, year, day, 1), TEMPLATE],
    [codeFile(root, year, day, 2), TEMPLATE],
    [inputFile(root, year, day, true), ''],
    [real, '']
  ];

  const created = [];
  const skipped = [];
  for (const [file, content] of files) {
    (await createIfAbsent(file, content) ? created : skipped).push(path.relative(root, file));
  }

  return { created, skipped, download: await download(real, { year, day }, { session, fetch }) };
};
