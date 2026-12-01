/**
 * An entirely generated, deterministic, HTM two-phase cube solver.
 *
 * Cubies use URF UFL ULB UBR DFR DLF DBL DRB for corners and
 * UR UF UL UB DR DF DL DB FR FL BL BR for edges. A permutation entry
 * names the piece at that position. Moves act on the right.
 *
 * The only geometric input is the six face frames below. Even the basic
 * cubie moves are obtained by rotating their facelets, not by copying move
 * or pruning tables. All large tables are lazy and shared between calls.
 */

export interface Cube {
  cp: Uint8Array;
  co: Uint8Array;
  ep: Uint8Array;
  eo: Uint8Array;
}

const FACES = "URFDLB";
const NORMALS: number[][] = [
  [0, 1, 0], [1, 0, 0], [0, 0, 1],
  [0, -1, 0], [-1, 0, 0], [0, 0, -1],
];
const CORNER_FACES: number[][] = [
  [0, 1, 2], [0, 2, 4], [0, 4, 5], [0, 5, 1],
  [3, 2, 1], [3, 4, 2], [3, 5, 4], [3, 1, 5],
];
const EDGE_FACES: number[][] = [
  [0, 1], [0, 2], [0, 4], [0, 5],
  [3, 1], [3, 2], [3, 4], [3, 5],
  [2, 1], [2, 4], [5, 4], [5, 1],
];

// Each sticker is (position x,y,z, outward normal x,y,z).
const STICKERS: number[][] = [];
const STICKER_INDEX = new Map<string, number>();
for (let f = 0; f < 6; f++) {
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      let p: number[];
      switch (f) {
        case 0: p = [c - 1, 1, r - 1]; break;
        case 1: p = [1, 1 - r, 1 - c]; break;
        case 2: p = [c - 1, 1 - r, 1]; break;
        case 3: p = [c - 1, -1, 1 - r]; break;
        case 4: p = [-1, 1 - r, c - 1]; break;
        default: p = [1 - c, 1 - r, -1]; break;
      }
      const s = p.concat(NORMALS[f]);
      STICKER_INDEX.set(s.join(","), STICKERS.length);
      STICKERS.push(s);
    }
  }
}

function cubieFacelets(faces: number[][]): number[][] {
  return faces.map(fs => {
    const p = [0, 0, 0];
    for (const f of fs) {
      for (let k = 0; k < 3; k++) p[k] += NORMALS[f][k];
    }
    return fs.map(f => STICKER_INDEX.get(p.concat(NORMALS[f]).join(","))!);
  });
}

const CORNER_FACELETS = cubieFacelets(CORNER_FACES);
const EDGE_FACELETS = cubieFacelets(EDGE_FACES);

function solvedCube(): Cube {
  return {
    cp: Uint8Array.from([0, 1, 2, 3, 4, 5, 6, 7]),
    co: new Uint8Array(8),
    ep: Uint8Array.from([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]),
    eo: new Uint8Array(12),
  };
}

function cloneCube(c: Cube): Cube {
  return { cp: c.cp.slice(), co: c.co.slice(), ep: c.ep.slice(), eo: c.eo.slice() };
}

function parity(p: Uint8Array): number {
  let v = 0;
  for (let i = 0; i < p.length; i++) {
    for (let j = i + 1; j < p.length; j++) v ^= +(p[i] > p[j]);
  }
  return v;
}

/** Parse fixed-center Kociemba facelets, rejecting physically illegal cubes. */
export function parseFacelets(s: string): Cube {
  if (typeof s !== "string" || s.length !== 54) {
    throw new Error("Expected exactly 54 URFDLB facelets");
  }
  const colors = new Uint8Array(54);
  const counts = new Uint8Array(6);
  for (let i = 0; i < 54; i++) {
    const f = FACES.indexOf(s[i]);
    if (f < 0) throw new Error("Unknown facelet color");
    colors[i] = f;
    counts[f]++;
  }
  for (let f = 0; f < 6; f++) {
    if (counts[f] !== 9 || colors[f * 9 + 4] !== f) {
      throw new Error("Each face needs nine stickers and its fixed center");
    }
  }
  const c = solvedCube();
  let cornerMask = 0, edgeMask = 0, cornerSum = 0, edgeSum = 0;
  for (let pos = 0; pos < 8; pos++) {
    const fs = CORNER_FACELETS[pos];
    let piece = -1, orientation = -1;
    for (let o = 0; o < 3; o++) {
      for (let p = 0; p < 8; p++) {
        const expected = CORNER_FACES[p];
        if (colors[fs[o]] === expected[0] &&
            colors[fs[(o + 1) % 3]] === expected[1] &&
            colors[fs[(o + 2) % 3]] === expected[2]) {
          piece = p;
          orientation = o;
        }
      }
    }
    if (piece < 0 || (cornerMask & (1 << piece))) throw new Error("Invalid corner pieces");
    cornerMask |= 1 << piece;
    c.cp[pos] = piece;
    c.co[pos] = orientation;
    cornerSum += orientation;
  }
  for (let pos = 0; pos < 12; pos++) {
    const fs = EDGE_FACELETS[pos];
    let piece = -1, orientation = -1;
    for (let o = 0; o < 2; o++) {
      for (let p = 0; p < 12; p++) {
        if (colors[fs[o]] === EDGE_FACES[p][0] &&
            colors[fs[1 - o]] === EDGE_FACES[p][1]) {
          piece = p;
          orientation = o;
        }
      }
    }
    if (piece < 0 || (edgeMask & (1 << piece))) throw new Error("Invalid edge pieces");
    edgeMask |= 1 << piece;
    c.ep[pos] = piece;
    c.eo[pos] = orientation;
    edgeSum += orientation;
  }
  if (cornerSum % 3 || edgeSum % 2 || parity(c.cp) !== parity(c.ep)) {
    throw new Error("Impossible corner twist, edge flip, or permutation parity");
  }
  return c;
}

