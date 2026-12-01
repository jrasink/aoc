# AoC Runner Cleanup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the single-file runner with a small, dependency-free `aoc` command (`new`, `run`, `stats`, `help`) that defaults to today's puzzle and records answers without git noise.

**Architecture:** A thin `main.js` parses arguments and dispatches to short modules in `lib/`. Every module that touches disk takes the repo root as its first argument, so tests run against temporary folders. Solutions, inputs and the folder layout are untouched.

**Tech Stack:** Node 24 built-ins only: `node:util` `parseArgs`, `node:test`, `node:assert/strict`, global `fetch`, `process.loadEnvFile`.

**Spec:** `docs/superpowers/specs/2026-12-01-runner-cleanup-design.md`

## Global Constraints

- No dependencies, no build step, no TypeScript. ES modules (`"type": "module"`).
- Solution contract unchanged: `export default (input) => answer` (may be async). The input is passed exactly as read from disk (`toString()`, no trimming).
- Layout unchanged: `<year>/<DD>/code/part-N.js`, `<year>/<DD>/input/real|test`, `<year>/<DD>/output/part-N.json`. `DD` is zero-padded.
- Output files keep the shape `{ time, result }`, written with `JSON.stringify(value, null, 4)` and no trailing newline (matches the 130 existing files).
- Never overwrite solution code or inputs.
- All work on a branch `runner-cleanup`; commit after each task.
- Outbound requests carry no personal details: `User-Agent: aoc-local-runner`.

## Review Focus

1. **Run from another folder.** After `npm link`, `aoc run` from `~` must use the repo, not the current directory. Root is derived from `main.js`'s location. (Task 4 test.)
2. **Odd return values.** A solution returning `undefined`, a `BigInt` or an object must not crash recording; `BigInt` is stored as a string, `undefined` leaves `result` out (as `2023/03/output/part-1.json` already does). (Task 2 test.)
3. **Empty input files.** About 20 existing days have empty `input/real` and recorded answers. An empty input is passed through as `''`, never treated as an error. (Task 2 test.)
4. **Today's files not there yet.** `aoc run` with no arguments before `aoc new`, or on a December day past the last puzzle, prints one line naming the missing file and suggesting `aoc new`, exit code 1, no stack trace. (Task 4 test.)
5. **Download fails.** Expired cookie or puzzle not unlocked: `new` still creates all files, prints a one-line warning with the HTTP status, and leaves the input empty so a later `new` retries. (Task 3 test.)

---

### Task 1: Arguments and paths

**Files:**
- Create: `lib/args.js`, `lib/paths.js`
- Test: `test/args.test.js`, `test/paths.test.js`

**Interfaces:**
- Produces:
  - `class UsageError extends Error` (exported from `lib/args.js`)
  - `parse(argv: string[], now = new Date()) -> { command: 'new'|'run'|'stats'|'help', year?: number, day?: number, part?: 1|2, test: boolean }`
  - `pad(day: number) -> string` (`3 -> '03'`)
  - `codeFile(root, year, day, part)`, `inputFile(root, year, day, test: boolean)`, `outputFile(root, year, day, part)` -> absolute path strings
  - `listYears(root) -> number[]` (ascending; folders named `/^\d{4}$/`)
  - `listDays(root, year) -> number[]` (ascending; days with at least one `code/part-N.js`)

Rules for `parse` (positionals after the command are `[year] [day] [part]`):
- No command, `help`, `-h`, `--help` -> `{ command: 'help' }`. Unknown command -> `UsageError("Unknown command 'x'")`.
- year: integer 2015..`now.getFullYear()`; day: 1..25; part: 1 or 2. Otherwise `UsageError("Not a valid year: 'x'")` (same wording for day, part).
- `run` with no positionals: if `now` is in December and date <= 25, year/day = today; else `UsageError('Not in December: give a year and day.')`. `run` with year only: `day` undefined (whole year).
- `new`: none (today, same rule) or year and day. Year only, or a part -> `UsageError`.
- `stats`: optional year only.
- `-t` / `--test` only with `run`; elsewhere `UsageError`. Unknown flags -> `UsageError`.

- [ ] **Step 1: Write failing tests** in `test/args.test.js`:

