# Rubik's Cube optimization report

## Round 2 update (2026-12-01)

Best official practice score: **811,072** — **the 800,000 target is reached** (+11,072), up **26,254** from the round-1 entry's 784,818. The only code change is +14 lines in `solver.ts`: a second family of two-turn pre-moves whose tail is a perpendicular side face (round 1 covered side→U/D tails only). It drops i004 from 19 to **15 moves** (634.349 → 896.889) at just 3.29M nodes; i007 remains at 19. Full round-2 experiment log: sections `r2baseline` … `r2final22` below. The round-2 GPT session was cut off by an environment restart while writing its final summary; the coordinator independently re-verified this exact working tree before committing: official scorer 811,072 (passed, 10/10), independent replay all-solved, two runs byte-identical, single-core wall 24.1 s, no clock/RNG calls in `main.ts`/`solver.ts`.

## Round 1 (superseded summary)

Best official practice score: **784,818**, up **17,704** from **767,114**. **The 800,000 target was not reached** (15,182 points short). The best solver is retained; all ten solutions actually solve their cubes.

All writes stayed inside `/home/hatch/workspace/make-fun/rubiks/opt800k/entry`. The requested parent `opt800k/REPORT.md` conflicts with the explicit write boundary, so this report is at `opt800k/entry/REPORT.md`. The live `../../entry` was not modified and nothing was submitted.

Baseline commit: `386e92b`. The final `main.ts` is byte-identical to that baseline.

## Baseline versus best

| Cube | Baseline moves | Baseline nodes | Baseline score /1000 | Best moves | Best nodes | Best score /1000 |
|---|---:|---:|---:|---:|---:|---:|
| i001 | 16 | 1,220,000 | 812.500 | 16 | 1,220,000 | 812.500 |
| i002 | 17 | 3,720,000 | 822.837 | 17 | 3,720,000 | 822.837 |
| i003 | 16 | 6,220,000 | 812.500 | 16 | 11,280,000 | 812.500 |
| i004 | 19 | 6,220,000 | 634.349 | 19 | 8,280,000 | 634.349 |
| i005 | 17 | 3,220,000 | 908.651 | 17 | 3,220,000 | 908.651 |
| i006 | 16 | 11,370,000 | 812.500 | 16 | 3,220,000 | 812.500 |
| i007 | 19 | 6,220,000 | 634.349 | 19 | 8,280,000 | 634.349 |
| i008 | 19 | 11,370,000 | 698.615 | 18 | 8,280,000 | 755.556 |
| i009 | 20 | 6,220,000 | 712.000 | 18 | 8,280,000 | 832.099 |
| i010 | 17 | 720,000 | 822.837 | 17 | 720,000 | 822.837 |

Official total: **767,114 → 784,818**. Total entered search states: **56,532,768 → 56,532,768**, including the fixed 32,768-node warm-up. The per-cube counts sum to 56,500,000 in each run. The shared ceiling remains 58M nodes with its original reserve.

Same-machine single-core Node **22.23.4**, `taskset -c 0`: baseline **36.38 s**; final runs **24.92 s / 25.96 s**. Final peak RSS: **147,176 KiB** (about 144 MiB), below 512 MiB. These are complete cold processes including runtime pruning-table generation. The supplied 24.2 s baseline was measured on another machine; it is not used as the local comparison.

## What helped

1. One- and two-move left pre-moves expand the two-phase decompositions. If `x*c*s = identity`, then `c*s*x = identity`; the pre-moves are mapped back onto the solution tail, with rotation and inversion handled by the existing variant machinery. One-turn pre-moves reduce i009 from 20 to 18 moves; two-turn pre-moves reduce i008 from 19 to 18. Other lengths are retained.
2. Pre-moves differing by a left G1 half turn have identical phase-1 coordinates. Each pair shares a phase-1 cursor, then reconstructs and searches both full permutation states at every subgroup leaf. The first 500K nodes use the original six searches; subsequent 4,096-node slices are allocated 50% original, 25% one-move, 25% two-move variants. No cube IDs, practice solutions, reference keys, clocks or randomness influence this allocation.
3. The phase-1 hot loop scans rejected children together, hoists each frame's fixed indices, short-circuits pruning before unnecessary coordinate loads, and avoids repeated max computations. The isolated hotLoop experiment preserved all outputs and nodes while reducing wall time from 36.71 to 25.12 s.

## Verification and limits

