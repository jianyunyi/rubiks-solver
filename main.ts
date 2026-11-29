import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseFacelets, solveTwoPhase } from './solver.ts';

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const faces = 'URFDLB';
const suffixes = ['', '2', "'"];

for (const id of readdirSync(inputDir).sort()) {
  const cube = parseFacelets(readFileSync(join(inputDir, id, 'cube.txt'), 'utf8').trim());
  const solution = solveTwoPhase(cube, 2_000_000);
  const text = solution.map(m => faces[(m / 3) | 0] + suffixes[m % 3]).join(' ');
  mkdirSync(join(outputDir, id), { recursive: true });
  writeFileSync(join(outputDir, id, 'solution.txt'), text + '\n');
  console.log(id + ': ' + solution.length + ' moves');
}