function multiplyInto(a: Cube, b: Cube, out: Cube): void {
  for (let i = 0; i < 8; i++) {
    const j = b.cp[i];
    out.cp[i] = a.cp[j];
    out.co[i] = (a.co[j] + b.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    const j = b.ep[i];
    out.ep[i] = a.ep[j];
    out.eo[i] = a.eo[j] ^ b.eo[i];
  }
}

let cubieMoves: Cube[] | undefined;

function getMoves(): Cube[] {
  if (cubieMoves) return cubieMoves;
  const moves: Cube[] = [];
  for (let face = 0; face < 6; face++) {
    const n = NORMALS[face];
    const facelets = Array.from({ length: 54 }, (_, i) => FACES[(i / 9) | 0]);
    for (let i = 0; i < 54; i++) {
      const s = STICKERS[i];
      if (s[0] * n[0] + s[1] * n[1] + s[2] * n[2] !== 1) continue;
      const rotated: number[] = [];
      for (let k = 0; k < 6; k += 3) {
        const x = s[k], y = s[k + 1], z = s[k + 2];
        const dot = x * n[0] + y * n[1] + z * n[2];
        // Clockwise is -90 degrees about the outward face normal.
        rotated.push(
          n[0] * dot - (n[1] * z - n[2] * y),
          n[1] * dot - (n[2] * x - n[0] * z),
          n[2] * dot - (n[0] * y - n[1] * x),
        );
      }
      const destination = STICKER_INDEX.get(rotated.join(","))!;
      facelets[destination] = FACES[(i / 9) | 0];
    }
    const q = parseFacelets(facelets.join(""));
    const q2 = solvedCube(), q3 = solvedCube();
    multiplyInto(q, q, q2);
    multiplyInto(q2, q, q3);
    moves.push(q, q2, q3);
  }
  cubieMoves = moves;
  return moves;
}

/** Return a new cube; the input and the move array are never modified. */
export function applyMoves(c: Cube, moves: number[]): Cube {
  const definitions = getMoves();
  let a = cloneCube(c), b = solvedCube();
  for (const m of moves) {
    if (!Number.isInteger(m) || m < 0 || m >= 18) throw new Error("Move outside 0..17");
    multiplyInto(a, definitions[m], b);
    const swap = a; a = b; b = swap;
  }
  return a;
}

export function isSolved(c: Cube): boolean {
  for (let i = 0; i < 8; i++) if (c.cp[i] !== i || c.co[i] !== 0) return false;
  for (let i = 0; i < 12; i++) if (c.ep[i] !== i || c.eo[i] !== 0) return false;
  return true;
}

function toFacelets(c: Cube): string {
  const s = Array.from({ length: 54 }, (_, i) => FACES[(i / 9) | 0]);
  for (let pos = 0; pos < 8; pos++) {
    for (let k = 0; k < 3; k++) {
      s[CORNER_FACELETS[pos][(k + c.co[pos]) % 3]] = FACES[CORNER_FACES[c.cp[pos]][k]];
    }
  }
  for (let pos = 0; pos < 12; pos++) {
    for (let k = 0; k < 2; k++) {
      s[EDGE_FACELETS[pos][k ^ c.eo[pos]]] = FACES[EDGE_FACES[c.ep[pos]][k]];
    }
  }
  return s.join("");
}

function inverseCube(c: Cube): Cube {
  const out = solvedCube();
  for (let i = 0; i < 8; i++) {
    out.cp[c.cp[i]] = i;
    out.co[c.cp[i]] = (3 - c.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    out.ep[c.ep[i]] = i;
    out.eo[c.ep[i]] = c.eo[i];
  }
  return out;
}

const POPCOUNT = new Uint8Array(4096);
for (let i = 1; i < 4096; i++) POPCOUNT[i] = POPCOUNT[i >> 1] + (i & 1);
const FACTORIAL = [1];
for (let i = 1; i <= 12; i++) FACTORIAL[i] = FACTORIAL[i - 1] * i;

function rankPermutation(p: Uint8Array, n: number, start = 0, subtract = 0): number {
  let rank = 0, seen = 0;
  for (let i = 0; i < n - 1; i++) {
    const v = p[start + i] - subtract;
    rank = rank * (n - i) + v - POPCOUNT[seen & ((1 << v) - 1)];
    seen |= 1 << v;
  }
  return rank;
}

function unrankPermutation(rank: number, n: number, out: Uint8Array): void {
  let available = (1 << n) - 1;
  for (let i = 0; i < n; i++) {
    const f = FACTORIAL[n - i - 1];
    let kth = (rank / f) | 0;
    rank %= f;
    let v = 0;
    while (true) {
      if (available & (1 << v)) {
        if (kth === 0) break;
        kth--;
      }
      v++;
    }
    out[i] = v;
    available ^= 1 << v;
  }
}

function twistCoordinate(co: Uint8Array): number {
  let t = 0;
  for (let i = 0; i < 7; i++) t = t * 3 + co[i];
  return t;
}

function flipCoordinate(eo: Uint8Array): number {
  let f = 0;
  for (let i = 0; i < 11; i++) f = f * 2 + eo[i];
  return f;
}

// In G1 only U/D quarter turns and side-face half turns are legal.
const P2_MOVES = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16];
const IS_P2 = new Uint8Array(18);
for (const m of P2_MOVES) IS_P2[m] = 1;
const P1_ALLOWED: number[][] = [];
const P2_ALLOWED: number[][] = [];
const P1_OPPOSITE_ROOT = [9, 10, 11, 12, 13, 14, 15, 16, 17, 0, 1, 2, 3, 4, 5, 6, 7, 8];
for (let previous = 0; previous <= 6; previous++) {
  const a: number[] = [], b: number[] = [];
  for (let m = 0; m < 18; m++) {
    const f = (m / 3) | 0;
    // Opposite turns commute: retain only the low-face-first ordering.
    if (f === previous || (previous < 6 && f === previous - 3)) continue;
    a.push(m);
  }
  for (let k = 0; k < 10; k++) {
    const f = (P2_MOVES[k] / 3) | 0;
    if (f !== previous && !(previous < 6 && f === previous - 3)) b.push(k);
  }
  P1_ALLOWED.push(a);
  P2_ALLOWED.push(b);
}

interface Tables {
  twist: Uint16Array;
  flip: Uint16Array;
  slice: Uint16Array;
  sliceIndex: Int16Array;
  cp: Uint16Array;
  ep: Uint16Array;
  sp: Uint8Array;
  combination: Uint8Array;
  twistSlice: Uint8Array;
  flipSlice: Uint8Array;
  twistFlip: Uint8Array;
  cpSp: Uint8Array;
  epSp: Uint8Array;
  cpCombination: Uint8Array;
  epCombination: Uint8Array;
}

type MoveTable = Uint8Array | Uint16Array;

/** Breadth-first distances on a product of two projected move graphs. */
function productDistances(
  a: MoveTable, b: MoveTable, na: number, nb: number, width: number, goal = 0,
): Uint8Array {
  const distance = new Uint8Array(na * nb);
  distance.fill(255);
  const queue = new Uint32Array(na * nb);
  let head = 0, tail = 1;
  queue[0] = goal;
  distance[goal] = 0;
  while (head < tail && tail < distance.length) {
    const index = queue[head++];
    const ai = (index / nb) | 0;
    const bi = index - ai * nb;
    const rowA = ai * width, rowB = bi * width;
    const depth = distance[index] + 1;
    for (let m = 0; m < width; m++) {
      const next = a[rowA + m] * nb + b[rowB + m];
      if (distance[next] === 255) {
        distance[next] = depth;
        queue[tail++] = next;
      }
    }
  }
  return distance;
}

let cachedTables: Tables | undefined;

function getTables(): Tables {
  if (cachedTables) return cachedTables;
  const moves = getMoves();
  const twist = new Uint16Array(2187 * 18);
  const flip = new Uint16Array(2048 * 18);
  const slice = new Uint16Array(495 * 18);
  const cp = new Uint16Array(40320 * 10);
  const ep = new Uint16Array(40320 * 10);
  const sp = new Uint8Array(24 * 10);
  const combination = new Uint8Array(40320);
  const sliceIndex = new Int16Array(4096);
  sliceIndex.fill(-1);
  const sliceMask = new Uint16Array(495);
  let count = 0;
  for (let mask = 4095; mask >= 0; mask--) {
    if (POPCOUNT[mask] === 4) {
      sliceIndex[mask] = count;
      sliceMask[count++] = mask;
    }
  }

  const orientation = new Uint8Array(12);
  const transformed = new Uint8Array(12);
  for (let t = 0; t < 2187; t++) {
    let value = t, sum = 0;
    for (let i = 6; i >= 0; i--) {
      orientation[i] = value % 3;
      sum += orientation[i];
      value = (value / 3) | 0;
    }
    orientation[7] = (3 - sum % 3) % 3;
    for (let m = 0; m < 18; m++) {
      const move = moves[m];
      for (let i = 0; i < 8; i++) transformed[i] = (orientation[move.cp[i]] + move.co[i]) % 3;
      twist[t * 18 + m] = twistCoordinate(transformed);
    }
  }
  for (let f = 0; f < 2048; f++) {
    let value = f, sum = 0;
    for (let i = 10; i >= 0; i--) {
      orientation[i] = value & 1;
      sum ^= orientation[i];
      value >>= 1;
    }
    orientation[11] = sum;
    for (let m = 0; m < 18; m++) {
      const move = moves[m];
      for (let i = 0; i < 12; i++) transformed[i] = orientation[move.ep[i]] ^ move.eo[i];
      flip[f * 18 + m] = flipCoordinate(transformed);
    }
  }
  for (let s = 0; s < 495; s++) {
    for (let m = 0; m < 18; m++) {
      let mask = 0;
      for (let i = 0; i < 12; i++) {
        if (sliceMask[s] & (1 << moves[m].ep[i])) mask |= 1 << i;
      }
      slice[s * 18 + m] = sliceIndex[mask];
    }
  }

  const p = new Uint8Array(8), q = new Uint8Array(8);
  // Four-of-eight position coordinates, including the solved U-layer set.
  const combinationIndex = new Int16Array(256);
  combinationIndex.fill(-1);
  const combinationMask: number[] = [];
  for (let mask = 0; mask < 256; mask++) {
    if (POPCOUNT[mask] === 4) {
      combinationIndex[mask] = combinationMask.length;
      combinationMask.push(mask);
    }
  }
  const edgeCombinationMoves = new Uint8Array(70 * 10);
  const cornerCombinationMoves = new Uint8Array(70 * 10);
  for (let s = 0; s < 70; s++) {
    for (let k = 0; k < 10; k++) {
      const move = moves[P2_MOVES[k]];
      let em = 0, cm = 0;
      for (let i = 0; i < 8; i++) {
        if (combinationMask[s] & (1 << move.ep[i])) em |= 1 << i;
        if (combinationMask[s] & (1 << move.cp[i])) cm |= 1 << i;
      }
      edgeCombinationMoves[s * 10 + k] = combinationIndex[em];
      cornerCombinationMoves[s * 10 + k] = combinationIndex[cm];
    }
  }
  for (let r = 0; r < 40320; r++) {
    unrankPermutation(r, 8, p);
    let mask = 0;
    for (let i = 0; i < 8; i++) if (p[i] < 4) mask |= 1 << i;
    combination[r] = combinationIndex[mask];
    for (let k = 0; k < 10; k++) {
      const move = moves[P2_MOVES[k]];
      for (let i = 0; i < 8; i++) q[i] = p[move.cp[i]];
      cp[r * 10 + k] = rankPermutation(q, 8);
      for (let i = 0; i < 8; i++) q[i] = p[move.ep[i]];
      ep[r * 10 + k] = rankPermutation(q, 8);
    }
  }
  for (let r = 0; r < 24; r++) {
    unrankPermutation(r, 4, p);
    for (let k = 0; k < 10; k++) {
      const move = moves[P2_MOVES[k]];
      for (let i = 0; i < 4; i++) q[i] = p[move.ep[8 + i] - 8];
      sp[r * 10 + k] = rankPermutation(q, 4);
    }
  }

  const tables: Tables = {
    twist, flip, slice, sliceIndex, cp, ep, sp, combination,
    twistSlice: productDistances(twist, slice, 2187, 495, 18),
    flipSlice: productDistances(flip, slice, 2048, 495, 18),
    twistFlip: productDistances(twist, flip, 2187, 2048, 18),
    cpSp: productDistances(cp, sp, 40320, 24, 10),
    epSp: productDistances(ep, sp, 40320, 24, 10),
    cpCombination: productDistances(cp, edgeCombinationMoves, 40320, 70, 10),
    epCombination: productDistances(ep, cornerCombinationMoves, 40320, 70, 10),
  };
  cachedTables = tables;
  return tables;
}

function phase1Bound(t: number, f: number, s: number, tables: Tables, cutoff = 99): number {
  let h = tables.twistSlice[t * 495 + s];
  if (h > cutoff) return h;
  const b = tables.flipSlice[f * 495 + s];
  if (b > h) h = b;
  if (h > cutoff) return h;
  const c = tables.twistFlip[t * 2048 + f];
  return c > h ? c : h;
}

function phase2Bound(cp: number, ep: number, sp: number, tables: Tables, cutoff = 99): number {
  let h = tables.cpSp[cp * 24 + sp];
  if (h > cutoff) return h;
  const b = tables.epSp[ep * 24 + sp];
  if (b > h) h = b;
  if (h > cutoff) return h;
  const c = tables.cpCombination[cp * 70 + tables.combination[ep]];
  if (c > h) h = c;
  if (h > cutoff) return h;
  const d = tables.epCombination[ep * 70 + tables.combination[cp]];
  return d > h ? d : h;
}

interface Variant {
  cube: Cube;
  back: number[];
  inverse: boolean;
  twist: number;
  flip: number;
  slice: number;
  lower: number;
  // Left pre-multiplication x*c changes a solution s into the original's s*x.
  tail?: number[];
}

function makeVariants(c: Cube, tables: Tables): Variant[] {
  const variants: Variant[] = [];
  for (let inverted = 0; inverted < 2; inverted++) {
    const source = inverted ? inverseCube(c) : c;
    const facelets = toFacelets(source);
    for (let rotation = 0; rotation < 3; rotation++) {
      const out = new Array<string>(54);
      const faceMap: number[] = [];
      const back: number[] = [];
      for (let f = 0; f < 6; f++) {
        let n = NORMALS[f].slice();
        for (let k = 0; k < rotation; k++) n = [n[1], n[2], n[0]];
        const mapped = NORMALS.findIndex(v => v[0] === n[0] && v[1] === n[1] && v[2] === n[2]);
        faceMap[f] = mapped;
        back[mapped] = f;
      }
      for (let i = 0; i < 54; i++) {
        let s = STICKERS[i].slice();
        for (let k = 0; k < rotation; k++) s = [s[1], s[2], s[0], s[4], s[5], s[3]];
        out[STICKER_INDEX.get(s.join(","))!] = FACES[faceMap[FACES.indexOf(facelets[i])]];
      }
      const cube = rotation === 0 ? source : parseFacelets(out.join(""));
      let mask = 0;
      for (let i = 0; i < 12; i++) if (cube.ep[i] >= 8) mask |= 1 << i;
      const twist = twistCoordinate(cube.co), flip = flipCoordinate(cube.eo);
      const slice = tables.sliceIndex[mask];
      variants.push({
        cube, back, inverse: !!inverted, twist, flip, slice,
        lower: phase1Bound(twist, flip, slice, tables),
      });
    }
  }
  // Stable sort is specified by ECMAScript. Ties retain a fixed axis order.
  variants.sort((a, b) => a.lower - b.lower);
  return variants;
}

function normalizeMoves(input: number[]): number[] {
  const moves = input.slice();
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i + 1 < moves.length; i++) {
      const a = (moves[i] / 3) | 0, b = (moves[i + 1] / 3) | 0;
      if (a === b) {
        const power = (moves[i] % 3 + moves[i + 1] % 3 + 2) % 4;
        if (power === 0) moves.splice(i, 2);
        else moves.splice(i, 2, a * 3 + power - 1);
        changed = true;
        break;
      }
      if (a === b + 3) {
        const temp = moves[i]; moves[i] = moves[i + 1]; moves[i + 1] = temp;
        changed = true;
      }
    }
  }
  return moves;
}

