/**
 * A wooden bridge with real beams.
 *
 * Each member is a short chain of points. Axial springs keep a post and a
 * beam near their length, and a bending spring tries to keep them straight.
 * A plank's bending spring is soft, so the chain sags into a curve under the
 * cart. A rope only pulls. The midpoint is one of those points, so the bow
 * you see is the beam bending, not a picture drawn on afterwards.
 *
 * The points live in the shared matter.js world (src/kit/physics.js). Matter
 * supplies gravity, damping, and the fixed 60fps step. Beams are not rigid
 * bodies, so the bending step runs after each of those ticks. Nothing here
 * is a loss. A sag is a hint to add a post or a triangle.
 */

import Matter from 'matter-js';
import { createWorld } from '../../kit/physics.js';
import {
  KIND,
  deckCols,
  isAnchored,
  memberKey,
} from './jobs.js';

const { Events } = Matter;

export const GRAVITY = 0.0048;
export const SETTLE = 36;
export const CART_STEPS = 16;
export const CART_RELAX = 22;
export const LOAD_SCALE = 0.011;

const SEGMENTS = 4;
const NAIL = 0.65;
const DAMP = 0.14;
const ITER = 10;
const WARM = 18;

const WOOD = {
  beam: { axial: 1, bend: 0.85, tension: false },
  plank: { axial: 0.16, bend: 0.018, tension: false },
  rope: { axial: 0.55, bend: 0, tension: true },
  post: { axial: 1, bend: 0.95, tension: false },
};

export function canLose() {
  return false;
}

/** Axial spring. A rope in compression pushes nothing. */
export function springForce(dx, dy, rest, k, tensionOnly) {
  const dist = Math.hypot(dx, dy);
  if (!(dist > 1e-8) || !(k > 0)) return { dist, stretch: 0, fx: 0, fy: 0 };
  const stretch = dist - rest;
  if (tensionOnly && stretch < 0) return { dist, stretch, fx: 0, fy: 0 };
  const mag = (k * stretch) / dist;
  return { dist, stretch, fx: mag * dx, fy: mag * dy };
}

export function strainTint(strain) {
  const n = Number(strain);
  if (!(n > 0.04)) return 'calm';
  if (n < 0.11) return 'work';
  return 'strain';
}

function projectBar(nodes, bar) {
  const a = nodes[bar.i];
  const b = nodes[bar.j];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 1e-8;
  const stretch = dist - bar.rest;
  if (bar.tension && stretch < 0) return;
  const invA = a.inv;
  const invB = b.inv;
  const sum = invA + invB;
  if (!sum || !(bar.axial > 0)) return;
  const corr = (stretch / dist) * bar.axial;
  const ox = dx * corr;
  const oy = dy * corr;
  a.x += ox * (invA / sum);
  a.y += oy * (invA / sum);
  b.x -= ox * (invB / sum);
  b.y -= oy * (invB / sum);
}

function straighten(nodes, chain, amount) {
  if (!(amount > 0)) return;
  for (let i = 1; i < chain.length - 1; i += 1) {
    const body = nodes[chain[i]];
    const left = nodes[chain[i - 1]];
    const right = nodes[chain[i + 1]];
    const acx = right.x - left.x;
    const acy = right.y - left.y;
    const ac2 = acx * acx + acy * acy || 1;
    const t = ((body.x - left.x) * acx + (body.y - left.y) * acy) / ac2;
    body.x += (left.x + acx * t - body.x) * amount;
    body.y += (left.y + acy * t - body.y) * amount;
  }
}

function solveStructure(sim) {
  const { nodes, bars, pieces } = sim;
  for (let n = 0; n < ITER; n += 1) {
    for (let i = 0; i < bars.length; i += 1) projectBar(nodes, bars[i]);
    for (let i = 0; i < pieces.length; i += 1) {
      const piece = pieces[i];
      if (piece.bend > 0) straighten(nodes, piece.chain, piece.bend);
    }
    for (let i = 0; i < nodes.length; i += 1) {
      const node = nodes[i];
      if (node.anchored) {
        node.x = node.col;
        node.y = node.row;
      } else if (node.col != null) {
        node.x += (node.col - node.x) * NAIL;
      }
    }
  }
  writeBodies(sim);
}