- The official scorer was run after every experiment: `../../kit/program/scorer/score.ts`, with `../../kit/practice/input` and `../../kit/practice/reference`. Every listed run answered 10/10, and each solution received positive solved-cube points.
- The existing optional self-test passed all 20 fixed-corpus cube replays, move-convention checks, parser round trips, and input-immutability checks (solution lengths 14/17/19 min/median/max).
- Both final runs have byte-identical solution files and complete stdout. The SHA-256 of sorted `(relative path, NUL, bytes)` output records is `d68d057a7b3eed5832a82bb37c4202b962e354b736989d696b0e9f3df282fe05`.
- `main.ts` and `solver.ts` contain no clock or RNG calls. The existing optional self-test now uses a literal fixed corpus instead of a PRNG recurrence. Runtime tables remain generated from cube geometry.
- Larger pools, alternative move orders and wider pre-move sets did not improve on 784,818. The two remaining 19-move cubes (i004/i007) are unresolved opportunities. An optimal solver or a stronger phase-1 pruning design was not implemented; the evidence did not justify claiming they fit the cold-start time/size budget.

## Reproduce

Run inside this entry with Node 22.23.4. `experiments/run.py` measures time externally, pins CPU 0, runs the official scorer, saves outputs/metrics under `experiments/<name>/`, and appends the result to this report.

```sh
EXPERIMENT_NODE=/path/to/node22 python3 experiments/run.py reproduce
SOLVER_SELFTEST=1 /path/to/node22 solver.ts
```

Complete numeric results are also in `experiments/results.json`. Temporary downloaded Node binaries, failed candidate sources, and generated run directories are removed from the final repository. The working copy including Git metadata measured about 304 KiB before the final commit, safely below 1 MiB.

## Experiment summary

| Experiment | Official total | Total nodes | Single-core s | Outcome |
|---|---:|---:|---:|---|
| baseline | 767,114 | 56,532,768 | 34.91 | Node 24 baseline |
| pool95 | 772,808 | 93,532,768 | 57.29 | Node 22.23.4 |
| branch4096 | 767,114 | 56,532,768 | 37.63 | Node 22.23.4 |
| quantum256 | 767,114 | 56,532,768 | 38.21 | Node 22.23.4 |
| reverseInverse | 745,064 | 56,532,768 | 37.38 | Node 22.23.4 |
| multiDepth | 732,209 | 56,532,768 | 37.75 | Node 22.23.4 |
| premove50 | 779,124 | 56,532,768 | 35.64 | Node 22.23.4 |
| pairedPremoves | 779,124 | 56,532,768 | 35.18 | Node 22.23.4 |
| pairedFixed | 779,124 | 56,532,768 | 36.71 | Node 22.23.4 |
| easySlices | 766,269 | 56,532,768 | 37.82 | Node 22.23.4 |
| preRootReverse | 779,124 | 56,532,768 | 36.63 | Node 22.23.4 |
| hotLoop | 779,124 | 56,532,768 | 25.12 | Node 22.23.4 |
| hotPool95 | 779,124 | 93,532,768 | 41.37 | Node 22.23.4 |
| doublePremoves | 784,818 | 56,532,768 | 26.47 | Node 22.23.4 |
| doublePool85 | 784,818 | 83,532,768 | 37.21 | Node 22.23.4 |
| diverseRoots | 784,818 | 83,532,768 | 36.58 | Node 22.23.4 |
| halfTurnTails | 784,818 | 83,532,768 | 37.81 | Node 22.23.4 |
| focusHardTail | 784,818 | 83,532,768 | 37.22 | Node 22.23.4 |
| final1 | 784,818 | 56,532,768 | 24.92 | Node 22.23.4 |
| final2 | 784,818 | 56,532,768 | 25.96 | Node 22.23.4 |
| baseline22 | 767,114 | 56,532,768 | 36.38 | Node 22.23.4 |

## Experiment details

Scores below are official per-cube points out of 1000 (rounded to 0.001). Every total is taken directly from the official scorer, not recomputed from these rounded values.

### baseline

Unmodified commit 386e92b, initially measured with installed Node 24.22.1. Exact supplied score and nodes reproduced.

Official total **767,114**; total nodes **56,532,768**; single-core **34.91 s**; peak RSS **166,900 KiB**; v24.22.1.

| Cube | Moves | Nodes | Score /1000 |
|---|---:|---:|---:|
| i001 | 16 | 1,220,000 | 812.500 |
| i002 | 17 | 3,720,000 | 822.837 |
| i003 | 16 | 6,220,000 | 812.500 |
| i004 | 19 | 6,220,000 | 634.349 |
| i005 | 17 | 3,220,000 | 908.651 |
| i006 | 16 | 11,370,000 | 812.500 |
| i007 | 19 | 6,220,000 | 634.349 |
| i008 | 19 | 11,370,000 | 698.615 |
| i009 | 20 | 6,220,000 | 712.000 |
| i010 | 17 | 720,000 | 822.837 |