```js
const dec3 = new Date(2026, 11, 3), jul = new Date(2026, 6, 1);
assert.deepEqual(parse(['run'], dec3), { command: 'run', year: 2026, day: 3, part: undefined, test: false });
assert.deepEqual(parse(['run', '2025', '12', '2', '-t'], jul), { command: 'run', year: 2025, day: 12, part: 2, test: true });
assert.deepEqual(parse(['run', '2025'], jul), { command: 'run', year: 2025, day: undefined, part: undefined, test: false });
assert.deepEqual(parse(['new'], dec3), { command: 'new', year: 2026, day: 3, part: undefined, test: false });
assert.equal(parse([], jul).command, 'help');
assert.throws(() => parse(['run'], jul), UsageError);
assert.throws(() => parse(['run', '12'], jul), /Not a valid year: '12'/);
assert.throws(() => parse(['run', '2027'], jul), UsageError);
assert.throws(() => parse(['run', '2025', '26'], jul), /Not a valid day/);
assert.throws(() => parse(['run', '2025', '1', '3'], jul), /Not a valid part/);
assert.throws(() => parse(['new', '2025'], jul), UsageError);
assert.throws(() => parse(['stats', '--test'], jul), UsageError);
assert.throws(() => parse(['frobnicate'], jul), /Unknown command/);
```

  And `test/paths.test.js`: in a temp root containing `2024/01/code/part-1.js`, `2024/03/code/part-2.js`, an empty `2024/02/code/`, and a `docs/` folder: `listYears -> [2024]`, `listDays(root, 2024) -> [1, 3]`, `codeFile(root, 2024, 3, 2)` ends with `2024/03/code/part-2.js`, `inputFile(root, 2024, 3, true)` ends with `2024/03/input/test`.

- [ ] **Step 2:** Run `node --test test/` — expect failures (modules missing).
- [ ] **Step 3:** Implement `lib/args.js` (use `parseArgs` with `allowPositionals: true, strict: true`; convert its errors to `UsageError`) and `lib/paths.js`.
- [ ] **Step 4:** Run `node --test test/` — expect all pass.
- [ ] **Step 5:** Commit: `runner: argument parsing and paths`.

### Task 2: Running and recording

**Files:**
- Create: `lib/run.js`, `lib/results.js`
- Test: `test/run.test.js`, `test/results.test.js`

**Interfaces:**
- Consumes: `codeFile`, `inputFile`, `outputFile`, `listDays`, `pad` from Task 1.
- Produces:
  - `class MissingError extends Error` (from `lib/run.js`), message `Missing <relative path>. Create it with: aoc new <year> <day>`
  - `runPart(root, { year, day, part, test }) -> Promise<{ result, time: number }>` — `time` in ms, rounded to 3 decimals, measured with `performance.now()` around the solution call only. Throws `MissingError` when the code or input file does not exist; rethrows whatever the solution throws.
  - `readResult(root, year, day, part) -> { time, result } | null`
  - `record(root, { year, day, part }, { time, result }) -> Promise<{ written: boolean, changed: boolean, previous: { time, result } | null }>`
  - `statsTable(root, year) -> string`

Recording rule: normalise `result` first (`BigInt -> String`); two results are equal when their `JSON.stringify` is equal. Write when there is no previous file, the result differs, or `time` is lower. `changed` is true only when a previous result existed and differs.

`statsTable`: one row per day in `listDays`, columns day, part 1 answer, time, part 2 answer, time, then a total-time row; missing results show `-`. Format times as `7.3 ms` / `1.24 s`.

- [ ] **Step 1: Write failing tests.** `test/run.test.js` (temp root with a solution `export default (input) => input.length`):
  - input `'abc\n'` -> `result === 4` (not trimmed); empty input file -> `result === 0`
  - `test: true` reads `input/test`
  - async solution is awaited
  - missing code file rejects with `MissingError` matching `/aoc new 2024 1/`
  - `typeof time === 'number'`

  `test/results.test.js`:
  - first `record` -> `{ written: true, changed: false, previous: null }`; file content equals `JSON.stringify({ time, result }, null, 4)`
  - same result, slower time -> `written: false`, file unchanged
  - same result, faster time -> `written: true`, `changed: false`
  - different result -> `written: true`, `changed: true`, `previous.result` is the old value
  - `result: 10n` stored as `"10"`; recording `10n` again is not `changed`
  - `result: undefined` does not throw; file has `time` only
  - `statsTable` on a root with day 1 (both parts) and day 2 (part 1 only) contains both day numbers, both answers and a `-`

- [ ] **Step 2:** Run `node --test test/` — expect the new tests to fail.
- [ ] **Step 3:** Implement `lib/run.js` (dynamic `import()` of a `pathToFileURL` of the code file) and `lib/results.js`.
- [ ] **Step 4:** Run `node --test test/` — expect all pass.
- [ ] **Step 5:** Commit: `runner: run parts and record results`.

### Task 3: Creating a day

**Files:**
- Create: `lib/scaffold.js`
- Test: `test/scaffold.test.js`

**Interfaces:**
- Consumes: path helpers from Task 1.
- Produces: `createDay(root, { year, day }, { session?: string, fetch = globalThis.fetch } = {}) -> Promise<{ created: string[], skipped: string[], download: 'ok' | 'skipped' | string }>` — paths relative to root; `download` is `'skipped'` when there is no session or the real input already has content, otherwise `'ok'` or a warning string such as `HTTP 404`.

Behaviour: create `code/part-1.js` and `code/part-2.js` with exactly `export default (input) => {\n\n}\n`, and empty `input/test` and `input/real`, each with the `wx` flag so existing files are skipped. With a session and an empty real input, GET `https://adventofcode.com/<year>/day/<day>/input` (day not padded) with headers `Cookie: session=<session>` and `User-Agent: aoc-local-runner`; on 200 write the body with one trailing newline removed (existing inputs have none). Network errors and non-200 become the warning string; nothing throws.