function writeBodies(sim) {
  const { nodes, bodies } = sim;
  for (let i = 0; i < nodes.length; i += 1) {
    const body = bodies[i];
    if (!body || body.isStatic) continue;
    body.position.x = nodes[i].x;
    body.position.y = nodes[i].y;
  }
}

function readBodies(sim) {
  const { nodes, bodies } = sim;
  for (let i = 0; i < nodes.length; i += 1) {
    const body = bodies[i];
    const node = nodes[i];
    if (!body || node.anchored) continue;
    node.x = body.position.x;
    node.y = body.position.y;
  }
}

/**
 * Pegs plus a chain along every member. Matter carries the weight.
 * Bending is applied after each tick, because a rigid body cannot bow.
 */
export function buildSystem(job, members) {
  const world = createWorld({
    width: Math.max(8, job.cols + 2),
    height: Math.max(6, job.rows + 3),
    gravity: -1,
    floor: false,
  });
  const engine = world.engine;
  engine.enableSleeping = false;
  engine.gravity.scale = GRAVITY / ((1000 / 60) ** 2);
  engine.positionIterations = 1;
  engine.velocityIterations = 1;
  engine.constraintIterations = 1;

  const nodes = [];
  const bodies = [];
  const index = new Map();
  const liveKeys = new Set();
  for (const member of members || []) {
    if (!KIND[member.kind]) continue;
    liveKeys.add(`${member.a.col},${member.a.row}`);
    liveKeys.add(`${member.b.col},${member.b.row}`);
  }

  for (let row = 0; row < job.rows; row += 1) {
    for (let col = 0; col < job.cols; col += 1) {
      const anchored = isAnchored(job, col, row);
      const key = `${col},${row}`;
      const live = liveKeys.has(key);
      const node = {
        col,
        row,
        anchored,
        mid: false,
        live,
        x: col,
        y: row,
        px: col,
        py: row,
        inv: anchored ? 0 : 1,
      };
      let body = null;
      if (live) {
        body = world.addBall(col, row, 0.08, {
          isStatic: anchored,
          frictionAir: DAMP,
          density: 0.002,
          collisionFilter: { group: -1, category: 0x0002, mask: 0 },
        });
      }
      index.set(key, nodes.length);
      nodes.push(node);
      bodies.push(body);
    }
  }

  const pieces = [];
  const bars = [];
  for (const member of members || []) {
    const spec = WOOD[member.kind];
    if (!spec) continue;
    const ia = index.get(`${member.a.col},${member.a.row}`);
    const ib = index.get(`${member.b.col},${member.b.row}`);
    if (ia == null || ib == null) continue;
    const a = nodes[ia];
    const b = nodes[ib];
    const chain = [ia];
    for (let s = 1; s < SEGMENTS; s += 1) {
      const t = s / SEGMENTS;
      const x = a.x + (b.x - a.x) * t;
      const y = a.y + (b.y - a.y) * t;
      const mid = s === Math.floor(SEGMENTS / 2);
      const node = {
        col: null,
        row: null,
        anchored: false,
        mid,
        live: true,
        x,
        y,
        px: x,
        py: y,
        inv: 1.15,
      };
      const body = world.addBall(x, y, 0.06, {
        frictionAir: DAMP,
        density: 0.0016,
        collisionFilter: { group: -1, category: 0x0002, mask: 0 },
      });
      nodes.push(node);
      bodies.push(body);
      chain.push(nodes.length - 1);
    }
    chain.push(ib);
    const rest = Math.hypot(b.x - a.x, b.y - a.y);
    const seg = rest / SEGMENTS;
    for (let s = 0; s < chain.length - 1; s += 1) {
      bars.push({
        i: chain[s],
        j: chain[s + 1],
        rest: seg,
        axial: spec.axial,
        tension: spec.tension,
      });
    }
    pieces.push({
      id: member.id || memberKey(member.a, member.b),
      kind: member.kind,
      key: memberKey(member.a, member.b),
      a: ia,
      b: ib,
      mid: chain[Math.floor(chain.length / 2)],
      chain,
      rest,
      bend: spec.bend,
    });
  }

  const cols = deckCols(job, members);
  let deck = null;
  if (cols) {
    deck = {
      cols,
      pegs: cols.map((col) => ({
        col,
        i: index.get(`${col},${job.deckRow}`),
        rest: job.deckRow,
      })),
      x0: cols[0],
      x1: cols[cols.length - 1],
    };
  }

  const sim = {
    job,
    world,
    nodes,
    bodies,
    pieces,
    bars,
    deck,
    load: new Float64Array(nodes.length),
  };

  Events.on(engine, 'beforeUpdate', () => {
    const { load } = sim;
    const list = sim.bodies;
    const dt2 = (1000 / 60) ** 2;
    for (let i = 0; i < list.length; i += 1) {
      const body = list[i];
      const extra = load[i];
      if (!body || body.isStatic || !(extra > 0)) continue;
      body.force.y -= (body.mass * extra) / dt2;
    }
  });
  Events.on(engine, 'afterUpdate', () => {
    readBodies(sim);
    solveStructure(sim);
  });

  return sim;
}

