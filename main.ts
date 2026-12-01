import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseFacelets, TwoPhaseSearch, warmUp } from './solver.ts';

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const faces = 'URFDLB';
const suffixes = ['', '2', "'"];
const warmupNodes = warmUp();

const entries = readdirSync(inputDir).sort().map(id => {
  const cube = parseFacelets(readFileSync(join(inputDir, id, 'cube.txt'), 'utf8').trim());
  return { id, solver: new TwoPhaseSearch(cube), misses: 0 };
});
const totalBudget = 58_000_000;
// Startup uses part of the reserve, leaving input quotas unchanged by warming.
const reserve = 1_500_000 - warmupNodes;
let spent = warmupNodes;
const save = (entry: typeof entries[number]): void => {
  const { id, solver } = entry;
  const solution = solver.solution;
  const text = solution.map(m => faces[(m / 3) | 0] + suffixes[m % 3]).join(' ');
  mkdirSync(join(outputDir, id), { recursive: true });
  writeFileSync(join(outputDir, id, 'solution.txt'), text + '\n');
};
const advance = (entry: typeof entries[number], quota: number, improvement: boolean): void => {
  const before = entry.solver.search.best?.length ?? 99;
  spent += entry.solver.advance(Math.max(0, Math.min(quota, totalBudget - reserve - spent)));
  if (entry.solver.search.best === null) return;
  if (improvement) entry.misses = entry.solver.solution.length < before ? 0 : entry.misses + 1;
  save(entry);
};
const active = (entry: typeof entries[number]): boolean =>
  !entry.solver.done && entry.solver.solution.length > 15 && entry.misses < 2;

// Pass 0: preserve the small feasibility allowance as the total pool grows.
for (const entry of entries) {
  if (entry.solver.search.best !== null) {
    save(entry);
    continue;
  }
  do {
    if (spent >= totalBudget - reserve || entry.solver.done) throw new Error('Feasibility node reserve exhausted');
    advance(entry, Math.floor(2_200_000 / entries.length), false);
  } while (entry.solver.search.best === null);
}

// Pass 1: persistent round-robin slices, with two misses retiring a cube.
const pass1End = 33_000_000 + warmupNodes;
pass1: while (spent < pass1End && entries.some(active)) {
  for (const entry of entries) {
    if (spent >= pass1End) break;
    if (active(entry)) {
      const slice = entry.solver.solution.length >= 18 ? 3_000_000 : 500_000;
      if (pass1End - spent < slice) break pass1;
      advance(entry, slice, true);
    }
  }
}

// Pass 2: recompute each hard cap as the longest remaining cubes finish.
let hard = entries.filter(entry => active(entry) && entry.solver.solution.length >= 18);
while (spent < totalBudget - reserve && hard.length) {
  hard.sort((a, b) => b.solver.solution.length - a.solver.solution.length || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const entry = hard[0];
  const maximum = entry.solver.solution.length >= 20 ? 3_000_000 : 10_000_000;
  const cap = Math.min(maximum, Math.floor((totalBudget - reserve - spent) / hard.length));
  if (cap < 1) break;
  advance(entry, cap, true);
  hard = hard.filter(candidate => candidate !== entry && active(candidate) && candidate.solver.solution.length >= 18);
}
for (const entry of entries) {
  console.log(entry.id + ': ' + entry.solver.solution.length + ' moves; ' + entry.solver.nodes + ' nodes');
}
console.log('Total search nodes: ' + spent);
