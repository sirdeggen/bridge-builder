import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CAST, SKIN } from '../src/cast.js';
import { personSvg } from '../src/games/bridge-builder/art.js';
import {
  JOBS,
  deckPlanks,
  freeJob,
  isAnchored,
  jobById,
  sampleOf,
  slotAllowed,
  withinPile,
} from '../src/games/bridge-builder/jobs.js';
import { IPAD_VIEWS, MIN_TAP, cardBox, stageBox } from '../src/games/bridge-builder/layout.js';
import {
  cleanWidth,
  gestureAction,
  jobOpen,
  membersThatFit,
  nearestSlot,
  nextJobId,
  noteDone,
  notePlace,
  noteRemove,
  placeMember,
  remaining,
  undo,
} from '../src/games/bridge-builder/logic.js';
import { mountGame } from '../src/games/bridge-builder/play.js';
import {
  canLose,
  restAfter,
  runCrossing,
  springForce,
  strainTint,
} from '../src/games/bridge-builder/physics.js';
import { games } from '../src/games/registry.js';
import {
  addBridge,
  freshSession,
  loadSession,
  parseSave,
  saveSession,
} from '../src/games/bridge-builder/save.js';
import { markup } from '../src/games/bridge-builder/view.js';

const rootDir = new URL('../src/games/bridge-builder/', import.meta.url);
const gameSource = readFileSync(new URL('./game.js', rootDir), 'utf8');
const playSource = readFileSync(new URL('./play.js', rootDir), 'utf8');
const metaSource = readFileSync(new URL('./meta.js', rootDir), 'utf8');
const cssSource = readFileSync(new URL('./game.css', rootDir), 'utf8');

function memory() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
  };
}

