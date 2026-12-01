import test from 'node:test';
import assert from 'node:assert/strict';
import { runPart, MissingError } from '../lib/run.js';
import { tempRoot, write } from './helpers.js';

const LENGTH = 'export default (input) => input.length;\n';

const day = async ({ code = LENGTH, real = 'abc\n', test: testInput = 'ab' } = {}) => {
  const root = await tempRoot();
  await write(root, '2024/01/code/part-1.js', code);
  if (real !== null) await write(root, '2024/01/input/real', real);
  if (testInput !== null) await write(root, '2024/01/input/test', testInput);
  return root;
};

const target = { year: 2024, day: 1, part: 1, test: false };

test('passes the real input to the solution untrimmed', async () => {
  const { result } = await runPart(await day(), target);
  assert.equal(result, 4);
});

test('an empty input file is passed through as an empty string', async () => {
  const { result } = await runPart(await day({ real: '' }), target);
  assert.equal(result, 0);
});

test('the test flag reads the test input', async () => {
  const { result } = await runPart(await day(), { ...target, test: true });
  assert.equal(result, 2);
});

test('async solutions are awaited', async () => {
  const root = await day({ code: 'export default async (input) => { await null; return `got ${input}`; };\n', real: 'x' });
  const { result } = await runPart(root, target);
  assert.equal(result, 'got x');
});

test('reports the elapsed time as a number of milliseconds', async () => {
  const { time } = await runPart(await day(), target);
  assert.equal(typeof time, 'number');
  assert.ok(time >= 0);
  assert.equal(time, Math.round(time * 1000) / 1000);
});

test('missing code says how to create it', async () => {
  const root = await day();
  await assert.rejects(runPart(root, { ...target, part: 2 }), (e) =>
    e instanceof MissingError && /Missing 2024\/01\/code\/part-2\.js/.test(e.message) && /aoc new 2024 1/.test(e.message));
});

test('missing input says how to create it', async () => {
  const root = await day({ real: null });
  await assert.rejects(runPart(root, target), (e) =>
    e instanceof MissingError && /Missing 2024\/01\/input\/real/.test(e.message));
});

test('an error thrown by the solution is passed on as is', async () => {
  const root = await day({ code: 'export default () => { throw new RangeError("boom"); };\n' });
  await assert.rejects(runPart(root, target), RangeError);
});
