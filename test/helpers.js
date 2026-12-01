import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export const tempRoot = () => fs.mkdtemp(path.join(os.tmpdir(), 'aoc-test-'));

export const write = async (root, relative, content) => {
  const file = path.join(root, relative);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, content);
  return file;
};

export const read = (root, relative) => fs.readFile(path.join(root, relative), 'utf8');
