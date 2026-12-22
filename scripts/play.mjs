// The gate's play script (docs/DESIGN.md 9.6): real pointer input only, positions from window.__sparkleTest, no step waits on speech.
export async function play({ page, shot, reload, assert, tap, drag }) {
  const ask = (fn, ...args) => page.evaluate(([f, a]) => (f === 'state' ? window.__sparkleTest.state() : window.__sparkleTest[f](...a)), [fn, args]);
  const state = () => ask('state');
  const sleep = (ms) => page.waitForTimeout(ms);
  async function waitFor(pred, ms = 8000, what = 'condition') {
    const t0 = Date.now();
    for (;;) { const s = await state().catch(() => null); if (s && (await pred(s))) return s; if (Date.now() - t0 > ms) throw new Error(`timed out waiting for ${what} (screen ${s?.screen}, puzzle ${s?.puzzleId}, members ${s?.members?.length})`); await sleep(100); }
  }
  const idle = () => waitFor((s) => !s.busy, 10000, 'the scene to settle');
  async function press(name) { await idle(); const p = await ask('button', name); assert(p, `no button ${name} on screen`); await tap(p.x, p.y); await sleep(380); }
  async function talkThrough(until) {
    for (let guard = 0; guard < 60; guard++) {
      const s = await state(); if (until(s)) return s;
      if (s.screen === 'talk' || s.screen === 'mend') { const before = JSON.stringify(s.talk); await press('talk-next'); await waitFor((n) => n.screen !== s.screen || JSON.stringify(n.talk) !== before || until(n), 6000, 'the next line'); }
      else await sleep(150);
    }
    throw new Error('story did not reach the expected screen');
  }
  const onBoard = (id) => (s) => s.screen === 'board' && s.puzzleId === id && !s.busy;

  await waitFor((s) => s.screen === 'title', 12000, 'the title');
  let s = await state(); assert(s.screen === 'title', 'starts on the title'); assert(s.hasSave === false, 'no save at first');
  await sleep(500); await shot('title-look');
  await press('begin');
  await talkThrough(onBoard('first-plank'));
  await shot('prologue');

  async function place(sol, how) {
    for (const [code, a, b] of sol) {
      const kind = { p: 'plank', b: 'beam', r: 'rope', i: 'rib' }[code]; let st = await state();
      if (st.selected !== kind) { const r = await ask('rackPoint', kind); assert(r, `no rack seal for ${kind}`); await tap(r.x, r.y); await waitFor((n) => n.selected === kind, 3000, `${kind} selected`); }
      const n0 = st.members.length; const pa = await ask('pegPoint', a); const pb = await ask('pegPoint', b); assert(pa && pb, `peg ${a} or ${b} is not on screen`);
      if (how === 'drag') await drag(pa.x, pa.y, pb.x, pb.y, 12); else { await tap(pa.x, pa.y); await sleep(160); await tap(pb.x, pb.y); }
      await waitFor((n) => n.members.length > n0, 4000, `piece ${a}-${b} placed`); await sleep(120);
    }
  }
  async function solve(id, how, shotHalf) {
    await waitFor(onBoard(id), 12000, `the board of ${id}`); const sol = await ask('solution'); assert(sol.length > 0, 'a stored solution');
    const half = Math.ceil(sol.length / 2); await place(sol.slice(0, half), how);
    if (shotHalf) await shot('board');
    await place(sol.slice(half), how);
    await press('try'); await waitFor((n) => n.solved, 30000, 'the bridge to pass'); if (shotHalf) await shot('solved');
  }
  await solve('first-plank', 'drag', true);
  await press('next'); await talkThrough(onBoard('stones-in-the-stream'));
  await solve('stones-in-the-stream', 'tap', false);
  await press('next'); await talkThrough(onBoard('two-legs'));
  const sol3 = await ask('solution'); await place(sol3.slice(0, 1), 'drag'); await shot('half');
  const before = (await state()).puzzleId; await sleep(300);
  await reload();
  await waitFor((n) => n.screen === 'title', 12000, 'the title after reload');
  s = await state(); assert(s.canContinue === true, 'Continue is offered after a reload');
  await press('continue');
  s = await waitFor((n) => n.screen === 'board' && !n.busy, 12000, 'the board after Continue');
  assert(s.puzzleId === before, `Continue returns to ${before}, got ${s.puzzleId}`); assert(s.members.length === 1, `the half-built board came back (${s.members.length} pieces)`);
  const continued = true;
  await reload(); s = await waitFor((n) => n.screen === 'title', 12000, 'the title again');
  const solved = s.done.length; assert(solved >= 2, `two puzzles were solved by pointer and saved (${solved})`); // counted from the save, before New game puts it away
  await press('new'); s = await waitFor((n) => n.screen === 'confirm', 6000, 'the new-game question'); assert(s.screen === 'confirm', 'New game asks first');
  await press('confirm-new');
  s = await waitFor((n) => n.screen === 'title' && n.started === false && n.done.length === 0 && !n.busy, 12000, 'a fresh title');
  assert(s.done.length === 0, 'the story is put away');
  await sleep(400); await shot('fresh');
  return { solved, continued, reset: true };
}