### pool95

95M pool; four misses; 60M round-robin endpoint; 10M/20M hard-pass caps. Only i008 improved by one move. Reverted: 57.29 s exceeded the requested timing target.

Official total **772,808**; total nodes **93,532,768**; single-core **57.29 s**; peak RSS **114,544 KiB**; v22.23.4.

| Cube | Moves | Nodes | Score /1000 |
|---|---:|---:|---:|
| i001 | 16 | 1,720,000 | 812.500 |
| i002 | 17 | 4,220,000 | 822.837 |
| i003 | 16 | 6,720,000 | 812.500 |
| i004 | 19 | 16,280,000 | 634.349 |
| i005 | 17 | 4,220,000 | 908.651 |
| i006 | 16 | 16,280,000 | 812.500 |
| i007 | 19 | 16,280,000 | 634.349 |
| i008 | 18 | 13,280,000 | 755.556 |
| i009 | 20 | 13,280,000 | 712.000 |
| i010 | 17 | 1,220,000 | 822.837 |

### branch4096

Baseline scheduler; limit phase-2 work per endpoint to 4,096 entered states after feasibility. No move gains, added overhead. Reverted.

Official total **767,114**; total nodes **56,532,768**; single-core **37.63 s**; peak RSS **129,556 KiB**; v22.23.4.

| Cube | Moves | Nodes | Score /1000 |
|---|---:|---:|---:|
| i001 | 16 | 1,220,000 | 812.500 |
| i002 | 17 | 3,720,000 | 822.837 |
| i003 | 16 | 6,220,000 | 812.500 |
| i004 | 19 | 6,220,000 | 634.349 |
| i005 | 17 | 3,220,000 | 908.651 |
| i006 | 16 | 11,370,000 | 812.500 |
| i007 | 19 | 6,220,000 | 634.349 |
| i008 | 19 | 11,370,000 | 698.615 |
| i009 | 20 | 6,220,000 | 712.000 |
| i010 | 17 | 720,000 | 822.837 |

### quantum256

Baseline search with 256-node axis quantum instead of 4,096. No gains and slower. Reverted. Diagnostics showed hard cubes at phase-1 depth 13.

Official total **767,114**; total nodes **56,532,768**; single-core **38.21 s**; peak RSS **128,540 KiB**; v22.23.4.

| Cube | Moves | Nodes | Score /1000 |
|---|---:|---:|---:|
| i001 | 16 | 1,220,000 | 812.500 |
| i002 | 17 | 3,720,000 | 822.837 |
| i003 | 16 | 6,220,000 | 812.500 |
| i004 | 19 | 6,220,000 | 634.349 |
| i005 | 17 | 3,220,000 | 908.651 |
| i006 | 16 | 11,370,000 | 812.500 |
| i007 | 19 | 6,220,000 | 634.349 |
| i008 | 19 | 11,370,000 | 698.615 |
| i009 | 20 | 6,220,000 | 712.000 |
| i010 | 17 | 720,000 | 822.837 |

### reverseInverse

Reverse phase-1 move lists throughout inverse-direction searches. Lost i006 and worsened i004. Reverted.

Official total **745,064**; total nodes **56,532,768**; single-core **37.38 s**; peak RSS **128,968 KiB**; v22.23.4.

| Cube | Moves | Nodes | Score /1000 |
|---|---:|---:|---:|
| i001 | 16 | 1,220,000 | 812.500 |
| i002 | 17 | 3,720,000 | 822.837 |
| i003 | 16 | 6,220,000 | 812.500 |
| i004 | 20 | 6,220,000 | 592.000 |
| i005 | 17 | 3,220,000 | 908.651 |
| i006 | 19 | 11,370,000 | 634.349 |
| i007 | 19 | 6,220,000 | 634.349 |
| i008 | 19 | 11,370,000 | 698.615 |
| i009 | 20 | 6,220,000 | 712.000 |
| i010 | 17 | 720,000 | 822.837 |

### multiDepth

Interleave separate depth-13/14 phase-1 trees after 220K nodes, limiting original trees to depth 12. Reduced useful shallow exploration. Reverted.

Official total **732,209**; total nodes **56,532,768**; single-core **37.75 s**; peak RSS **132,016 KiB**; v22.23.4.

