// The sums and records behind the workout app, run in the browser with made-up workouts.
// Run: node --test tests/*.test.js   (Node 22 and Playwright with Chromium)
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { chromium } = require('playwright');
const URL_ = 'file://' + path.join(__dirname, '..', 'index.html');
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser.close(); });
const open = async (stored) => {
  const page = await (await browser.newContext()).newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('dialog', (d) => { page.said = d.message(); d.accept(); });
  if (stored !== undefined) await page.addInitScript((s) => { if (!sessionStorage.seeded) { sessionStorage.seeded = 1; localStorage.setItem('garage-gym-v1', s); } }, stored);
  await page.goto(URL_);
  return page;
};

test('every page opens, with and without workouts', async () => {
  const page = await open();
  for (const h of ['#/', '#/progress', '#/trophies', '#/history']) {
    await page.evaluate((x) => { location.hash = x; }, h);
    await page.waitForTimeout(80);
    assert.ok((await page.innerText('#app')).length > 10, h);
  }
  await page.evaluate(() => { for (const d of DAYS) for (const ex of d.exercises) if (!getEx(ex.id).name) throw new Error(ex.id); });
  assert.deepStrictEqual(page.errors, []);
});

test('records, one-rep max and suggested weights are right, and warm-ups never count', async () => {
  const page = await open();
  const r = await page.evaluate(() => {
    const ex = DAYS.flatMap((d) => d.exercises).find((e) => e.type !== 'bw' && !e.sameAs);
    const hi = ex.reps[1], set = (kg, reps, x) => ({ kg, reps, ...x });
    state.sessions = [
      { id: 'b', person: state.person, dayId: DAYS[0].id, date: '2026-02-03', entries: [{ exId: ex.id, sets: [set(100, 5, { warmup: true }), set(40, hi), set(40, hi)] }] },
      { id: 'a', person: state.person, dayId: DAYS[0].id, date: '2026-02-01', entries: [{ exId: ex.id, sets: [set(42, 3)] }] },
      { id: 'c', person: 'Someone else', dayId: DAYS[0].id, date: '2026-02-04', entries: [{ exId: ex.id, sets: [set(200, 5)] }] },
    ];
    return { cable: ex.type, e: [e1rm(set(100, 1)), e1rm(set(60, 10)), e1rm(set(0, 10))], best: bestEver(ex.id).kg, last: lastFor(ex.id).date,
      go: suggestion(ex).kg, step: TYPE_INFO[ex.type].step, pr: [isPR(ex, set(43, 1)), isPR(ex, set(42, 3)), isPR(ex, set(300, 5, { warmup: true }))] };
  });
  assert.deepStrictEqual(r.e, [100, 80, 0]);
  assert.strictEqual(r.best, 42);
  assert.strictEqual(r.last, '2026-02-03');
  assert.strictEqual(r.go, 40 + r.step);
  assert.deepStrictEqual(r.pr, [true, false, false]);
});

test('saved workouts survive a reload, and saved data that cannot be read is kept', async () => {
  const good = JSON.stringify({ people: ['A'], person: 'A', sessions: [{ id: '1', person: 'A', dayId: 'x', date: '2026-01-01', entries: [] }] });
  let page = await open(good);
  await page.evaluate(() => save());
  await page.reload();
  assert.strictEqual(await page.evaluate(() => state.sessions.length), 1);
  page = await open('{"people": ["A"');
  await page.evaluate(() => save());
  assert.strictEqual(await page.evaluate(() => localStorage.getItem('garage-gym-v1:unreadable')), '{"people": ["A"');
  assert.deepStrictEqual(page.errors, []);
});

test('importing the wrong file changes nothing', async () => {
  const page = await open(JSON.stringify({ people: ['A'], person: 'A', sessions: [{ id: '1', person: 'A', dayId: 'x', date: '2026-01-01', entries: [] }] }));
  for (const bad of ['{}', 'hello', '{"people":[],"sessions":[]}', '{"people":["B"],"sessions":[{"a":1}]}']) {
    await page.evaluate((b) => importData(new File([b], 'x.json')), bad);
    await page.waitForTimeout(80);
    assert.deepStrictEqual(await page.evaluate(() => [state.people, state.sessions.length]), [['A'], 1], bad);
  }
});

test('the version number matches the file tags, so phones pick up updates', async () => {
  const page = await open();
  assert.deepStrictEqual(await page.evaluate(() => [...document.scripts].map((s) => s.src.split('v=')[1]).filter((v) => v !== APP_VERSION)), []);
});

test('a backup is suggested after 30 days, never during a workout, and "Not now" puts it off', async () => {
  const page = await open();
  const ask = () => page.locator('[data-action="backup-later"]').count();
  assert.strictEqual(await ask(), 0, 'someone new is not asked');
  await page.evaluate(() => { state.sessions = [{ id: 'a', person: state.person, dayId: DAYS[0].id, date: new Date(Date.now() - 40 * 86400000).toISOString().slice(0, 10), entries: [] }]; save(); render(); });
  assert.strictEqual(await ask(), 1);
  await page.evaluate(() => { state.active = { person: state.person, dayId: DAYS[0].id, date: today(), entries: [] }; render(); });
  assert.strictEqual(await ask(), 0);
  await page.evaluate(() => { state.active = null; render(); });
  await page.click('[data-action="backup-later"]');
  assert.strictEqual(await ask(), 0);
  await page.evaluate(() => { localStorage.setItem(BACKUP_KEY, String(Date.now() - 31 * 86400000)); render(); });
  assert.strictEqual(await ask(), 1);
  await Promise.all([page.waitForEvent('download'), page.locator('[data-action="export"]').first().click()]);
  assert.strictEqual(await ask(), 0);
  assert.deepStrictEqual(page.errors, []);
});