interface Search {
  tables: Tables;
  nodes: number;
  limit: number;
  best: number[] | null;
  p2Path: Int8Array;
}

/** A phase-2 attempt survives a slice boundary without discarding its branch. */
class Phase2Cursor {
  corners = new Uint16Array(20);
  edges = new Uint16Array(20);
  slices = new Uint8Array(20);
  next = new Uint8Array(20);
  path = new Int8Array(20);
  depth = 0;
  level = 0;
  previous = 6;
  active = false;
  rootVisited = false;

  start(corner: number, edge: number, slice: number, previous: number, tables: Tables): void {
    this.corners[0] = corner;
    this.edges[0] = edge;
    this.slices[0] = slice;
    this.previous = previous;
    this.depth = phase2Bound(corner, edge, slice, tables);
    this.level = 0;
    this.next[0] = 0;
    this.rootVisited = false;
    this.active = true;
  }

  run(search: Search, ceiling: number, maximum: number): number {
    const tables = search.tables;
    while (this.depth <= maximum) {
      if (search.nodes >= ceiling) return -1;
      if (!this.rootVisited) {
        this.rootVisited = true;
        search.nodes++;
        if (this.depth === 0) {
          this.active = false;
          return 0;
        }
      }
      if (search.nodes >= ceiling) return -1;
      while (this.level >= 0) {
        const level = this.level;
        const previous = level === 0 ? this.previous : (this.path[level - 1] / 3) | 0;
        const allowed = P2_ALLOWED[previous];
        if (this.next[level] >= allowed.length) {
          this.level--;
          continue;
        }
        const k = allowed[this.next[level]++];
        const remaining = this.depth - level - 1;
        const corner = tables.cp[this.corners[level] * 10 + k];
        const slice = tables.sp[this.slices[level] * 10 + k];
        if (tables.cpSp[corner * 24 + slice] > remaining) continue;
        const edge = tables.ep[this.edges[level] * 10 + k];
        if (tables.epSp[edge * 24 + slice] > remaining) continue;
        if (tables.cpCombination[corner * 70 + tables.combination[edge]] > remaining) continue;
        if (tables.epCombination[edge * 70 + tables.combination[corner]] > remaining) continue;
        search.nodes++;
        this.path[level] = P2_MOVES[k];
        if (remaining === 0) {
          search.p2Path.set(this.path);
          this.active = false;
          return this.depth;
        }
        this.level++;
        this.corners[this.level] = corner;
        this.edges[this.level] = edge;
        this.slices[this.level] = slice;
        this.next[this.level] = 0;
        if (search.nodes >= ceiling) return -1;
      }
      this.depth++;
      this.level = 0;
      this.next[0] = 0;
      this.rootVisited = false;
    }
    this.active = false;
    return -1;
  }
}