| Cube | Moves | Nodes | Score /1000 |
|---|---:|---:|---:|
| i001 | 16 | 1,220,000 | 812.500 |
| i002 | 17 | 6,220,000 | 822.837 |
| i003 | 18 | 8,820,000 | 683.951 |
| i004 | 19 | 6,220,000 | 634.349 |
| i005 | 17 | 3,220,000 | 908.651 |
| i006 | 19 | 8,820,000 | 634.349 |
| i007 | 20 | 6,220,000 | 592.000 |
| i008 | 19 | 8,820,000 | 698.615 |
| i009 | 20 | 6,220,000 | 712.000 |
| i010 | 17 | 720,000 | 822.837 |

### premove50

Add eight one-turn pre-moves per axis/direction. Original searches get the first 500K nodes and 50% thereafter. Improved i009 from 20 to 18; retained as a new best.

Official total **779,124**; total nodes **56,532,768**; single-core **35.64 s**; peak RSS **133,928 KiB**; v22.23.4.

| Cube | Moves | Nodes | Score /1000 |
|---|---:|---:|---:|
| i001 | 16 | 1,220,000 | 812.500 |
| i002 | 17 | 3,720,000 | 822.837 |
| i003 | 16 | 11,280,000 | 812.500 |
| i004 | 19 | 8,280,000 | 634.349 |
| i005 | 17 | 3,220,000 | 908.651 |
| i006 | 16 | 3,220,000 | 812.500 |
| i007 | 19 | 8,280,000 | 634.349 |
| i008 | 19 | 8,280,000 | 698.615 |
| i009 | 18 | 8,280,000 | 832.099 |
| i010 | 17 | 720,000 | 822.837 |

### pairedPremoves

Share phase-1 enumeration for R/R', F/F', L/L', B/B' pairs, with separate phase-2 completions. Same score; implementation yielded early when starting the partner, unintentionally favoring original axes.

Official total **779,124**; total nodes **56,532,768**; single-core **35.18 s**; peak RSS **133,008 KiB**; v22.23.4.

| Cube | Moves | Nodes | Score /1000 |
|---|---:|---:|---:|
| i001 | 16 | 1,220,000 | 812.500 |
| i002 | 17 | 3,720,000 | 822.837 |
| i003 | 16 | 6,220,000 | 812.500 |
| i004 | 19 | 8,795,000 | 634.349 |
| i005 | 17 | 3,220,000 | 908.651 |
| i006 | 16 | 8,795,000 | 812.500 |
| i007 | 19 | 6,220,000 | 634.349 |
| i008 | 19 | 8,795,000 | 698.615 |
| i009 | 18 | 8,795,000 | 832.099 |
| i010 | 17 | 720,000 | 822.837 |

### pairedFixed

Continue the same node slice when starting the partner completion, restoring intended 50/50 allocation. Same score; this correct pairing is used in the final solver.

Official total **779,124**; total nodes **56,532,768**; single-core **36.71 s**; peak RSS **132,600 KiB**; v22.23.4.

| Cube | Moves | Nodes | Score /1000 |
|---|---:|---:|---:|
| i001 | 16 | 1,220,000 | 812.500 |
| i002 | 17 | 3,720,000 | 822.837 |
| i003 | 16 | 11,280,000 | 812.500 |
| i004 | 19 | 8,280,000 | 634.349 |
| i005 | 17 | 3,220,000 | 908.651 |
| i006 | 16 | 3,220,000 | 812.500 |
| i007 | 19 | 8,280,000 | 634.349 |
| i008 | 19 | 8,280,000 | 698.615 |
| i009 | 18 | 8,280,000 | 832.099 |
| i010 | 17 | 720,000 | 822.837 |

### easySlices

Increase slices for solutions below 18 moves from 500K to 1.5M, retaining the 58M pool. No gains on easy cubes and lost i003 improvement. Reverted scheduler.

Official total **766,269**; total nodes **56,532,768**; single-core **37.82 s**; peak RSS **132,444 KiB**; v22.23.4.

| Cube | Moves | Nodes | Score /1000 |
|---|---:|---:|---:|
| i001 | 16 | 3,220,000 | 812.500 |
| i002 | 17 | 4,720,000 | 822.837 |
| i003 | 18 | 8,080,000 | 683.951 |
| i004 | 19 | 8,080,000 | 634.349 |
| i005 | 17 | 3,220,000 | 908.651 |
| i006 | 16 | 3,220,000 | 812.500 |
| i007 | 19 | 8,080,000 | 634.349 |
| i008 | 19 | 8,080,000 | 698.615 |
| i009 | 18 | 8,080,000 | 832.099 |
| i010 | 17 | 1,720,000 | 822.837 |

