import { JOBS, KIND, freeJob, inGrid, isTraveler, jobById, memberKey } from './jobs.js';
import { cleanTraveler, cleanWidth, cloneMember, membersThatFit } from './logic.js';

export const SAVE_KEY = 'sparkle-bridge-builder';
export const MAX_BOOK = 6;

const JOB_IDS = new Set([...JOBS.map((job) => job.id), 'free']);

export function freshSession() {
  return {
    done: [],
    drafts: {},
    freeWidth: 6,
    traveler: 'audrey',
    book: [],
    next: 1,
  };
}

function plain(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
}

function cleanMember(raw, job) {
  const data = plain(raw);
  if (!data || !KIND[data.kind]) return null;
  const a = plain(data.a);
  const b = plain(data.b);
  if (!a || !b) return null;
  const member = {
    id: typeof data.id === 'string' && data.id.length > 0 && data.id.length < 40 ? data.id : '',
    kind: data.kind,
    a: { col: Number(a.col), row: Number(a.row) },
    b: { col: Number(b.col), row: Number(b.row) },
  };
  if (!Number.isInteger(member.a.col) || !Number.isInteger(member.a.row)) return null;
  if (!Number.isInteger(member.b.col) || !Number.isInteger(member.b.row)) return null;
  if (!inGrid(job, member.a) || !inGrid(job, member.b)) return null;
  return member;
}

function cleanMembers(list, job) {
  if (!Array.isArray(list) || !job) return [];
  const drafted = [];
  for (const raw of list) {
    const member = cleanMember(raw, job);
    if (!member) continue;
    drafted.push(member);
  }
  const fitted = membersThatFit(job, drafted);
  return fitted.map((member, index) => ({
    ...member,
    id: member.id || `m${index + 1}`,
  }));
}

function cleanBook(raw, index) {
  const data = plain(raw);
  if (!data) return null;
  const jobId = data.jobId === 'free' || jobById(data.jobId) ? data.jobId : null;
  if (!jobId) return null;
  const width = jobId === 'free' ? cleanWidth(data.width) : null;
  const job = jobId === 'free' ? freeJob(width) : jobById(jobId);
  const traveler = cleanTraveler(data.traveler, { allowGoat: jobId !== 'free' });
  const members = cleanMembers(data.members, job);
  if (!members.length) return null;
  const id = typeof data.id === 'string' && data.id.length > 0 && data.id.length < 40
    ? data.id
    : `bridge-${index + 1}`;
  return {
    id,
    jobId,
    width,
    traveler: jobId === 'free' ? cleanTraveler(traveler) : (isTraveler(data.traveler) ? data.traveler : job.traveler),
    members,
  };
}

export function parseSave(raw) {
  const fresh = freshSession();
  let data = raw;
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw);
    } catch {
      return fresh;
    }
  }
  if (!plain(data)) return fresh;
  const done = [];
  if (Array.isArray(data.done)) {
    for (const id of data.done) {
      if (typeof id === 'string' && jobById(id) && !done.includes(id)) done.push(id);
    }
  }
  const freeWidth = cleanWidth(data.freeWidth);
  const drafts = {};
  const rawDrafts = plain(data.drafts) || {};
  for (const id of Object.keys(rawDrafts)) {
    if (!JOB_IDS.has(id)) continue;
    const job = id === 'free' ? freeJob(freeWidth) : jobById(id);
    const members = cleanMembers(rawDrafts[id], job);
    if (members.length) drafts[id] = members;
  }
  const book = [];
  const used = new Set();
  if (Array.isArray(data.book)) {
    for (const item of data.book) {
      if (book.length >= MAX_BOOK) break;
      const kept = cleanBook(item, book.length);
      if (!kept || used.has(kept.id)) continue;
      used.add(kept.id);
      book.push(kept);
    }
  }
  const nextRaw = Number(data.next);
  const next = Number.isInteger(nextRaw) && nextRaw > 0 && nextRaw < 100000 ? nextRaw : book.length + 1;
  return {
    done,
    drafts,
    freeWidth,
    traveler: cleanTraveler(data.traveler),
    book,
    next: Math.max(next, 1),
  };
}

export function loadSession(store = globalThis.localStorage) {
  try {
    if (!store) return freshSession();
    return parseSave(store.getItem(SAVE_KEY));
  } catch {
    return freshSession();
  }
}

export function saveSession(session, store = globalThis.localStorage) {
  try {
    if (!store) return;
    const clean = parseSave(session);
    store.setItem(SAVE_KEY, JSON.stringify({
      done: clean.done,
      drafts: clean.drafts,
      freeWidth: clean.freeWidth,
      traveler: clean.traveler,
      book: clean.book,
      next: clean.next,
    }));
  } catch {
    // A private browser can refuse the write. The bridge still stands this visit.
  }
}

export function addBridge(session, bridge) {
  const current = parseSave(session);
  if (current.book.length >= MAX_BOOK) return current;
  const kept = cleanBook({ ...bridge, id: `bridge-${current.next}` }, current.book.length);
  if (!kept) return current;
  return {
    ...current,
    next: current.next + 1,
    book: [...current.book, kept],
  };
}

export function removeBridge(session, id) {
  const current = parseSave(session);
  if (!current.book.some((item) => item.id === id)) return current;
  return {
    ...current,
    book: current.book.filter((item) => item.id !== id),
  };
}

export function rememberDraft(session, jobId, members) {
  const current = parseSave(session);
  const job = jobId === 'free' ? freeJob(current.freeWidth, current.traveler) : jobById(jobId);
  if (!job) return current;
  const drafts = { ...current.drafts };
  const clean = cleanMembers(members, job);
  if (clean.length) drafts[jobId] = clean;
  else delete drafts[jobId];
  return { ...current, drafts };
}

export { memberKey, cloneMember };
