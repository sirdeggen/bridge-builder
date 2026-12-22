/**
 * Picture jobs for Bridge Builder. Free build is a width she chooses,
 * always open beside them. Spans get wider, and the later cards stop
 * offering the creek bed so a triangle has to do the holding.
 */

export const KINDS = ['beam', 'plank', 'rope', 'post'];

export const KIND = {
  beam: { k: 46, alpha: 1, tensionOnly: false, name: 'Beam' },
  plank: { k: 9, alpha: 0.2, tensionOnly: false, name: 'Plank' },
  rope: { k: 14, alpha: 0.45, tensionOnly: true, name: 'Rope' },
  post: { k: 58, alpha: 1, tensionOnly: false, name: 'Post' },
};

export const FREE_MIN = 4;
export const FREE_MAX = 8;

const TRAVELERS = ['audrey', 'mommy', 'daddy', 'mia', 'luke', 'goat'];

function link(kind, c1, r1, c2, r2) {
  return { kind, a: { col: c1, row: r1 }, b: { col: c2, row: r2 } };
}

export function deckPlanks(cols, row) {
  const list = [];
  for (let col = 0; col < cols - 1; col += 1) {
    list.push(link('plank', col, row, col + 1, row));
  }
  return list;
}

function bedPost(col, deckRow) {
  return link('post', col, deckRow, col, 0);
}

/** A row of triangles above the deck. Beams only — the bed is not helping. */
export function warren(cols, deckRow) {
  const top = deckRow + 1;
  const list = deckPlanks(cols, deckRow);
  for (let col = 1; col < cols - 1; col += 2) {
    list.push(link('beam', col, deckRow, col, top));
  }
  for (let col = 0; col < cols - 1; col += 1) {
    if (col % 2 === 0) list.push(link('beam', col, deckRow, col + 1, top));
    else list.push(link('beam', col, top, col + 1, deckRow));
  }
  return list;
}

function channelCols(cols, banks) {
  const colsIn = [];
  for (let col = banks[0] + 1; col < banks[1]; col += 1) colsIn.push(col);
  return colsIn;
}

export const JOBS = [
  {
    id: 'goat',
    traveler: 'goat',
    cargo: 'goat',
    cols: 4,
    rows: 4,
    deckRow: 2,
    banks: [0, 3],
    bed: true,
    channel: null,
    boat: false,
    load: 0.7,
    climb: 1.15,
    sag: 1.15,
    clearance: 0.4,
    pile: { beam: 4, plank: 3, rope: 2, post: 2 },
    sample: deckPlanks(4, 2),
  },
  {
    id: 'apples',
    traveler: 'mommy',
    cargo: 'apples',
    cols: 6,
    rows: 4,
    deckRow: 2,
    banks: [0, 5],
    bed: true,
    channel: null,
    boat: false,
    load: 1.6,
    climb: 0.85,
    sag: 0.5,
    clearance: 0.3,
    pile: { beam: 4, plank: 5, rope: 2, post: 4 },
    sample: [
      ...deckPlanks(6, 2),
      bedPost(1, 2),
      bedPost(2, 2),
      bedPost(3, 2),
      bedPost(4, 2),
    ],
  },
  {
    id: 'gully',
    traveler: 'daddy',
    cargo: null,
    cols: 5,
    rows: 5,
    deckRow: 3,
    banks: [0, 4],
    bed: true,
    channel: null,
    boat: false,
    load: 1.35,
    climb: 0.85,
    sag: 0.5,
    clearance: 0.4,
    pile: { beam: 4, plank: 4, rope: 2, post: 3 },
    sample: [
      ...deckPlanks(5, 3),
      bedPost(1, 3),
      bedPost(2, 3),
      bedPost(3, 3),
    ],
  },
  {
    id: 'long',
    traveler: 'mia',
    cargo: null,
    cols: 7,
    rows: 3,
    deckRow: 0,
    banks: [0, 6],
    bed: false,
    channel: null,
    boat: false,
    load: 1.25,
    climb: 0.8,
    sag: 0.9,
    clearance: -0.9,
    pile: { beam: 10, plank: 6, rope: 4, post: 0 },
    sample: warren(7, 0),
  },
  {
    id: 'boat',
    traveler: 'audrey',
    cargo: null,
    cols: 6,
    rows: 3,
    deckRow: 0,
    banks: [0, 5],
    bed: false,
    channel: channelCols(6, [0, 5]),
    boat: true,
    load: 1.15,
    climb: 0.95,
    sag: 2.2,
    clearance: -0.45,
    pile: { beam: 8, plank: 5, rope: 3, post: 0 },
    sample: warren(6, 0),
  },
];

export function isTraveler(id) {
  return TRAVELERS.includes(id);
}

export function jobById(id) {
  return JOBS.find((job) => job.id === id) || null;
}