function motionOf(sim) {
  let moved = 0;
  const { nodes } = sim;
  for (let i = 0; i < nodes.length; i += 1) {
    if (nodes[i].anchored) continue;
    moved += Math.abs(nodes[i].y - nodes[i].py);
    nodes[i].py = nodes[i].y;
  }
  return moved;
}

function relax(sim, steps) {
  let wild = false;
  let quiet = 0;
  for (let n = 0; n < steps; n += 1) {
    sim.world.step(1000 / 60);
    const moved = motionOf(sim);
    for (let i = 0; i < sim.nodes.length; i += 1) {
      const y = sim.nodes[i].y;
      if (!Number.isFinite(y) || Math.abs(y) > 14 || Math.abs(sim.nodes[i].x) > 24) wild = true;
    }
    if (wild) return false;
    if (moved < 0.0006) {
      quiet += 1;
      if (quiet >= 2) break;
    } else quiet = 0;
  }
  return !wild;
}

function pieceStrain(sim, piece) {
  const pts = piece.chain.map((id) => sim.nodes[id]);
  let len = 0;
  for (let i = 0; i < pts.length - 1; i += 1) {
    len += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
  }
  const axial = Math.abs(len - piece.rest) / (piece.rest || 1);
  const a = pts[0];
  const b = pts[pts.length - 1];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const chord = Math.hypot(dx, dy) || 1;
  let sag = 0;
  for (let i = 1; i < pts.length - 1; i += 1) {
    sag = Math.max(sag, Math.abs((pts[i].x - a.x) * dy - (pts[i].y - a.y) * dx) / chord);
  }
  return Math.max(axial, sag / (piece.rest || 1));
}

function pieceStrains(sim) {
  return sim.pieces.map((piece) => pieceStrain(sim, piece));
}

export function pegHeight(deck, nodes, x) {
  const pegs = deck.pegs;
  if (!pegs.length) return 0;
  if (x <= pegs[0].col) return nodes[pegs[0].i].y;
  const last = pegs[pegs.length - 1];
  if (x >= last.col) return nodes[last.i].y;
  for (let n = 0; n < pegs.length - 1; n += 1) {
    const left = pegs[n];
    const right = pegs[n + 1];
    if (x < left.col || x > right.col) continue;
    const span = right.col - left.col || 1;
    const t = (x - left.col) / span;
    const y0 = nodes[left.i].y;
    const y1 = nodes[right.i].y;
    // The plank bows below the chord. Ride that curve, not the straight line.
    const mid = findBayMid(deck, nodes, left.col);
    const chord = y0 * (1 - t) + y1 * t;
    if (!mid) return chord;
    const bow = mid.y - (y0 + y1) / 2;
    return chord + bow * 4 * t * (1 - t);
  }
  return nodes[last.i].y;
}

function findBayMid(deck, nodes, col) {
  const simPieces = deck.pieces;
  if (!simPieces) return null;
  for (let i = 0; i < simPieces.length; i += 1) {
    const piece = simPieces[i];
    if (piece.kind !== 'plank') continue;
    const a = nodes[piece.a];
    const b = nodes[piece.b];
    if (!a || !b) continue;
    const left = Math.min(a.col, b.col);
    if (left === col && Math.abs(a.col - b.col) === 1) return nodes[piece.mid];
  }
  return null;
}

function deckDrop(sim) {
  let drop = 0;
  let minY = Infinity;
  for (const peg of sim.deck.pegs) {
    const y = sim.nodes[peg.i].y;
    drop = Math.max(drop, peg.rest - y);
    minY = Math.min(minY, y);
  }
  return { drop, minY };
}

