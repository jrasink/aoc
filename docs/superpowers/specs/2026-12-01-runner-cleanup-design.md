# AoC runner cleanup — design

2026-12-01

## Intent

Make the runner pleasant to use for Advent of Code 2026. It runs solutions on
one local machine and tracks answers and timings. It is not meant to be
production-grade.

## Goals

- A shorter, friendlier command line that defaults to today's puzzle.
- Fix the things that break today (see "Problems fixed").
- Runner code that is small and easy to read.
- A way to see answers and timings at a glance.

## Non-goals

- No change to the solution contract: `export default (input) => answer`.
- No change to the folder layout (`<year>/<day>/code|input|output`); 396
  existing files depend on it.
- No rewrite of existing solutions, no shared helper library for them.
- No dependencies, no build step, no TypeScript.

## Anti-goals

- Any existing solution producing a different answer than the one recorded.
- Losing or overwriting solution code or inputs.

## Approaches

1. Tidy in place: one `main.js`, reshaped commands. Least change, but parsing,
   paths, running and recording stay tangled in one file.
2. **Small modules, no dependencies (chosen).** Thin `main.js` over a few short
   files in `lib/`, using Node 24 built-ins (`util.parseArgs`, `node:test`,
   `fetch`). Chosen by Claude; Justin left the how open.
3. Proper tooling (TypeScript, CLI library, test framework). Too heavy for a
   local-only tool.

## Command line

```
aoc new   [year] [day]          create a day's files (default: today)
aoc run   [year] [day] [part]   run solutions
            -t, --test          use the test input; nothing is recorded
aoc stats [year]                table of recorded answers and timings
aoc help
```

- `run` widens as arguments are dropped: no part runs both parts, no day runs
  the whole year, no arguments runs today (both parts). Outside December,
  no-argument commands ask for a year and day instead of guessing.
- Running a whole year runs the days that exist on disk rather than counting
  to 25, and carries on past a missing or failing part, reporting it at the end.
- `aoc` is made available with a one-time `npm link`; `node main.js ...` always
  works. The old `npm run part|day|year|init` scripts are removed.

Example:

```
$ aoc run 2025 12
2025 day 12 part 1   443        7.3 ms
2025 day 12 part 2   42         0.2 ms

$ aoc stats 2025
day  part 1            time     part 2            time
 01  1234            1.2 ms     5678            3.4 ms
 ...
 12  443             7.3 ms     42              0.2 ms
total                                        812.0 ms
```

## Behaviour

- **new** never overwrites: files that exist are left alone and reported, so
  the y/n prompt goes away. If `AOC_SESSION` is set in a git-ignored `.env`, it
  downloads the real input (once; never re-fetched if the file has content).
  Without it, it creates an empty input file as today. The request identifies
  itself with a generic client name only.
- **Recording**: `output/part-N.json` keeps its current `{ time, result }`
  shape. It is rewritten only when the answer changes or the run is faster, so
  re-running no longer dirties git with timing noise; `time` becomes "best
  time". If an answer differs from the recorded one, the run says so and shows
  the old value.
- **Errors** print one readable line (unknown command, bad day, missing input)
  instead of a stack trace; a solution that throws still shows its stack.

## Problems fixed

- `year` crashing at day 13 for 2025.
- `init` overwriting existing work.
- `--test` being swallowed by npm.
- Every run changing tracked output files.
- Duplicated validation, repeated day padding, unused options and parameters.

## Structure

```
main.js            entry: parse arguments, dispatch
lib/args.js        arguments -> { command, year, day, part, test }
lib/paths.js       where a day's files live
lib/run.js         load, time and run a part
lib/results.js     read/write output files, stats table
lib/scaffold.js    new: create files, optional input download
test/              node:test tests for args and results rules
```

## Housekeeping

- Add `.gitignore` (`.env`, `node_modules`, `.DS_Store`).
- Delete `2023/08/part2-general.js` (cannot run: CommonJS, points at files that
  do not exist; stays in git history).
- Remove the empty, untracked `2015/04` to `2015/25` folders.
- Rewrite `readme.md` to cover all commands; trim `package.json`.
- Left alone: `2024/14/output/merry-xmas`, `2024/24/output/pattern`, and the
  committed puzzle inputs. Advent of Code asks that inputs not be shared
  publicly; untracking them is Justin's call and not part of this work.

## Checking it worked

- Unit tests pass (`node --test`).
- Re-run every solution that has a recorded answer (130 output files) and
  confirm each answer matches what is recorded.

## Left to the builder

Exact output formatting, internal function names, how many tests.