/**
 * Resumable IDA* at one phase-1 depth. Retaining the DFS stack lets the
 * variants share the budget without restarting searches or repeating prefixes.
 * Full permutations are reconstructed only at subgroup hits.
 */
class Phase1Cursor {
  variant: Variant;
  depth: number;
  path = new Int8Array(20);
  twists = new Uint16Array(20);
  flips = new Uint16Array(20);
  slices = new Uint16Array(20);
  next = new Uint8Array(20);
  level = 0;
  done = false;
  rootVisited = false;

  constructor(variant: Variant, depth: number) {
    this.variant = variant;
    this.depth = depth;
    this.twists[0] = variant.twist;
    this.flips[0] = variant.flip;
    this.slices[0] = variant.slice;
  }

  nextLeaf(search: Search, ceiling: number): boolean {
    if (this.done) return false;
    if (!this.rootVisited) {
      this.rootVisited = true;
      search.nodes++;
      if (this.depth === 0) {
        this.done = true;
        return this.variant.lower === 0;
      }
    }
    const tables = search.tables;
    if (search.nodes >= ceiling) return false;
    scan: while (this.level >= 0) {
      const level = this.level;
      const previous = level === 0 ? 6 : (this.path[level - 1] / 3) | 0;
      const allowed = level === 0 && this.depth >= 11 && this.variant.inverse ? P1_OPPOSITE_ROOT : P1_ALLOWED[previous];
      const remaining = this.depth - level - 1;
      const tr = this.twists[level] * 18;
      const fr = this.flips[level] * 18;
      const sr = this.slices[level] * 18;
      while (this.next[level] < allowed.length) {
        const move = allowed[this.next[level]++];
        // A final G1 move belongs in phase 2.
        if (remaining === 0 && IS_P2[move]) continue;
        const t = tables.twist[tr + move];
        const s = tables.slice[sr + move];
        if (tables.twistSlice[t * 495 + s] > remaining) continue;
        const f = tables.flip[fr + move];
        if (tables.flipSlice[f * 495 + s] > remaining) continue;
        if (tables.twistFlip[t * 2048 + f] > remaining) continue;
        if (t === 0 && f === 0 && s === 0 && remaining > 0 && remaining < 5) continue;
        search.nodes++;
        this.path[level] = move;
        if (remaining === 0) return true;
        this.level++;
        this.twists[this.level] = t;
        this.flips[this.level] = f;
        this.slices[this.level] = s;
        this.next[this.level] = 0;
        if (search.nodes >= ceiling) return false;
        continue scan;
      }
      this.level--;
    }
    this.done = true;
    return false;
  }
}