### preRootReverse

Reverse root move order only for pre-move trees at depth >=12, preserving shallower searches. No gains. Reverted ordering.

Official total **779,124**; total nodes **56,532,768**; single-core **36.63 s**; peak RSS **132,504 KiB**; v22.23.4.

| Cube | Moves | Nodes | Score /1000 |
|---|---:|---:|---:|
| i001 | 16 | 1,220,000 | 812.500 |
| i002 | 17 | 3,720,000 | 822.837 |
| i003 | 16 | 11,280,000 | 812.500 |
| i004 | 19 | 8,280,000 | 634.349 |
| i005 | 17 | 3,220,000 | 908.651 |
| i006 | 16 | 3,220,000 | 812.500 |
| i007 | 19 | 8,280,000 | 634.349 |
| i008 | 19 | 8,280,000 | 698.615 |
| i009 | 18 | 8,280,000 | 832.099 |
| i010 | 17 | 720,000 | 822.837 |

### hotLoop

Scan rejected phase-1 children in an inner loop, hoist frame constants, inline pruning, and avoid loading flip coordinates when twist/slice already rejects. Same outputs/nodes, 36.71 to 25.12 s. Kept to enable larger-budget experiments and final timing margin.

Official total **779,124**; total nodes **56,532,768**; single-core **25.12 s**; peak RSS **132,624 KiB**; v22.23.4.

| Cube | Moves | Nodes | Score /1000 |
|---|---:|---:|---:|
| i001 | 16 | 1,220,000 | 812.500 |
| i002 | 17 | 3,720,000 | 822.837 |
| i003 | 16 | 11,280,000 | 812.500 |
| i004 | 19 | 8,280,000 | 634.349 |
| i005 | 17 | 3,220,000 | 908.651 |
| i006 | 16 | 3,220,000 | 812.500 |
| i007 | 19 | 8,280,000 | 634.349 |
| i008 | 19 | 8,280,000 | 698.615 |
| i009 | 18 | 8,280,000 | 832.099 |
| i010 | 17 | 720,000 | 822.837 |

### hotPool95

Combine optimized hot loop and paired pre-moves with 95M scheduler. No score gain; 41.37 s. Reverted scheduler.

Official total **779,124**; total nodes **93,532,768**; single-core **41.37 s**; peak RSS **132,620 KiB**; v22.23.4.

| Cube | Moves | Nodes | Score /1000 |
|---|---:|---:|---:|
| i001 | 16 | 1,720,000 | 812.500 |
| i002 | 17 | 4,220,000 | 822.837 |
| i003 | 16 | 9,220,000 | 812.500 |
| i004 | 19 | 17,920,000 | 634.349 |
| i005 | 17 | 4,220,000 | 908.651 |
| i006 | 16 | 4,220,000 | 812.500 |
| i007 | 19 | 17,920,000 | 634.349 |
| i008 | 19 | 17,920,000 | 698.615 |
| i009 | 18 | 14,920,000 | 832.099 |
| i010 | 17 | 1,220,000 | 822.837 |

### doublePremoves

Add paired two-turn pre-moves: a side quarter turn followed by U/U'/D/D'. After 500K nodes, split slices 50% original, 25% one-turn, 25% two-turn. i008 improves from 19 to 18. Selected final search and baseline 58M scheduler.

Official total **784,818**; total nodes **56,532,768**; single-core **26.47 s**; peak RSS **145,044 KiB**; v22.23.4.

| Cube | Moves | Nodes | Score /1000 |
|---|---:|---:|---:|
| i001 | 16 | 1,220,000 | 812.500 |
| i002 | 17 | 3,720,000 | 822.837 |
| i003 | 16 | 11,280,000 | 812.500 |
| i004 | 19 | 8,280,000 | 634.349 |
| i005 | 17 | 3,220,000 | 908.651 |
| i006 | 16 | 3,220,000 | 812.500 |
| i007 | 19 | 8,280,000 | 634.349 |
| i008 | 18 | 8,280,000 | 755.556 |
| i009 | 18 | 8,280,000 | 832.099 |
| i010 | 17 | 720,000 | 822.837 |

### doublePool85

85M pool, four misses, 50M round-robin endpoint, 10M/20M hard-pass caps. No additional move gain. Reverted for final candidate.

Official total **784,818**; total nodes **83,532,768**; single-core **37.21 s**; peak RSS **147,084 KiB**; v22.23.4.