function applyCart(sim, x, weight) {
  const load = sim.load;
  load.fill(0);
  const deck = sim.deck;
  if (!deck || !(weight > 0)) return;
  const clamped = Math.max(deck.x0, Math.min(deck.x1, x));
  const share = weight * LOAD_SCALE;
  for (let n = 0; n < deck.pegs.length - 1; n += 1) {
    const left = deck.pegs[n];
    const right = deck.pegs[n + 1];
    if (clamped < left.col || clamped > right.col) continue;
    const span = right.col - left.col || 1;
    const t = (clamped - left.col) / span;
    if (!sim.nodes[left.i].anchored) load[left.i] += share * (1 - t);
    if (!sim.nodes[right.i].anchored) load[right.i] += share * t;
    const mid = findBayMid(deck, sim.nodes, left.col);
    if (mid) {
      const id = sim.nodes.indexOf(mid);
      if (id >= 0) load[id] += share * 0.8;
    }
    break;
  }
}

function snapshot(sim, cart) {
  const strains = pieceStrains(sim);
  return {
    nodes: sim.nodes.map((node) => ({ x: node.x, y: node.y })),
    pieces: sim.pieces.map((piece, index) => {
      const a = sim.nodes[piece.a];
      const mid = sim.nodes[piece.mid];
      const b = sim.nodes[piece.b];
      const strain = strains[index];
      const points = piece.chain.map((id) => ({ x: sim.nodes[id].x, y: sim.nodes[id].y }));
      return {
        id: piece.id,
        kind: piece.kind,
        key: piece.key,
        x1: a.x,
        y1: a.y,
        xm: mid.x,
        ym: mid.y,
        x2: b.x,
        y2: b.y,
        points,
        strain,
        tint: strainTint(strain),
      };
    }),
    pegs: sim.nodes.filter((node) => !node.mid).map((node) => ({
      col: node.col,
      row: node.row,
      x: node.x,
      y: node.y,
      anchored: node.anchored,
    })),
    cart: {
      x: cart.x,
      y: cart.y,
      heading: cart.heading,
      wave: Boolean(cart.wave),
    },
    strains,
  };
}

function cartOn(sim, x, heading, wave) {
  const y = sim.deck ? pegHeight(sim.deck, sim.nodes, x) : sim.job.deckRow;
  return { x, y, heading, wave };
}

function emptyFrame(job, members) {
  const sim = buildSystem(job, members || []);
  sim.deck && (sim.deck.pieces = sim.pieces);
  const home = cartOn(sim, job.banks[0] + 0.15, 1, false);
  const frame = snapshot(sim, home);
  sim.world.destroy();
  return frame;
}

function settleAt(sim, x, weight, steps) {
  applyCart(sim, x, weight);
  return relax(sim, steps);
}

/** The bridge as built, before anyone rolls. A little weight, no cart yet. */
export function showFrame(job, members, cart = null) {
  const sim = buildSystem(job, members || []);
  if (sim.deck) sim.deck.pieces = sim.pieces;
  relax(sim, 8);
  const home = cart || cartOn(sim, (job.banks[0] || 0) + 0.22, 1, false);
  const frame = snapshot(sim, home);
  sim.world.destroy();
  return frame;
}

/**
 * Roll a load across the deck. A continuous run of planks is the road.
 * Too much sag, too steep a climb, or a deck that dips into the boat
 * sends the cart back to the start. The bridge is left as it was built.
 */
