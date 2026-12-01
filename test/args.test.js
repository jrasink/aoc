import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, UsageError } from '../lib/args.js';

const dec3 = new Date(2026, 11, 3);
const dec26 = new Date(2026, 11, 26);
const jul = new Date(2026, 6, 1);

test('run with no arguments means today in December', () => {
  assert.deepEqual(parse(['run'], dec3), { command: 'run', year: 2026, day: 3, part: undefined, test: false });
});

test('run with no arguments outside puzzle days is a usage error', () => {
  assert.throws(() => parse(['run'], jul), UsageError);
  assert.throws(() => parse(['run'], jul), /Not in December/);
  assert.throws(() => parse(['run'], dec26), UsageError);
});

test('run takes year, day, part and the test flag', () => {
  assert.deepEqual(parse(['run', '2025', '12', '2', '-t'], jul), { command: 'run', year: 2025, day: 12, part: 2, test: true });
  assert.equal(parse(['run', '--test', '2025', '12'], jul).test, true);
});

test('run with only a year means the whole year', () => {
  assert.deepEqual(parse(['run', '2025'], jul), { command: 'run', year: 2025, day: undefined, part: undefined, test: false });
});

test('new defaults to today', () => {
  assert.deepEqual(parse(['new'], dec3), { command: 'new', year: 2026, day: 3, part: undefined, test: false });
});

test('new takes year and day, nothing else', () => {
  assert.deepEqual(parse(['new', '2025', '4'], jul), { command: 'new', year: 2025, day: 4, part: undefined, test: false });
  assert.throws(() => parse(['new', '2025'], jul), UsageError);
  assert.throws(() => parse(['new', '2025', '4', '1'], jul), UsageError);
  assert.throws(() => parse(['new'], jul), /Not in December/);
});

test('stats takes an optional year only', () => {
  assert.deepEqual(parse(['stats'], jul), { command: 'stats', year: undefined, day: undefined, part: undefined, test: false });
  assert.equal(parse(['stats', '2024'], jul).year, 2024);
  assert.throws(() => parse(['stats', '2024', '1'], jul), UsageError);
});

test('help is the default and has flag forms', () => {
  assert.equal(parse([], jul).command, 'help');
  assert.equal(parse(['help'], jul).command, 'help');
  assert.equal(parse(['-h'], jul).command, 'help');
  assert.equal(parse(['--help'], jul).command, 'help');
});

test('invalid numbers are named in the error', () => {
  assert.throws(() => parse(['run', '12'], jul), /Not a valid year: '12'/);
  assert.throws(() => parse(['run', '2027'], jul), UsageError);
  assert.throws(() => parse(['run', '2014'], jul), UsageError);
  assert.throws(() => parse(['run', '2025', '26'], jul), /Not a valid day: '26'/);
  assert.throws(() => parse(['run', '2025', '0'], jul), /Not a valid day/);
  assert.throws(() => parse(['run', '2025', '1', '3'], jul), /Not a valid part: '3'/);
  assert.throws(() => parse(['run', '2025', '1x'], jul), /Not a valid day: '1x'/);
  assert.throws(() => parse(['run', '2025', '1', '1', '9'], jul), UsageError);
});

test('the test flag belongs to run only', () => {
  assert.throws(() => parse(['stats', '--test'], jul), UsageError);
  assert.throws(() => parse(['new', '2025', '1', '-t'], jul), UsageError);
});

test('unknown commands and flags are usage errors', () => {
  assert.throws(() => parse(['frobnicate'], jul), /Unknown command 'frobnicate'/);
  assert.throws(() => parse(['run', '--fast'], jul), UsageError);
});
