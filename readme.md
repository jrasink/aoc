# AoC Solutions / JS

Advent of Code solutions with a small runner that records answers and timings.
Needs Node 22 or newer; no dependencies.

## Setup

```
npm link        # once, makes the `aoc` command available everywhere
```

Without linking, `node main.js ...` does the same thing.

## Commands

```
aoc new   [year] [day]          create a day's files (default: today)
aoc run   [year] [day] [part]   run solutions
            -t, --test          use the test input; nothing is recorded
aoc stats [year]                table of recorded answers and timings
aoc help
```

`run` widens as arguments are dropped:

```
aoc run                 # today, both parts (December only)
aoc run 2024 1 2        # year 2024, day 1, part 2
aoc run 2024 1          # both parts of day 1
aoc run 2024            # every day of 2024 that has code
aoc run 2024 1 -t       # day 1 against the test input
```

## Layout

```
<year>/<day>/code/part-1.js     export default (input) => answer
<year>/<day>/code/part-2.js
<year>/<day>/input/real         your puzzle input
<year>/<day>/input/test         the example from the puzzle text
<year>/<day>/output/part-N.json recorded { time, result }
```

`aoc new` creates the code and input files and never overwrites existing ones.

## Downloading inputs

Put your adventofcode.com session cookie in a `.env` file next to `main.js`
(it is git-ignored):

```
AOC_SESSION=...
```

`aoc new` then downloads the real input, once. Without it, paste the input
into `input/real` yourself.

## Recorded results

A real run writes `output/part-N.json` only when the answer changes or the run
is faster than the recorded one, so `time` is the best time seen. If an answer
differs from the recorded one, the run says so and shows the old value. A part
that returns nothing (not solved yet) is not recorded.

## Tests

```
npm test
```
