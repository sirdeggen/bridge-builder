// window.__sparkleTest: a read-only window for a play script (docs/DESIGN.md 9.5). It has no setters and no click.
export function installHook(G) {
  const centre = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); if (!r.width || !r.height) return null; const s = getComputedStyle(el); if (s.visibility === 'hidden' || s.display === 'none') return null; return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const find = (name) => { for (const root of [G.overlay?.el, G.cur?.el]) { if (!root) continue; for (const el of root.querySelectorAll(`[data-btn="${name}"]`)) { const c = centre(el); if (c && !el.closest('.hidden')) return c; } } return null; };
  window.__sparkleTest = {
    state() {
      const cur = G.cur; const b = cur?.state?.() || {}; const s = G.session;
      return {
        screen: G.overlay?.name || cur?.name || 'title', chapter: s.at.chapter, puzzleId: b.puzzleId ?? s.at.puzzle, stage: s.at.stage, talk: cur?.talkInfo?.() ?? null,
        members: b.members || [], fixed: b.fixed || [], pile: b.pile || {}, selected: b.selected ?? null, busy: !!(G.transition || b.busy), verdict: b.verdict ?? null, solved: !!b.solved,
        done: s.done.slice(), hasSave: !!G.hasSave, canContinue: !!s.started, started: !!s.started, hintRung: b.hintRung || 0, voiceOn: s.settings.voice !== false, soundOn: s.settings.sound !== false,
      };
    },
    solution() { return G.cur?.solution?.() || []; },
    pegPoint(id) { return G.cur?.pegPoint?.(id) || null; },
    rackPoint(kind) { return G.cur?.rackPoint?.(kind) || null; },
    button(name) { return find(name); },
  };
}
