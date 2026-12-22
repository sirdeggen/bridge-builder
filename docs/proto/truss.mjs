// Reference solver for Bridge Builder (see docs/DESIGN.md section 3). Promote to src/games/bridge-builder/truss.js.
// A plane frame: every member is an Euler-Bernoulli beam-column with rigid joints. Pure, deterministic, no DOM.
// Units: 1 length = one "ken" (the peg spacing). Loads are "bundles". Tension is positive.

export const MATERIAL = {
  // EI = bending stiffness in the solver (0 = lashed, a hinge at both ends). EIb = the stiffness used for the buckling limit.
  beam: { EA: 400, EI: 0, EIb: 1.0, T: 8, C: 8 },
  plank: { EA: 160, EI: 0.5, T: 4, C: 4, M: 0.45 },
  rope: { EA: 120, EI: 0, T: 6, C: 0 },
  // rib: laminated bamboo bow. Stiff in bending, rigid at the joints; the only piece that can make an arch ring.
  rib: { EA: 400, EI: 8, EIb: 8, T: 8, C: 8, M: 1.0 },
};
export const SAG_LIMIT = 0.12; // ken, deck node drop that still counts as "firm"
export const REACH = { beam: 3.3, plank: 2.3, rope: 7.5, rib: 2.6 }; // a puzzle may override with puzzle.reach
export const STEP = 0.25; // load stations along the deck, in ken

const PI2 = Math.PI * Math.PI;

export function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

// ---- linear algebra: dense symmetric positive definite solve (Cholesky) with a tiny regulariser ----
function solveSPD(K, n, f) {
  const L = new Float64Array(n * n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = K[i * n + j];
      for (let k = 0; k < j; k++) s -= L[i * n + k] * L[j * n + k];
      if (i === j) L[i * n + i] = Math.sqrt(Math.max(s, 1e-12)); else L[i * n + j] = s / L[j * n + j];
    }
  }
  const y = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = f[i]; for (let k = 0; k < i; k++) s -= L[i * n + k] * y[k]; y[i] = s / L[i * n + i]; }
  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= L[k * n + i] * x[k]; x[i] = s / L[i * n + i]; }
  return x;
}

/** Turn a puzzle + members into nodes and elements. Planks are split in two so a load can stand mid-plank. */
export function assemble(puzzle, members) {
  const pegById = new Map(puzzle.pegs.map((p) => [p.id, p]));
  const nodes = []; const index = new Map();
  const nodeOf = (id) => {
    if (index.has(id)) return index.get(id);
    const p = pegById.get(id);
    nodes.push({ id, x: p.x, y: p.y, fix: p.fix || null, peg: true });
    index.set(id, nodes.length - 1); return nodes.length - 1;
  };
  const elements = []; const pieces = [];
  members.forEach((m, mi) => {
    const a = nodeOf(m.a); const b = nodeOf(m.b);
    const mat = MATERIAL[m.kind];
    const parts = (m.kind === 'plank' || m.kind === 'rib') ? 2 : 1;
    let prev = a; const els = [];
    for (let s = 1; s <= parts; s++) {
      let cur = b;
      if (s < parts) {
        const t = s / parts;
        nodes.push({ id: `${m.a}~${m.b}#${s}`, x: nodes[a].x + (nodes[b].x - nodes[a].x) * t, y: nodes[a].y + (nodes[b].y - nodes[a].y) * t, fix: null, peg: false });
        cur = nodes.length - 1;
      }
      elements.push({ i: prev, j: cur, kind: m.kind, mi, mat }); els.push(elements.length - 1); prev = cur;
    }
    pieces.push({ ...m, mi, a, b, els, length: dist(nodes[a], nodes[b]) });
  });
  return { nodes, elements, pieces };
}