function recordSolution(cursor: Phase1Cursor, phase2Length: number, search: Search): void {
  const variant = cursor.variant;
  const moves: number[] = [];
  for (let i = 0; i < cursor.depth; i++) {
    const m = cursor.path[i];
    moves.push(variant.back[(m / 3) | 0] * 3 + m % 3);
  }
  for (let i = 0; i < phase2Length; i++) {
    const m = search.p2Path[i];
    moves.push(variant.back[(m / 3) | 0] * 3 + m % 3);
  }
  if (variant.tail) for (const m of variant.tail) moves.push(variant.back[(m / 3) | 0] * 3 + m % 3);
  if (variant.inverse) {
    moves.reverse();
    for (let i = 0; i < moves.length; i++) {
      const m = moves[i];
      moves[i] = ((m / 3) | 0) * 3 + 2 - m % 3;
    }
  }
  const reduced = normalizeMoves(moves);
  if (search.best === null || reduced.length < search.best.length) search.best = reduced;
}

// Scratch space is private to a solve invocation, not shared with callers.
interface PermutationScratch {
  cp: Uint8Array;
  cpNext: Uint8Array;
  ep: Uint8Array;
  epNext: Uint8Array;
}

/**
 * Each axis enumerates phase-1 depths in order, including its minimum+2,
 * before widening further. Each subgroup endpoint keeps its entire phase-2
 * search until it completes or a better incumbent makes it unnecessary.
 */
