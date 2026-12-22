import { ease, loop } from '../../kit/motion.js';
import { hits, pointFrom } from '../../kit/touch.js';
import { bindPress } from '../../press.js';
import { createVoice } from '../../sound.js';
import { bridgePicture, sceneSvg, syncBoard } from './art.js';
import { JOBS, deckPlanks, freeJob, jobById, jobFor, sampleOf } from './jobs.js';
import { HINTS, speakerFor } from './lines.js';
import {
  TAP_MOVE,
  cleanWidth,
  gestureAction,
  gridPoint,
  jobOpen,
  membersThatFit,
  nearestSlot,
  noteDone,
  notePlace,
  noteRemove,
  placeMember,
  remaining,
  removeMember,
  undo,
} from './logic.js';
import { runCrossing, showFrame } from './physics.js';
import {
  addBridge,
  freshSession,
  loadSession,
  rememberDraft,
  removeBridge,
  saveSession,
} from './save.js';
import { playClack, playCreak, playCreek, playHome, playLift, stopCreek } from './sound.js';
import { markup } from './view.js';

function mix(a, b, t) {
  return a + (b - a) * t;
}

function blendFrame(from, to, t) {
  if (!from) return to;
  if (!to || t <= 0) return from;
  if (t >= 1) return to;
  const pieces = (to.pieces || []).map((piece, index) => {
    const prev = from.pieces?.[index] || piece;
    const points = (piece.points || []).map((point, k) => {
      const was = prev.points?.[k] || point;
      return { x: mix(was.x, point.x, t), y: mix(was.y, point.y, t) };
    });
    return {
      ...piece,
      x1: mix(prev.x1 ?? piece.x1, piece.x1, t),
      y1: mix(prev.y1 ?? piece.y1, piece.y1, t),
      xm: mix(prev.xm ?? piece.xm, piece.xm, t),
      ym: mix(prev.ym ?? piece.ym, piece.ym, t),
      x2: mix(prev.x2 ?? piece.x2, piece.x2, t),
      y2: mix(prev.y2 ?? piece.y2, piece.y2, t),
      points,
      strain: mix(prev.strain || 0, piece.strain || 0, t),
    };
  });
  const pegs = (to.pegs || []).map((peg, index) => {
    const prev = from.pegs?.[index] || peg;
    return { ...peg, x: mix(prev.x, peg.x, t), y: mix(prev.y, peg.y, t) };
  });
  return {
    ...to,
    pieces,
    pegs,
    cart: {
      x: mix(from.cart?.x ?? to.cart.x, to.cart.x, t),
      y: mix(from.cart?.y ?? to.cart.y, to.cart.y, t),
      heading: to.cart.heading,
      wave: Boolean(to.cart.wave) && t > 0.85,
    },
  };
}

/**
 * Audrey's creek. `dev` is a shortcut from the dev server
 * (`job`, `free`, `try`, `back`, `built`, `shelf`, or a job id).
 * Production passes null.
 */