function elementStiffness(n, e, active) {
  const A = n[e.i]; const B = n[e.j];
  const L = dist(A, B); const c = (B.x - A.x) / L; const s = (B.y - A.y) / L;
  const ea = e.mat.EA * (active ? 1 : 1e-4); const ei = Math.max(e.mat.EI, 1e-7);
  const k = [
    [ea / L, 0, 0, -ea / L, 0, 0],
    [0, 12 * ei / L ** 3, 6 * ei / L ** 2, 0, -12 * ei / L ** 3, 6 * ei / L ** 2],
    [0, 6 * ei / L ** 2, 4 * ei / L, 0, -6 * ei / L ** 2, 2 * ei / L],
    [-ea / L, 0, 0, ea / L, 0, 0],
    [0, -12 * ei / L ** 3, -6 * ei / L ** 2, 0, 12 * ei / L ** 3, -6 * ei / L ** 2],
    [0, 6 * ei / L ** 2, 2 * ei / L, 0, -6 * ei / L ** 2, 4 * ei / L],
  ];
  const T = [[c, s, 0, 0, 0, 0], [-s, c, 0, 0, 0, 0], [0, 0, 1, 0, 0, 0], [0, 0, 0, c, s, 0], [0, 0, 0, -s, c, 0], [0, 0, 0, 0, 0, 1]];
  return { k, T, L };
}

function matmul(a, b) { const r = a.map(() => new Array(b[0].length).fill(0)); for (let i = 0; i < a.length; i++) for (let k = 0; k < b.length; k++) { const v = a[i][k]; if (v) for (let j = 0; j < b[0].length; j++) r[i][j] += v * b[k][j]; } return r; }
function transpose(a) { return a[0].map((_, j) => a.map((r) => r[j])); }

/** Solve one load case. loads: [{node, fy}] (fy negative = down). Ropes that would be pushed go slack. */
export function solve(model, loads) {
  const { nodes, elements } = model; const n = nodes.length * 3;
  const active = elements.map(() => true);
  const ks = elements.map((e) => elementStiffness(nodes, e, true));
  const F = new Float64Array(n); for (const l of loads) F[l.node * 3 + 1] += l.fy;
  let u; let N;
  for (let pass = 0; pass < 12; pass++) {
    const K = new Float64Array(n * n);
    elements.forEach((e, ei) => {
      const { k, T } = active[ei] ? ks[ei] : elementStiffness(nodes, e, false);
      const kg = matmul(transpose(T), matmul(k, T));
      const dof = [e.i * 3, e.i * 3 + 1, e.i * 3 + 2, e.j * 3, e.j * 3 + 1, e.j * 3 + 2];
      for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) K[dof[r] * n + dof[c]] += kg[r][c];
    });
    const big = 1e9;
    nodes.forEach((nd, i) => {
      if (nd.fix === 'pin') { K[(i * 3) * n + i * 3] += big; K[(i * 3 + 1) * n + i * 3 + 1] += big; }
      if (nd.fix === 'roll') { K[(i * 3 + 1) * n + i * 3 + 1] += big; }
      for (let d = 0; d < 3; d++) K[(i * 3 + d) * n + i * 3 + d] += 1e-6; // keeps a loose bit from being singular
    });
    u = solveSPD(K, n, F);
    N = elements.map((e, ei) => {
      const { k, T, L } = ks[ei]; void k;
      const A = nodes[e.i]; const B = nodes[e.j];
      const c = (B.x - A.x) / L; const s = (B.y - A.y) / L;
      const du = (u[e.j * 3] - u[e.i * 3]) * c + (u[e.j * 3 + 1] - u[e.i * 3 + 1]) * s;
      void T; return (e.mat.EA / L) * du;
    });
    let changed = false;
    elements.forEach((e, ei) => {
      if (e.kind !== 'rope') return;
      const should = N[ei] > -1e-9;
      if (should !== active[ei]) { active[ei] = should; changed = true; }
    });
    if (!changed) break;
  }
  // end moments
  const M = elements.map((e, ei) => {
    const { k, T } = ks[ei];
    const ul = [0, 0, 0, 0, 0, 0]; const dof = [e.i * 3, e.i * 3 + 1, e.i * 3 + 2, e.j * 3, e.j * 3 + 1, e.j * 3 + 2];
    const ug = dof.map((d) => u[d]);
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) ul[r] += T[r][c] * ug[c];
    const f = k.map((row) => row.reduce((s, v, c) => s + v * ul[c], 0));
    return Math.max(Math.abs(f[2]), Math.abs(f[5]));
  });
  return { u, N, M, active };
}

