import { parse, UsageError } from './args.js';
import { pad, listYears, listDays } from './paths.js';
import { runPart, MissingError } from './run.js';
import { record, statsTable, formatResult, formatTime } from './results.js';
import { createDay } from './scaffold.js';

const HELP = `Advent of Code runner

  aoc new   [year] [day]          create a day's files (default: today)
  aoc run   [year] [day] [part]   run solutions
              -t, --test          use the test input; nothing is recorded
  aoc stats [year]                table of recorded answers and timings
  aoc help

run widens as arguments are dropped: no part runs both parts, no day runs
the whole year, no arguments runs today.`;

const label = ({ year, day, part }) => `${year} day ${pad(day)} part ${part}`;

const targets = async (root, { year, day, part }) => {
  const days = day === undefined ? await listDays(root, year) : [day];
  const parts = part === undefined ? [1, 2] : [part];
  return days.flatMap((d) => parts.map((p) => ({ year, day: d, part: p })));
};

const run = async (root, args, { log, error }) => {
  const list = await targets(root, args);
  if (!list.length) {
    error(`No days found for ${args.year}.`);
    return 1;
  }
  if (args.test) {
    log('Using test input; nothing is recorded.');
  }

  let failed = 0;
  const reported = new Set();
  const reportOnce = (message) => {
    if (!reported.has(message)) error(message);
    reported.add(message);
  };

  for (const target of list) {
    try {
      const { result, time } = await runPart(root, { ...target, test: args.test });
      let note = '';
      if (!args.test) {
        const { changed, previous } = await record(root, target, { result, time });
        if (changed) note = `   answer changed (was ${formatResult(previous.result)})`;
      }
      log(`${label(target)}   ${formatResult(result).padEnd(16)} ${formatTime(time).padStart(10)}${note}`);
    } catch (e) {
      failed += 1;
      if (e instanceof MissingError) {
        reportOnce(e.message);
      } else {
        error(`${label(target)}   failed\n${e?.stack ?? e}`);
      }
    }
  }

  if (failed && args.day === undefined) {
    error(`${failed} of ${list.length} failed.`);
  }
  return failed ? 1 : 0;
};

const create = async (root, { year, day }, { session, fetch, log, error }) => {
  const { created, skipped, download } = await createDay(root, { year, day }, { session, fetch });
  created.forEach((file) => log(`created  ${file}`));
  skipped.forEach((file) => log(`exists   ${file}`));
  if (download === 'ok') {
    log('Downloaded the real input.');
  } else if (download !== 'skipped') {
    error(`Input not downloaded: ${download}`);
  }
  return 0;
};

const stats = async (root, { year }, { log, error }) => {
  const shown = year ?? (await listYears(root)).at(-1);
  if (shown === undefined) {
    error('No years found.');
    return 1;
  }
  log(`${shown}\n${await statsTable(root, shown)}`);
  return 0;
};

export const main = async (root, argv, { now = new Date(), session, fetch, log = console.log, error = console.error } = {}) => {
  let args;
  try {
    args = parse(argv, now);
  } catch (e) {
    if (!(e instanceof UsageError)) throw e;
    error(`${e.message}\nTry: aoc help`);
    return 1;
  }

  switch (args.command) {
    case 'run': return run(root, args, { log, error });
    case 'new': return create(root, args, { session, fetch, log, error });
    case 'stats': return stats(root, args, { log, error });
    default:
      log(HELP);
      return 0;
  }
};