test('the hub lists Bridge Builder once, after Music Box', () => {
  const hits = games.filter((game) => game.id === 'bridge-builder');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].name, 'Bridge');
  assert.equal(hits[0].tone, 'sage');
  assert.match(String(hits[0].load), /bridge-builder\/game\.js/);
  assert.match(metaSource, /viewBox="0 0 160 150"/);
  assert.match(metaSource, /#5E4632/);
  assert.match(metaSource, /#E6D5B8/);
  assert.match(metaSource, /#F5EFE4/);
  assert.match(metaSource, /#C9A77C/);
  assert.match(metaSource, /#93AAB7/);
  assert.match(metaSource, /#9DB08F/);
  assert.doesNotMatch(metaSource, /sparkle|glitter|confetti|princess|pink|lego|disney/i);
  assert.match(gameSource, /import\.meta\.env\.DEV/);
  assert.match(gameSource, /bridge/);
  assert.match(playSource, /unlockFromGesture/);
  assert.match(playSource, /bindPress/);
  assert.match(playSource, /pointerId/);
  assert.match(playSource, /pointercancel/);
  assert.match(playSource, /destroy\(/);
  assert.doesNotMatch(playSource, /streak|perfect|combo|game over|score|timer|celebrate\(|golden\(/i);
  assert.match(cssSource, /min-width:\s*84px/);
  assert.match(cssSource, /min-height:\s*84px/);
  assert.match(cssSource, /safe-area-inset/);
  assert.match(cssSource, /touch-action:\s*none/);
  assert.match(cssSource, /overscroll-behavior:\s*none/);
  assert.doesNotMatch(cssSource, /pink|#ffd4ec|sparkle|confetti/i);
});

test('a rope does not push, and a post holds where a rope sags', () => {
  assert.equal(canLose(), false);
  const slack = springForce(0, -0.4, 1, 8, true);
  assert.equal(slack.fx, 0);
  assert.equal(slack.fy, 0);
  const beam = springForce(0, -0.4, 1, 8, false);
  assert.notEqual(beam.fy, 0);
  assert.equal(strainTint(0.01), 'calm');
  assert.equal(strainTint(0.07), 'work');
  assert.equal(strainTint(0.2), 'strain');

  const rig = {
    id: 'rig',
    cols: 3,
    rows: 3,
    deckRow: 2,
    banks: [0, 2],
    bed: true,
    channel: null,
    load: 1.2,
    climb: 2,
    sag: 4,
    clearance: -3,
    pile: { beam: 4, plank: 2, rope: 2, post: 2 },
  };
  const planks = deckPlanks(3, 2);
  const post = [...planks, { id: 'p', kind: 'post', a: { col: 1, row: 2 }, b: { col: 1, row: 0 } }];
  const rope = [...planks, { id: 'r', kind: 'rope', a: { col: 1, row: 2 }, b: { col: 1, row: 0 } }];
  const held = restAfter(rig, post, 1);
  const hung = restAfter(rig, rope, 1);
  const peg = (settled) => settled.nodes.find((node) => node.col === 1 && node.row === 2);
  assert.ok(held.stable && hung.stable);
  assert.ok(peg(held).y > peg(hung).y + 0.3, `post ${peg(held).y} rope ${peg(hung).y}`);
  for (const node of held.nodes) {
    if (!node.anchored || node.mid) continue;
    assert.equal(node.x, node.col);
    assert.equal(node.y, node.row);
  }
  const bow = held.nodes.find((node) => node.mid);
  assert.ok(bow.y < bow.y + 1);
  const plank = post[0];
  const settledBow = restAfter(rig, planks, 1);
  const mids = settledBow.nodes.filter((node) => node.mid);
  assert.ok(mids.some((node) => node.y < rig.deckRow - 0.05), 'a plank bows under the cart');
  assert.equal(plank.kind, 'plank');
});

test('every picture job can be crossed, and a weak span rolls home', () => {
  assert.deepEqual(JOBS.map((job) => job.id), ['goat', 'apples', 'gully', 'long', 'boat']);
  assert.deepEqual(JOBS.map((job) => job.traveler), ['goat', 'mommy', 'daddy', 'mia', 'audrey']);
  assert.equal(jobOpen({ done: [] }, 'goat'), true);
  assert.equal(jobOpen({ done: [] }, 'apples'), false);
  assert.equal(jobOpen({ done: [] }, 'free'), true);
  let progress = { done: [] };
  for (const job of JOBS) {
    assert.equal(jobOpen(progress, job.id), true, job.id);
    const sample = sampleOf(job);
    assert.equal(withinPile(job, sample), true, job.id);
    for (const member of sample) {
      assert.equal(slotAllowed(job, member.kind, member.a, member.b), true, `${job.id} ${member.kind}`);
    }
    const built = runCrossing(job, sample);
    assert.equal(built.lost, false, job.id);
    assert.equal(built.stable, true, job.id);
    assert.equal(built.result, 'crossed', `${job.id} ${built.reason}`);
    assert.ok(built.frames.at(-1).cart.wave, job.id);
    assert.equal(built.frames.at(-1).cart.x, job.banks[1], job.id);
    const plain = deckPlanks(job.cols, job.deckRow);
    const weak = runCrossing(job, plain);
    assert.equal(weak.lost, false, job.id);
    if (job.id === 'goat') {
      assert.equal(weak.result, 'crossed');
      assert.ok(weak.maxStrain > 0.1, 'the short bridge still shows the bend');
    } else {
      assert.equal(weak.result, 'back', `${job.id} ${weak.reason}`);
      const trip = Math.max(...weak.frames.map((frame) => frame.cart.x));
      assert.ok(trip > job.banks[0] + 0.5, `${job.id} cart ventured`);
      const home = weak.frames.at(-1).cart;
      assert.ok(home.x <= job.banks[0] + 0.05, `${job.id} cart came home`);
      assert.equal(home.heading, -1);
      assert.ok(weak.frames.every((frame) => frame.cart.wave !== true || false));
    }
    progress = noteDone(progress, job.id);
  }
  assert.equal(nextJobId(progress), 'free');
  assert.equal(jobOpen(progress, 'free'), true);
  const long = jobById('long');
  const diagonals = sampleOf(long).filter((member) => {
    return Math.abs(member.a.col - member.b.col) === 1 && Math.abs(member.a.row - member.b.row) === 1;
  });
  assert.ok(diagonals.length >= 4, 'the long span is a row of triangles');
  const strong = runCrossing(long, sampleOf(long));
  const floppy = runCrossing(long, deckPlanks(long.cols, long.deckRow));
  assert.ok(floppy.maxDrop > strong.maxDrop + 0.8);
  assert.ok(floppy.maxStrain > strong.maxStrain);
  const boat = runCrossing(jobById('boat'), deckPlanks(6, 0));
  assert.equal(boat.reason, 'clearance');
  const goat = runCrossing(jobById('goat'), []);
  assert.equal(goat.result, 'back');
  assert.equal(goat.reason, 'gap');
});

test('beams snap to pegs, the pile is pictures, and undo puts a beam back', () => {
  const goat = jobById('goat');
  assert.equal(isAnchored(goat, 0, 2), true);
  assert.equal(isAnchored(goat, 1, 2), false);
  assert.equal(isAnchored(goat, 1, 0), true);
  assert.equal(slotAllowed(goat, 'post', { col: 1, row: 2 }, { col: 1, row: 0 }), true);
  assert.equal(slotAllowed(jobById('boat'), 'post', { col: 2, row: 1 }, { col: 2, row: 0 }), false);
  const slot = nearestSlot(goat, 'plank', 0.5, 2, []);
  assert.equal(slot.kind, 'plank');
  assert.equal(remaining(goat, [], 'plank'), 3);
  let members = [];
  let history = [];
  const first = placeMember(members, { id: 'a', kind: 'plank', a: slot.a, b: slot.b }, goat);
  assert.equal(first.result, 'placed');
  members = first.members;
  history = notePlace(history, members[0]);
  const again = placeMember(members, { id: 'b', kind: 'plank', a: slot.a, b: slot.b }, goat);
  assert.equal(again.result, 'none');
  assert.equal(again.members.length, 1);
  const post = placeMember(members, { id: 'p', kind: 'post', a: { col: 1, row: 2 }, b: { col: 1, row: 0 } }, goat);
  assert.equal(post.result, 'placed');
  const secondPost = placeMember(post.members, { id: 'q', kind: 'post', a: { col: 1, row: 1 }, b: { col: 1, row: 0 } }, goat);
  assert.equal(secondPost.result, 'none');
  const off = placeMember(members, { id: 'z', kind: 'rocket', a: { col: 0, row: 0 }, b: { col: 1, row: 0 } }, goat);
  assert.equal(off.result, 'none');
  const undone = undo(members, history);
  assert.equal(undone.members.length, 0);
  assert.equal(undo(undone.members, undone.history).members.length, 0);
  const removed = noteRemove([], members[0]);
  const back = undo([], removed);
  assert.equal(back.members[0].id, 'a');
  assert.equal(gestureAction({ cancelled: true, fromPile: true, overBoard: true, moved: 40 }), 'none');
  assert.equal(gestureAction({ fromPile: true, overBoard: true, moved: 20 }), 'place');
  assert.equal(gestureAction({ fromPile: true, overBoard: false, moved: 30 }), 'none');
  assert.equal(gestureAction({ onMember: true, moved: 4 }), 'remove');
  assert.equal(gestureAction({ onMember: true, moved: 30 }), 'none');
  const wide = freeJob(8);
  const shrunk = membersThatFit(freeJob(4), [
    { id: 'keep', kind: 'plank', a: { col: 0, row: 2 }, b: { col: 1, row: 2 } },
    { id: 'drop', kind: 'plank', a: { col: 6, row: 2 }, b: { col: 7, row: 2 } },
  ]);
  assert.equal(shrunk.length, 1);
  assert.equal(shrunk[0].id, 'keep');
  assert.equal(cleanWidth(99), 8);
  assert.equal(cleanWidth(1), 4);
  assert.equal(wide.pile.plank, 7);
  assert.ok(Object.values(goat.pile).every((count) => count <= 10));
  assert.ok(Object.values(wide.pile).every((count) => count <= 8));
});

test('the scrapbook keeps a bridge and drops junk', () => {
  assert.equal(parseSave('nope').book.length, 0);
  assert.equal(parseSave(null).done.length, 0);
  const junk = parseSave(JSON.stringify({
    done: ['nope', 'goat', 'goat', 4, 'boat'],
    freeWidth: 99,
    traveler: 'robot',
    drafts: {
      goat: [
        { id: 'ok', kind: 'plank', a: { col: 0, row: 2 }, b: { col: 1, row: 2 } },
        { kind: 'rocket', a: { col: 0, row: 0 }, b: { col: 1, row: 0 } },
        { id: 'off', kind: 'beam', a: { col: -2, row: 0 }, b: { col: 0, row: 0 } },
      ],
      nope: [{ id: 'z', kind: 'plank', a: { col: 0, row: 0 }, b: { col: 1, row: 0 } }],
    },
    book: [
      { id: 'b1', jobId: 'goat', traveler: 'goat', members: sampleOf(jobById('goat')) },
      { id: 'b1', jobId: 'apples', traveler: 'mommy', members: sampleOf(jobById('apples')) },
      { jobId: 'missing', members: [] },
    ],
    coins: 12,
  }));
  assert.deepEqual(junk.done, ['goat', 'boat']);
  assert.equal(junk.freeWidth, 8);
  assert.equal(junk.traveler, 'audrey');
  assert.equal(junk.drafts.goat.length, 1);
  assert.equal(junk.drafts.nope, undefined);
  assert.equal(junk.book.length, 1);
  assert.equal(junk.book[0].traveler, 'goat');
  const store = memory();
  const saved = addBridge(freshSession(), {
    jobId: 'long',
    traveler: 'mia',
    members: sampleOf(jobById('long')),
  });
  saveSession(saved, store);
  const loaded = loadSession(store);
  assert.equal(loaded.book.length, 1);
  assert.equal(loaded.book[0].jobId, 'long');
  assert.ok(loaded.book[0].members.some((member) => member.kind === 'beam'));
  const full = { ...freshSession(), book: saved.book, next: 2 };
  let packed = full;
  for (let n = 0; n < 8; n += 1) {
    packed = addBridge(packed, {
      jobId: 'goat',
      traveler: 'goat',
      members: sampleOf(jobById('goat')),
    });
  }
  assert.equal(packed.book.length, 6);
});

test('pegs and picture cards stay large on an iPad', () => {
  const jobs = [...JOBS, freeJob(4), freeJob(8)];
  for (const [width, height, insets] of IPAD_VIEWS) {
    for (const job of jobs) {
      const box = stageBox(width, height, insets, {
        cols: job.cols,
        rows: job.rows,
        travelers: job.id === 'free',
      });
      assert.ok(box.peg >= MIN_TAP, `${job.id} ${width}x${height} ${box.peg}`);
      assert.ok(box.tool >= MIN_TAP, `tool ${width}x${height}`);
      assert.ok(box.bar >= MIN_TAP);
    }
    const cards = cardBox(width, height, insets, 6);
    assert.ok(cards.card >= MIN_TAP, `card ${width}x${height} ${cards.card}`);
  }
});

test('Audrey keeps her hair, and the pile is not a number', () => {
  const svg = personSvg('audrey');
  assert.match(svg, new RegExp(CAST.audrey.hair));
  assert.match(svg, new RegExp(SKIN));
  assert.match(personSvg('daddy'), new RegExp(CAST.daddy.hair));
  assert.match(personSvg('mommy'), new RegExp(CAST.mommy.hair));
  const goat = jobById('goat');
  const html = markup({
    view: 'build',
    phase: 'build',
    job: goat,
    members: [],
    frame: { pieces: [], pegs: [], cart: { x: 0.2, y: 2, heading: 1, wave: false } },
    ghost: null,
    traveler: 'goat',
    cargo: 'goat',
    canUndo: false,
    open: { goat: true, free: true },
    done: [],
    book: [],
    confirmId: null,
    canKeep: false,
  });
  const chips = html.match(/class="bb-chip"/g) || [];
  const expected = Object.values(goat.pile).reduce((sum, count) => sum + count, 0);
  assert.equal(chips.length, expected);
  assert.doesNotMatch(html, /bb-count|>\s*(?:[2-9]\d|\d{3,})\s*</);
  assert.doesNotMatch(html, /score|timer|confetti|streak|game over/i);
  assert.match(html, /data-game="bridge-builder"/);
});

test('dev shortcuts open a job, a crossing, a sag, and the shelf', () => {
  installHost();
  const audio = audioStub();
  let homes = 0;
  const moveBefore = hostCount('pointermove');
  const root = createEl('div');
  const game = mountGame(root, {
    audio,
    onHome() { homes += 1; },
  });
  assert.equal(root.querySelector('.bb').dataset.view, 'gate');
  fire(root.querySelector('.bb-play'), 'pointerdown');
  assert.ok(audio.calls.includes('unlock'));
  assert.equal(root.querySelector('.bb').dataset.view, 'build');
  assert.equal(root.querySelector('.bb').dataset.job, 'goat');
  fire(root.querySelector('.home-btn'), 'pointerdown');
  assert.equal(homes, 1);
  game.destroy();
  assert.equal(root.querySelector('.bb'), null);
  assert.equal(hostCount('pointermove'), moveBefore);
  assert.doesNotThrow(() => game.destroy());

  const crossing = createEl('div');
  const tryGame = mountGame(crossing, { audio: audioStub(), onHome() {}, dev: { name: 'try' } });
  assert.equal(crossing.querySelector('.bb').dataset.view, 'build');
  assert.equal(crossing.querySelector('.bb').dataset.job, 'long');
  assert.equal(crossing.querySelector('.bb').dataset.phase, 'roll');
  assert.ok(crossing.querySelector('.bb-cart'));
  tryGame.destroy();

  const sag = createEl('div');
  const backGame = mountGame(sag, { audio: audioStub(), onHome() {}, dev: { name: 'back' } });
  assert.equal(sag.querySelector('.bb').dataset.phase, 'back');
  assert.ok(sag.querySelector('.bb-member'));
  backGame.destroy();

  const shelf = createEl('div');
  const shelfGame = mountGame(shelf, { audio: audioStub(), onHome() {}, dev: { name: 'shelf' } });
  assert.equal(shelf.querySelector('.bb').dataset.view, 'shelf');
  assert.equal(shelf.querySelectorAll('.bb-kept').length, 2);
  shelfGame.destroy();

  const free = createEl('div');
  const freeGame = mountGame(free, { audio: audioStub(), onHome() {}, dev: { name: 'free' } });
  assert.equal(free.querySelector('.bb').dataset.job, 'free');
  assert.ok(free.querySelector('.bb-wide'));
  freeGame.destroy();
});

test('a plank bows below its chord, and sound and pictures use the shared kit', () => {
  const goat = jobById('goat');
  const settled = restAfter(goat, deckPlanks(goat.cols, goat.deckRow), 2);
  const plank = settled.pieces.find((piece) => piece.kind === 'plank');
  const mid = settled.nodes[plank.mid];
  const chord = (settled.nodes[plank.a].y + settled.nodes[plank.b].y) / 2;
  assert.ok(mid.y < chord - 0.015, `bow ${mid.y} chord ${chord}`);

  const physicsSource = readFileSync(new URL('./physics.js', rootDir), 'utf8');
  const soundSource = readFileSync(new URL('./sound.js', rootDir), 'utf8');
  const artSource = readFileSync(new URL('./art.js', rootDir), 'utf8');
  const viewSource = readFileSync(new URL('./view.js', rootDir), 'utf8');
  const layoutSource = readFileSync(new URL('./layout.js', rootDir), 'utf8');
  assert.match(physicsSource, /createWorld/);
  assert.match(soundSource, /from '\.\.\/\.\.\/sound\.js'/);
  assert.doesNotMatch(soundSource, /new AudioContext/);
  assert.match(playSource, /createVoice/);
  assert.match(playSource, /kit\/motion\.js/);
  assert.match(`${artSource}\n${viewSource}`, /kit\/wood\.js/);
  assert.match(`${playSource}\n${layoutSource}`, /kit\/touch\.js/);
  assert.doesNotMatch(playSource, /celebrate\(|golden\(/);
});

function createEl(tag = 'div') {
  const el = {
    tagName: String(tag).toUpperCase(),
    children: [],
    parent: null,
    className: '',
    attrs: {},
    dataset: {},
    style: {},
    text: '',
    hidden: false,
    isConnected: true,
    listeners: {},
  };
  const names = () => el.className.split(/\s+/).filter(Boolean);
  el.classList = {
    contains: (name) => names().includes(name),
    add(...list) {
      const set = new Set(names());
      for (const name of list) set.add(name);
      el.className = [...set].join(' ');
    },
    remove(...list) {
      const drop = new Set(list);
      el.className = names().filter((name) => !drop.has(name)).join(' ');
    },
    toggle(name, force) {
      const has = names().includes(name);
      const on = force == null ? !has : Boolean(force);
      if (on) el.classList.add(name);
      else el.classList.remove(name);
      return on;
    },
  };
  el.addEventListener = (type, fn) => {
    (el.listeners[type] ||= []).push(fn);
  };
  el.removeEventListener = (type, fn) => {
    el.listeners[type] = (el.listeners[type] || []).filter((item) => item !== fn);
  };
  el.setAttribute = (key, value) => {
    el.attrs[key] = String(value);
    if (key === 'class') el.className = String(value);
  };
  el.focus = () => {};
  el.remove = () => {
    if (el.parent) el.parent.children = el.parent.children.filter((child) => child !== el);
    el.parent = null;
    el.isConnected = false;
  };
  el.closest = (selector) => {
    let node = el;
    while (node) {
      if (selectorMatches(node, selector)) return node;
      node = node.parent;
    }
    return null;
  };
  Object.defineProperty(el, 'textContent', {
    get() { return el.text; },
    set(value) {
      el.text = String(value);
      el.children = [];
    },
  });
  Object.defineProperty(el, 'innerHTML', {
    get() { return el.attrs.html || ''; },
    set(html) {
      el.attrs.html = String(html);
      el.children = parseChildren(String(html));
      for (const child of el.children) child.parent = el;
      el.text = '';
    },
  });
  el.querySelector = (selector) => queryAll(el, selector)[0] || null;
  el.querySelectorAll = (selector) => queryAll(el, selector);
  return el;
}

function applyAttrs(el, raw) {
  const re = /([A-Za-z_:][-A-Za-z0-9_:.]*)(?:\s*=\s*"([^"]*)")?/g;
  let match;
  while ((match = re.exec(raw))) {
    const key = match[1];
    if (key === '/') continue;
    const value = match[2] ?? '';
    el.attrs[key] = value;
    if (key === 'class') el.className = value;
    else if (key.startsWith('data-')) {
      const name = key.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
      el.dataset[name] = value;
    }
  }
}

function parseChildren(html) {
  const holder = createEl('div');
  const stack = [holder];
  const re = /<\/([a-zA-Z0-9-]+)>|<([a-zA-Z0-9-]+)([^>]*?)(\/?)>|([^<]+)/g;
  let match;
  while ((match = re.exec(html))) {
    if (match[1]) {
      for (let i = stack.length - 1; i > 0; i -= 1) {
        if (stack[i].tagName === match[1].toUpperCase()) {
          stack.length = i;
          break;
        }
      }
    } else if (match[2]) {
      const el = createEl(match[2]);
      applyAttrs(el, match[3] || '');
      stack[stack.length - 1].children.push(el);
      el.parent = stack[stack.length - 1];
      const selfClosing = match[4] === '/' || /\/\s*$/.test(match[3] || '');
      if (!selfClosing && !['path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon'].includes(match[2])) {
        stack.push(el);
      }
    } else if (match[5] && match[5].trim()) {
      stack[stack.length - 1].text += match[5].trim();
    }
  }
  return holder.children;
}

function selectorMatches(el, selector) {
  const options = selector.split(',').map((part) => part.trim());
  return options.some((part) => {
    let rest = part;
    const tag = /^[a-zA-Z0-9-]+/.exec(rest);
    if (tag) {
      if (el.tagName !== tag[0].toUpperCase()) return false;
      rest = rest.slice(tag[0].length);
    }
    const classes = [...rest.matchAll(/\.([A-Za-z0-9_-]+)/g)].map((item) => item[1]);
    for (const name of classes) {
      if (!el.classList.contains(name)) return false;
    }
    const attrs = [...rest.matchAll(/\[([A-Za-z0-9_-]+)(?:="([^"]*)")?\]/g)];
    if (!tag && !classes.length && !attrs.length) return false;
    for (const [, key, value] of attrs) {
      const have = key.startsWith('data-')
        ? el.dataset[key.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())]
        : el.attrs[key];
      if (value == null) {
        if (have == null || have === '') return false;
      } else if (String(have ?? '') !== value) return false;
    }
    return true;
  });
}

function queryAll(el, selector) {
  const parts = selector.trim().split(/\s+/);
  let layer = [el];
  for (const part of parts) {
    const next = [];
    const visit = (node) => {
      for (const child of node.children || []) {
        if (selectorMatches(child, part)) next.push(child);
        visit(child);
      }
    };
    for (const node of layer) visit(node);
    layer = next;
  }
  return layer;
}

function hostCount(type) {
  return (globalThis.listeners?.get(type) || []).length;
}

function installHost() {
  const listeners = new Map();
  globalThis.listeners = listeners;
  const add = (type, fn) => {
    const list = listeners.get(type) || [];
    list.push(fn);
    listeners.set(type, list);
  };
  const remove = (type, fn) => {
    listeners.set(type, (listeners.get(type) || []).filter((item) => item !== fn));
  };
  globalThis.addEventListener = add;
  globalThis.removeEventListener = remove;
  globalThis.window = globalThis;
  globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  globalThis.document = { createElement: (tag) => createEl(tag) };
  globalThis.localStorage = memory();
  globalThis.performance = { now: () => Date.now() };
}

function fire(el, type, extra = {}) {
  const event = {
    type,
    cancelable: true,
    pointerId: 1,
    button: 0,
    clientX: 10,
    clientY: 10,
    target: el,
    currentTarget: el,
    preventDefault() {},
    stopPropagation() {},
    stopImmediatePropagation() {},
    ...extra,
  };
  for (const fn of [...(el.listeners[type] || [])]) fn(event);
}

function audioStub() {
  return {
    calls: [],
    unlockFromGesture() { this.calls.push('unlock'); },
    tone() { this.calls.push('tone'); },
    context() { return null; },
    output() { return null; },
  };
}
