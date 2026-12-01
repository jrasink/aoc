import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { main } from '../lib/cli.js';
import { readResult } from '../lib/results.js';
import { tempRoot, write, read } from './helpers.js';

const REPO = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const MAIN = path.join(REPO, 'main.js');
const jul = new Date(2026, 6, 1);

// Runs the command logic in-process against a root folder, capturing output.
const cli = async (root, argv, options = {}) => {
  const out = [];
  const err = [];
  const code = await main(root, argv, {
    now: jul,
    log: (line) => out.push(String(line)),
    error: (line) => err.push(String(line)),
    ...options
  });
  return { code, out: out.join('\n'), err: err.join('\n') };
};

// Runs the real entry point as a separate process.
const spawn = (args, cwd = REPO) => new Promise((resolve) => {
  execFile(process.execPath, [MAIN, ...args], { cwd }, (error, stdout, stderr) => {
    resolve({ code: error ? error.code : 0, stdout, stderr });
  });
});

const solution = (body) => `export default (input) => ${body};\n`;

const makeDay = async (root, day, { part1 = '1', part2 = '2', real = 'abc', testInput = 'ab' } = {}) => {
  const dd = String(day).padStart(2, '0');
  if (part1 !== null) await write(root, `2024/${dd}/code/part-1.js`, solution(part1));
  if (part2 !== null) await write(root, `2024/${dd}/code/part-2.js`, solution(part2));
  await write(root, `2024/${dd}/input/real`, real);
  await write(root, `2024/${dd}/input/test`, testInput);
};

test('run prints a line per part and records the results', async () => {
  const root = await tempRoot();
  await makeDay(root, 1, { part1: 'input.length', part2: '"xyz"' });
  const { code, out } = await cli(root, ['run', '2024', '1']);
  assert.equal(code, 0);
  assert.match(out, /2024 day 01 part 1\s+3\s+\d+\.\d ms/);
  assert.match(out, /2024 day 01 part 2\s+xyz\s+\d+\.\d ms/);
  assert.equal((await readResult(root, 2024, 1, 1)).result, 3);
  assert.equal((await readResult(root, 2024, 1, 2)).result, 'xyz');
});

test('run with a part runs only that part', async () => {
  const root = await tempRoot();
  await makeDay(root, 1);
  const { out } = await cli(root, ['run', '2024', '1', '2']);
  assert.doesNotMatch(out, /part 1/);
  assert.match(out, /part 2/);
  assert.equal(await readResult(root, 2024, 1, 1), null);
});

test('run --test uses the test input and records nothing', async () => {
  const root = await tempRoot();
  await makeDay(root, 1, { part1: 'input.length' });
  const { code, out } = await cli(root, ['run', '2024', '1', '1', '--test']);
  assert.equal(code, 0);
  assert.match(out, /part 1\s+2\s/);
  assert.match(out, /test input/);
  assert.equal(await readResult(root, 2024, 1, 1), null);
});

test('run points out an answer that differs from the recorded one', async () => {
  const root = await tempRoot();
  await makeDay(root, 1, { part1: 'input.length' });
  await cli(root, ['run', '2024', '1', '1']);
  await write(root, '2024/01/input/real', 'abcde');
  const { out } = await cli(root, ['run', '2024', '1', '1']);
  assert.match(out, /part 1\s+5\s.*answer changed \(was 3\)/);
});

test('a whole-year run carries on past failures and exits 1', async () => {
  const root = await tempRoot();
  await makeDay(root, 1, { part1: '(() => { throw new RangeError("boom"); })()' });
  await makeDay(root, 2, { part2: null });
  await makeDay(root, 3, { part1: '31', part2: '32' });
  const { code, out, err } = await cli(root, ['run', '2024']);
  assert.equal(code, 1);
  assert.match(err, /RangeError: boom/);
  assert.match(err, /Missing 2024\/02\/code\/part-2\.js/);
  assert.match(out, /2024 day 01 part 2\s+2\s/);
  assert.match(out, /2024 day 03 part 2\s+32\s/);
  assert.equal((await readResult(root, 2024, 3, 2)).result, 32);
  assert.match(err, /2 of 6 failed/);
});