interface AxisSearch {
  cursor: Phase1Cursor;
  completion: Phase2Cursor;
  optimal: number;
  // Pre-moves whose first turns differ by a G1 half turn share a P1 tree.
  partner?: Variant;
  second?: boolean;
  done: boolean;
}

/**
 * Persistent search across three subgroup axes, both directions, and pre-moves.
 * A node is an entered DFS state. Every advance strictly observes its quota,
 * including feasibility. Table generation is shared and fixed. No clocks or
 * external entropy are used, and the caller's cube is never changed.
 */
export class TwoPhaseSearch {
  search: Search;
  axes: AxisSearch[];
  scratch: PermutationScratch = {
    cp: new Uint8Array(8), cpNext: new Uint8Array(8),
    ep: new Uint8Array(12), epNext: new Uint8Array(12),
  };
  nextAxis = 0;
  nextExtra = 6;
  useExtra = false;
  useDouble = false;
  nextDouble = 30;
  done = false;

  constructor(c: Cube) {
    const tables = getTables();
    const variants = makeVariants(c, tables);
    this.search = {
      tables, nodes: 0, limit: 0, best: isSolved(c) ? [] : null,
      p2Path: new Int8Array(20),
    };
    this.axes = variants.map(variant => ({
      cursor: new Phase1Cursor(variant, variant.lower),
      completion: new Phase2Cursor(), optimal: -1, done: false,
    }));
    // All pairs have identical orientation/slice coordinates. Reconstruct
    // permutations separately at each leaf to complete both full cube states.
    const addPreMoves = (variant: Variant, tail: number[]): void => {
      const cube = solvedCube();
      multiplyInto(applyMoves(solvedCube(), tail), variant.cube, cube);
      let mask = 0;
      for (let i = 0; i < 12; i++) if (cube.ep[i] >= 8) mask |= 1 << i;
      const twist = twistCoordinate(cube.co), flip = flipCoordinate(cube.eo), slice = tables.sliceIndex[mask];
      const v = { ...variant, cube, twist, flip, slice, tail, lower: phase1Bound(twist, flip, slice, tables) };
      const partnerTail = [tail[0] + 2, ...tail.slice(1)];
      const partnerCube = solvedCube();
      multiplyInto(applyMoves(solvedCube(), partnerTail), variant.cube, partnerCube);
      const partner = { ...v, cube: partnerCube, tail: partnerTail };
      this.axes.push({cursor: new Phase1Cursor(v, v.lower), completion: new Phase2Cursor(), optimal: -1, partner, done: false});
    };
    for (const variant of variants) {
      for (const face of [3, 6, 12, 15]) addPreMoves(variant, [face]);
    }
    for (const variant of variants) {
      for (const face of [3, 6, 12, 15]) {
        for (const last of [0, 2, 9, 11]) addPreMoves(variant, [face, last]);
      }
    }
    // Additional two-turn conjugates with perpendicular side-face tails.
    // These complement the existing side-then-U/D set without changing the
    // original six traversals or their phase-1 coordinates.
    for (const variant of variants) {
      for (const face of [3, 6, 12, 15]) {
        const f = (face / 3) | 0;
        const opposite = f === 1 ? 4 : f === 4 ? 1 : f === 2 ? 5 : 2;
        const side = [3, 5, 6, 8, 12, 14, 15, 17].filter(m => {
          const g = (m / 3) | 0;
          return g !== f && g !== opposite;
        });
        for (const last of side) addPreMoves(variant, [face, last]);
      }
    }
    if (isSolved(c)) this.done = true;
  }