export function freeJob(cols = 6, traveler = 'audrey') {
  const width = Math.max(FREE_MIN, Math.min(FREE_MAX, cols | 0));
  const who = isTraveler(traveler) && traveler !== 'goat' ? traveler : 'audrey';
  return {
    id: 'free',
    traveler: who,
    cargo: null,
    cols: width,
    rows: 4,
    deckRow: 2,
    banks: [0, width - 1],
    bed: true,
    channel: null,
    boat: false,
    load: 1.05,
    climb: 0.7,
    sag: 0.9,
    clearance: 0.1,
    pile: { beam: 8, plank: width - 1, rope: 4, post: 4 },
    width,
    sample: [],
  };
}

export function jobFor(id, cols, traveler) {
  if (id === 'free') return freeJob(cols, traveler);
  return jobById(id);
}

export function isBank(job, col) {
  if (!job) return false;
  return col <= job.banks[0] || col >= job.banks[1];
}

export function inGrid(job, peg) {
  return Boolean(
    job && peg
    && Number.isInteger(peg.col) && Number.isInteger(peg.row)
    && peg.col >= 0 && peg.row >= 0
    && peg.col < job.cols && peg.row < job.rows,
  );
}

/** Banks are solid ground. A creek bed is too, when the picture has one. */
export function isAnchored(job, col, row) {
  if (!job || col < 0 || row < 0 || col >= job.cols || row >= job.rows) return false;
  if (isBank(job, col)) return true;
  if (job.bed && row === 0) return true;
  return false;
}

export function blocksWater(job, a, b) {
  if (!job?.channel) return false;
  return [a, b].some((peg) => job.channel.includes(peg.col) && peg.row < job.deckRow);
}

export function slotAllowed(job, kind, a, b) {
  if (!KIND[kind] || !inGrid(job, a) || !inGrid(job, b)) return false;
  const dc = Math.abs(a.col - b.col);
  const dr = Math.abs(a.row - b.row);
  if (dc + dr === 0) return false;
  if (blocksWater(job, a, b)) return false;
  if (kind !== 'post' && (dc > 1 || dr > 1)) return false;
  if (kind === 'plank') return dr === 0 && dc === 1 && a.row === job.deckRow;
  if (kind === 'post') {
    if (!job.bed || a.col !== b.col) return false;
    const top = Math.max(a.row, b.row);
    const bottom = Math.min(a.row, b.row);
    if (bottom !== 0 || top < 1) return false;
    if (isBank(job, a.col)) return false;
    return !blocksWater(job, a, b);
  }
  return kind === 'beam' || kind === 'rope';
}

export function memberKey(a, b) {
  const swap = a.col > b.col || (a.col === b.col && a.row > b.row);
  const left = swap ? b : a;
  const right = swap ? a : b;
  return `${left.col},${left.row}-${right.col},${right.row}`;
}

export function slotsFor(job, kind) {
  if (!job || !KIND[kind]) return [];
  const found = [];
  const push = (a, b) => {
    if (!slotAllowed(job, kind, a, b)) return;
    found.push({ kind, a, b, key: memberKey(a, b) });
  };
  if (kind === 'post') {
    for (let col = 0; col < job.cols; col += 1) {
      for (let row = 1; row < job.rows; row += 1) {
        push({ col, row }, { col, row: 0 });
      }
    }
    return found;
  }
  const steps = [[1, 0], [0, 1], [1, 1], [1, -1]];
  for (let row = 0; row < job.rows; row += 1) {
    for (let col = 0; col < job.cols; col += 1) {
      for (const [dc, dr] of steps) push({ col, row }, { col: col + dc, row: row + dr });
    }
  }
  return found;
}

export function countKind(members, kind) {
  return (members || []).filter((member) => member.kind === kind).length;
}

export function withinPile(job, members) {
  if (!job) return false;
  return KINDS.every((kind) => countKind(members, kind) <= (job.pile[kind] || 0));
}

export function sampleOf(job) {
  return (job?.sample || []).map((member, index) => ({
    id: member.id || `sample-${index + 1}`,
    kind: member.kind,
    a: { col: member.a.col, row: member.a.row },
    b: { col: member.b.col, row: member.b.row },
  }));
}

/** The deck a cart can roll on: plank to plank from one bank to the other. */
export function deckCols(job, members) {
  if (!job) return null;
  const [left, right] = job.banks;
  const next = new Map();
  for (const member of members || []) {
    if (member.kind !== 'plank') continue;
    if (member.a.row !== job.deckRow || member.b.row !== job.deckRow) continue;
    if (Math.abs(member.a.col - member.b.col) !== 1) continue;
    const add = (from, to) => {
      const list = next.get(from) || [];
      list.push(to);
      next.set(from, list);
    };
    add(member.a.col, member.b.col);
    add(member.b.col, member.a.col);
  }
  const cols = [left];
  const seen = new Set([left]);
  let cursor = left;
  while (cursor !== right) {
    const step = (next.get(cursor) || []).find((col) => !seen.has(col));
    if (step == null) return null;
    seen.add(step);
    cols.push(step);
    cursor = step;
  }
  return cols;
}
