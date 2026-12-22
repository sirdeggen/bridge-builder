import { CAST } from '../../cast.js';
import { portrait } from '../../kit/wood.js';
import {
  BOOK,
  CARDS,
  HOME,
  NARROWER,
  TRY,
  UNDO,
  WIDER,
  cardSvg,
  esc,
  gateArt,
  kindSvg,
  sceneSvg,
} from './art.js';
import { JOBS, KINDS } from './jobs.js';
import { remaining } from './logic.js';

const KIND_LABEL = {
  beam: 'Beam',
  plank: 'Plank',
  rope: 'Rope',
  post: 'Post',
};

function tool(className, label, icon, extra = '') {
  return `<button class="bb-tool ${className}" type="button" aria-label="${esc(label)}"${extra}>${icon}</button>`;
}

function chips(kind, count) {
  const bits = [];
  for (let n = 0; n < count; n += 1) {
    bits.push(`<span class="bb-chip" data-kind="${kind}" aria-hidden="true">${kindSvg(kind)}</span>`);
  }
  return bits.join('');
}

function pile(state) {
  const job = state.job;
  return KINDS.map((kind) => {
    const left = remaining(job, state.members, kind);
    if (!(job.pile[kind] > 0) && left === 0 && kind === 'post' && !job.bed) return '';
    const quiet = left <= 0 ? ' is-quiet' : '';
    return `
      <div class="bb-kind${quiet}" data-kind="${kind}">
        <div class="bb-chips">${chips(kind, left)}</div>
        <button class="bb-piece" type="button" data-kind="${kind}" aria-label="${KIND_LABEL[kind]}"${left <= 0 ? ' aria-disabled="true"' : ''}>${kindSvg(kind)}</button>
      </div>
    `;
  }).join('');
}

function travelers(state) {
  if (state.job.id !== 'free') return '';
  const people = ['audrey', 'mommy', 'daddy', 'mia', 'luke'];
  return `
    <div class="bb-who">
      ${people.map((id) => `
        <button class="bb-face${state.traveler === id ? ' is-on' : ''}" type="button" data-who="${id}" aria-label="${esc(CAST[id].name)}" aria-pressed="${state.traveler === id ? 'true' : 'false'}">
          ${portrait(id, { id: `bb-who-${id}` })}
        </button>
      `).join('')}
    </div>
  `;
}

function widthTools(state) {
  if (state.job.id !== 'free') return '';
  return `
    ${tool('bb-narrow', 'Narrower creek', NARROWER)}
    ${tool('bb-wide', 'Wider creek', WIDER)}
  `;
}

export function markup(state) {
  const view = state.view;
  const phase = state.phase || 'build';
  const jobId = state.job?.id || '';
  const waving = phase === 'home' ? ' is-home' : '';
  return `
    <section class="screen bb${waving}" data-game="bridge-builder" data-view="${esc(view)}" data-phase="${esc(phase)}" data-job="${esc(jobId)}" aria-label="Bridge Builder">
      <header class="bb-bar">
        <button class="home-btn" type="button" aria-label="Home">${HOME}</button>
        ${view !== 'gate' ? tool('bb-cards', 'Jobs', CARDS, ` aria-pressed="${view === 'cards' ? 'true' : 'false'}"`) : ''}
        ${view === 'build' || view === 'shelf' ? tool('bb-book', 'Shelf', BOOK, ` aria-pressed="${view === 'shelf' ? 'true' : 'false'}"`) : ''}
        ${view === 'build' ? widthTools(state) : ''}
        <span class="bb-gap"></span>
        ${view === 'build' ? tool('bb-undo', 'Undo', UNDO, state.canUndo ? '' : ' aria-disabled="true"') : ''}
        ${view === 'build' ? tool('bb-try', 'Try it', TRY, phase === 'roll' || phase === 'back' ? ' aria-pressed="true"' : '') : ''}
      </header>
      ${body(state)}
    </section>
  `;
}

function body(state) {
  if (state.view === 'gate') {
    return `
      <div class="bb-body">
        <button class="bb-play" type="button" aria-label="Tap to play">${gateArt()}</button>
      </div>
    `;
  }
  if (state.view === 'cards') return cards(state);
  if (state.view === 'shelf') return shelf(state);
  return build(state);
}

function cards(state) {
  const jobs = [...JOBS, { id: 'free' }];
  return `
    <div class="bb-cards">
      ${jobs.map((job) => {
        const open = state.open?.[job.id] !== false;
        const done = state.done?.includes(job.id);
        return `
          <button class="bb-card${done ? ' is-done' : ''}${open ? '' : ' is-wait'}" type="button" data-job="${job.id}" aria-label="${esc(cardLabel(job.id))}" aria-disabled="${open ? 'false' : 'true'}">
            ${cardSvg(job.id)}
          </button>
        `;
      }).join('')}
    </div>
  `;
}

function cardLabel(id) {
  if (id === 'goat') return 'A narrow creek and a goat';
  if (id === 'apples') return 'Apples across a wider creek';
  if (id === 'gully') return 'A deep gully';
  if (id === 'long') return 'A long span';
  if (id === 'boat') return 'A boat under the bridge';
  return 'Free build';
}

function shelf(state) {
  const book = state.book || [];
  const canKeep = state.canKeep;
  return `
    <div class="bb-shelf">
      ${canKeep ? `<button class="bb-keep" type="button" aria-label="Keep this bridge">${BOOK}</button>` : ''}
      ${book.map((item) => `
        <div class="bb-kept${state.confirmId === item.id ? ' is-ask' : ''}">
          <button class="bb-kept-open" type="button" data-bridge="${esc(item.id)}" aria-label="Open bridge">${item.picture}</button>
          <button class="bb-kept-let" type="button" data-let="${esc(item.id)}" aria-label="${state.confirmId === item.id ? 'Let this bridge go' : 'Put away'}">${UNDO}</button>
        </div>
      `).join('')}
    </div>
  `;
}

function build(state) {
  const job = state.job;
  const wave = state.phase === 'home';
  const scene = sceneSvg(job, state.frame, {
    traveler: state.traveler,
    cargo: state.cargo,
    audrey: true,
    ghost: state.ghost,
    wave,
  });
  return `
    <div class="bb-layout">
      <div class="bb-stage">
        ${travelers(state)}
        <div class="bb-scene">${scene}</div>
      </div>
      <div class="bb-pile">${pile(state)}</div>
    </div>
  `;
}