| Cube | Moves | Nodes | Score /1000 |
|---|---:|---:|---:|
| i001 | 16 | 1,720,000 | 812.500 |
| i002 | 17 | 4,220,000 | 822.837 |
| i003 | 16 | 9,220,000 | 812.500 |
| i004 | 19 | 14,920,000 | 634.349 |
| i005 | 17 | 3,720,000 | 908.651 |
| i006 | 16 | 3,720,000 | 812.500 |
| i007 | 19 | 14,920,000 | 634.349 |
| i008 | 18 | 14,920,000 | 755.556 |
| i009 | 18 | 14,920,000 | 832.099 |
| i010 | 17 | 1,220,000 | 822.837 |

### diverseRoots

With 85M pool, vary deep pre-move root order by tail and direction. Same score. Not retained in final candidate.

Official total **784,818**; total nodes **83,532,768**; single-core **36.58 s**; peak RSS **147,520 KiB**; v22.23.4.

| Cube | Moves | Nodes | Score /1000 |
|---|---:|---:|---:|
| i001 | 16 | 1,720,000 | 812.500 |
| i002 | 17 | 4,220,000 | 822.837 |
| i003 | 16 | 9,220,000 | 812.500 |
| i004 | 19 | 14,920,000 | 634.349 |
| i005 | 17 | 3,720,000 | 908.651 |
| i006 | 16 | 3,720,000 | 812.500 |
| i007 | 19 | 14,920,000 | 634.349 |
| i008 | 18 | 14,920,000 | 755.556 |
| i009 | 18 | 14,920,000 | 832.099 |
| i010 | 17 | 1,220,000 | 822.837 |

### halfTurnTails

Add perpendicular side half turns to the possible second pre-moves, retaining diverse roots and 85M pool. Same score and higher memory. Not retained.

Official total **784,818**; total nodes **83,532,768**; single-core **37.81 s**; peak RSS **152,576 KiB**; v22.23.4.

| Cube | Moves | Nodes | Score /1000 |
|---|---:|---:|---:|
| i001 | 16 | 1,720,000 | 812.500 |
| i002 | 17 | 4,220,000 | 822.837 |
| i003 | 16 | 9,220,000 | 812.500 |
| i004 | 19 | 14,920,000 | 634.349 |
| i005 | 17 | 3,720,000 | 908.651 |
| i006 | 16 | 3,720,000 | 812.500 |
| i007 | 19 | 14,920,000 | 634.349 |
| i008 | 18 | 14,920,000 | 755.556 |
| i009 | 18 | 14,920,000 | 832.099 |
| i010 | 17 | 1,220,000 | 822.837 |

### focusHardTail

On the previous variant, give all axis slices to two-turn pre-moves after 6M nodes if still >=19 moves. No additional gains. Reverted to doublePremoves.

Official total **784,818**; total nodes **83,532,768**; single-core **37.22 s**; peak RSS **154,096 KiB**; v22.23.4.

| Cube | Moves | Nodes | Score /1000 |
|---|---:|---:|---:|
| i001 | 16 | 1,720,000 | 812.500 |
| i002 | 17 | 4,220,000 | 822.837 |
| i003 | 16 | 9,220,000 | 812.500 |
| i004 | 19 | 14,920,000 | 634.349 |
| i005 | 17 | 3,720,000 | 908.651 |
| i006 | 16 | 3,720,000 | 812.500 |
| i007 | 19 | 14,920,000 | 634.349 |
| i008 | 18 | 14,920,000 | 755.556 |
| i009 | 18 | 14,920,000 | 832.099 |
| i010 | 17 | 1,220,000 | 822.837 |

### final1

Final doublePremoves solver; comments clarified and optional self-test generator replaced by its identical fixed literal corpus, removing even the test-only PRNG. Baseline main.ts scheduler unchanged.

Official total **784,818**; total nodes **56,532,768**; single-core **24.92 s**; peak RSS **146,988 KiB**; v22.23.4.

| Cube | Moves | Nodes | Score /1000 |
|---|---:|---:|---:|
| i001 | 16 | 1,220,000 | 812.500 |
| i002 | 17 | 3,720,000 | 822.837 |
| i003 | 16 | 11,280,000 | 812.500 |
| i004 | 19 | 8,280,000 | 634.349 |
| i005 | 17 | 3,220,000 | 908.651 |
| i006 | 16 | 3,220,000 | 812.500 |
| i007 | 19 | 8,280,000 | 634.349 |
| i008 | 18 | 8,280,000 | 755.556 |
| i009 | 18 | 8,280,000 | 832.099 |
| i010 | 17 | 720,000 | 822.837 |

### final2

