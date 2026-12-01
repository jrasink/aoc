import test from 'node:test';
import assert from 'node:assert/strict';
import { createDay } from '../lib/scaffold.js';
import { tempRoot, write, read } from './helpers.js';

const target = { year: 2026, day: 3 };
const FILES = ['2026/03/code/part-1.js', '2026/03/code/part-2.js', '2026/03/input/test', '2026/03/input/real'];
const TEMPLATE = 'export default (input) => {\n\n}\n';

const stubFetch = (status, body) => {
  const calls = [];
  const fetch = async (url, options) => {
    calls.push({ url, options });
    return { ok: status === 200, status, text: async () => body };
  };
  return { fetch, calls };
};

test('creates the code and input files for a fresh day', async () => {
  const root = await tempRoot();
  const outcome = await createDay(root, target);
  assert.deepEqual(outcome.created.sort(), [...FILES].sort());
  assert.deepEqual(outcome.skipped, []);
  assert.equal(await read(root, FILES[0]), TEMPLATE);
  assert.equal(await read(root, FILES[1]), TEMPLATE);
  assert.equal(await read(root, FILES[2]), '');
  assert.equal(await read(root, FILES[3]), '');
});

test('never overwrites files that already exist', async () => {
  const root = await tempRoot();
  await createDay(root, target);
  await write(root, FILES[0], 'export default () => 42;\n');
  await write(root, FILES[2], 'my test input');
  const outcome = await createDay(root, target);
  assert.deepEqual(outcome.created, []);
  assert.deepEqual(outcome.skipped.sort(), [...FILES].sort());
  assert.equal(await read(root, FILES[0]), 'export default () => 42;\n');
  assert.equal(await read(root, FILES[2]), 'my test input');
});

test('without a session nothing is downloaded', async () => {
  const { fetch, calls } = stubFetch(200, 'x\n');
  const outcome = await createDay(await tempRoot(), target, { fetch });
  assert.equal(outcome.download, 'skipped');
  assert.equal(calls.length, 0);
});

test('with a session the real input is downloaded without its trailing newline', async () => {
  const root = await tempRoot();
  const { fetch, calls } = stubFetch(200, '1\n2\n');
  const outcome = await createDay(root, target, { session: 'abc123', fetch });
  assert.equal(outcome.download, 'ok');
  assert.equal(await read(root, FILES[3]), '1\n2');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://adventofcode.com/2026/day/3/input');
  assert.equal(calls[0].options.headers.Cookie, 'session=abc123');
  assert.equal(calls[0].options.headers['User-Agent'], 'aoc-local-runner');
});

test('an input that already has content is not downloaded again', async () => {
  const root = await tempRoot();
  await write(root, FILES[3], 'pasted by hand');
  const { fetch, calls } = stubFetch(200, 'other\n');
  const outcome = await createDay(root, target, { session: 'abc123', fetch });
  assert.equal(outcome.download, 'skipped');
  assert.equal(calls.length, 0);
  assert.equal(await read(root, FILES[3]), 'pasted by hand');
});

test('a failed download is reported and leaves the input empty for a retry', async () => {
  const root = await tempRoot();
  const { fetch } = stubFetch(404, 'Please don\'t repeatedly request this endpoint before it unlocks!');
  const outcome = await createDay(root, target, { session: 'abc123', fetch });
  assert.equal(outcome.download, 'HTTP 404');
  assert.equal(outcome.created.length, 4);
  assert.equal(await read(root, FILES[3]), '');
});

test('a network error is reported, not thrown', async () => {
  const root = await tempRoot();
  const fetch = async () => { throw new Error('getaddrinfo ENOTFOUND'); };
  const outcome = await createDay(root, target, { session: 'abc123', fetch });
  assert.match(outcome.download, /ENOTFOUND/);
  assert.equal(await read(root, FILES[3]), '');
});