- [ ] **Step 1: Write failing tests** with a stub `fetch`:
  - fresh day: 4 files created, `skipped` empty, template content exact
  - second call: `created` empty, 4 skipped, a hand-edited `part-1.js` is unchanged
  - session + stub returning 200 `'1\n2\n'`: real input is `'1\n2'`, `download === 'ok'`, stub saw the URL `https://adventofcode.com/2026/day/3/input` and both headers
  - session + real input already has content: stub not called, `download === 'skipped'`
  - session + stub returning 404: `download === 'HTTP 404'`, real input still empty
  - no session: stub not called
- [ ] **Step 2:** Run `node --test test/` — expect the new tests to fail.
- [ ] **Step 3:** Implement `lib/scaffold.js`.
- [ ] **Step 4:** Run `node --test test/` — expect all pass.
- [ ] **Step 5:** Commit: `runner: create day files with optional input download`.

### Task 4: Entry point, docs and housekeeping

**Files:**
- Rewrite: `main.js`, `package.json`, `readme.md`
- Create: `.gitignore`, `test/cli.test.js`
- Delete: `2023/08/part2-general.js`; the folders `2015/04` .. `2015/25` (only after confirming `find` shows no files inside them)

**Interfaces:**
- Consumes: everything above.

`main.js`: starts with `#!/usr/bin/env node`, executable bit set. `ROOT` is the folder containing `main.js`. Loads `ROOT/.env` with `process.loadEnvFile` if it exists; session is `process.env.AOC_SESSION`.
- `run`: expand to a list of (day, part) — whole year uses `listDays`; no part means parts 1 and 2. For each: print one line `2025 day 12 part 1   443        7.3 ms`; when not `--test`, call `record` and, if `changed`, add `answer changed (was <previous>)`. A missing file or a throwing solution is printed (stack for solution errors, one line for `MissingError`), the loop continues, and the process exits 1 at the end if anything failed.
- `new`: print created and skipped files and the download outcome.
- `stats`: `statsTable` for the given year, else the last of `listYears`.
- `help`: the usage block from the spec.
- `UsageError`: print the message and `Try: aoc help`, exit 1.

`package.json`: keep `name`, `version`, `description`, `type`, `repository`, `author`, `license`; add `"bin": { "aoc": "main.js" }`, `"engines": { "node": ">=22" }`, `"scripts": { "test": "node --test test/" }`; drop the rest.

`.gitignore`: `.env`, `node_modules`, `.DS_Store`.

`readme.md`: setup (`npm link`), the four commands with examples, the `.env` / `AOC_SESSION` note, how results are recorded (best time, changed-answer notice), `npm test`.

- [ ] **Step 1: Write failing tests** in `test/cli.test.js`, spawning `node main.js` with `execFile`:
  - `help` exits 0 and prints `aoc run`
  - `frobnicate` exits 1, stderr has `Unknown command` and no `    at ` stack line
  - `run 2025 12 1 --test` with `cwd` set to `os.homedir()` exits 0 and prints the part's line (Review Focus 1; `--test` so nothing is recorded)
  - `run 2015 20` exits 1 with `Missing` and `aoc new 2015 20`, no stack line (Review Focus 4)
  - `stats 2025` exits 0 and prints `443`
- [ ] **Step 2:** Run `node --test test/` — expect the new tests to fail.
- [ ] **Step 3:** Rewrite `main.js`; `chmod +x main.js`.
- [ ] **Step 4:** Run `node --test test/` — expect all pass.
- [ ] **Step 5:** Rewrite `package.json` and `readme.md`, add `.gitignore`, do the deletions.
- [ ] **Step 6:** Run `node --test test/` and `git status --short` — tests pass; the only changes outside `lib/`, `test/`, `docs/` are the files listed above.
- [ ] **Step 7:** Commit: `runner: new aoc command, docs, housekeeping`.

### Task 5: Check every recorded answer

**Files:** none in the repo (a throwaway script in the session scratchpad).

- [ ] **Step 1:** Write a script that, for every `output/part-N.json` with a `result`, runs that part in a child process (calling `runPart` from `lib/run.js` directly so nothing is recorded) with a 120 s limit and compares the normalised result to the recorded one.
- [ ] **Step 2:** Run it. Expected: every part is `match`. Report any `mismatch`, `error` or `timeout` by year/day/part; investigate mismatches and errors against the old `main.js` (`git stash` or `git show master:main.js`) to tell a runner regression from a pre-existing solution problem. Timeouts are reported as unverified, not failures.
- [ ] **Step 3:** Run `git status --short` — expect a clean tree (verification recorded nothing).
- [ ] **Step 4:** Run `aoc run 2025 12` once for real and confirm `git diff --stat` shows at most the two output files, and only if the run was faster.
