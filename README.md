# Rubik's Cube Solver

[![make.fun bounty](https://make.fun/badge/rubiks-cube-solver-01-run-20261129.svg)](https://make.fun/c/rubiks-cube-solver-01-run-20261129)
[![make.fun rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/jianyunyi/rubiks-solver/rank.svg)](https://make.fun/c/rubiks-cube-solver-01-run-20261129)
[![make.fun reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/jianyunyi/rubiks-solver/reward.svg)](https://make.fun/c/rubiks-cube-solver-01-run-20261129)

This entry solves each scrambled 3×3×3 cube with a compact, deterministic
implementation of Kociemba's two-phase algorithm. It is built for the
make.fun Rubik's Cube Solver competition and aims for short solutions within
a fixed amount of search.

## How it works

The solver parses the facelet string into a cubie representation: corner and
edge permutations plus their orientations. Moves operate directly on this
state, which keeps search transitions compact.

Kociemba's two-phase search first brings the cube into the subgroup where
corners are oriented, edges are oriented, and the four slice edges are in
place. The second phase solves within that subgroup. The solver generates its
pruning tables at runtime from its move and coordinate tables, so no large
precomputed data files are needed.

Each cube gets a deterministic node budget of 2,000,000. Search stops based on
that budget and does not read the clock, making the run independent of timing
measurements.

## Run it

Run with Node.js 22, which supports direct execution of TypeScript files:

```sh
MAKEFUN_INPUT_DIR=../kit/practice/input \
MAKEFUN_OUTPUT_DIR=out \
node main.ts
```

`MAKEFUN_INPUT_DIR` defaults to `/input`, and `MAKEFUN_OUTPUT_DIR` defaults to
`/output`. The program reads each instance's `cube.txt` and writes its
space-separated solution to `<output>/<instance>/solution.txt`.

On the practice set, this solver scores **715,552**, above the house two-phase
baseline score of **564,967**.

MIT licensed; see [LICENSE](LICENSE).
