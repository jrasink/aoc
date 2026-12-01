import test from 'node:test';
import assert from 'node:assert/strict';
import { readResult, record, statsTable, formatResult } from '../lib/results.js';
import { tempRoot, write, read } from './helpers.js';

const target = { year: 2024, day: 1, part: 1 };
const FILE = '2024/01/output/part-1.json';

test('readResult is null when nothing is recorded', async () => {
  assert.equal(await readResult(await tempRoot(), 2024, 1, 1), null);
});

test('the first run is written in the existing file format', async () => {
  const root = await tempRoot();
  const outcome = await record(root, target, { time: 5, result: 443 });
  assert.deepEqual(outcome, { written: true, changed: false, previous: null });
  assert.equal(await read(root, FILE), JSON.stringify({ time: 5, result: 443 }, null, 4));
  assert.deepEqual(await readResult(root, 2024, 1, 1), { time: 5, result: 443 });
});

test('a slower run with the same answer changes nothing', async () => {
  const root = await tempRoot();
  await record(root, target, { time: 5, result: 443 });
  const before = await read(root, FILE);
  const outcome = await record(root, target, { time: 9, result: 443 });
  assert.equal(outcome.written, false);
  assert.equal(outcome.changed, false);
  assert.equal(await read(root, FILE), before);
});

test('a faster run with the same answer records the better time', async () => {
  const root = await tempRoot();
  await record(root, target, { time: 5, result: 443 });
  const outcome = await record(root, target, { time: 2, result: 443 });
  assert.equal(outcome.written, true);
  assert.equal(outcome.changed, false);
  assert.deepEqual(await readResult(root, 2024, 1, 1), { time: 2, result: 443 });
});

test('a different answer is recorded and reported with the old one', async () => {
  const root = await tempRoot();
  await record(root, target, { time: 5, result: 443 });
  const outcome = await record(root, target, { time: 9, result: 444 });
  assert.equal(outcome.written, true);
  assert.equal(outcome.changed, true);
  assert.equal(outcome.previous.result, 443);
  assert.deepEqual(await readResult(root, 2024, 1, 1), { time: 9, result: 444 });
});

test('a BigInt answer is stored as a string and compares equal to itself', async () => {
  const root = await tempRoot();
  await record(root, target, { time: 5, result: 10n });
  assert.deepEqual(await readResult(root, 2024, 1, 1), { time: 5, result: '10' });
  const again = await record(root, target, { time: 9, result: 10n });
  assert.equal(again.changed, false);
  assert.equal(again.written, false);
});

test('an undefined answer is not recorded', async () => {
  const root = await tempRoot();
  const outcome = await record(root, target, { time: 5, result: undefined });
  assert.deepEqual(outcome, { written: false, changed: false, previous: null });
  assert.equal(await readResult(root, 2024, 1, 1), null);
});

test('an undefined answer does not erase a recorded one', async () => {
  const root = await tempRoot();
  await record(root, target, { time: 5, result: 443 });
  const outcome = await record(root, target, { time: 1, result: undefined });
  assert.equal(outcome.written, false);
  assert.equal(outcome.changed, false);
  assert.deepEqual(await readResult(root, 2024, 1, 1), { time: 5, result: 443 });
});

test('formatResult shows a BigInt as plain digits', () => {
  assert.equal(formatResult(5n), '5');
  assert.equal(formatResult(5), '5');
  assert.equal(formatResult('abc'), 'abc');
  assert.equal(formatResult(undefined), '-');
});

test('statsTable lists each day with answers, times and a total', async () => {
  const root = await tempRoot();
  await write(root, '2024/01/code/part-1.js', '');
  await write(root, '2024/02/code/part-1.js', '');
  await record(root, { year: 2024, day: 1, part: 1 }, { time: 7.3, result: 111 });
  await record(root, { year: 2024, day: 1, part: 2 }, { time: 1240, result: 'abc' });
  await record(root, { year: 2024, day: 2, part: 1 }, { time: 0.5, result: 333 });
  const lines = (await statsTable(root, 2024)).split('\n');
  const row = (start) => lines.find((l) => l.trimStart().startsWith(start));
  assert.match(row('01'), /111\s+7\.3 ms\s+abc\s+1\.24 s/);
  assert.match(row('02'), /333\s+0\.5 ms\s+-\s+-/);
  assert.match(row('total'), /1\.25 s/);
});

test('statsTable says so when a year has no days', async () => {
  assert.match(await statsTable(await tempRoot(), 2024), /No days found for 2024/);
});
