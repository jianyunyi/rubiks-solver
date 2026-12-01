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
place. The second phase solves within that subgroup. Phase-one branches are
enumerated by depth, and their phase-two searches resume across node slices.
Move and pruning tables are generated once at runtime, so no large
precomputed data files are needed. One- and two-move left pre-moves expand the
possible decompositions. Quarter-turn/inverse pairs share their phase-one
traversal and retain separate phase-two completions. After the initial 500,000
nodes per cube, the original searches receive half the slices, with the rest
split evenly between one- and two-move pre-moves. The phase-one hot loop scans
rejected children together and hoists constants for each DFS frame.

The set shares a deterministic ceiling of 58,000,000 nodes, including a fixed
startup warm-up and about 1.5 million nodes reserved. Three passes establish
solutions, rotate improvement slices, then focus on answers of at least 18
moves. Cubes retire at 15 moves or after two no-gain rounds. Search never
reads the clock.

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

On the practice set, this solver scores **784,818**, above the house two-phase
baseline score of **564,967**. All ten answers pass the official checker;
two full runs produced byte-identical solutions. This improves the previous
767,114 score by 17,704, but does not reach the 800,000 target. See REPORT.md
for per-cube results, single-core measurements, and unsuccessful experiments.

MIT licensed; see [LICENSE](LICENSE).