export function mountGame(root, { audio, onHome, dev = null } = {}) {
  const host = globalThis.window || globalThis;
  const reduced = host.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const session = loadSession();
  let done = session.done;
  let drafts = session.drafts;
  let freeWidth = session.freeWidth;
  let traveler = session.traveler;
  let book = session.book;
  let nextId = session.next;
  let view = 'gate';
  let phase = 'build';
  let jobId = 'goat';
  let members = [];
  let history = [];
  let frame = null;
  let ghost = null;
  let confirmId = null;
  let hold = false;
  let alive = true;
  let seq = 1;
  let rollId = 0;
  let stopMotion = null;
  let rollAngle = 0;
  let lastStrain = 0;
  const said = new Set();
  const fingers = new Map();
  const voice = createVoice({ audio, game: 'bridge-builder' });
  voice.prepare(Object.values(HINTS), { who: 'audrey' });

  function current() {
    return jobFor(jobId, freeWidth, traveler);
  }

  function ride() {
    const job = current();
    if (!job) return { traveler: 'audrey', cargo: null };
    if (job.id === 'free') return { traveler, cargo: null };
    return { traveler: job.traveler, cargo: job.cargo };
  }

  function sessionNow() {
    return {
      done,
      drafts,
      freeWidth,
      traveler,
      book,
      next: nextId,
    };
  }

  function persist() {
    const saved = rememberDraft(sessionNow(), jobId, members);
    drafts = saved.drafts;
    saveSession({ ...sessionNow(), drafts, done });
  }

  function pose() {
    frame = showFrame(current(), members);
  }

  function state() {
    const job = current();
    const open = {};
    for (const item of JOBS) open[item.id] = jobOpen({ done }, item.id);
    open.free = true;
    const riding = ride();
    return {
      view,
      phase,
      job,
      members,
      frame,
      ghost,
      traveler: riding.traveler,
      cargo: riding.cargo,
      canUndo: history.length > 0,
      open,
      done,
      book: book.map((item) => ({
        ...item,
        picture: bridgePicture(jobFor(item.jobId, item.width || 6, item.traveler), item.members, {
          traveler: item.traveler,
          cargo: item.jobId === 'free' ? null : jobById(item.jobId)?.cargo,
        }),
      })),
      confirmId,
      canKeep: view === 'shelf' && members.length > 0 && book.length < 6,
    };
  }

  function unlock() {
    audio?.unlockFromGesture?.();
  }

  function stopRoll() {
    if (rollId) host.clearTimeout?.(rollId);
    rollId = 0;
    stopMotion?.();
    stopMotion = null;
    stopCreek();
  }

  function hint(reason) {
    const line = HINTS[reason];
    if (!line || said.has(reason)) return;
    said.add(reason);
    voice.cancel();
    voice.speak(line, { who: speakerFor(ride().traveler) });
  }

  function render() {
    if (!alive || !root) return;
    fingers.clear();
    ghost = null;
    root.innerHTML = markup(state());
    bind();
  }

  function sceneStamp() {
    const ids = members.map((member) => member.id).join('.');
    const ghostKey = ghost ? `${ghost.kind}:${ghost.a.col},${ghost.a.row}-${ghost.b.col},${ghost.b.row}` : '';
    return `${jobId}:${ids}:${ghostKey}`;
  }

  function paintScene(force) {
    const screen = root.querySelector?.('.bb');
    const scene = root.querySelector?.('.bb-scene');
    if (!screen || !scene) {
      render();
      return;
    }
    const riding = ride();
    screen.dataset.phase = phase;
    screen.classList.toggle('is-home', phase === 'home');
    const board = scene.querySelector?.('.bb-board');
    const stamp = sceneStamp();
    if (!force && board && board.dataset.stamp === stamp) {
      syncBoard(board, frame, current(), rollAngle);
      return;
    }
    scene.innerHTML = sceneSvg(current(), frame, {
      traveler: riding.traveler,
      cargo: riding.cargo,
      audrey: true,
      ghost,
      wave: phase === 'home',
    });
    const next = scene.querySelector?.('.bb-board');
    if (next?.dataset) next.dataset.stamp = stamp;
    else next?.setAttribute?.('data-stamp', stamp);
  }

  function openJob(id, nextMembers) {
    stopRoll();
    jobId = id === 'free' || jobById(id) ? id : 'goat';
    const job = current();
    members = membersThatFit(job, nextMembers || drafts[jobId] || []);
    history = [];
    phase = 'build';
    view = 'build';
    confirmId = null;
    hold = false;
    pose();
    render();
  }

  function finish(run) {
    stopMotion?.();
    stopMotion = null;
    phase = run.result === 'crossed' ? 'home' : 'build';
    if (run.result === 'crossed') {
      done = noteDone({ done }, jobId).done;
      playHome(audio);
      frame = run.frames[run.frames.length - 1] || frame;
    } else {
      hint(run.reason);
      pose();
    }
    persist();
    render();
  }

  function playFrames(run) {
    const frames = run.frames || [];
    if (!frames.length) {
      finish(run);
      return;
    }
    const canAnimate = !reduced && !hold && typeof host.requestAnimationFrame === 'function';
    if (!canAnimate) {
      frame = frames[frames.length - 1];
      finish(run);
      return;
    }
    phase = 'roll';
    lastStrain = 0;
    rollAngle = 0;
    playCreek(audio);
    const duration = Math.min(7200, Math.max(2400, frames.length * 210));
    const started = host.performance?.now?.() ?? Date.now();
    stopMotion = loop((dt, time) => {
      if (!alive) return;
      const t = Math.min(1, ((time || started) - started) / duration);
      const eased = ease.inOutCubic(t);
      const pos = eased * (frames.length - 1);
      const index = Math.min(frames.length - 2, Math.floor(pos));
      const local = frames.length === 1 ? 1 : pos - index;
      const from = frames[Math.max(0, index)];
      const to = frames[Math.min(frames.length - 1, index + 1)];
      const prevX = frame?.cart?.x ?? from.cart.x;
      frame = blendFrame(from, to, local);
      phase = frame?.cart?.heading === -1 ? 'back' : 'roll';
      if (run.result === 'crossed' && t > 0.97) phase = 'home';
      rollAngle += Math.abs((frame.cart?.x ?? prevX) - prevX) * 168;
      const strain = (frame.pieces || []).reduce((max, piece) => Math.max(max, piece.strain || 0), 0);
      if (strain > lastStrain + 0.02) playCreak(audio, strain);
      lastStrain = strain;
      paintScene();
      if (t >= 1) {
        stopMotion?.();
        stopMotion = null;
        rollId = host.setTimeout?.(() => finish(run), 320) || 0;
      }
    });
  }

  function tryIt() {
    if (view !== 'build' || phase === 'roll' || phase === 'back') return;
    unlock();
    stopRoll();
    const run = runCrossing(current(), members);
    playFrames(run);
  }

  function kindFrom(target) {
    const piece = target?.closest?.('.bb-piece, .bb-chip');
    if (!piece) return '';
    return piece.dataset.kind || piece.closest?.('.bb-kind')?.dataset.kind || '';
  }

  function boardPoint(event) {
    const board = root.querySelector?.('.bb-board');
    if (!board?.getBoundingClientRect) return null;
    const point = pointFrom(event);
    const rect = board.getBoundingClientRect();
    if (!hits(rect, point.x, point.y)) return null;
    return gridPoint(point.x, point.y, rect, current());
  }

  function onPointerDown(event) {
    if (view !== 'build' || !alive) return;
    if (phase === 'roll' || phase === 'back') return;
    const kind = kindFrom(event.target);
    const member = event.target?.closest?.('.bb-member, .bb-member-hit');
    if (kind) {
      if (remaining(current(), members, kind) <= 0) return;
      unlock();
      if (event.cancelable) event.preventDefault();
      fingers.set(event.pointerId, {
        kind: 'pile',
        piece: kind,
        x: event.clientX,
        y: event.clientY,
        moved: 0,
      });
      return;
    }
    const id = member?.dataset?.id;
    if (id) {
      unlock();
      fingers.set(event.pointerId, {
        kind: 'member',
        id,
        x: event.clientX,
        y: event.clientY,
        moved: 0,
      });
    }
  }

  function onPointerMove(event) {
    const drag = fingers.get(event.pointerId);
    if (!drag || drag.kind !== 'pile') return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag.moved = Math.hypot(dx, dy);
    if (drag.moved < TAP_MOVE) return;
    const point = boardPoint(event);
    ghost = point ? nearestSlot(current(), drag.piece, point.x, point.y, members) : null;
    paintScene();
  }

  function onPointerUp(event) {
    const drag = fingers.get(event.pointerId);
    fingers.delete(event.pointerId);
    if (!drag) return;
    const point = boardPoint(event);
    const overBoard = Boolean(point);
    const action = gestureAction({
      fromPile: drag.kind === 'pile',
      onMember: drag.kind === 'member',
      overBoard,
      moved: drag.moved,
      cancelled: false,
    });
    ghost = null;
    if (action === 'place' && point) {
      const slot = nearestSlot(current(), drag.piece, point.x, point.y, members);
      if (slot) {
        const id = `b${seq}`;
        seq += 1;
        const placed = placeMember(members, { id, kind: slot.kind, a: slot.a, b: slot.b }, current());
        if (placed.result === 'placed') {
          members = placed.members;
          history = notePlace(history, placed.members[placed.members.length - 1]);
          phase = 'build';
          said.clear();
          playClack(audio);
          pose();
          persist();
          render();
          return;
        }
      }
    }
    if (action === 'remove') {
      const found = members.find((member) => member.id === drag.id);
      const removed = removeMember(members, drag.id);
      if (removed.result === 'removed' && found) {
        history = noteRemove(history, found);
        members = removed.members;
        phase = 'build';
        said.clear();
        playLift(audio);
        pose();
        persist();
        render();
        return;
      }
    }
    paintScene();
  }

  function onPointerCancel(event) {
    if (!fingers.has(event.pointerId)) return;
    fingers.delete(event.pointerId);
    ghost = null;
    paintScene();
  }

  function bind() {
    const screen = root.querySelector?.('.bb');
    if (!screen) return;
    const home = screen.querySelector('.home-btn');
    if (home) {
      bindPress(home, () => {
        unlock();
        persist();
        onHome?.();
      });
    }
    const cards = screen.querySelector('.bb-cards');
    if (cards) {
      bindPress(cards, () => {
        stopRoll();
        if (view === 'build') persist();
        view = 'cards';
        phase = 'build';
        confirmId = null;
        render();
      });
    }
    const bookBtn = screen.querySelector('.bb-book');
    if (bookBtn) {
      bindPress(bookBtn, () => {
        stopRoll();
        if (view === 'build') persist();
        view = view === 'shelf' ? 'build' : 'shelf';
        if (view === 'build') pose();
        confirmId = null;
        render();
      });
    }
    const undoBtn = screen.querySelector('.bb-undo');
    if (undoBtn) {
      bindPress(undoBtn, () => {
        unlock();
        stopRoll();
        const step = undo(members, history);
        if (step.history === history && step.members === members) return;
        members = step.members;
        history = step.history;
        phase = 'build';
        playLift(audio);
        pose();
        persist();
        render();
      }, { repeat: true });
    }
    const tryBtn = screen.querySelector('.bb-try');
    if (tryBtn) bindPress(tryBtn, () => tryIt());
    const play = screen.querySelector('.bb-play');
    if (play) {
      bindPress(play, () => {
        unlock();
        const id = JOBS.find((job) => jobOpen({ done }, job.id) && !done.includes(job.id))?.id || 'goat';
        openJob(id, drafts[id] || []);
      });
    }
    screen.querySelectorAll('.bb-card').forEach((button) => {
      bindPress(button, () => {
        const id = button.dataset.job;
        if (!jobOpen({ done }, id) && id !== 'free') return;
        unlock();
        openJob(id, drafts[id] || []);
      });
    });
    screen.querySelectorAll('.bb-face').forEach((button) => {
      bindPress(button, () => {
        traveler = button.dataset.who || 'audrey';
        persist();
        render();
      });
    });
    const narrow = screen.querySelector('.bb-narrow');
    const wide = screen.querySelector('.bb-wide');
    if (narrow) {
      bindPress(narrow, () => changeWidth(-1), { repeat: true });
    }
    if (wide) {
      bindPress(wide, () => changeWidth(1), { repeat: true });
    }
    const keep = screen.querySelector('.bb-keep');
    if (keep) {
      bindPress(keep, () => {
        if (!members.length || book.length >= 6) return;
        unlock();
        const updated = addBridge(sessionNow(), {
          jobId,
          width: jobId === 'free' ? freeWidth : null,
          traveler: ride().traveler,
          members,
        });
        book = updated.book;
        nextId = updated.next;
        playClack(audio);
        saveSession({ ...sessionNow(), drafts });
        render();
      });
    }
    screen.querySelectorAll('.bb-kept-open').forEach((button) => {
      bindPress(button, () => {
        const item = book.find((bridge) => bridge.id === button.dataset.bridge);
        if (!item) return;
        unlock();
        if (item.jobId === 'free' && item.width) freeWidth = cleanWidth(item.width);
        if (item.jobId === 'free' && item.traveler) traveler = item.traveler;
        openJob(item.jobId, item.members);
      });
    });
    screen.querySelectorAll('.bb-kept-let').forEach((button) => {
      bindPress(button, () => {
        const id = button.dataset.let;
        if (confirmId !== id) {
          confirmId = id;
          render();
          return;
        }
        const updated = removeBridge(sessionNow(), id);
        book = updated.book;
        confirmId = null;
        saveSession({ ...sessionNow(), drafts });
        render();
      });
    });
  }

  function changeWidth(delta) {
    if (jobId !== 'free') return;
    const width = cleanWidth(freeWidth + delta);
    if (width === freeWidth) return;
    unlock();
    freeWidth = width;
    members = membersThatFit(current(), members);
    history = [];
    phase = 'build';
    pose();
    persist();
    render();
  }

  function applyDev(name) {
    if (!name) return;
    if (name === 'free') {
      openJob('free', drafts.free || []);
      return;
    }
    if (name === 'shelf') {
      if (!book.length) {
        const goat = jobById('goat');
        const apples = jobById('apples');
        book = [
          { id: 'demo-1', jobId: 'goat', width: null, traveler: 'goat', members: sampleOf(goat) },
          { id: 'demo-2', jobId: 'apples', width: null, traveler: 'mommy', members: sampleOf(apples) },
        ];
        nextId = 3;
      }
      view = 'shelf';
      render();
      return;
    }
    if (name === 'try' || name === 'back' || name === 'built') {
      const job = jobById(name === 'try' ? 'long' : 'long');
      jobId = 'long';
      if (name === 'back') members = deckPlanks(job.cols, job.deckRow).map((member, index) => ({ ...member, id: `p${index}` }));
      else if (name === 'built') {
        const sample = sampleOf(job);
        members = sample.filter((member, index) => member.kind === 'plank' || index % 2 === 0).slice(0, 9);
      } else members = sampleOf(job);
      view = 'build';
      history = [];
      if (name === 'built') {
        phase = 'build';
        pose();
        render();
        return;
      }
      const run = runCrossing(job, members);
      hold = true;
      if (name === 'try') {
        const forward = run.frames.filter((item) => item.cart.heading === 1);
        frame = forward[Math.min(forward.length - 1, Math.floor(forward.length * 0.55))] || forward[0];
        phase = 'roll';
      } else {
        const returning = run.frames.filter((item) => item.cart.heading === -1);
        frame = returning[Math.floor(returning.length / 2)] || run.frames[run.frames.length - 1];
        phase = 'back';
      }
      render();
      frame = name === 'try'
        ? (run.frames.filter((item) => item.cart.heading === 1)[Math.floor(run.frames.filter((item) => item.cart.heading === 1).length * 0.55)] || frame)
        : frame;
      paintScene();
      return;
    }
    const id = name === 'job' ? 'goat' : (jobById(name) ? name : '');
    if (id) openJob(id, []);
  }

  host.addEventListener?.('pointermove', onPointerMove);
  host.addEventListener?.('pointerup', onPointerUp);
  host.addEventListener?.('pointercancel', onPointerCancel);
  root.addEventListener?.('pointerdown', onPointerDown);

  if (dev) applyDev(typeof dev === 'string' ? dev : dev.name);
  else render();

  return {
    destroy() {
      alive = false;
      stopRoll();
      voice.destroy();
      fingers.clear();
      host.removeEventListener?.('pointermove', onPointerMove);
      host.removeEventListener?.('pointerup', onPointerUp);
      host.removeEventListener?.('pointercancel', onPointerCancel);
      root.removeEventListener?.('pointerdown', onPointerDown);
      if (root) root.innerHTML = '';
    },
  };
}

export { freshSession, freeJob };
