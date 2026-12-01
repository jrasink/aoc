import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pad, codeFile, inputFile, outputFile, listYears, listDays } from '../lib/paths.js';

const makeRoot = async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'aoc-paths-'));
  await fs.mkdir(path.join(root, '2024/01/code'), { recursive: true });
  await fs.mkdir(path.join(root, '2024/02/code'), { recursive: true });
  await fs.mkdir(path.join(root, '2024/03/code'), { recursive: true });
  await fs.mkdir(path.join(root, '2023'), { recursive: true });
  await fs.mkdir(path.join(root, 'docs'), { recursive: true });
  await fs.writeFile(path.join(root, '2024/01/code/part-1.js'), '');
  await fs.writeFile(path.join(root, '2024/03/code/part-2.js'), '');
  return root;
};

test('pad zero-pads the day', () => {
  assert.equal(pad(3), '03');
  assert.equal(pad(12), '12');
});

test('file helpers follow the year/day layout', () => {
  assert.equal(codeFile('/r', 2024, 3, 2), path.join('/r', '2024/03/code/part-2.js'));
  assert.equal(inputFile('/r', 2024, 3, true), path.join('/r', '2024/03/input/test'));
  assert.equal(inputFile('/r', 2024, 3, false), path.join('/r', '2024/03/input/real'));
  assert.equal(outputFile('/r', 2024, 12, 1), path.join('/r', '2024/12/output/part-1.json'));
});

test('listYears returns only four-digit folders, ascending', async () => {
  const root = await makeRoot();
  assert.deepEqual(await listYears(root), [2023, 2024]);
});

test('listDays returns days that have solution code, ascending', async () => {
  const root = await makeRoot();
  assert.deepEqual(await listDays(root, 2024), [1, 3]);
  assert.deepEqual(await listDays(root, 2023), []);
  assert.deepEqual(await listDays(root, 2019), []);
});