/** Utilisation of a whole piece: 1 means "working as hard as it safely can". */
export function pieceUse(model, res, piece) {
  const mat = MATERIAL[piece.kind]; let worst = { use: 0, N: 0, mode: 'calm' };
  for (const ei of piece.els) {
    const e = model.elements[ei]; const L = dist(model.nodes[e.i], model.nodes[e.j]);
    const N = res.N[ei]; let use;
    let mode;
    if (piece.kind === 'rope') { use = N > 0 ? N / mat.T : 0; mode = 'pull'; }
    else if (piece.kind === 'plank' || piece.kind === 'rib') { use = (N >= 0 ? N / mat.T : -N / Math.min(mat.C, piece.kind === 'rib' ? (PI2 * mat.EIb) / (piece.length ** 2) : mat.C)) + res.M[ei] / mat.M; mode = N >= 0 ? 'pull' : 'squeeze'; }
    else if (N >= 0) { use = N / mat.T; mode = 'pull'; }
    else { use = -N / Math.min(mat.C, (PI2 * mat.EIb) / (piece.length ** 2)); mode = 'squeeze'; }
    if (use > worst.use) worst = { use, N, mode };
  }
  return worst;
}

/** The road: shortest chain of planks from puzzle.start to puzzle.end, or null. */
export function deckPath(puzzle, members) {
  const adj = new Map();
  members.forEach((m, mi) => { if (m.kind !== 'plank') return; for (const [p, q] of [[m.a, m.b], [m.b, m.a]]) { if (!adj.has(p)) adj.set(p, []); adj.get(p).push({ to: q, mi }); } });
  const prev = new Map([[puzzle.start, null]]); const queue = [puzzle.start];
  while (queue.length) {
    const cur = queue.shift(); if (cur === puzzle.end) break;
    for (const { to, mi } of adj.get(cur) || []) if (!prev.has(to)) { prev.set(to, { from: cur, mi }); queue.push(to); }
  }
  if (!prev.has(puzzle.end)) return null;
  const steps = []; let cur = puzzle.end;
  while (prev.get(cur)) { const { from, mi } = prev.get(cur); steps.unshift({ from, to: cur, mi }); cur = from; }
  return steps;
}