Repeat of final1 with identical source, outputs and complete stdout. All ten solutions pass the official scorer.

Official total **784,818**; total nodes **56,532,768**; single-core **25.96 s**; peak RSS **147,176 KiB**; v22.23.4.

| Cube | Moves | Nodes | Score /1000 |
|---|---:|---:|---:|
| i001 | 16 | 1,220,000 | 812.500 |
| i002 | 17 | 3,720,000 | 822.837 |
| i003 | 16 | 11,280,000 | 812.500 |
| i004 | 19 | 8,280,000 | 634.349 |
| i005 | 17 | 3,220,000 | 908.651 |
| i006 | 16 | 3,220,000 | 812.500 |
| i007 | 19 | 8,280,000 | 634.349 |
| i008 | 18 | 8,280,000 | 755.556 |
| i009 | 18 | 8,280,000 | 832.099 |
| i010 | 17 | 720,000 | 822.837 |

### baseline22

Final baseline remeasurement using Node 22.23.4 on the same CPU and same machine, using baseline source copies inside this entry.

Official total **767,114**; total nodes **56,532,768**; single-core **36.38 s**; peak RSS **130,084 KiB**; v22.23.4.

| Cube | Moves | Nodes | Score /1000 |
|---|---:|---:|---:|
| i001 | 16 | 1,220,000 | 812.500 |
| i002 | 17 | 3,720,000 | 822.837 |
| i003 | 16 | 6,220,000 | 812.500 |
| i004 | 19 | 6,220,000 | 634.349 |
| i005 | 17 | 3,220,000 | 908.651 |
| i006 | 16 | 11,370,000 | 812.500 |
| i007 | 19 | 6,220,000 | 634.349 |
| i008 | 19 | 11,370,000 | 698.615 |
| i009 | 20 | 6,220,000 | 712.000 |
| i010 | 17 | 720,000 | 822.837 |

### r2baseline

```text
i001: 16 moves; 1220000 nodes
i002: 17 moves; 3720000 nodes
i003: 16 moves; 11280000 nodes
i004: 19 moves; 8280000 nodes
i005: 17 moves; 3220000 nodes
i006: 16 moves; 3220000 nodes
i007: 19 moves; 8280000 nodes
i008: 18 moves; 8280000 nodes
i009: 18 moves; 8280000 nodes
i010: 17 moves; 720000 nodes
Total search nodes: 56532768
```

Official scorer: `{"score":784818,"passed":1,"answered":10,"instances":10,"i001":812500,"i002":822837,"i003":812500,"i004":634349,"i005":908651,"i006":812500,"i007":634349,"i008":755556,"i009":832099,"i010":822837}`.

Single-core measurement: `{"wall_seconds": 26.522243608999815, "max_rss_kib": 159320, "node": "v24.22.1"}`.

### depth16

```text
i001: 16 moves; 1220000 nodes
i002: 17 moves; 3720000 nodes
i003: 16 moves; 11280000 nodes
i004: 19 moves; 8280000 nodes
i005: 17 moves; 3220000 nodes
i006: 16 moves; 3220000 nodes
i007: 19 moves; 8280000 nodes
i008: 18 moves; 8280000 nodes
i009: 18 moves; 8280000 nodes
i010: 17 moves; 720000 nodes
Total search nodes: 56532768
```

Official scorer: `{"score":784818,"passed":1,"answered":10,"instances":10,"i001":812500,"i002":822837,"i003":812500,"i004":634349,"i005":908651,"i006":812500,"i007":634349,"i008":755556,"i009":832099,"i010":822837}`.

Single-core measurement: `{"wall_seconds": 23.814613904999533, "max_rss_kib": 159360, "node": "v24.22.1"}`.

### hard19

```text
i001: 16 moves; 1220000 nodes
i002: 17 moves; 3720000 nodes
i003: 18 moves; 6220000 nodes
i004: 19 moves; 13220000 nodes
i005: 17 moves; 3220000 nodes
i006: 16 moves; 3220000 nodes
i007: 19 moves; 13220000 nodes
i008: 18 moves; 3220000 nodes
i009: 18 moves; 3220000 nodes
i010: 17 moves; 720000 nodes
Total search nodes: 51232768
```

Official scorer: `{"score":771963,"passed":1,"answered":10,"instances":10,"i001":812500,"i002":822837,"i003":683951,"i004":634349,"i005":908651,"i006":812500,"i007":634349,"i008":755556,"i009":832099,"i010":822837}`.

Single-core measurement: `{"wall_seconds": 21.626314940000157, "max_rss_kib": 159524, "node": "v24.22.1"}`.