test('a whole-year run with no days says so', async () => {
  const { code, err } = await cli(await tempRoot(), ['run', '2024']);
  assert.equal(code, 1);
  assert.match(err, /No days found for 2024/);
});

test('running today before its files exist prints one line suggesting aoc new', async () => {
  const { code, out, err } = await cli(await tempRoot(), ['run'], { now: new Date(2026, 11, 3) });
  assert.equal(code, 1);
  assert.equal(out, '');
  assert.equal(err, 'Missing 2026/03/input/real. Create it with: aoc new 2026 3');
});

test('an unsolved part shows a dash and records nothing', async () => {
  const root = await tempRoot();
  await makeDay(root, 1, { part2: 'undefined' });
  const { code, out } = await cli(root, ['run', '2024', '1']);
  assert.equal(code, 0);
  assert.match(out, /part 2\s+-\s/);
  assert.equal(await readResult(root, 2024, 1, 2), null);
});

test('usage errors are one line plus a pointer to help', async () => {
  const { code, err } = await cli(await tempRoot(), ['run', '2024', '99']);
  assert.equal(code, 1);
  assert.match(err, /Not a valid day: '99'/);
  assert.match(err, /Try: aoc help/);
});

test('new reports what it created and what it left alone', async () => {
  const root = await tempRoot();
  const first = await cli(root, ['new', '2024', '5']);
  assert.equal(first.code, 0);
  assert.match(first.out, /created\s+2024\/05\/code\/part-1\.js/);
  await write(root, '2024/05/code/part-1.js', solution('42'));
  const second = await cli(root, ['new', '2024', '5']);
  assert.match(second.out, /exists\s+2024\/05\/code\/part-1\.js/);
  assert.equal(await read(root, '2024/05/code/part-1.js'), solution('42'));
});

test('new passes the session on and reports a failed download', async () => {
  const root = await tempRoot();
  const fetch = async () => ({ ok: false, status: 400, text: async () => '' });
  const { code, out, err } = await cli(root, ['new', '2024', '5'], { session: 'abc', fetch });
  assert.equal(code, 0);
  assert.match(out, /created/);
  assert.match(err, /input not downloaded.*HTTP 400/i);
});

test('stats without a year shows the latest year on disk', async () => {
  const root = await tempRoot();
  await makeDay(root, 1);
  await write(root, '2023/01/code/part-1.js', solution('9'));
  await cli(root, ['run', '2024', '1']);
  const { code, out } = await cli(root, ['stats']);
  assert.equal(code, 0);
  assert.match(out, /2024/);
  assert.match(out, /01\s+1\s/);
});

test('help lists the commands', async () => {
  const { code, out } = await cli(await tempRoot(), ['help']);
  assert.equal(code, 0);
  for (const command of ['aoc new', 'aoc run', 'aoc stats', '--test']) {
    assert.ok(out.includes(command), command);
  }
});

test('entry point: help exits 0', async () => {
  const { code, stdout } = await spawn(['help']);
  assert.equal(code, 0);
  assert.match(stdout, /aoc run/);
});

test('entry point: an unknown command exits 1 without a stack trace', async () => {
  const { code, stderr } = await spawn(['frobnicate']);
  assert.equal(code, 1);
  assert.match(stderr, /Unknown command/);
  assert.doesNotMatch(stderr, /^\s+at /m);
});

test('entry point: works from another folder', async () => {
  const { code, stdout } = await spawn(['run', '2025', '12', '1', '--test'], os.homedir());
  assert.equal(code, 0);
  assert.match(stdout, /2025 day 12 part 1/);
});

test('entry point: a day that is not there suggests aoc new', async () => {
  const { code, stderr } = await spawn(['run', '2015', '20']);
  assert.equal(code, 1);
  assert.match(stderr, /Missing/);
  assert.match(stderr, /aoc new 2015 20/);
  assert.doesNotMatch(stderr, /^\s+at /m);
});

test('entry point: stats shows recorded answers', async () => {
  const { code, stdout } = await spawn(['stats', '2025']);
  assert.equal(code, 0);
  assert.match(stdout, /443/);
});