/** Walk the train across. Returns the verdict and, per station, the worst use of every piece. */
export function cross(puzzle, members, opts = {}, stepOverride) {
  const all = [...(puzzle.fixed || []).map((m) => ({ ...m, fixed: true })), ...members];
  const steps = deckPath(puzzle, all);
  if (!steps) return { ok: false, reason: 'gap' };
  const peg = new Map(puzzle.pegs.map((p) => [p.id, p]));
  for (const s of steps) {
    const a = peg.get(s.from); const b = peg.get(s.to);
    const grade = Math.abs(b.y - a.y) / Math.max(1e-9, Math.abs(b.x - a.x));
    if (grade > (puzzle.grade ?? 0.5) + 1e-9) return { ok: false, reason: 'steep', at: s.mi };
  }
  const model = assemble(puzzle, all);
  // deck polyline as node indices: peg, mid, peg, ...
  const polyline = [];
  for (const s of steps) {
    const piece = model.pieces[s.mi]; const chain = [model.elements[piece.els[0]].i, model.elements[piece.els[0]].j, model.elements[piece.els[1]].j];
    const forward = model.nodes[piece.a].id === s.from; const seq = forward ? chain : chain.slice().reverse();
    if (!polyline.length) polyline.push(seq[0]); polyline.push(seq[1], seq[2]);
  }
  const cum = [0]; for (let i = 1; i < polyline.length; i++) cum.push(cum[i - 1] + dist(model.nodes[polyline[i]], model.nodes[polyline[i - 1]]));
  const total = cum[cum.length - 1];
  const train = puzzle.train; // [{dx, w}] dx = distance behind the front
  const useMax = model.pieces.map(() => ({ use: 0, mode: 'calm', N: 0 }));
  let sag = 0; let sagAt = 0; let worstS = 0; let worstUse = 0; let worstPiece = -1;
  const stations = [];
  const last = total + Math.max(...train.map((t) => t.dx));
  for (let s = 0; s <= last + 1e-9; s += (stepOverride || STEP)) {
    const loads = [];
    for (const t of train) {
      const at = s - t.dx; if (at < 0 || at > total) continue;
      let seg = 0; while (seg < cum.length - 2 && cum[seg + 1] < at) seg++;
      const f = (at - cum[seg]) / (cum[seg + 1] - cum[seg]);
      loads.push({ node: polyline[seg], fy: -t.w * (1 - f) }, { node: polyline[seg + 1], fy: -t.w * f });
    }
    if (!loads.length) continue;
    const res = solve(model, loads);
    let drop = 0; for (const ni of polyline) drop = Math.max(drop, -res.u[ni * 3 + 1]);
    if (drop > sag) { sag = drop; sagAt = s; }
    const uses = model.pieces.map((p) => pieceUse(model, res, p));
    uses.forEach((v, i) => { if (v.use > useMax[i].use) useMax[i] = v; if (v.use > worstUse) { worstUse = v.use; worstPiece = i; worstS = s; } });
    stations.push({ s, drop, uses: opts.keep ? uses : undefined, u: opts.keep ? Array.from(res.u) : undefined });
  }
  void last;
  const limit = puzzle.sagLimit || SAG_LIMIT; const strong = worstUse <= 1 + 1e-9; const firm = sag <= limit + 1e-9;
  return { ok: strong && firm, reason: !strong ? 'strain' : !firm ? 'sag' : 'home', sag, sagAt, worstUse, worstPiece, worstS, useMax, total, model, stations };
}

export function inPile(puzzle, members) {
  const c = { beam: 0, plank: 0, rope: 0, rib: 0 }; for (const m of members) c[m.kind]++;
  return Object.keys(c).every((k) => c[k] <= (puzzle.pile[k] || 0));
}

/** Rules for what may be laid: reach, no member through another peg, planks only as road within the grade. */
export function legal(puzzle, m) {
  const peg = new Map(puzzle.pegs.map((p) => [p.id, p]));
  const a = peg.get(m.a); const b = peg.get(m.b); if (!a || !b || m.a === m.b) return false;
  const reach = (puzzle.reach && puzzle.reach[m.kind]) || REACH[m.kind]; const d = dist(a, b); if (d > reach + 1e-9) return false;
  if (m.kind === 'plank' && !(a.deck && b.deck)) return false;
  if (m.kind === 'plank' && Math.abs(b.y - a.y) > (puzzle.grade ?? 0.5) * Math.abs(b.x - a.x) + 1e-9) return false;
  for (const p of puzzle.pegs) {
    if (p.id === m.a || p.id === m.b) continue;
    const t = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (d * d);
    if (t <= 0.02 || t >= 0.98) continue;
    const px = a.x + t * (b.x - a.x); const py = a.y + t * (b.y - a.y);
    if (Math.hypot(px - p.x, py - p.y) < 0.12) return false;
  }
  return true;
}

export function candidates(puzzle) {
  const out = [];
  for (const kind of ['beam', 'plank', 'rope', 'rib']) {
    if (!(puzzle.pile[kind] > 0)) continue;
    for (let i = 0; i < puzzle.pegs.length; i++) for (let j = i + 1; j < puzzle.pegs.length; j++) {
      const m = { kind, a: puzzle.pegs[i].id, b: puzzle.pegs[j].id };
      if (kind !== 'plank' && puzzle.pegs[i].fix && puzzle.pegs[j].fix) continue; // a beam between two fixed pegs carries nothing
      if (legal(puzzle, m)) out.push(m);
    }
  }
  return out;
}
