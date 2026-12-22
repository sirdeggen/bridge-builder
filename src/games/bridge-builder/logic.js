/**
 * Placing beams, the picture-card order, and what a finger meant.
 * The bridge itself is settled in physics.js. Nothing here can be lost.
 */

import {
  FREE_MAX,
  FREE_MIN,
  JOBS,
  KIND,
  KINDS,
  countKind,
  inGrid,
  isTraveler,
  jobById,
  memberKey,
  slotAllowed,
  slotsFor,
} from './jobs.js';

export const SNAP = 0.82;
export const TAP_MOVE = 14;

export { canLose } from './physics.js';

export function freshProgress() {
  return { done: [] };
}

export function jobOpen(progress, id) {
  if (id === 'free') return true;
  const index = JOBS.findIndex((job) => job.id === id);
  if (index < 0) return false;
  if (index === 0) return true;
  return Boolean(progress?.done?.includes(JOBS[index - 1].id));
}

export function noteDone(progress, id) {
  const current = progress?.done ? { done: [...progress.done] } : freshProgress();
  if (!jobById(id) || current.done.includes(id)) return current;
  return { done: [...current.done, id] };
}

export function nextJobId(progress) {
  const open = JOBS.find((job) => !progress?.done?.includes(job.id));
  return open ? open.id : 'free';
}

export function remaining(job, members, kind) {
  if (!job || !KIND[kind]) return 0;
  return Math.max(0, (job.pile[kind] || 0) - countKind(members, kind));
}

export function cloneMember(member) {
  if (!member) return null;
  return {
    id: member.id,
    kind: member.kind,
    a: { col: member.a.col, row: member.a.row },
    b: { col: member.b.col, row: member.b.row },
  };
}

function postBlocked(members, member) {
  if (member.kind !== 'post') return false;
  return members.some((item) => item.kind === 'post' && item.a.col === member.a.col);
}

export function placeMember(members, member, job) {
  const list = members || [];
  if (!member || !KIND[member.kind] || !job) return { members: list, result: 'none' };
  if (!inGrid(job, member.a) || !inGrid(job, member.b)) return { members: list, result: 'none' };
  if (!slotAllowed(job, member.kind, member.a, member.b)) return { members: list, result: 'none' };
  const key = memberKey(member.a, member.b);
  if (list.some((item) => memberKey(item.a, item.b) === key)) return { members: list, result: 'none' };
  if (postBlocked(list, member)) return { members: list, result: 'none' };
  if (remaining(job, list, member.kind) <= 0) return { members: list, result: 'none' };
  const placed = cloneMember(member);
  if (!placed.id) placed.id = `m${list.length + 1}`;
  return { members: [...list, placed], result: 'placed' };
}

export function removeMember(members, id) {
  const list = members || [];
  if (!list.some((member) => member.id === id)) return { members: list, result: 'none' };
  return { members: list.filter((member) => member.id !== id), result: 'removed' };
}

export function notePlace(history, member) {
  return [...(history || []), { op: 'remove', id: member.id }];
}

export function noteRemove(history, member) {
  return [...(history || []), { op: 'place', member: cloneMember(member) }];
}

export function undo(members, history) {
  const list = members || [];
  const stack = history || [];
  if (!stack.length) return { members: list, history: stack };
  const action = stack[stack.length - 1];
  const next = stack.slice(0, -1);
  if (action.op === 'remove') {
    return { members: list.filter((member) => member.id !== action.id), history: next };
  }
  if (action.op === 'place' && action.member) {
    return { members: [...list, cloneMember(action.member)], history: next };
  }
  return { members: list, history: next };
}

export function nearestSlot(job, kind, x, y, members) {
  if (!job || !KIND[kind]) return null;
  const used = new Set((members || []).map((member) => memberKey(member.a, member.b)));
  const posted = new Set((members || []).filter((member) => member.kind === 'post').map((member) => member.a.col));
  let best = null;
  let bestD = SNAP;
  for (const slot of slotsFor(job, kind)) {
    if (used.has(slot.key)) continue;
    if (kind === 'post' && posted.has(slot.a.col)) continue;
    const top = slot.a.row >= slot.b.row ? slot.a : slot.b;
    const at = kind === 'post'
      ? { x: top.col, y: top.row }
      : { x: (slot.a.col + slot.b.col) / 2, y: (slot.a.row + slot.b.row) / 2 };
    const distance = Math.hypot(at.x - x, at.y - y);
    if (distance <= bestD) {
      best = slot;
      bestD = distance;
    }
  }
  return best;
}

export function gestureAction(gesture) {
  if (!gesture || gesture.cancelled) return 'none';
  const moved = Number(gesture.moved) || 0;
  if (gesture.fromPile) {
    if (gesture.overBoard && moved >= TAP_MOVE) return 'place';
    return 'none';
  }
  if (gesture.onMember && moved < TAP_MOVE) return 'remove';
  return 'none';
}

export function membersThatFit(job, members) {
  const kept = [];
  for (const member of members || []) {
    if (!member || !KIND[member.kind]) continue;
    if (!slotAllowed(job, member.kind, member.a, member.b)) continue;
    const key = memberKey(member.a, member.b);
    if (kept.some((item) => memberKey(item.a, item.b) === key)) continue;
    if (postBlocked(kept, member)) continue;
    if (countKind(kept, member.kind) >= (job.pile[member.kind] || 0)) continue;
    kept.push(cloneMember(member));
  }
  return kept;
}

export function cleanWidth(cols) {
  const n = Number(cols);
  if (!Number.isInteger(n)) return 6;
  return Math.max(FREE_MIN, Math.min(FREE_MAX, n));
}

export function cleanTraveler(id, { allowGoat = false } = {}) {
  if (id === 'goat') return allowGoat ? 'goat' : 'audrey';
  return isTraveler(id) ? id : 'audrey';
}

export function pileLeft(job, members) {
  const left = {};
  for (const kind of KINDS) left[kind] = remaining(job, members, kind);
  return left;
}

export const BOARD = { left: 1.25, top: 1.05, right: 1.15, bottom: 1.05 };

export function boardSpan(job) {
  return {
    x: -BOARD.left,
    y: -BOARD.top,
    w: job.cols + BOARD.left + BOARD.right,
    h: job.rows + BOARD.top + BOARD.bottom,
  };
}

/** A finger on the board SVG, in peg space. y grows up. */
export function gridPoint(clientX, clientY, rect, job) {
  const span = boardSpan(job);
  const width = rect?.width || 1;
  const height = rect?.height || 1;
  const u = (clientX - (rect?.left || 0)) / width;
  const v = (clientY - (rect?.top || 0)) / height;
  const svgX = span.x + u * span.w;
  const svgY = span.y + v * span.h;
  return { x: svgX, y: (job.rows - 1) - svgY };
}