export function runCrossing(job, members) {
  const lost = false;
  if (!job) {
    return { result: 'back', lost, reason: 'none', stable: true, maxStrain: 0, maxDrop: 0, minDeck: 0, frames: [] };
  }
  const sim = buildSystem(job, members);
  if (sim.deck) sim.deck.pieces = sim.pieces;
  if (!sim.deck) {
    const frame = emptyFrame(job, members);
    sim.world.destroy();
    return {
      result: 'back',
      lost,
      reason: 'gap',
      stable: true,
      maxStrain: 0,
      maxDrop: 0,
      minDeck: job.deckRow,
      frames: [frame],
    };
  }
  let stable = relax(sim, WARM);
  const frames = [];
  let failed = null;
  let maxStrain = 0;
  let maxDrop = 0;
  let minDeck = Infinity;
  const span = sim.deck.x1 - sim.deck.x0 || 1;
  for (let stepIndex = 0; stepIndex <= CART_STEPS && stable && !failed; stepIndex += 1) {
    const t = stepIndex / CART_STEPS;
    const x = sim.deck.x0 + span * t;
    stable = settleAt(sim, x, job.load, stepIndex === 0 ? CART_RELAX : 14);
    const shape = deckDrop(sim);
    const strains = pieceStrains(sim);
    const strain = strains.reduce((max, value) => Math.max(max, value), 0);
    maxStrain = Math.max(maxStrain, strain);
    maxDrop = Math.max(maxDrop, shape.drop);
    minDeck = Math.min(minDeck, shape.minY);
    const aheadX = Math.min(sim.deck.x1, x + span / CART_STEPS);
    const slope = (pegHeight(sim.deck, sim.nodes, aheadX) - pegHeight(sim.deck, sim.nodes, x)) / (span / CART_STEPS || 1);
    let reason = '';
    if (!stable) reason = 'wild';
    else if (shape.drop > job.sag) reason = 'sag';
    else if (shape.minY < job.clearance) reason = 'clearance';
    else if (stepIndex < CART_STEPS && slope > job.climb) reason = 'climb';
    frames.push(snapshot(sim, cartOn(sim, x, 1, false)));
    if (reason) failed = { reason, index: stepIndex, x };
  }
  if (!stable && !failed) failed = { reason: 'wild', index: frames.length - 1, x: sim.deck.x0 };
  if (!failed) {
    const last = frames[frames.length - 1];
    last.cart.wave = true;
    const result = {
      result: 'crossed',
      lost,
      reason: 'home',
      stable,
      maxStrain,
      maxDrop,
      minDeck,
      frames,
    };
    sim.world.destroy();
    return result;
  }
  const sagged = frames[frames.length - 1] || emptyFrame(job, members);
  let from = failed.x ?? sim.deck.x0;
  const ventured = sim.deck.x0 + span * 0.36;
  if (from < ventured) {
    const stepsOut = 6;
    for (let n = 1; n <= stepsOut; n += 1) {
      const x = sim.deck.x0 + (ventured - sim.deck.x0) * (n / stepsOut);
      frames.push({
        ...sagged,
        cart: {
          x,
          y: pegHeight(sim.deck, sim.nodes, x),
          heading: 1,
          wave: false,
        },
      });
    }
    from = ventured;
  }
  const backSteps = 8;
  for (let n = backSteps - 1; n >= 0; n -= 1) {
    const t = n / backSteps;
    const x = sim.deck.x0 + (from - sim.deck.x0) * t;
    frames.push({
      ...sagged,
      cart: {
        x,
        y: pegHeight(sim.deck, sim.nodes, x),
        heading: -1,
        wave: false,
      },
    });
  }
  sim.world.destroy();
  return {
    result: 'back',
    lost,
    reason: failed.reason,
    stable,
    maxStrain,
    maxDrop,
    minDeck,
    frames,
  };
}

/** One settle, for tests that compare a post with a rope. */
export function restAfter(job, members, cartX = null) {
  const sim = buildSystem(job, members);
  if (sim.deck) sim.deck.pieces = sim.pieces;
  const weight = cartX == null ? 0 : job.load;
  const x = cartX == null ? sim.deck?.x0 ?? 0 : cartX;
  const stable = settleAt(sim, weight ? x : sim.deck?.x0 ?? 0, weight, SETTLE);
  if (!weight) sim.load.fill(0);
  const shape = sim.deck ? deckDrop(sim) : { drop: 0, minY: job.deckRow };
  const strains = pieceStrains(sim);
  const result = {
    stable,
    nodes: sim.nodes.map((node) => ({
      x: node.anchored ? node.col : node.x,
      y: node.anchored ? node.row : node.y,
      anchored: node.anchored,
      col: node.col,
      row: node.row,
      mid: node.mid,
    })),
    pieces: sim.pieces.map((piece) => ({
      kind: piece.kind,
      a: piece.a,
      b: piece.b,
      mid: piece.mid,
    })),
    strains,
    maxStrain: strains.reduce((max, value) => Math.max(max, value), 0),
    drop: shape.drop,
    minY: shape.minY,
    deck: sim.deck,
  };
  sim.world.destroy();
  return result;
}