  get nodes(): number { return this.search.nodes; }
  get solution(): number[] {
    if (this.search.best === null) throw new Error("Search has no feasible solution yet");
    return this.search.best;
  }

  private startCompletion(axis: AxisSearch): void {
    const cursor = axis.cursor;
    const moves = getMoves();
    let cp = this.scratch.cp, cpNext = this.scratch.cpNext;
    let ep = this.scratch.ep, epNext = this.scratch.epNext;
    cp.set(cursor.variant.cube.cp);
    ep.set(cursor.variant.cube.ep);
    for (let k = 0; k < cursor.depth; k++) {
      const move = moves[cursor.path[k]];
      for (let i = 0; i < 8; i++) cpNext[i] = cp[move.cp[i]];
      for (let i = 0; i < 12; i++) epNext[i] = ep[move.ep[i]];
      const cs = cp; cp = cpNext; cpNext = cs;
      const es = ep; ep = epNext; epNext = es;
    }
    const previous = this.search.best === null || cursor.depth === 0 ? 6 : (cursor.path[cursor.depth - 1] / 3) | 0;
    axis.completion.start(rankPermutation(cp, 8), rankPermutation(ep, 8),
      rankPermutation(ep, 4, 8, 8), previous, this.search.tables);
  }

  advance(nodeQuota: number): number {
    if (!Number.isFinite(nodeQuota) || nodeQuota < 0) throw new Error("Invalid node quota");
    const search = this.search;
    const before = search.nodes;
    search.limit = before + Math.floor(nodeQuota);
    while (search.nodes < search.limit && !this.done && (search.best === null || search.best.length > 15)) {
      let axis: AxisSearch;
      // Establish the original traversal first, then split entered states
      // 50% original, 25% one pre-move, 25% two pre-moves.
      if (search.nodes >= 500_000 && this.useExtra) {
        if (this.useDouble) {
          axis = this.axes[this.nextDouble++];
          if (this.nextDouble >= this.axes.length) this.nextDouble = 30;
        } else {
          axis = this.axes[this.nextExtra++];
          if (this.nextExtra >= 30) this.nextExtra = 6;
        }
        this.useDouble = !this.useDouble;
      } else {
        axis = this.axes[this.nextAxis];
        this.nextAxis = (this.nextAxis + 1) % 6;
      }
      this.useExtra = !this.useExtra;
      if (axis.done) {
        this.done = this.axes.every(a => a.done);
        continue;
      }
      const ceiling = Math.min(search.limit, search.nodes + 4096);
      while (search.nodes < ceiling && !axis.done) {
        if (axis.completion.active) {
          const maximum = search.best === null ? 18 : Math.min(18, search.best.length - axis.cursor.depth - 1);
          const length = axis.completion.run(search, ceiling, maximum);
          if (length >= 0) {
            recordSolution(axis.cursor, length, search);
            if (search.best !== null && search.best.length <= 15) break;
          }
          if (!axis.completion.active && axis.partner) {
            const swap = axis.cursor.variant;
            axis.cursor.variant = axis.partner;
            axis.partner = swap;
            axis.second = !axis.second;
            if (axis.second) {
              this.startCompletion(axis);
              continue;
            }
          }
          if (axis.completion.active) break;
        } else if (axis.cursor.nextLeaf(search, ceiling)) {
          if (axis.optimal < 0) axis.optimal = axis.cursor.depth;
          this.startCompletion(axis);
        } else if (axis.cursor.done) {
          const depth = axis.cursor.depth + 1;
          if (depth > 15 || (search.best !== null && depth >= search.best.length)) axis.done = true;
          else axis.cursor = new Phase1Cursor(axis.cursor.variant, depth);
        } else break;
      }
    }
    return search.nodes - before;
  }
}

export function solveTwoPhase(c: Cube, nodeBudget: number): number[] {
  const solver = new TwoPhaseSearch(c);
  solver.advance(nodeBudget);
  return solver.solution;
}

