import { parseArgs } from 'node:util';

export class UsageError extends Error {}

const COMMANDS = ['new', 'run', 'stats', 'help'];
const FIRST_YEAR = 2015;
const LAST_DAY = 25;

const number = (name, text, min, max) => {
  const n = /^\d+$/.test(text) ? parseInt(text, 10) : NaN;
  if (!(n >= min && n <= max)) {
    throw new UsageError(`Not a valid ${name}: '${text}'`);
  }
  return n;
};

const today = (now) => {
  if (now.getMonth() !== 11) {
    throw new UsageError('Not in December: give a year and day.');
  }
  if (now.getDate() > LAST_DAY) {
    throw new UsageError('No puzzle today: give a year and day.');
  }
  return { year: now.getFullYear(), day: now.getDate() };
};

const readFlags = (argv) => {
  try {
    return parseArgs({
      args: argv,
      allowPositionals: true,
      strict: true,
      options: {
        test: { type: 'boolean', short: 't', default: false },
        help: { type: 'boolean', short: 'h', default: false }
      }
    });
  } catch (e) {
    throw new UsageError(e.message);
  }
};

export const parse = (argv, now = new Date()) => {
  const { values, positionals } = readFlags(argv);
  const [command = 'help', ...rest] = positionals;

  if (values.help || command === 'help') {
    return { command: 'help' };
  }
  if (!COMMANDS.includes(command)) {
    throw new UsageError(`Unknown command '${command}'`);
  }
  if (values.test && command !== 'run') {
    throw new UsageError(`--test only applies to 'run'`);
  }

  const limit = { run: 3, new: 2, stats: 1 }[command];
  if (rest.length > limit) {
    throw new UsageError(`Too many arguments for '${command}'`);
  }
  if (command === 'new' && rest.length === 1) {
    throw new UsageError(`'new' needs both a year and a day, or neither for today`);
  }

  const [y, d, p] = rest;
  let year = y === undefined ? undefined : number('year', y, FIRST_YEAR, now.getFullYear());
  let day = d === undefined ? undefined : number('day', d, 1, LAST_DAY);
  const part = p === undefined ? undefined : number('part', p, 1, 2);

  if (year === undefined && command !== 'stats') {
    ({ year, day } = today(now));
  }

  return { command, year, day, part, test: values.test };
};