### stubborn19

```text
i001: 16 moves; 1220000 nodes
i002: 17 moves; 3720000 nodes
i003: 18 moves; 7986666 nodes
i004: 19 moves; 13220000 nodes
i005: 17 moves; 3220000 nodes
i006: 16 moves; 3220000 nodes
i007: 19 moves; 13220000 nodes
i008: 18 moves; 4986667 nodes
i009: 18 moves; 4986667 nodes
i010: 17 moves; 720000 nodes
Total search nodes: 56532768
```

Official scorer: `{"score":771963,"passed":1,"answered":10,"instances":10,"i001":812500,"i002":822837,"i003":683951,"i004":634349,"i005":908651,"i006":812500,"i007":634349,"i008":755556,"i009":832099,"i010":822837}`.

Single-core measurement: `{"wall_seconds": 25.532588277000286, "max_rss_kib": 159492, "node": "v24.22.1"}`.

### sideDouble

```text
i001: 16 moves; 1220000 nodes
i002: 17 moves; 3720000 nodes
i003: 16 moves; 12526396 nodes
i004: 15 moves; 3294418 nodes
i005: 17 moves; 3220000 nodes
i006: 16 moves; 3220000 nodes
i007: 19 moves; 9526395 nodes
i008: 18 moves; 9526395 nodes
i009: 18 moves; 9526396 nodes
i010: 17 moves; 720000 nodes
Total search nodes: 56532768
```

Official scorer: `{"score":811072,"passed":1,"answered":10,"instances":10,"i001":812500,"i002":822837,"i003":812500,"i004":896889,"i005":908651,"i006":812500,"i007":634349,"i008":755556,"i009":832099,"i010":822837}`.

Single-core measurement: `{"wall_seconds": 23.99012107999988, "max_rss_kib": 170332, "node": "v24.22.1"}`.

### sideDoublePool85

```text
i001: 16 moves; 1220000 nodes
i002: 17 moves; 3720000 nodes
i003: 16 moves; 16220000 nodes
i004: 15 moves; 3294418 nodes
i005: 17 moves; 3220000 nodes
i006: 16 moves; 3220000 nodes
i007: 19 moves; 13220000 nodes
i008: 18 moves; 13220000 nodes
i009: 18 moves; 13220000 nodes
i010: 17 moves; 720000 nodes
Total search nodes: 71307186
```

Official scorer: `{"score":811072,"passed":1,"answered":10,"instances":10,"i001":812500,"i002":822837,"i003":812500,"i004":896889,"i005":908651,"i006":812500,"i007":634349,"i008":755556,"i009":832099,"i010":822837}`.

Single-core measurement: `{"wall_seconds": 32.49060842000017, "max_rss_kib": 170120, "node": "v24.22.1"}`.

### r2final22

```text
i001: 16 moves; 1220000 nodes
i002: 17 moves; 3720000 nodes
i003: 16 moves; 12526396 nodes
i004: 15 moves; 3294418 nodes
i005: 17 moves; 3220000 nodes
i006: 16 moves; 3220000 nodes
i007: 19 moves; 9526395 nodes
i008: 18 moves; 9526395 nodes
i009: 18 moves; 9526396 nodes
i010: 17 moves; 720000 nodes
Total search nodes: 56532768
```

Official scorer: `{"score":811072,"passed":1,"answered":10,"instances":10,"i001":812500,"i002":822837,"i003":812500,"i004":896889,"i005":908651,"i006":812500,"i007":634349,"i008":755556,"i009":832099,"i010":822837}`.

Single-core measurement: `{"wall_seconds": 26.801281449999806, "max_rss_kib": 154228, "node": "v22.23.4"}`.

### r2baseline22

```text
i001: 16 moves; 1220000 nodes
i002: 17 moves; 3720000 nodes
i003: 16 moves; 11280000 nodes
i004: 19 moves; 8280000 nodes
i005: 17 moves; 3220000 nodes
i006: 16 moves; 3220000 nodes
i007: 19 moves; 8280000 nodes
i008: 18 moves; 8280000 nodes
i009: 18 moves; 8280000 nodes
i010: 17 moves; 720000 nodes
Total search nodes: 56532768
```

Official scorer: `{"score":784818,"passed":1,"answered":10,"instances":10,"i001":812500,"i002":822837,"i003":812500,"i004":634349,"i005":908651,"i006":812500,"i007":634349,"i008":755556,"i009":832099,"i010":822837}`.

Single-core measurement: `{"wall_seconds": 26.107772047999788, "max_rss_kib": 145888, "node": "v22.23.4"}`.