/** Fixed startup work; its state is discarded and its nodes are accounted. */
export function warmUp(): number {
  const cube = applyMoves(solvedCube(), [3, 0, 6, 13, 11, 16, 2, 7, 12, 4, 9, 15, 1, 8, 5, 10, 14, 17]);
  const solver = new TwoPhaseSearch(cube);
  const nodes = solver.advance(32_768);
  if (solver.search.best !== null && !isSolved(applyMoves(cube, solver.solution))) {
    throw new Error('Warm-up solution failed replay');
  }
  return nodes;
}

if (process.env.SOLVER_SELFTEST) {
  // Fixed corpus; even the optional self-test uses no clock or RNG.
  const scrambles = [
    [1, 17, 0, 9, 2, 6, 17, 4, 2, 4, 15, 3, 11, 17, 10, 7],
    [4, 7, 4, 0, 4, 13, 3, 13, 7, 12, 11, 7, 4, 13, 1, 10, 8],
    [6, 3, 16, 7, 4, 7, 13, 5, 1, 9, 4, 6, 14, 9, 6, 3, 1, 5],
    [5, 6, 3, 1, 8, 5, 11, 14, 1, 8, 10, 15, 7, 12, 10, 5],
    [16, 3, 1, 17, 4, 10, 7, 16, 13, 11, 3, 7, 1, 17, 5, 12, 0],
    [8, 5, 1, 16, 9, 13, 7, 2, 6, 12, 11, 7, 3, 14, 0, 12, 2, 5],
    [9, 3, 2, 3, 9, 2, 9, 7, 13, 4, 14, 10, 13, 3, 2, 3],
    [15, 12, 5, 10, 6, 0, 9, 0, 12, 1, 9, 1, 7, 4, 7, 15, 14],
    [15, 8, 17, 12, 3, 10, 2, 9, 12, 11, 6, 9, 17, 6, 0, 9, 15, 9],
    [6, 4, 1, 8, 4, 9, 14, 15, 1, 6, 0, 17, 13, 3, 10, 1],
    [4, 10, 4, 6, 14, 6, 10, 8, 0, 8, 9, 12, 3, 16, 5, 6, 3],
    [0, 9, 2, 3, 14, 4, 17, 13, 10, 13, 5, 0, 4, 15, 11, 4, 11, 3],
    [1, 3, 11, 2, 10, 12, 4, 10, 3, 17, 10, 12, 4, 12, 6, 15],
    [17, 14, 15, 6, 4, 16, 10, 14, 5, 10, 7, 11, 1, 13, 9, 6, 2],
    [16, 9, 12, 9, 14, 17, 6, 10, 12, 15, 1, 16, 3, 6, 14, 0, 17, 3],
    [0, 9, 12, 15, 6, 14, 1, 13, 10, 17, 7, 14, 0, 15, 14, 5],
    [5, 17, 7, 4, 6, 9, 12, 10, 4, 1, 11, 8, 2, 11, 5, 1, 12],
    [6, 15, 11, 3, 12, 8, 11, 17, 4, 11, 12, 10, 1, 9, 6, 3, 0, 11],
    [17, 3, 0, 8, 16, 3, 2, 6, 14, 9, 1, 8, 11, 14, 7, 14],
    [1, 12, 6, 13, 7, 1, 5, 1, 13, 2, 6, 13, 17, 8, 17, 11, 7],
  ];
  const assert = (condition: boolean, message: string): void => {
    if (!condition) throw new Error("Self-test: " + message);
  };
  const identity = solvedCube();
  const solvedString = Array.from(FACES, f => f.repeat(9)).join("");
  assert(isSolved(parseFacelets(solvedString)), "solved facelet parsing");
  for (let f = 0; f < 6; f++) {
    const q = f * 3;
    assert(isSolved(applyMoves(identity, [q, q, q, q])), "quarter-turn order");
    assert(isSolved(applyMoves(identity, [q, q + 2])), "inverse move");
    assert(toFacelets(applyMoves(identity, [q, q])) === toFacelets(applyMoves(identity, [q + 1])), "half turn");
  }
  // An external convention anchor: R sends URF to UBR and UF to itself.
  const r = applyMoves(identity, [3]);
  assert(r.cp[3] === 0 && r.ep[1] === 1, "clockwise R convention");
  const lengths: number[] = [];
  for (let test = 0; test < 20; test++) {
    const scramble = scrambles[test];
    const scrambled = applyMoves(identity, scramble);
    const cube = parseFacelets(toFacelets(scrambled));
    assert(toFacelets(cube) === toFacelets(scrambled), "facelet round trip");
    const before = toFacelets(cube);
    const solution = solveTwoPhase(cube, 10_000_000);
    assert(solution.every(m => Number.isInteger(m) && m >= 0 && m < 18), "move encoding");
    assert(isSolved(applyMoves(cube, solution)), "solution replay for cube " + (test + 1));
    assert(toFacelets(cube) === before, "input immutability");
    lengths.push(solution.length);
    console.log("cube " + (test + 1) + ": " + solution.length + " moves; verified");
  }
  const sorted = lengths.slice().sort((a, b) => a - b);
  console.log("All 20 verified. min/median/max: " + sorted[0] + "/" + ((sorted[9] + sorted[10]) / 2) + "/" + sorted[19]);
}
