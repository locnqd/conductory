// The edit layer in the installed Chrome:  node tests/edit-layer/test.mjs [start of a name, or 1/3]
// No packages. LAYER names another folder to take edit-layer.js from
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launch, sleep } from './browser.mjs';
import { walk, WALK_BODY, WALK_CSS } from './walk.mjs';
import { groupRules } from './group.mjs';
import { rules } from './rules.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LAYER = process.env.LAYER || path.join(HERE, '../../skills/edit-design-by-hand/assets');
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'edit-layer-test-'));
process.on('exit', () => fs.rmSync(DIR, { recursive: true, force: true }));
fs.copyFileSync(path.join(LAYER, 'edit-layer.js'), path.join(DIR, 'edit-layer.js'));

const cases = [];
const test = (name, fn) => cases.push({ name, fn });
const ok = (value, what, got) => { if (!value) throw new Error(`${what}${got === undefined ? '' : ` :: ${JSON.stringify(got)}`}`); };
const same = (a, b, what, slack = 0.6) => ok(a?.length === b?.length && a.every((x, i) => Array.isArray(x) ? x.every((n, j) => Math.abs(n - b[i]?.[j]) <= slack) : Math.abs(x - b[i]) <= slack), what, [a, b]);

function page(name, body, { css = '', settings, head = '' } = {}) {
  const file = path.join(DIR, `${name}.html`);
  fs.writeFileSync(file, `<!doctype html><html><head><meta charset="utf-8"><script src="edit-layer.js"></script>${head}
<style>body{margin:0;font:14px/20px sans-serif}p{margin:0}${css}</style></head><body>${body}
${settings ? `<script type="application/json" id="edit-layer">${JSON.stringify(settings)}</script>` : ''}</body></html>`);
  return pathToFileURL(file).href;
}

// A stand-in for the save dialog; the file is kept by this program, so that two tabs can share it
async function disk(tab, file) {
  await tab.send('Runtime.addBinding', { name: 'toDisk' });
  await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: `if (window === top) {
    const waiting = []; window.fromDisk = (n, value) => waiting[n](value);
    const ask = (what, text) => new Promise(r => toDisk(JSON.stringify({ what, text, n: waiting.push(r) - 1 })));
    window.showSaveFilePicker = async () => ({ name: 'work.json',
      getFile: async () => { const text = await ask('read'); if (text === null) throw new DOMException('cannot read', 'NotReadableError'); return { text: async () => text }; },
      createWritable: async () => { let next = ''; return { write: async t => { next += t; }, close: async () => { await ask('write', next); }, abort: async () => {} }; } });
  }` });
  tab.on(async e => {
    if (e.method !== 'Runtime.bindingCalled' || e.params.name !== 'toDisk') return;
    const { what, text, n } = JSON.parse(e.params.payload);
    let value = null;
    if (what === 'write') { file.content = text; file.writes.push(text); }
    else { file.reads++; if (file.slow) await sleep(file.slow); value = file.broken ? null : file.content; }
    await tab.ev(`fromDisk(${n}, ${JSON.stringify(value)})`).catch(() => {});
  });
}
const newFile = () => ({ content: '', writes: [], reads: 0, broken: false, slow: 0 });
const status = tab => tab.ui(`q('[role=status]').textContent`);
const storedText = tab => tab.ev(`Object.keys(localStorage).map(k => localStorage.getItem(k)).join()`);
const partsOf = (result, view = 'desktop') => Object.fromEntries(result.views[view].parts.map(p => [p.name, p]));

/* ---------- the whole way there and back ---------- */

const SHOP = [`<section data-edit="intro"><h1 data-edit="title">Fresh bread</h1><p data-edit="lead">Every morning</p></section>
<div class="cards">${[1, 2, 3].map(i => `<div class="card" data-edit="card-${i}" data-edit-group="card"><p data-edit="name-${i}">Loaf ${i}</p><p data-edit="price-${i}">${i} euro</p></div>`).join('')}</div>
<div class="big"><p data-edit="scaled">Scaled</p></div><div class="turned"><p data-edit="rotated">Turned</p></div>`, {
  css: `section{position:absolute;left:40px;top:20px;width:300px}.cards{position:absolute;left:40px;top:140px}.card{width:200px;height:60px;margin-bottom:10px;background:#ddd}
.big{position:absolute;left:40px;top:400px;transform:scale(1.5);transform-origin:0 0}.turned{position:absolute;left:300px;top:420px;transform:rotate(90deg);transform-origin:0 0}
[data-edit=scaled],[data-edit=rotated]{width:100px;height:40px;background:#cde}`,
}];
const ALL = ['[data-edit=intro]', '[data-edit=title]', '[data-edit=lead]', ...[1, 2, 3].flatMap(i => [`[data-edit=card-${i}]`, `[data-edit=name-${i}]`, `[data-edit=price-${i}]`]),
  '[data-edit=scaled]', '[data-edit=rotated]', '[data-edit-copy="copy:1"]', '[data-edit-copy="copy:2"]'];
const seen = async tab => {
  const out = {};
  for (const view of ['desktop', 'phone']) {
    await tab.view(view);
    out[view] = { boxes: await tab.boxes(ALL), words: await tab.frame(`d.body.innerText.replace(/\\s+/g, ' ').trim()`),
      // the order of siblings, and every box inside a copy
      order: await tab.frame(`[...d.body.querySelectorAll('[data-edit],[data-edit-copy]')].map(e => e.dataset.edit || e.dataset.editCopy).join()`),
      inner: await tab.frame(`(w.scrollTo(0, 0), [...d.querySelectorAll('[data-edit-copy] *')].map(e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }))`) };
  }
  await tab.view('desktop');
  return out;
};

test('round trip: groups, copies, nested, scaled and rotated parts, two views, words, notes', async b => {
  const tab = await b.first(), url = page('shop', ...SHOP);
  await tab.open(url);
  await tab.choose('intro'); await tab.field('Sideways', 50);
  await tab.choose('card-1'); await tab.field('Sideways', 25); await tab.press('OK');
  await tab.choose('price-2'); await tab.field('Sideways', 15);
  await tab.press('Duplicate'); await tab.field('Up/down', 90);
  await tab.choose('scaled'); await tab.field('Width', 210); await tab.field('Height', 90); await tab.field('Sideways', 30);
  await tab.choose('rotated'); await tab.field('From the left', 330); await tab.field('Width', 60);
  await tab.choose('title'); await tab.field('Words', 'Warm bread'); await tab.field('Note: what should change here', 'bigger');
  await tab.choose('lead'); await tab.press('Duplicate');
  await tab.view('phone');
  await tab.choose('card-2'); await tab.field('Up/down', 12); await tab.press('OK');
  await tab.choose('scaled'); await tab.field('Sideways', -20);
  await tab.view('desktop');
  const before = await seen(tab), result = await tab.result();
  await tab.reload();
  const after = await seen(tab);
  await tab.ev('localStorage.clear()'); await tab.reload();
  await tab.load(result);
  const loaded = await seen(tab), again = await tab.result();
  for (const view of ['desktop', 'phone']) {
    for (const [now, what] of [[after, 'after a reload'], [loaded, 'loaded into a fresh page']]) {
      ok(now[view].words === before[view].words, `words ${what}, ${view}`, [before[view].words, now[view].words]);
      ok(now[view].order === before[view].order, `order ${what}, ${view}`, [before[view].order, now[view].order]);
      same(now[view].inner, before[view].inner, `boxes inside copies ${what}, ${view}`);
      ALL.forEach((s, i) => ok(!!now[view].boxes[i] === !!before[view].boxes[i] && (!before[view].boxes[i] || before[view].boxes[i].every((n, j) => Math.abs(n - now[view].boxes[i][j]) <= 0.6)),
        `${s} ${what}, ${view}`, [before[view].boxes[i], now[view].boxes[i]]));
    }
  }
  const strip = r => JSON.stringify({ ...r, page: null });
  ok(strip(again) === strip(result), 'the loaded result is given out as it came', [strip(result).slice(0, 300), strip(again).slice(0, 300)]);
});

/* ---------- saving and loading ---------- */

const TWO = [`<p data-edit="a">First words</p><p data-edit="b">Second words</p>`, { css: 'p{width:200px;margin:20px}' }];
const addSave = async (tab) => { await tab.press('Save as a file … (beta)'); await sleep(500); };

test('1 Escape takes new words back everywhere', async b => {
  const file = newFile(), tab = await b.first();
  await disk(tab, file);
  await tab.open(page('one', ...TWO));
  await tab.choose('a'); await tab.field('Sideways', 5); await addSave(tab);
  await tab.dblclick('[data-edit=a]'); await tab.type('CANCELLED'); await sleep(1100); await tab.key('Escape'); await sleep(1300);
  ok(!(await storedText(tab)).includes('CANCELLED'), 'the browser still keeps the words');
  ok(!file.content.includes('CANCELLED'), 'the file still holds the words', file.content.slice(0, 300));
});

test('2 two tabs that save to one file never both write over each other', async b => {
  const file = newFile(), url = page('two', ...TWO), first = await b.first();
  const tabs = [first, await b.another(first)];
  for (const tab of tabs) {
    await disk(tab, file);
    // No storage to warn either tab of the other
    await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: `Storage.prototype.getItem = Storage.prototype.setItem = () => { throw new Error('blocked'); };` });
    await tab.go('Page.navigate', { url }); await tab.ready();
  }
  for (const [i, tab] of tabs.entries()) { await tab.choose('a'); await tab.field(i ? 'Up/down' : 'Sideways', i ? 22 : 11); }
  file.slow = 700;
  await Promise.all(tabs.map(async tab => { await tab.press('Save as a file … (beta)'); }));
  await sleep(3500);
  const said = [await status(tabs[0]), await status(tabs[1])];
  ok(file.writes.length === 1, 'the file was written over', [file.writes.length, said]);
  ok(said.filter(s => s.startsWith('Saved')).length === 1 && said.some(s => s.startsWith('NOT saved')), 'one says it saved, the other that it did not', said);
});

test('3 a file that cannot be read is not written over', async b => {
  const file = newFile(), tab = await b.first();
  file.content = 'work of somebody else'; file.broken = true;
  await disk(tab, file);
  await tab.open(page('three', ...TWO));
  await tab.choose('a'); await tab.field('Sideways', 5); await addSave(tab);
  ok(file.content === 'work of somebody else', 'the file was replaced', file.content.slice(0, 200));
  ok((await status(tab)).startsWith('NOT saved'), 'the failure is said', await status(tab));
});

test('4 an incomplete result does not replace the work', async b => {
  const tab = await b.first();
  await tab.open(page('four', ...TWO));
  await tab.choose('a'); await tab.field('Note: what should change here', 'MY NOTE');
  const full = await tab.result();
  await tab.load({ ...full, views: {}, comments: [] });
  ok((await storedText(tab)).includes('MY NOTE'), 'the note is gone');
  await tab.load({ ...full, views: { desktop: { parts: [] }, phone: { parts: [] } } });
  ok((await storedText(tab)).includes('MY NOTE'), 'views without sizes are taken over');
});

test('5 work of another rev or view size is shown and chosen, never taken in silence', async b => {
  const tab = await b.first();
  await tab.open(page('five', TWO[0], { css: TWO[1].css, settings: { id: 'five', rev: 1 } }));
  await tab.choose('a'); await tab.field('Note: what should change here', 'OLD NOTE');
  const old = await tab.result();
  await tab.open(page('five', TWO[0], { css: TWO[1].css, settings: { id: 'five', rev: 2, views: { desktop: 1000, phone: 390 } } }));
  await tab.load(old);
  ok(!(await storedText(tab)).includes('OLD NOTE'), 'taken over without asking');
  const text = await tab.ui(`q('[role=alert]:not([hidden])')?.textContent || ''`);
  ok(/1280/.test(text) && /1000/.test(text) && /rev/i.test(text), 'what differs is shown', text);
  await tab.press('Take the other');
  ok((await storedText(tab)).includes('OLD NOTE'), 'loaded once chosen');
  // Kept work whose view sizes no longer fit is asked about too
  await tab.go('Page.navigate', { url: page('five', TWO[0], { css: TWO[1].css, settings: { id: 'five', rev: 2 } }) }); await tab.ready();
  ok(await tab.has('Take the other') && !(await tab.result()).views.desktop.parts.length, 'kept work is not taken in silence');
  ok((await storedText(tab)).includes('OLD NOTE'), 'and stays kept while nobody chose');
});

test('5b a file is not replaced while kept work waits to be chosen', async b => {
  const file = newFile(), tab = await b.first();
  await disk(tab, file);
  await tab.open(page('wait', TWO[0], { css: TWO[1].css, settings: { id: 'wait', views: { desktop: 1000, phone: 390 } } }));
  await tab.choose('a'); await tab.field('Note: what should change here', 'IN THE FILE'); await addSave(tab);
  await tab.go('Page.navigate', { url: page('wait', TWO[0], { css: TWO[1].css, settings: { id: 'wait' } }) }); await tab.ready();
  await addSave(tab);
  ok(file.content.includes('IN THE FILE'), 'the file was replaced', file.content.slice(0, 200));
});

/* ---------- places and sizes ---------- */

async function thrice(tab, selector, want) {
  same((await tab.boxes([selector]))[0], want, `${selector} when typed`);
  await tab.reload();
  same((await tab.boxes([selector]))[0], want, 'after a reload');
  const result = await tab.result();
  await tab.ev('localStorage.clear()'); await tab.reload(); await tab.load(result);
  same((await tab.boxes([selector]))[0], want, `${selector} loaded into a fresh page`);
}

test('6 a size under a scale stays what was typed', async b => {
  const tab = await b.first();
  await tab.open(page('six', `<div class="s"><p data-edit="a">A</p></div>`, { css: '.s{position:absolute;left:100px;top:100px;transform:scale(1.5);transform-origin:0 0}p{width:100px;height:60px;background:#ddd}' }));
  await tab.choose('a'); await tab.field('Width', 200);
  await thrice(tab, '[data-edit=a]', [100, 100, 200, 90]);
});

test('7 a part in a turned SVG group goes where it is put', async b => {
  const tab = await b.first();
  await tab.open(page('seven', `<svg width="600" height="400" viewBox="0 0 600 400"><g transform="translate(200 100) rotate(90)"><rect data-edit="r" x="0" y="0" width="60" height="30" fill="#888"/></g></svg>`));
  same((await tab.boxes(['[data-edit=r]']))[0], [170, 100, 30, 60], 'at first');
  await tab.choose('r'); await tab.field('From the left', 190);
  await thrice(tab, '[data-edit=r]', [190, 100, 30, 60]);
});

test('14 places and sizes under nesting, skew, zoom, a quarter turn and an SVG view box', async b => {
  const tab = await b.first();
  await tab.open(page('fourteen', `<div class="one"><div class="two"><p data-edit="deep">Deep</p></div></div><div class="z"><p data-edit="zoomed">Zoomed</p></div>
<div class="q"><p data-edit="quarter">Quarter</p></div><svg viewBox="0 0 300 200" width="600" height="400"><g transform="scale(0.5)"><rect data-edit="shape" x="100" y="100" width="100" height="80"/></g></svg>`,
    { css: `.one{position:absolute;left:200px;top:80px;transform:rotate(30deg) scale(1.4)}.two{transform:skew(20deg, 5deg) scale(0.8, 1.2)}.z{position:absolute;left:500px;top:60px;zoom:2}
.q{position:absolute;left:800px;top:300px;transform:rotate(90deg)}p{width:100px;height:40px;background:#ddd}svg{position:absolute;left:0;top:350px}` }));
  for (const [name, fields] of [['deep', { 'From the left': 300, 'From the top': 250 }], ['zoomed', { Width: 260, Height: 100 }], ['quarter', { Width: 70, Height: 150 }], ['shape', { Width: 150, Height: 90, Sideways: 33 }]]) {
    await tab.choose(name);
    for (const [label, value] of Object.entries(fields)) await tab.field(label, value);
  }
  const names = ['deep', 'zoomed', 'quarter', 'shape'].map(n => `[data-edit=${n}]`), now = await tab.boxes(names);
  same(now[0].slice(0, 2), [300, 250], 'deep');
  same(now[1].slice(2), [260, 100], 'zoomed');
  same(now[2].slice(2), [70, 150], 'quarter');
  same(now[3].slice(2), [150, 90], 'shape');
  for (const [i, selector] of names.entries()) await thrice(tab, selector, now[i]);
});

/* ---------- repeated parts ---------- */

const CARDS = [`${[1, 2, 3].map(i => `<div data-edit="card-${i}" data-edit-group="card"><span data-edit="t${i}">Card ${i}</span></div>`).join('')}`,
  { css: 'div{position:relative;left:20px;width:150px;height:40px;margin:10px;background:#ddd}' }];
const cardBoxes = tab => tab.boxes([1, 2, 3].map(i => `[data-edit=card-${i}]`));
const all = async tab => { await tab.ui(`([...R.querySelectorAll('input[name=scope]')].find(r => r.value === 'all').click(), 1)`); await tab.press('OK'); };

test('8 two changes for all repeats look the same after a reload', async b => {
  const tab = await b.first();
  await tab.open(page('eight', ...CARDS));
  await tab.choose('card-2'); await tab.field('Sideways', 20); await all(tab);
  await tab.choose('card-1'); await tab.field('Sideways', 40); await all(tab);
  const before = await cardBoxes(tab), result = await tab.result();
  await tab.reload();
  same(await cardBoxes(tab), before, 'after a reload');
  await tab.ev('localStorage.clear()'); await tab.reload(); await tab.load(result);
  same(await cardBoxes(tab), before, 'loaded into a fresh page');
});

test('8b repeats that cannot follow are counted and named', async b => {
  const tab = await b.first();
  const deep = CARDS[0].replace(/<div data-edit="card-3".*?<\/div>/, '<section>$&</section>');
  await tab.open(page('stay', deep, { css: CARDS[1].css + '[data-edit=card-2]{transform:rotate(45deg)}section{transform:perspective(200px) rotateY(40deg)}' }));
  const panel = () => tab.ui(`[...R.querySelectorAll('p')].find(p => p.offsetParent && p.textContent.includes('did not follow'))?.textContent || ''`);
  const named = async () => partsOf(await tab.result())['card-1'].group.notFollowed?.map(p => p.name);
  await tab.choose('card-1'); await tab.field('Sideways', 20); await all(tab);
  ok((await panel()).includes(': 1 (card-3)'), 'one did not move', await panel());
  await tab.field('Width', 170);
  ok((await panel()).includes(': 2 (card-2, card-3)'), 'two did not take the size', await panel());
  ok(String(await named()) === 'card-2,card-3', 'the result names them', await named());
  await tab.reload(); await tab.choose('card-1');
  ok((await panel()).includes(': 2') && String(await named()) === 'card-2,card-3', 'also after a reload', await panel());
});

test('9 resetting a part in one view leaves the other view alone', async b => {
  const tab = await b.first();
  await tab.open(page('nine', ...CARDS));
  await tab.choose('card-1'); await tab.field('Sideways', 30); await all(tab);
  const before = await cardBoxes(tab);
  await tab.view('phone'); await tab.choose('card-1'); await tab.field('Up/down', 9);
  if (await tab.has('OK')) await tab.press('OK');
  await tab.press('Reset this part');
  await tab.view('desktop');
  same(await cardBoxes(tab), before, 'desktop changed');
  await tab.reload();
  same(await cardBoxes(tab), before, 'desktop changed after a reload');
});

test('10 new words for a parent never remove a part inside that has changes', async b => {
  const tab = await b.first();
  await tab.open(page('ten', `<p data-edit="p">Price: <span data-edit-group="price">4</span> euro</p><p><span data-edit-group="price">5</span></p>`, { css: 'p{width:300px;margin:30px;font-size:30px}' }));
  await tab.choose('price 1'); await tab.field('Words', '6'); if (await tab.has('OK')) await tab.press('OK');
  await tab.field('Note: what should change here', 'keep me');
  await tab.view('phone');
  await tab.choose('p');
  ok(!await tab.ui(`[...R.querySelectorAll('label')].some(l => l.firstChild.textContent === 'Words' && l.offsetParent)`), 'the parent offers its words');
  await tab.dblclick('[data-edit=p]'); await tab.type('gone'); await tab.key('Enter');
  await tab.view('desktop');
  ok(await tab.frame(`!!d.querySelector('[data-edit-group=price]') && d.querySelector('[data-edit=p]').textContent.includes('6')`), 'the child is gone');
});

/* ---------- the comparison picture ---------- */

test('11 the comparison picture is asked for in the page\'s own folder only', async b => {
  const tab = await b.first();
  for (const underlay of ['reference.png', '../reference.png', '%2e%2e/reference.png', 'https://example.invalid/x.png']) {
    await tab.open(page('eleven', TWO[0], { settings: { id: 'eleven', underlay }, head: '<base href="https://example.invalid/">' }));
    await sleep(300);
    const asked = tab.events.filter(e => e.method === 'Network.requestWillBeSent').map(e => e.params.request.url);
    ok(!asked.some(u => u.includes('example.invalid')), `asked outside for ${underlay}`, asked.filter(u => u.includes('example')));
    const src = await tab.ui(`q('.under')?.src || ''`);
    ok(underlay === 'reference.png' ? src === new URL('reference.png', pathToFileURL(path.join(DIR, 'eleven.html'))).href : !src, `picture for ${underlay}`, src);
  }
});

/* ---------- what the agent reads ---------- */

test('12 every entry says where its part lands', async b => {
  const tab = await b.first();
  await tab.open(page('twelve', ...SHOP));
  await tab.choose('intro'); await tab.field('Sideways', 50);
  await tab.choose('card-1'); await tab.field('Sideways', 25); await tab.press('OK');
  await tab.choose('price-2'); await tab.field('Sideways', 15); await tab.press('Duplicate'); await tab.field('Sideways', 135);
  const parts = partsOf(await tab.result());
  ok(parts['card-2'] && parts['card-3'], 'each covered repeat has an entry', Object.keys(parts));
  const names = [['card-2', '[data-edit=card-2]'], ['price-2', '[data-edit=price-2]'], ['copy of price-2', '[data-edit-copy="copy:1"]']];
  const boxes = await tab.boxes(names.map(n => n[1]));
  for (const [i, [name]] of names.entries()) {
    same(Object.values(parts[name].to), boxes[i], `where ${name} lands`);
    ok(!('distance' in parts[name]) && !('ownDistance' in parts[name]), 'one field decides', parts[name]);
  }
});

/* ---------- refusals and smaller things ---------- */

test('13 what cannot be done exactly is refused and said', async b => {
  const tab = await b.first();
  await tab.open(page('refuse', `<div class="t"><p data-edit="turned">Turned</p></div><div class="d"><p data-edit="deep">Deep</p></div>`,
    { css: '.t{position:absolute;left:100px;top:100px;transform:rotate(45deg)}.d{position:absolute;left:400px;top:200px;perspective:300px}p{width:100px;height:60px;background:#ddd}.d p{transform:rotateY(40deg)}.d{transform-style:preserve-3d;transform:perspective(300px) rotateY(30deg)}' }));
  const off = label => tab.ui(`[...R.querySelectorAll('label')].find(l => l.firstChild.textContent === '${label}' && l.offsetParent).querySelector('input').disabled`);
  const said = () => tab.ui(`[...R.querySelectorAll('p')].filter(p => p.offsetParent).map(p => p.textContent).join(' ')`);
  await tab.choose('turned');
  ok(await off('Width') && !await off('From the left'), 'a turned part: the size is off, the place is not');
  ok((await said()).includes('cannot be set exactly'), 'and it says why');
  const [x, y] = (await tab.boxes(['[data-edit=turned]']))[0];
  await tab.field('Sideways', 40);
  same((await tab.boxes(['[data-edit=turned]']))[0].slice(0, 2), [x + 40, y], 'and it moves exactly');
  await tab.choose('deep');
  ok(await off('From the left') && await off('Width'), 'under a 3D transform both are off');
  ok((await said()).includes('cannot be moved or sized exactly here'), 'and it says why');
});

test('R1 work set aside downloads as JSON', async b => {
  const tab = await b.first();
  await tab.open(page('aside', ...TWO));
  await tab.ev(`(() => { const k = 'edit-layer:' + location.pathname + ':aside:'; localStorage.setItem(k + ':unread', JSON.stringify(['{"result":{"a":1}}', '{"result":{"b":2}}', 'broken'])); })()`);
  await tab.reload();
  await tab.ev(`(() => { const make = URL.createObjectURL; URL.createObjectURL = blob => { blob.text().then(t => window.downloaded = t); return make(blob); }; HTMLAnchorElement.prototype.click = () => {}; })()`);
  await tab.press('Download the work set aside'); await sleep(200);
  const list = JSON.parse(await tab.ev('window.downloaded'));
  ok(list.length === 3 && list[1].b === 2 && list[2] === 'broken', 'a list of all', list);
});

test('R2 no copy set aside is said, and the work stays', async b => {
  const tab = await b.first();
  await tab.open(page('full', ...TWO));
  await tab.ev(`localStorage.setItem('edit-layer:' + location.pathname + ':full:', '{"rev":"1","result":{"nonsense":true}}')`);
  await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: `const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k.endsWith(':unread')) throw new Error('full'); set.call(this, k, v); };` });
  await tab.reload();
  ok((await tab.ui(`R.textContent`)).includes('no copy could be set aside'), 'the failure is said');
  await tab.choose('a'); await tab.field('Sideways', 4);
  ok((await storedText(tab)).includes('nonsense'), 'the kept work is untouched');
});

test('R3 work with a tablet opens from another tab', async b => {
  const url = page('tab3', ...TWO), first = await b.first();
  await first.open(url);
  const second = await b.another(first);
  await second.open(url, false);
  await second.press('Add tablet'); await sleep(500);
  await second.choose('a'); await second.field('Note: what should change here', 'FROM TABLET');
  await sleep(300);
  await first.press('Take the other'); await sleep(800);
  ok((await first.result()).views.tablet?.parts[0]?.note === 'FROM TABLET', 'not opened', await status(first));
});

test('R4 the list still chooses a copy after a change', async b => {
  const tab = await b.first();
  await tab.open(page('list', ...TWO));
  await tab.choose('a'); await tab.press('Duplicate');
  await tab.choose('b'); await tab.field('Sideways', 3);
  await tab.choose('copy of a');
  ok(await tab.ui(`[...R.querySelectorAll('h2, .name')].some(e => e.offsetParent && e.textContent === 'copy of a')`), 'the copy is not chosen');
});

/* ---------- the second code review ---------- */

const alertText = tab => tab.ui(`[...R.querySelectorAll('[role=alert]')].filter(x => !x.hidden).map(x => x.textContent).join(' ')`);
const at = (name, rev, extra = {}) => page(name, TWO[0], { css: TWO[1].css, settings: { id: name, rev, ...extra } });
const note = async (tab, part, text) => { await tab.choose(part); await tab.field('Note: what should change here', text); };
// Kept work that no longer fits: the same page, asked for in another width
async function misfit(tab, name) {
  await tab.open(page(name, TWO[0], { css: TWO[1].css, settings: { id: name } }));
  await note(tab, 'a', 'FIRST NOTE'); await note(tab, 'b', 'SECOND NOTE');
  await tab.go('Page.navigate', { url: page(name, TWO[0], { css: TWO[1].css, settings: { id: name, views: { desktop: 1000, phone: 390 } } }) }); await tab.ready();
}

test('R2-1 no room for a copy: nothing is taken and nothing changes', async b => {
  const tab = await b.first();
  await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: `const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k.endsWith(':unread')) throw new Error('full'); set.call(this, k, v); };` });
  await misfit(tab, 'noroom');
  await tab.press('Take the other'); await sleep(300);
  const kept = await storedText(tab);
  ok(kept.includes('FIRST NOTE') && kept.includes('SECOND NOTE'), 'kept work changed', kept.slice(0, 300));
  ok((await tab.ui('R.textContent')).includes('No copy could be kept'), 'it is said');
  ok(await tab.has('Take the other'), 'the question stays');
});

test('R2-2 nothing can be edited while a question is open', async b => {
  const tab = await b.first();
  await misfit(tab, 'held');
  ok(await tab.ui(`q('main').inert && q('header').inert`), 'the page can be edited');
  await tab.press('Keep mine');
  ok(await tab.ui(`!q('main').inert && !q('header').inert`), 'and after the choice it can');
  ok((await storedText(tab)).includes('FIRST NOTE'), 'the old work was set aside');
});

test('R2-3 a result of which a part is gone is not taken before the choice, and the work stays', async b => {
  const tab = await b.first();
  await tab.open(at('partial', 1));
  await note(tab, 'a', 'NOTE A'); await note(tab, 'b', 'NOTE B');
  const full = await tab.result();
  await tab.open(page('partial', '<p data-edit="a">First words</p><p data-edit="c">Other</p>', { css: TWO[1].css, settings: { id: 'partial', rev: 1 } }), false);
  await tab.press('Keep mine');
  await note(tab, 'c', 'PRESENT WORK');
  await tab.load(full);
  let kept = await storedText(tab);
  ok(kept.includes('PRESENT WORK') && !(await tab.result()).work.state.shared['[data-edit="a"]'], 'taken without a choice');
  ok((await alertText(tab)).includes('no longer there'), 'what is gone is listed', await alertText(tab));
  await tab.press('Take the other'); await sleep(300);
  kept = await storedText(tab);
  ok((await tab.result()).work.state.shared['[data-edit="a"]']?.note === 'NOTE A' && kept.includes('PRESENT WORK'), 'taken, the present work aside', kept.slice(0, 300));
});

test('R2-4 a result that lacks a view with work is asked about', async b => {
  const tab = await b.first();
  await tab.open(at('lacks', 1, { views: { tablet: 768 } }));
  await tab.view('tablet'); await note(tab, 'a', 'MY NOTE');
  const full = await tab.result(), empty = Object.fromEntries(['edits', 'reach', 'stacks', 'marks'].map(k => [k, {}]));
  await tab.load({ ...full, views: {}, work: { views: {}, quotes: {}, state: { ...empty, shared: {}, wordFrom: {}, comments: [], copies: [] } } });
  ok((await storedText(tab)).includes('MY NOTE'), 'the note is gone');
  ok((await alertText(tab)).includes('nothing for it'), 'asked', await alertText(tab));
});

test('R2-5 a refused result adds no view and changes no file', async b => {
  const file = newFile(), tab = await b.first();
  await disk(tab, file);
  await tab.open(at('tab5', 1));
  await tab.press('Add tablet'); await sleep(500);
  await note(tab, 'a', 'TABLET');
  const full = await tab.result();
  await tab.open(at('refused', 1));
  await note(tab, 'a', 'MINE'); await addSave(tab);
  const before = file.content;
  await tab.load(full); await sleep(1500);
  ok(!await tab.ui(`!!q('[data-view=tablet]')`), 'a view was added');
  ok(file.content === before, 'the file changed');
});

test('R2-6 revisions are compared whole', async b => {
  const tab = await b.first(), long = 'x'.repeat(40);
  await tab.open(at('revs', `${long}-1`));
  await note(tab, 'a', 'OF THE FIRST');
  const old = await tab.result();
  await tab.open(at('revs', `${long}-2`));
  await tab.load(old);
  ok((await alertText(tab)).includes('rev') && !(await storedText(tab)).includes('OF THE FIRST'), 'taken in silence', await alertText(tab));
});

test('R2-7 a narrower reach on the phone leaves the desktop as it was', async b => {
  const tab = await b.first();
  await tab.open(page('scopes', ...CARDS));
  await tab.choose('card-1'); await tab.field('Sideways', 30); await all(tab);
  const desktop = await cardBoxes(tab);
  await tab.view('phone');
  await tab.choose('card-1'); await tab.field('Up/down', 9); await all(tab);
  await tab.press('Change'); await tab.ui(`([...R.querySelectorAll('input[name=scope]')].find(r => r.value === 'one').click(), 1)`); await tab.press('OK');
  await tab.view('desktop');
  same(await cardBoxes(tab), desktop, 'desktop changed');
});

test('R2-8 words that cannot be written are listed, not passed on', async b => {
  const tab = await b.first(), body = inner => `<p data-edit="p">Old ${inner} words</p>`;
  await tab.open(page('words8', body('and'), { settings: { id: 'words8' } }));
  await tab.choose('p'); await tab.field('Words', 'New words');
  const full = await tab.result();
  await tab.open(page('words8', body('<span data-edit="s">and</span>'), { settings: { id: 'words8' } }));
  await tab.load(full);
  ok((await alertText(tab)).includes('words cannot be changed'), 'listed', await alertText(tab));
  await tab.press('Take the other'); await sleep(300);
  ok(!(await tab.result()).views.desktop.parts.some(p => p.text), 'words that are not on the screen are passed on');
});

test('R2-9 the order in a drawing is the same after a reload and a load', async b => {
  const tab = await b.first();
  await tab.open(page('order9', `<svg width="300" height="200">${[['a', 10], ['b', 40], ['c', 70]].map(([n, x]) => `<rect data-edit="${n}" x="${x}" y="${x}" width="90" height="70" fill="#999"/>`).join('')}</svg>`));
  const order = () => tab.frame(`[...d.querySelectorAll('rect')].map(e => e.dataset.edit).join('')`);
  await tab.choose('b'); await tab.press('In front');
  await tab.choose('a'); await tab.press('In front');
  const now = await order(), full = await tab.result();
  ok(now !== 'abc', 'nothing moved', now);
  await tab.reload();
  ok(await order() === now, 'after a reload', [now, await order()]);
  await tab.ev('localStorage.clear()'); await tab.reload(); await tab.load(full);
  ok(await order() === now, 'loaded', [now, await order()]);
});

// The second paragraph is moved, or set back, after the first one grew; then the box around both is duplicated
for (const [name, moves] of [['R2-10 a move inside a copy does not count the reflow twice', [['Sideways', 22]]], ['R2-11 a part set back to its place stays there inside a copy', [['Up/down', -40], ['Up/down', 0]]]]) {
  test(name, async b => {
    const tab = await b.first();
    await tab.open(page('copy10', `<div data-edit="box"><p data-edit="one">one</p><p data-edit="two">two</p></div>`, { css: '[data-edit=box]{width:200px;height:120px}' }));
    await tab.choose('one'); await tab.field('Words', 'one\n\n\n');
    await tab.choose('two'); for (const [label, value] of moves) await tab.field(label, value);
    await tab.choose('box'); await tab.press('Duplicate');
    const within = (box = '[data-edit-copy]') => tab.frame(`(() => { const c = d.querySelector('${box}'), a = c.getBoundingClientRect(), r = c.children[1].getBoundingClientRect(); return [r.x - a.x, r.y - a.y]; })()`);
    const now = await within(), full = await tab.result();
    same(now, await within('[data-edit=box]'), 'the copy shows what the original shows');
    const entry = partsOf(full)['copy of box'].inside?.find(p => p.name === 'two');
    if (entry) same([entry.at.x, entry.at.y], now, 'the entry says where it is');
    await tab.ev('localStorage.clear()'); await tab.reload(); await tab.load(full);
    same(await within(), now, 'loaded into a fresh page');
  });
}

test('R2-12 a file that is not what was written is said', async b => {
  const file = newFile(), tab = await b.first();
  await disk(tab, file);
  await tab.open(at('outside', 1));
  await note(tab, 'a', 'MINE');
  // Another program writes in the instant of saving: after the write, before the read that follows
  let text = '';
  Object.defineProperty(file, 'content', { get: () => text, set: () => { text = 'written by another program'; } });
  await addSave(tab); await sleep(500);
  ok((await alertText(tab)).includes('other work') && !(await status(tab)).startsWith('Saved'), 'it claims to have saved', [await status(tab), await alertText(tab)]);
});

test('R2-r1 a file changed by hand is not loaded in silence', async b => {
  const tab = await b.first();
  await tab.open(at('hand', 1));
  await note(tab, 'a', 'MINE');
  const full = await tab.result();
  full.views.desktop.parts[0].note = 'BY HAND';
  await tab.ev('localStorage.clear()'); await tab.reload(); await tab.load(full);
  ok((await alertText(tab)).includes('changed by hand'), 'taken in silence');
});

test('R2-r2 repeats that did not take the words are named', async b => {
  const tab = await b.first();
  await tab.open(page('words-r2', `<p data-edit-group="x">Same words</p><p data-edit-group="x">Same <span data-edit="s">words</span></p>`, { css: 'p{margin:20px;width:200px}' }));
  await tab.choose('x 1'); await tab.field('Words', 'Changed'); await all(tab);
  const p = partsOf(await tab.result())['x 1'];
  ok(p.group.words.notFollowed?.length === 1, 'not named', p.group);
});

test('versions 1 and 2 are refused and said', async b => {
  const tab = await b.first();
  await tab.open(at('versions', 1));
  for (const version of [1, 2, 3]) {
    await tab.load({ format: 'edit-layer', version, id: 'versions', views: {} });
    ok((await tab.ui('R.textContent')).includes('older version'), `version ${version}`);
  }
});

test('parts in centred and wrapping layouts can be sized', async b => {
  const tab = await b.first();
  await tab.open(page('centred', `<nav><a data-edit="link">Shop</a><a data-edit="link2">About us and more</a></nav><section data-edit="hero"><h1 data-edit="head">A long headline that wraps over two lines at least</h1></section>
<div class="row">${[1, 2, 3].map(i => `<button data-edit="b${i}">Button ${i}</button>`).join('')}</div><table><tr><td data-edit="cell">One</td><td>Two</td></tr></table>`,
    { css: 'nav{display:flex;justify-content:flex-end;align-items:center;flex-wrap:wrap;gap:10px}section{max-width:400px;margin:0 auto}.row{display:flex;justify-content:center;flex-wrap:wrap;gap:8px;max-width:420px;margin:0 auto}button{width:150px}table{margin:0 auto}td{border:1px solid}' }));
  for (const name of ['link', 'link2', 'hero', 'head', 'b1', 'b2', 'b3']) {
    // A click on the list moves the focus there; click() alone would leave it in the last field
    await tab.ui('(R.activeElement?.blur(), 1)');
    await tab.choose(name);
    const was = (await tab.boxes([`[data-edit=${name}]`]))[0];
    ok(!await tab.ui(`[...R.querySelectorAll('label')].find(l => l.firstChild.textContent === 'Width' && l.offsetParent).querySelector('input').disabled`), `${name} cannot be sized`, await tab.ui(`[...R.querySelectorAll('p')].filter(p => p.offsetParent).map(p => p.textContent).join(' ')`));
    await tab.field('Width', Math.round(was[2]) + 40);
    const now = (await tab.boxes([`[data-edit=${name}]`]))[0];
    same(now.slice(0, 3), [was[0], was[1], Math.round(was[2]) + 40], `${name} sized in place`, 1);
  }
});

/* ---------- the third code review ---------- */

const words = tab => tab.frame(`[...d.querySelectorAll('p,button')].map(e => e.textContent)`);
// Types as a person does: the field emptied by one key, then letter by letter
const retype = async (tab, label, text) => {
  await tab.ui(`(() => { const l = [...R.querySelectorAll('label')].find(x => x.firstChild.textContent === '${label}' && x.offsetParent), i = l.querySelector('input, textarea'); i.focus(); i.select(); return 1; })()`);
  await tab.key('Backspace');
  for (const letter of text) await tab.type(letter);
  await tab.key('Tab'); await sleep(60);
};

test('R3-3 shared words typed again, letter by letter, reach every label', async b => {
  const tab = await b.first();
  await tab.open(page('retype', `<p data-edit-group="x">Buy</p><p data-edit-group="x">Buy</p>`, { css: 'p{margin:20px;width:200px}' }));
  await tab.choose('x 1'); await tab.field('Words', 'Pay'); await all(tab);
  await retype(tab, 'Words', 'Add');
  ok(String(await words(tab)) === 'Add,Add', 'a label lost its words', await words(tab));
  const p = partsOf(await tab.result());
  ok(p['x 2'].text === 'Add' && !p['x 1'].group.words.notFollowed, 'and the result says so', p);
  await retype(tab, 'Words', '');
  ok(await tab.ui(`[...R.querySelectorAll('label')].some(x => x.firstChild.textContent === 'Words' && x.offsetParent)`), 'emptied words can still be typed again');
  await retype(tab, 'Words', 'Go');
  ok(String(await words(tab)) === 'Go,Go', 'typed again after empty', await words(tab));
});

test('R3-5 a stylesheet that moved the page is asked about, also for kept work', async b => {
  const css = n => fs.writeFileSync(path.join(DIR, 'moved.css'), `p{width:100px;position:relative;left:${n}px}`);
  const tab = await b.first();
  await tab.send('Network.setCacheDisabled', { cacheDisabled: true });
  css(15);
  const url = page('moved', `<p data-edit="a">A</p>`, { head: '<link rel="stylesheet" href="moved.css">' });
  await tab.open(url);
  await tab.choose('a'); await tab.field('From the left', 80);
  const result = await tab.result();
  css(210);
  await tab.reload();
  ok(await tab.has('Take the other') && (await alertText(tab)).includes('this page shows'), 'kept work taken in silence', await alertText(tab));
  await tab.ev('localStorage.clear()'); await tab.reload(); await tab.load(result);
  ok((await alertText(tab)).includes('this page shows'), 'the file taken in silence', await alertText(tab));
  ok((await tab.boxes(['[data-edit=a]']))[0][0] === 210, 'nothing applied before the choice');
});

test('R3-4 words that a copy cannot show are listed and not passed on', async b => {
  const tab = await b.first(), css = 'p{margin:20px;width:300px}';
  await tab.open(page('copywords', `<p data-edit="a">Alpha words</p><div data-edit="box"><p data-edit="in">Inner words</p></div>`, { css }));
  await tab.choose('a'); await tab.press('Duplicate'); await tab.field('Words', 'NEW FOR COPY');
  await tab.choose('in'); await tab.field('Words', 'NEW INSIDE'); await tab.choose('box'); await tab.press('Duplicate');
  const result = await tab.result();
  await tab.open(page('copywords', `<p data-edit="a">Alpha <span data-edit="s">words</span></p><div data-edit="box"><p data-edit="in">Inner <span data-edit="s2">words</span></p></div>`, { css }), false);
  await tab.ev('localStorage.clear()'); await tab.reload(); await tab.load(result);
  const text = await alertText(tab);
  ok((text.match(/words cannot be changed here/g) || []).length >= 3, 'not listed', text);
  await tab.press('Take the other'); await sleep(300);
  const again = await tab.result();
  ok(!JSON.stringify(again.views).includes('NEW FOR COPY') && !JSON.stringify(again.views).includes('NEW INSIDE'), 'the result still says words that are not shown', again.views.desktop.parts);
});

test('R3-6 a size that a repeat cannot take is named, and the true size said', async b => {
  const tab = await b.first();
  await tab.open(page('padded', `<p data-edit-group="x">A</p><p data-edit-group="x" style="padding:0 50px">B</p><button data-edit="b" style="padding:0 30px">Go</button>`, { css: 'p{margin:20px;width:200px;background:#ddd}' }));
  await tab.choose('x 1'); await tab.field('Width', 80); await all(tab);
  let p = partsOf(await tab.result());
  ok(p['x 1'].to.w === 80 && p['x 2'].to.w === 100, 'sizes', [p['x 1'].to, p['x 2'].to]);
  ok(p['x 1'].group.notFollowed?.[0]?.name === 'x 2', 'the one that did not follow is not named', p['x 1'].group);
  await tab.choose('b'); await tab.field('Width', 40);
  p = partsOf(await tab.result());
  ok(p.b.to.w === 64, 'the button: its padding and border', p.b);
  ok((await tab.ui('R.textContent')).includes('it is 64 ×'), 'not said at the part');
  await tab.field('Width', 120);
  ok((await tab.boxes(['[data-edit=b]']))[0][2] === 120, 'and a size it can take is taken');
});

test('R3-1 a choice holds only for the work it was made about', async b => {
  const name = 'bound', first = await b.first(), css = TWO[1].css;
  await first.open(at(name, 1));
  await note(first, 'a', 'OF A');
  const second = await b.another(first);
  await second.open(page(name, TWO[0], { css, settings: { id: name, rev: 1, views: { desktop: 1000, phone: 390 } } }), false);
  await second.press('Keep mine'); await note(second, 'a', 'OF B'); await sleep(400);
  await first.press('Take the other'); await sleep(600);
  ok(await first.has('Take the other'), 'the second question');
  await note(second, 'a', 'NEWER OF B'); await sleep(300);
  await second.go('Page.navigate', { url: 'about:blank' });
  await first.press('Take the other'); await sleep(600);
  ok((await storedText(first)).includes('NEWER OF B'), 'the newer work is gone');
  ok(await first.has('Take the other'), 'and it asks again', await alertText(first));
});

test('R3-2 other work met while a question is open is not forgotten', async b => {
  const first = await b.first();
  await first.open(at('met', 1));
  await note(first, 'a', 'REVISION ONE');
  const old = await first.result();
  await first.open(at('met', 2));
  await note(first, 'a', 'TWO');
  const second = await b.another(first);
  await second.open(at('met', 2), false);
  await first.load(old);
  await note(second, 'a', 'FROM B'); await sleep(400);
  await first.press('Take the other'); await sleep(400);
  ok(!(await status(first)).startsWith('Kept'), 'said kept', await status(first));
  ok(await first.has('Keep mine'), 'the other work is asked about', await alertText(first));
  ok((await storedText(first)).includes('FROM B'), 'and stays');
});

test('R3-r1 lining up moves the chosen parts only, to one line', async b => {
  const tab = await b.first();
  await tab.open(page('line', CARDS[0], { css: CARDS[1].css + '[data-edit=card-1]{left:200px}[data-edit=card-2]{left:140px}[data-edit=card-3]{left:80px}' }));
  await tab.choose('card-1'); await tab.field('Up/down', 3); await all(tab);
  await tab.choose('card-1');
  await tab.ui(`([...R.querySelectorAll('aside.left li button')].find(b => b.textContent === 'card-2').dispatchEvent(new MouseEvent('click', { shiftKey: true, bubbles: true })), 1)`);
  await sleep(100);
  const was = await cardBoxes(tab);
  await tab.press('Left');
  const now = await cardBoxes(tab);
  same([now[0].slice(0, 2), now[1].slice(0, 2), now[2]], [[was[1][0], was[0][1]], [was[1][0], was[1][1]], was[2]], 'lined up', 0.6);
});

test('R3-r2 no more comment blocks are made than are loaded', async b => {
  const tab = await b.first();
  await tab.open(page('many', ...TWO));
  await tab.ui(`(() => { for (let i = 0; i < 201; i++) button('Add in the middle').click(); return 1; })()`);
  await sleep(600);
  const result = await tab.result();
  ok(result.comments.length === 200, 'count', result.comments.length);
  await tab.reload();
  ok((await tab.result()).comments.length === 200, 'and they open again');
});

test('R3-r3 a table cell can be sized', async b => {
  const tab = await b.first();
  await tab.open(page('cell', `<table><tr><td data-edit="cell">One</td><td>Two</td></tr></table>`, { css: 'table{width:400px}td{border:1px solid}' }));
  await tab.choose('cell'); await tab.field('Width', 260);
  same([(await tab.boxes(['[data-edit=cell]']))[0][2]], [260], 'width', 1);
});

test('R3-3b a letter size that is wiped out again leaves the old one', async b => {
  const tab = await b.first();
  await tab.open(page('wipe', `<p data-edit="p" style="font-size:16px">Text</p>`));
  await tab.choose('p');
  await tab.ui(`(() => { const i = q('input[aria-label="Letter size"]'); i.focus(); i.select(); return 1; })()`);
  await tab.type('1'); await tab.key('Backspace'); await tab.key('Tab');
  same((await tab.result()).views.desktop.parts, [], 'changes');
});

/* ---------- the fourth code review ---------- */

const quiet = async (tab, what) => ok(!await tab.has('Take the other'), what, await alertText(tab));
const sheet = (file, css) => fs.writeFileSync(path.join(DIR, file), css);
const linked = file => `<link rel="stylesheet" href="${file}">`;
const own = (result, part) => result.work.state.edits.desktop[`[data-edit="${part}"]`];
const keep = tab => tab.ui(`([...R.querySelectorAll('label')].find(l => l.textContent === 'Keep exactly like this').querySelector('input').click(), 1)`);
const shiftChoose = async (tab, name) => { await tab.ui(`([...R.querySelectorAll('aside.left li button')].find(b => b.textContent === '${name}').dispatchEvent(new MouseEvent('click', { shiftKey: true, bubbles: true })), 1)`); await sleep(100); };

test('R4-1 a font that only the new words need is waited for', async b => {
  const font = '/System/Library/Fonts/Supplemental/Courier New.ttf';
  if (!fs.existsSync(font)) return console.log('     no font to test with, not checked');
  fs.copyFileSync(font, path.join(DIR, 'late.ttf'));
  const tab = await b.first();
  await tab.send('Network.setCacheDisabled', { cacheDisabled: true });
  await tab.open(page('latefont', `<p data-edit="a">Order</p>`, { css: `@font-face{font-family:L;src:url(late.ttf);unicode-range:U+1EA0-1EF9}p{display:inline-block;font:20px/30px L,sans-serif}` }));
  await tab.choose('a'); await tab.field('Words', 'Đặt hàng ạ ả ấ ầ ậ ắ'); await sleep(500);
  const to = partsOf(await tab.result()).a.to, real = (await tab.boxes(['[data-edit=a]']))[0];
  same([to.w], [real[2]], 'the width in the result', 0.5);
  for (let i = 0; i < 2; i++) { await tab.reload(); await sleep(300); await quiet(tab, 'asked about an unchanged page'); }
});

test('R4-2 a stylesheet that changed what lies around a comment block is asked about', async b => {
  const css = (x, y) => sheet('around.css', `p{position:absolute;width:100px;top:100px}[data-edit=basket]{left:${x}px}[data-edit=address]{left:${y}px}`);
  const tab = await b.first();
  await tab.send('Network.setCacheDisabled', { cacheDisabled: true });
  css(600, 100);
  await tab.open(page('around', `<p data-edit="basket">Basket</p><p data-edit="address">Address</p>`, { head: linked('around.css') }));
  await tab.press('Add in the middle');
  const result = await tab.result();
  css(100, 600);
  await tab.reload();
  ok(await tab.has('Take the other') && (await alertText(tab)).includes('basket'), 'kept work taken in silence', await alertText(tab));
  await tab.ev('localStorage.clear()'); await tab.reload(); await tab.load(result);
  ok((await alertText(tab)).includes('basket'), 'the file taken in silence', await alertText(tab));
});

test('R4-3 a part to keep that now looks different is asked about', async b => {
  const css = c => sheet('look.css', `button{width:100px;height:40px;background:${c}}`);
  const tab = await b.first();
  await tab.send('Network.setCacheDisabled', { cacheDisabled: true });
  css('#c00');
  await tab.open(page('look', `<button data-edit="buy">Buy</button>`, { head: linked('look.css') }));
  await tab.choose('buy'); await keep(tab);
  await tab.reload(); await quiet(tab, 'unchanged');
  css('#00c'); await tab.reload();
  ok(await tab.has('Take the other') && /buy.*looks/.test(await alertText(tab)), 'taken in silence', await alertText(tab));
});

test('R4-none the same page asks nothing, whatever the window, the zoom, a late picture or a scroll bar', async b => {
  const tab = await b.first();
  fs.writeFileSync(path.join(DIR, 'late.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="50" height="40"/>');
  await tab.open(page('same', `<p data-edit="a">A</p><div data-edit="box">Box</div>${Array.from({ length: 20 }, (_, i) => `<p data-edit="n${i}">Line ${i}</p>`).join('')}<div style="height:6000px"></div><img data-edit="pic" loading="lazy" src="late.svg">`,
    { css: '::-webkit-scrollbar{width:16px}div{border:1.5px solid #333;border-radius:6px;opacity:.9;width:33.3%}p{font-size:13.3px}' }));
  await tab.choose('a'); await tab.field('From the left', 40); await tab.press('Add in the middle');
  for (const [width, height, deviceScaleFactor] of [[1440, 900, 1], [900, 600, 1], [1440, 900, 1.5], [1440, 900, 0.75], [1440, 900, 2]]) {
    await tab.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false });
    await tab.reload(); await sleep(200); await quiet(tab, `asked at ${width}, ${deviceScaleFactor}`);
  }
});

test('R4-4 what did not follow is what an act found, not what differs later', async b => {
  const tab = await b.first();
  await tab.open(page('later', CARDS[0], { css: CARDS[1].css + '[data-edit=card-1]{left:200px}[data-edit=card-2]{left:140px}[data-edit=card-3]{left:80px}' }));
  await tab.choose('card-1'); await tab.field('Up/down', 3); await all(tab);
  await tab.choose('card-1'); await shiftChoose(tab, 'card-2'); await tab.press('Left');
  const p = partsOf(await tab.result())['card-1'];
  ok(!p.group.notFollowed, 'named as not following', p.group);
});

const PADDED = [`<p data-edit="one" data-edit-group="x">A</p><p data-edit="two" data-edit-group="x" style="padding:0 50px">B</p>`, { css: 'p{margin:20px;width:200px;background:#ddd}' }];

test('R4-4b a failure stays until that side of the part is set', async b => {
  const tab = await b.first();
  await tab.open(page('several', ...PADDED));
  await tab.choose('one'); await tab.field('Width', 80); await all(tab);
  ok(partsOf(await tab.result()).one.group.notFollowed?.length === 1, 'named first');
  await tab.choose('one'); await shiftChoose(tab, 'two'); await tab.press('Left');
  await tab.choose('one'); await shiftChoose(tab, 'two'); await tab.field('Up/down', 5);
  ok(partsOf(await tab.result()).one.group.notFollowed?.length === 1, 'a move says nothing about the width', partsOf(await tab.result()).one.group);
  await tab.choose('two'); await tab.field('Width', 160);
  ok(!partsOf(await tab.result()).one.group.notFollowed, 'still named', partsOf(await tab.result()).one.group);
});

test('R4-r1 a repeat stores the size that it really got, and goes on following', async b => {
  const tab = await b.first();
  await tab.open(page('stored', ...PADDED));
  await tab.choose('one'); await tab.field('Width', 80); await all(tab);
  ok(own(await tab.result(), 'two').w === 100, 'stored', own(await tab.result(), 'two'));
  await tab.choose('one'); await tab.field('Width', 150);
  const p = partsOf(await tab.result());
  ok(p.two.to.w === 150 && !p.one.group.notFollowed, 'follows', [p.two.to, p.one.group]);
});

test('R4-r2 the first words typed again are words for all, not each its own', async b => {
  const tab = await b.first();
  await tab.open(page('again', `<p data-edit="one" data-edit-group="x">Buy</p><p data-edit="two" data-edit-group="x">Order</p>`));
  const words = () => tab.frame(`[...d.querySelectorAll('p')].map(p => p.textContent).join()`);
  await tab.choose('one'); await tab.field('Words', 'Pay');
  await tab.ui(`([...R.querySelectorAll('input[name=scope]')].find(r => r.value === 'all').click(), 1)`); await tab.press('OK');
  await tab.field('Words', 'Buy');
  ok(await words() === 'Buy,Buy', 'words', await words());
  await tab.reload(); ok(await words() === 'Buy,Buy', 'after a reload', await words()); await quiet(tab, 'reload');
  await tab.choose('one'); await tab.press('Reset this part');
  ok(await words() === 'Buy,Order', 'reset', await words());
});

test('R4-r3 a moving SVG stands still', async b => {
  const tab = await b.first();
  await tab.open(page('moving', `<svg width="300" height="100"><rect data-edit="r" width="10" height="10"><animate attributeName="x" from="0" to="200" dur="3s" repeatCount="indefinite"/></rect></svg>`));
  const x = async () => (await tab.boxes(['[data-edit=r]']))[0][0];
  const was = await x(); await sleep(400);
  same([await x()], [was], 'it moves');
});

/* ---------- the fifth code review ---------- */

const rescope = async (tab, value) => { await tab.press('Change'); await tab.ui(`([...R.querySelectorAll('input[name=scope]')].find(r => r.value === '${value}').click(), 1)`); await tab.press('OK'); };
const widths = async tab => (await tab.boxes(['[data-edit=one]', '[data-edit=two]'])).map(x => x[2]);

test('R5-1 narrowing or resetting takes back what a repeat really got', async b => {
  const tab = await b.first();
  await tab.open(page('narrowed', ...PADDED));
  await tab.choose('one'); await tab.field('Width', 80); await all(tab);
  same(await widths(tab), [80, 100], 'all');
  await rescope(tab, 'one');
  same(await widths(tab), [80, 300], 'this one only');
  await rescope(tab, 'all');
  same(await widths(tab), [80, 100], 'all again');
  await tab.press('Reset this part');
  same(await widths(tab), [200, 300], 'reset');
  ok((await tab.result()).views.desktop.parts.length === 0, 'and nothing is left', (await tab.result()).views.desktop.parts);
});

test('R5-2 a side that did not fit says nothing about the letters', async b => {
  const tab = await b.first();
  await tab.open(page('letters', ...PADDED));
  await tab.choose('one'); await tab.field('Width', 80); await all(tab);
  await tab.choose('two'); await tab.field('Letter size', 30);
  await tab.ui(`([...R.querySelectorAll('input[name=scope]')].find(r => r.value === 'one').click(), 1)`); await tab.press('OK');
  await tab.choose('one'); await tab.field('Letter size', 16);
  const two = own(await tab.result(), 'two');
  ok(two.size === 30 && two.w === 100, 'its own letters stay', two);
});

test('R5-3 work taken on a page that lies differently names anew what a block touches', async b => {
  const css = (x, y, top = 100) => sheet('swap.css', `p{position:absolute;width:100px;top:${top}px}[data-edit=basket]{left:${x}px}[data-edit=address]{left:${y}px}`);
  const tab = await b.first();
  await tab.send('Network.setCacheDisabled', { cacheDisabled: true });
  const file = page('swap', `<p data-edit="basket">Basket</p><p data-edit="address">Address</p>`, { head: linked('swap.css') });
  css(600, 100);
  await tab.open(file);
  await tab.press('Add in the middle');
  const at = (await tab.result()).comments[0];
  css(at.x, 2000, at.y);
  await tab.reload(); if (await tab.has('Take the other')) await tab.press('Take the other'); await sleep(400);
  const under = (await tab.result()).comments[0].touches;
  css(2000, at.x, at.y);
  await tab.reload(); await tab.press('Take the other'); await sleep(400);
  const now = (await tab.result()).comments[0].touches;
  ok(String(under) === 'basket' && String(now) === 'address', 'named anew', [under, now]);
});

test('R5-4 border width and italic are part of the looks', async b => {
  const css = more => sheet('edge.css', `button{width:100px;height:40px;box-sizing:border-box;${more}}`);
  const tab = await b.first();
  await tab.send('Network.setCacheDisabled', { cacheDisabled: true });
  for (const more of ['border:7px solid #333', 'border:1px solid #333;font-style:italic']) {
    css('border:1px solid #333');
    await tab.open(page('edge', `<button data-edit="buy">Buy</button>`, { head: linked('edge.css') }));
    await tab.choose('buy'); await keep(tab);
    css(more); await tab.reload();
    ok(await tab.has('Take the other') && /buy.*looks/.test(await alertText(tab)), `taken in silence: ${more}`, await alertText(tab));
  }
});

test('R5-5 saving and copying wait for a font that is on its way', async b => {
  const tab = await b.first();
  await tab.open(page('waits', `<p data-edit="a">Order</p>`, { css: 'p{display:inline-block}' }));
  await tab.choose('a'); await tab.field('Sideways', 5);
  // A font that arrives only when the test says so
  await tab.frame(`(w.__fonts = d.fonts, w.__done = null, Object.defineProperty(d.fonts, 'status', { configurable: true, get: () => w.__done === true ? 'loaded' : 'loading' }),
    Object.defineProperty(d.fonts, 'ready', { configurable: true, value: new Promise(r => w.__arrive = () => { w.__done = true; r(); }) }), 1)`);
  await tab.ev(`(window.got = null, navigator.clipboard.write = async items => { window.got = await (await items[0].getType('text/plain')).text(); }, 1)`);
  await tab.press('Copy for the agent'); await sleep(200);
  const busy = await tab.ui(`[...R.querySelectorAll('button[aria-busy]')].map(x => x.textContent).join()`);
  ok(busy === 'Copy for the agent' && await tab.ev('window.got') === null, 'it did not wait', busy);
  await tab.frame(`(w.__arrive(), 1)`); await sleep(300);
  ok(JSON.parse(await tab.ev('window.got')).format === 'edit-layer' && await tab.ui(`!!button('Copy for the agent')`), 'copied', (await tab.ev('window.got'))?.slice(0, 80));
});

/* ---------- the sixth code review ---------- */

const ROWS = names => [`<h1 data-edit="head">Shop</h1>${names.map(n => `<p data-edit="${n}" data-edit-group="x">Row</p>`).join('')}`, { css: 'h1,p{margin:0;font:14px/20px sans-serif}p{width:100px}' }];
const tops = async (tab, names) => (await tab.boxes(names.map(n => `[data-edit=${n}]`))).map(x => x[1]);
const lefts = async (tab, names) => (await tab.boxes(names.map(n => `[data-edit=${n}]`))).map(x => x[0]);

test('R6-1 rows moved and moved back flow again with the words above them', async b => {
  const tab = await b.first();
  for (const back of ['typed', 'button', 'keys', 'undo and redo']) {
    await tab.open(page(`home-${back.split(' ')[0]}`, ...ROWS(['one', 'two', 'three'])));
    await tab.choose('one'); await tab.field('Sideways', 16); await all(tab);
    if (back === 'button') await tab.press('Reset position');
    else if (back === 'keys') await tab.key('ArrowLeft', 8);
    else await tab.field('Sideways', 0);
    if (back === 'undo and redo') { await tab.press('Undo'); await tab.press('Redo'); }
    const left = (await tab.result()).work.state;
    ok(!Object.keys(left.edits.desktop).length && !Object.keys(left.marks.desktop).length, `${back}: left behind`, [left.edits.desktop, left.marks.desktop]);
    await tab.choose('head'); await tab.field('Words', 'Shop\nis\nopen');
    same(await tops(tab, ['one', 'two', 'three']), [60, 80, 100], `${back}: flowing`);
  }
});

test('R6-3 after another order of the repeats, what one gave is still its', async b => {
  const tab = await b.first();
  await tab.send('Network.setCacheDisabled', { cacheDisabled: true });
  const url = page('reorder', ...ROWS(['one', 'two', 'three']));
  await tab.open(url);
  await tab.choose('one'); await tab.field('Sideways', 16); await all(tab);
  await tab.field('Words', 'Line'); await all(tab);
  page('reorder', ...ROWS(['two', 'one', 'three']));
  await tab.reload(); await tab.press('Take the other'); await sleep(300);
  await tab.choose('two'); await tab.press('Reset this part');
  const state = (await tab.result()).work.state;
  same(await lefts(tab, ['two', 'one', 'three']), [0, 16, 16], 'only the one that was reset goes home');
  ok(state.shared['[data-edit="three"]']?.text === 'Line', 'the words stay', state.shared);
  page('reorder', ...ROWS(['two', 'three']));
  await tab.reload();
  ok(/three: the repeat that its changes came from is not here/.test(await alertText(tab)), 'the question says so', await alertText(tab));
  await tab.press('Take the other'); await sleep(300);
  const now = (await tab.result()).work.state;
  ok(own(await tab.result(), 'three').dx === 16 && !now.marks.desktop['[data-edit="three"]'] && now.wordFrom['[data-edit="three"]'] === undefined, 'kept as its own', now);
});

/* ---------- the seventh code review ---------- */

test('R7-1 children given their own width back inside a widened box keep it', async b => {
  const tab = await b.first();
  await tab.open(page('wide', '<div data-edit="box" style="width:200px"><p data-edit="one" data-edit-group="x">Row</p><p data-edit="two" data-edit-group="x">Row</p></div>', { css: 'p{margin:0}' }));
  await tab.choose('box'); await tab.field('Width', 300);
  await tab.choose('one'); await tab.field('Width', 200); await all(tab);
  same((await tab.boxes(['[data-edit=one]', '[data-edit=two]'])).map(x => x[2]), [200, 200], 'as set');
  ok(own(await tab.result(), 'one').w === 200 && own(await tab.result(), 'two').w === 200, 'and listed', (await tab.result()).work.state.edits);
});

test('R7-2 rows moved sideways and back follow the words above them, and so does a move up or down', async b => {
  const tab = await b.first();
  await tab.open(page('down', ...ROWS(['one', 'two'])));
  const grow = async words => { await tab.choose('head'); await tab.field('Words', words); };
  await grow('Shop\nis\nopen');
  await tab.choose('one'); await tab.field('Sideways', 16); await all(tab); await tab.field('Sideways', 0);
  await grow('Shop\nis\nopen\nall\nday');
  same(await tops(tab, ['one', 'two']), [100, 120], 'below the longer heading');
  // A move of its own, and then the heading gets short again
  await tab.choose('one'); await tab.field('Up/down', 10);
  await grow('Shop');
  same(await tops(tab, ['one', 'two']), [30, 50], 'the move holds, the flow too');
  ok((await tab.result()).work.state.edits.desktop['[data-edit="two"]'].dy === 10, 'a move from where the page puts them', (await tab.result()).work.state.edits);
});

test('R7-3 on another version of the page, repeats that only their place tells apart are named', async b => {
  const tab = await b.first();
  await tab.send('Network.setCacheDisabled', { cacheDisabled: true });
  const cards = names => [names.map(n => `<div><h2>${n}</h2><button data-edit-group="buy">Buy</button></div>`).join('')];
  await tab.open(page('places', ...cards(['Tea', 'Rice'])));
  await tab.dblclick('[data-edit-group=buy]'); await tab.key('Escape');
  await tab.field('Sideways', 16); await tab.press('OK');
  page('places', ...cards(['Rice', 'Tea']));
  await tab.reload();
  ok(/this repeat is found only by its place/.test(await alertText(tab)), 'named', await alertText(tab));
});

test('R7-4 the question stays open while it is answered, whatever the values come to', async b => {
  const tab = await b.first();
  await tab.open(page('open', ...ROWS(['one', 'two', 'three'])));
  await tab.choose('one'); await tab.field('Sideways', 16); await all(tab);
  await tab.choose('two'); await tab.field('Sideways', 0);
  await tab.ui(`(q('input[name=scope][value=some]').click(), 1)`);
  ok(await tab.ui(`[...R.querySelectorAll('input[name=scope]')].some(e => e.offsetParent)`), 'still asking', await tab.ui('R.textContent'));
});

/* ---------- the eighth code review ---------- */

// A real drag of the mouse from a point of a part, `by` page pixels, through the points on the way
async function mouse(tab, selector, ...way) {
  const at = await tab.ev(`(() => { const f = [...document.querySelector('edit-layer-ui').shadowRoot.querySelectorAll('iframe')].find(f => f.style.visibility === 'visible'),
    F = f.getBoundingClientRect(), z = F.width / f.offsetWidth, e = f.contentDocument.querySelector(${JSON.stringify(selector)});
    // Words are taken hold of where they are: beside bare words is ground
    const words = f.contentDocument.createRange(); words.selectNodeContents(e);
    const r = (!e.children.length && words.getClientRects()[0]) || e.getBoundingClientRect();
    return { x: F.x + (r.x + r.width / 2) * z, y: F.y + (r.y + r.height / 2) * z, z }; })()`);
  const send = (type, [x, y], more) => tab.send('Input.dispatchMouseEvent', { type, x: at.x + x * at.z, y: at.y + y * at.z, button: 'left', modifiers: 1, ...more });
  await send('mousePressed', [0, 0], { clickCount: 1, buttons: 1 });
  for (const to of way) await send('mouseMoved', to, { buttons: 1 });
  await send('mouseReleased', way.at(-1), { clickCount: 1 });
  await sleep(120);
}

test('R8-1 a duplicate keeps to where its source is, when words below get shorter', async b => {
  const tab = await b.first();
  await tab.open(page('twice', '<p data-edit="a">Title</p><p data-edit="d">One<br>two<br>three<br>four</p>'));
  await tab.choose('a'); await tab.press('Duplicate');
  const was = (await tab.boxes(['[data-edit-copy]']))[0];
  await tab.choose('d'); await tab.field('Words', 'x');
  same((await tab.boxes(['[data-edit-copy]']))[0], was, 'the copy');
});

test('R8-2 who follows is settled by where the act begins, not by what it passes', async b => {
  const tab = await b.first(), names = ['one', 'two', 'three'];
  const results = [];
  for (const way of ['typed', 'slid', 'dragged', 'dragged straight']) {
    await tab.open(page(`through-${way.split(' ').at(-1)}-${results.length}`, ...ROWS(names)));
    await tab.choose('one'); await tab.field('Sideways', 32); await all(tab);
    await tab.choose('two'); await tab.field('Sideways', 0); await tab.press('OK');
    await tab.choose('one');
    if (way === 'typed') await tab.field('Sideways', -32);
    else if (way === 'slid') await tab.ui(`(() => { const s = q('input[type=range][aria-label="Sideways"]'); s.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      for (const x of [16, 0, -32]) { s.value = x; s.dispatchEvent(new Event('input')); } s.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); s.dispatchEvent(new Event('change')); return 1; })()`);
    else await mouse(tab, '[data-edit=one]', ...way === 'dragged' ? [[-20, 0], [-32, 0], [-64, 0]] : [[-20, 0], [-64, 0]]);
    if (await tab.has('OK')) await tab.press('OK');
    results.push(await lefts(tab, names));
  }
  for (const got of results) same(got, [-32, 0, -32], 'the exception stays where it was');
});

const CARD = '<div data-edit="card" style="position:relative;width:300px;height:100px"><div data-edit="wrap" style="width:200px"><span data-edit="badge" style="position:absolute;top:0;right:0">Sale</span><i data-b style="position:absolute;bottom:0;right:0">new</i>Oil</div></div>';

test('R8-3 moving a box leaves what is placed by a box outside it', async b => {
  const tab = await b.first();
  await tab.open(page('badge', CARD));
  const boxes = () => tab.boxes(['[data-edit=badge]', '[data-b]']);
  const was = await boxes();
  await tab.choose('badge'); await tab.field('Up/down', 10);
  await tab.choose('wrap'); await tab.field('Sideways', 20);
  // Both are placed by the card. With the wrapper moved by its own, neither would stay with the card, so nothing is kept
  same(await boxes(), [[was[0][0], 10, was[0][2], was[0][3]], was[1]], 'both stay where the card puts them');
  ok(!own(await tab.result(), 'wrap'), 'not kept', (await tab.result()).work.state.edits);
});

test('R8-4 a move that does not land is not kept', async b => {
  const tab = await b.first();
  await tab.open(page('group', '<svg width="300" height="100" viewBox="0 0 300 100"><g data-edit="g"><rect data-edit="r" x="10" y="10" width="40" height="30"/><rect x="100" y="10" width="40" height="30"/></g></svg>'));
  await tab.choose('r'); await tab.field('Sideways', 10);
  // The group grows about its own corner, which its left shape makes: that shape cannot be moved in it
  await tab.choose('g'); await tab.field('Width', 200);
  const said = await tab.ui(`[...R.querySelectorAll('.bad, li')].filter(x => x.offsetParent).map(x => x.textContent).join(' ')`);
  await tab.choose('r');
  for (let i = 0; i < 2; i++) await tab.field('Sideways', 30);
  const kept = (await tab.result()).work.state.edits.picture;
  ok(!kept['[data-edit="r"]'], 'nothing unseen is kept', kept);
  ok(/holds again for: r\b/.test(said), 'and it is said', said);
});

test('R8-5 the last repeat left, found only by its place, is named', async b => {
  const tab = await b.first();
  await tab.send('Network.setCacheDisabled', { cacheDisabled: true });
  const cards = names => names.map(n => `<div><h2>${n}</h2><button data-edit-group="buy">Buy</button></div>`).join('');
  await tab.open(page('last', cards(['Bag', 'Hat'])));
  await tab.dblclick('[data-edit-group=buy]'); await tab.type('Reserve'); await tab.key('Escape');
  await tab.field('Words', 'Reserve');
  if (await tab.has('OK')) await tab.press('OK');
  page('last', cards(['Hat']));
  await tab.reload();
  ok(/this repeat is found only by its place/.test(await alertText(tab)), 'named', await alertText(tab));
});

test('R8-6 a repeat dragged back to where the others are not asks who is meant, as typing does', async b => {
  const tab = await b.first();
  await tab.open(page('asks', ...ROWS(['one', 'two'])));
  await tab.choose('one'); await tab.field('Sideways', 32); await all(tab);
  await tab.choose('two');
  await mouse(tab, '[data-edit=two]', [-20, 0], [-32, 0]);
  ok(await tab.has('OK'), 'asked', await lefts(tab, ['one', 'two']));
});

/* ---------- several parts by press, hold and drag ---------- */

// A real drag of the mouse between two points of the page
async function sweep(tab, from, to, modifiers = 0) {
  const at = await tab.ev(`(() => { const f = [...document.querySelector('edit-layer-ui').shadowRoot.querySelectorAll('iframe')].find(f => f.style.visibility === 'visible'),
    F = f.getBoundingClientRect(); return { x: F.x, y: F.y, z: F.width / f.offsetWidth }; })()`);
  const send = (type, [x, y], more) => tab.send('Input.dispatchMouseEvent', { type, x: at.x + x * at.z, y: at.y + y * at.z, button: 'left', modifiers, ...more });
  await send('mousePressed', from, { clickCount: 1, buttons: 1 });
  for (const k of [0.5, 1]) await send('mouseMoved', [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k], { buttons: 1 });
  await send('mouseReleased', to, { clickCount: 1 });
  await sleep(150);
}
const chosenNames = tab => tab.ui(`[...R.querySelectorAll('aside.left li button')].filter(b => b.getAttribute('aria-current') === 'true' || b.getAttribute('aria-pressed') === 'true' || b.classList.contains('on')).map(b => b.textContent).sort().join()`);
// A section with two cards, each with a title and words; 40 px of margin around
const SHELF = [`<div data-edit="shelf">${[1, 2].map(i => `<div data-edit="card${i}"><p data-edit="name${i}">Name</p><p data-edit="price${i}">Price</p></div>`).join('')}</div>`, {
  css: 'body{padding:40px}[data-edit=shelf]{display:flex;gap:20px;padding:20px;width:300px}[data-edit^=card]{width:100px;padding:20px;background:#ddd}p{width:80px;height:20px}' }];

test('F-1 a press on the ground of a box draws a frame, a click there chooses it, a chosen box moves', async b => {
  const tab = await b.first();
  await tab.open(page('shelf', ...SHELF));
  const box = async name => (await tab.boxes([`[data-edit=${name}]`]))[0];
  const was = await box('card1');
  // Inside card1, from its ground over both its lines
  await sweep(tab, [180, 70], [90, 110]);
  ok(await chosenNames(tab) === 'name1,price1', 'the parts inside', await chosenNames(tab));
  same(await box('card1'), was, 'the card stayed');
  await sweep(tab, [180, 70], [180, 70]);
  ok(await chosenNames(tab) === 'card1', 'a click chooses the box', await chosenNames(tab));
  await sweep(tab, [180, 70], [210, 100]);
  same(await box('card1'), [was[0] + 30, was[1] + 30, was[2], was[3]], 'a chosen box moves');
  // Words inside an unchosen card move at once
  const name = await box('name2');
  await sweep(tab, [name[0] + 40, name[1] + 10], [name[0] + 70, name[1] + 30]);
  same(await box('name2'), [name[0] + 30, name[1] + 20, name[2], name[3]], 'words move');
});

test('F-2 a frame takes the parts at the level it is drawn over, never a part with one inside it', async b => {
  const tab = await b.first();
  for (const view of ['desktop', 'phone', 'zoomed']) {
    await tab.open(page(`level-${view}`, ...SHELF));
    if (view === 'phone') await tab.view('phone');
    if (view === 'zoomed') await tab.ui(`(() => { const s = q('select[aria-label="Zoom"]'); s.value = '0.5'; s.dispatchEvent(new Event('change')); return 1; })()`);
    await sleep(150);
    const boxes = await tab.boxes(['[data-edit=card1]', '[data-edit=card2]', '[data-edit=shelf]']);
    // From the margin of the page into both cards: the cards, not the section around them
    await sweep(tab, [10, 10], [boxes[1][0] + 30, boxes[1][1] + 30]);
    ok(await chosenNames(tab) === 'card1,card2', `${view}: the cards`, await chosenNames(tab));
    // Around the whole section: the section
    await sweep(tab, [10, 10], [boxes[2][0] + boxes[2][2] + 10, boxes[2][1] + boxes[2][3] + 10]);
    ok(await chosenNames(tab) === 'shelf', `${view}: the section`, await chosenNames(tab));
    // From the section's ground, once it is not chosen, into the second card
    await sweep(tab, [2, 2], [2, 2]);
    await sweep(tab, [boxes[2][0] + 5, boxes[2][1] + 5], [boxes[1][0] + 30, boxes[1][1] + 30]);
    ok(await chosenNames(tab) === 'card1,card2', `${view}: from the ground of the section`, await chosenNames(tab));
  }
});

/* ---------- handing over ---------- */

// A real click on a button of the layer
async function click(tab, name) {
  const at = await tab.ui(`(() => { const b = button(${JSON.stringify(name)}); b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  for (const type of ['mousePressed', 'mouseReleased']) await tab.send('Input.dispatchMouseEvent', { type, ...at, button: 'left', clickCount: 1 });
  await sleep(200);
}
const asksToLeave = async tab => {
  const n = tab.events.length;
  await tab.reload();
  return tab.events.slice(n).some(e => e.method === 'Page.javascriptDialogOpening');
};

test('H-1 copying is the large button on top, and the status and the question on leaving go by it', async b => {
  const tab = await b.first();
  await tab.open(page('hand', ...TWO));
  const boxes = await tab.ui(`['Copy for the agent', 'Save as a file … (beta)', 'Download'].map(n => { const r = button(n).getBoundingClientRect(); return [r.y, r.width, r.height]; })`);
  ok(boxes.slice(1).every(x => boxes[0][0] < x[0] && boxes[0][1] * boxes[0][2] > 1.5 * x[1] * x[2]), 'copy is on top and larger', boxes);
  ok(!await asksToLeave(tab), 'nothing done, nothing asked');
  await tab.choose('a'); await tab.field('Sideways', 5);
  ok(await status(tab) === 'Kept in this browser. Not yet copied since the last change.', 'not yet', await status(tab));
  ok(await asksToLeave(tab), 'asked before the work was handed over');
  await tab.ev(`navigator.clipboard.writeText = async () => {}`);
  await click(tab, 'Copy for the agent');
  ok(/^Kept in this browser\. Copied at \d/.test(await status(tab)), 'copied at', await status(tab));
  ok(!await asksToLeave(tab), 'copied work is not asked about');
  ok(/Copied at \d/.test(await status(tab)), 'still known after a reload', await status(tab));
  await tab.choose('a'); await tab.field('Sideways', 9);
  ok(/Not yet copied/.test(await status(tab)), 'a change after copying', await status(tab));
  await tab.press('Undo');
  ok(/Copied at/.test(await status(tab)), 'undone to what was copied', await status(tab));
});

test('H-2 saved work counts as handed over', async b => {
  const file = newFile(), tab = await b.first();
  await disk(tab, file);
  await tab.open(page('handsave', ...TWO));
  await tab.choose('a'); await tab.field('Sideways', 5);
  await click(tab, 'Save as a file … (beta)'); await sleep(600);
  ok((await status(tab)).startsWith('Saved as'), 'saved', await status(tab));
  ok(!await asksToLeave(tab), 'saved work is not asked about');
});

/* ---------- own moves, blank beside words, and duplicates that look like their source ---------- */

const small = tab => tab.send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 760, deviceScaleFactor: 1, mobile: false });
const shownMove = tab => tab.ui(`['Sideways', 'Up/down'].map(n => [...R.querySelectorAll('.line3, label')].find(l => l.firstChild?.textContent === n && l.offsetParent).querySelector('input').value).join()`);
const nameList = tab => tab.ui(`[...R.querySelectorAll('aside.left li button')].map(b => b.textContent)`);
const inFrame = (tab, body) => tab.frame(`(() => { w.scrollTo(0, 0); ${body} })()`);
const copiesIn = tab => tab.frame(`d.querySelectorAll('[data-edit-copy]').length`);

test('O-1 a part that nobody moved says 0, wherever the page or its box took it', async b => {
  const tab = await b.first();
  await tab.open(page('own', '<section data-edit="hero"><h1 data-edit="title">Short</h1><p data-edit="lead">Words below</p></section><div data-edit="card"><p data-edit="name">Name</p></div>',
    { css: 'section{display:flex;flex-direction:column;justify-content:center;height:400px;width:300px}h1{margin:0}[data-edit=card]{width:200px;margin:20px}' }));
  await tab.choose('title'); await tab.field('Words', 'A much longer title that wraps onto three or four lines of this narrow section');
  await tab.ui('(R.activeElement.blur(), 1)'); await tab.choose('lead'); await tab.choose('title');
  ok(await shownMove(tab) === '0,0', 'the grown words', await shownMove(tab));
  await tab.choose('lead');
  ok(await shownMove(tab) === '0,0', 'the part below them', await shownMove(tab));
  const [was] = await tab.boxes(['[data-edit=lead]']);
  await tab.field('Up/down', 0);
  same((await tab.boxes(['[data-edit=lead]']))[0], was, 'typing 0 moves nothing');
  await tab.choose('card'); await tab.field('Sideways', 30); await tab.press('OK').catch(() => {});
  await tab.ui('(R.activeElement?.blur(), 1)'); await tab.choose('name');
  ok(await shownMove(tab) === '0,0', 'a part inside a moved box', await shownMove(tab));
});

test('O-2 a press beside the words of a wide heading draws a frame, a click there chooses it', async b => {
  const tab = await b.first();
  await tab.open(page('beside', '<h2 data-edit="head">Sale</h2><div style="display:flex;gap:10px"><div data-edit="one">One</div><div data-edit="two">Two</div></div>',
    { css: 'body{padding:40px}h2{margin:0;width:600px}[data-edit=one],[data-edit=two]{width:150px;height:60px;background:#ddd}' }));
  const [head] = await tab.boxes(['[data-edit=head]']);
  await sweep(tab, [450, head[1] + 5], [100, 150]);
  ok(await chosenNames(tab) === 'one,two', 'the frame chose', await chosenNames(tab));
  same((await tab.boxes(['[data-edit=head]']))[0], head, 'and the heading stayed');
  await sweep(tab, [450, head[1] + 5], [450, head[1] + 5]);
  ok(await chosenNames(tab) === 'head', 'a click chooses it', await chosenNames(tab));
});

test('O-3 to O-5 at 1200 x 760 the hint and the handover fit, and a comment label has a ground', async b => {
  const tab = await b.first();
  await small(tab);
  await tab.open(page('fits', '<p data-edit="a">Words</p>', { settings: { lang: 'vi' } }));
  ok(await tab.ui(`q('.guideline').scrollWidth <= q('.guideline').clientWidth`), 'the hint is cut off');
  await tab.ev('navigator.clipboard.writeText = async () => {}');
  await tab.open(page('fits-en', '<p data-edit="a">Words</p>'));
  await tab.ev('navigator.clipboard.writeText = async () => {}');
  await tab.press('Add in the middle'); await tab.press('Copy for the agent'); await sleep(200);
  ok(await tab.ui(`q('.hand').scrollHeight <= q('.hand').clientHeight`), 'the handover is cut off', await tab.ui(`[q('.hand').scrollHeight, q('.hand').clientHeight]`));
  await tab.field('What should come here', 'A banner');
  const ground = await tab.ui(`getComputedStyle(q('.tag span')).backgroundColor`);
  ok(!/rgba\(0, 0, 0, 0\)|transparent/.test(ground), 'no ground behind the label', ground);
});

test('O-6 the notices about the file name the button as it is shown', async b => {
  const file = newFile(), tab = await b.first();
  await disk(tab, file);
  await tab.open(page('named', ...TWO));
  await tab.choose('a'); await tab.field('Sideways', 5); await addSave(tab);
  await tab.reload(); await sleep(300);
  ok((await status(tab)).includes('(beta)'), 'the notice', await status(tab));
});

const HIDING = ['<div class="c" data-edit="card"><h3 data-edit="head">Bowl of clay</h3><button data-edit="btn">Add to the basket</button></div>',
  { css: '.c{position:relative;overflow:hidden;width:274px;margin:40px;background:#eee}h3{margin:8px}button{width:240px;height:40px;margin:8px}' }];

test('I-1 nothing scrolls a box of the page, and a part that its box cuts off says so', async b => {
  const tab = await b.first(), inner = () => tab.frame(`[d.querySelector('.c').scrollLeft, d.querySelector('.c').scrollTop].join()`);
  await tab.open(page('hiding', ...HIDING));
  await tab.choose('btn'); await tab.press('Duplicate');
  ok(await inner() === '0,0', 'after duplicating', await inner());
  await tab.choose('btn'); await tab.field('Sideways', 200);
  await tab.ui('(R.activeElement.blur(), 1)'); await tab.choose('head'); await tab.choose('btn'); await sleep(200);
  ok(await inner() === '0,0', 'after choosing it in the list', await inner());
  ok(await tab.ui(`/cuts it off/.test(q('.cut')?.textContent)`), 'and it says that the box cuts it off');
});

// The frame as it stands, scrolled or not
const inView = (tab, body) => tab.frame(`(() => { ${body} })()`);
const spotOf = (tab, selector, x = 0.5, y = 0.5) => tab.frame(`(() => { const F = f.getBoundingClientRect(), z = F.width / f.offsetWidth, r = d.querySelector('${selector}').getBoundingClientRect(); return { x: F.x + (r.x + r.width * ${x}) * z, y: F.y + (r.y + r.height * ${y}) * z, z }; })()`);
// Presses there and draws by (dx, dy) CSS pixels of the page; `each` looks after every step
async function pull(tab, at, dx, dy, modifiers = 1, each) {
  const send = (type, k) => tab.send('Input.dispatchMouseEvent', { type, x: at.x + dx * k * at.z, y: at.y + dy * k * at.z, button: 'left', modifiers, clickCount: 1, buttons: 1 });
  await send('mousePressed', 0);
  for (const k of [0.3, 0.6, 1]) { await send('mouseMoved', k); await sleep(60); await each?.(k); }
  await send('mouseReleased', 1);
  await sleep(150);
}

test('J-1 after words above grew, a drag on the scrolled page leaves the scroll, and the part follows the pointer', async b => {
  const tab = await b.first();
  await tab.open(page('anchor', `<h1 data-edit="title">Short</h1><div style="height:600px"></div>${[1, 2, 3].map(i => `<h3 data-edit="h${i}">Name ${i}</h3><p>words</p>`).join('')}<div style="height:1500px"></div>`,
    { css: 'body{padding:20px}h1{width:200px;font-size:40px;line-height:44px}h3{width:200px;margin:0;height:30px;background:#ddd}' }));
  await tab.choose('title'); await tab.field('Words', 'A title that now runs over five lines of this narrow column');
  await tab.choose('h2');
  await inView(tab, 'w.scrollTo(0, 500)');
  const where = () => inView(tab, `return [w.scrollY, d.querySelector('[data-edit=h2]').getBoundingClientRect().y + w.scrollY]`);
  const [scroll, y] = await where();
  await pull(tab, await spotOf(tab, '[data-edit=h2]'), 0, 30, 1, async k => {
    const [s1, y1] = await where();
    ok(s1 === scroll, 'the scroll stays', [s1, scroll]);
    ok(Math.abs(y1 - y - 30 * k) <= 1.5, 'the part follows', [y1 - y, 30 * k]);
  });
});

test('J-2 a duplicate changes nothing of the page: not its last child, its numbers or its radios', async b => {
  const tab = await b.first();
  await tab.open(page('tied', `<ol data-edit="list"><li data-edit="one">Step one</li><li>Step two</li></ol><table data-edit="table"><tr data-edit="r1"><td>a</td></tr><tr><td>b</td></tr></table>
<div data-edit="c1"><label><input type="radio" name="n" checked> yes</label></div><div data-edit="c2"><label><input type="radio" name="n"> no</label></div><p data-edit="end">End</p>`,
    { css: 'body{padding:30px}table{border-collapse:collapse}tr:last-child td{border-bottom:5px solid}li:last-child{color:#f00}body>:last-child{margin-bottom:9px}[data-edit^=c]{width:200px}' }));
  const state = () => inFrame(tab, `return [...d.body.querySelectorAll('*')].filter(e => !e.closest('[data-edit-copy]')).map(e => { const r = e.getBoundingClientRect(), css = w.getComputedStyle(e);
    return [e.localName, r.x, r.y, r.width, r.height, css.color, css.borderBottomWidth, css.marginBottom, e.checked || ''].join(); })`);
  const was = await state();
  const identical = (a, b, what) => ok(JSON.stringify(a) === JSON.stringify(b), what, a.filter((x, i) => x !== b[i]));
  for (const name of ['one', 'r1', 'c1', 'table', 'end']) {
    await tab.choose(name); await tab.press('Duplicate');
    ok(await copiesIn(tab) === 1, `${name} is duplicated`);
    identical(await state(), was, `making the duplicate of ${name}`);
    if (name === 'one') same(await inFrame(tab, `return [d.querySelector('[data-edit-copy]').value, 0]`), [1, 0], 'it has the number of its source');
    if (name === 'c1') ok(await inFrame(tab, `const i = d.querySelector('[data-edit-copy] input'); return i.checked && !i.name`), 'checked as its source, and in no group');
    await tab.field('Sideways', 200);
    identical(await state(), was, `moving the duplicate of ${name}`);
    await tab.press('Remove this copy');
    identical(await state(), was, `removing the duplicate of ${name}`);
  }
});

test('J-3 from ground Shift frames; the blank in a chosen box moves it; beside bare words stays ground, also behind a clear border', async b => {
  const tab = await b.first();
  await tab.open(page('ground', '<div data-edit="card"><h3 data-edit="name">Name</h3><p data-edit="price">Price</p></div><h2 data-edit="h2">Title</h2><p class="clear" data-edit="clear">Words</p>',
    { css: 'body{padding:30px}[data-edit=card]{width:300px;padding:20px;background:#ddd}h3,h2{margin:0;width:100%}.clear{border:2px solid transparent;width:400px}' }));
  const at = async name => (await tab.boxes([`[data-edit=${name}]`]))[0];
  const still = async (name, was, what) => same((await at(name)).map(Math.round), was.map(Math.round), what);
  const card = await at('card'), title = await at('h2'), clear = await at('clear');
  await pull(tab, await spotOf(tab, '[data-edit=card]', 0.95, 0.05), -40, 30, 8);
  await still('card', card, 'Shift and a drag from the ground of a box');
  await tab.choose('h2');
  await pull(tab, await spotOf(tab, '[data-edit=h2]', 0.9), 20, 20);
  await still('h2', title, 'beside the words of chosen bare words');
  await pull(tab, await spotOf(tab, '[data-edit=clear]', 0.9), 20, 20);
  await still('clear', clear, 'beside words behind a clear border');
  await tab.choose('card');
  await pull(tab, await spotOf(tab, '[data-edit=name]', 0.9), 30, 40);
  const now = await at('card');
  ok(Math.abs(now[0] - card[0] - 30) <= 1 && Math.abs(now[1] - card[1] - 40) <= 1, 'the chosen card moved by the blank beside its title', now);
});

test('J-4 Enter applies a number, and no field shows the number of another part', async b => {
  const tab = await b.first();
  await tab.open(page('enter', '<p data-edit="a">A</p><p data-edit="b">B</p>', { css: 'body{padding:30px}p{height:30px;width:100px}' }));
  const at = async name => (await tab.boxes([`[data-edit=${name}]`]))[0];
  await tab.choose('a');
  const y = (await at('a'))[1];
  const focus = () => tab.ui(`(() => { const i = [...R.querySelectorAll('.line3, label')].find(l => l.firstChild?.textContent === 'Up/down' && l.offsetParent).querySelector('input'); i.scrollIntoView({ block: 'center' }); i.focus(); i.select(); return 1; })()`);
  await focus(); await tab.type('40'); await tab.key('Enter'); await sleep(100);
  ok((await at('a'))[1] - y === 40, 'Enter applies');
  await focus(); await tab.type('55');
  const item = await tab.ui(`(() => { const r = [...R.querySelectorAll('aside.left li button')].find(x => x.textContent === 'b').getBoundingClientRect(); return [r.x + 20, r.y + r.height / 2]; })()`);
  for (const type of ['mousePressed', 'mouseReleased']) await tab.send('Input.dispatchMouseEvent', { type, x: item[0], y: item[1], button: 'left', clickCount: 1 });
  await sleep(150);
  same((await shownMove(tab)).split(','), ['0', '0'], 'the fields of the part chosen now');
});

test('J-5 another view lets go only of what it does not show', async b => {
  const tab = await b.first();
  await tab.open(page('views', '<h1 data-edit="title">Title</h1><nav data-edit="menu">Menu</nav>', { css: '@media(max-width:600px){nav{display:none}}' }));
  await tab.choose('title');
  await tab.ui(`([...R.querySelectorAll('aside.left li button')].find(x => x.textContent === 'menu').dispatchEvent(new MouseEvent('click', { shiftKey: true, bubbles: true })), 1)`);
  await tab.view('phone');
  const kept = await tab.ui(`[...R.querySelectorAll('aside.left li button[aria-current=true]')].map(x => x.textContent).join()`);
  ok(kept === 'title', 'the title stays chosen', kept);
});

test('J-6 a duplicate takes along what turns, scales and fades the source, also in a drawing', async b => {
  const tab = await b.first();
  await tab.open(page('turns', `<div style="transform:scale(0.75);transform-origin:0 0;opacity:0.5"><div data-edit="box">words</div></div>
<svg width="400" height="300" viewBox="0 0 200 150"><g transform="translate(5 5) scale(1.2)"><rect data-edit="lone" x="10" y="10" width="30" height="20"/></g><g data-edit="grp"><rect data-edit="ga" x="20" y="60" width="30" height="30"/><circle data-edit="gb" cx="90" cy="100" r="15"/></g></svg>`,
    { css: 'body{padding:30px}[data-edit=box]{width:160px;background:#ddd}svg{display:block}' }));
  await tab.choose('ga'); await tab.field('Sideways', 10);
  for (const name of ['box', 'lone', 'grp']) {
    await tab.choose(name); await tab.press('Duplicate');
    ok(await copiesIn(tab) === 1, `${name} is duplicated`, await tab.ui(`q('.hand').textContent`));
    const sizes = await inFrame(tab, `return [d.querySelector('[data-edit=${name}]'), d.querySelector('[data-edit-copy]')].map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })`);
    same(sizes[1], sizes[0], `${name}: as large as its source`);
    if (name === 'box') ok(await inFrame(tab, `return d.querySelector('[data-edit-copy]').style.filter`) === 'opacity(0.5)', 'as faint');
    await tab.press('Remove this copy');
  }
});

test('J-7 the label of a note that scrolled under a pinned header is not drawn over it', async b => {
  const tab = await b.first();
  await tab.open(page('pinned', '<header data-edit="head">Head</header><p data-edit="low">Words</p><div style="height:2000px"></div>', { css: 'header{position:sticky;top:0;height:60px;background:#333;color:#fff}p{margin:40px}' }));
  await tab.choose('low'); await tab.field('Note: what should change here', 'x');
  const marks = () => tab.ui(`R.querySelectorAll('.mark').length`);
  ok(await marks() === 1, 'the badge is there');
  await inView(tab, 'w.scrollTo(0, 500)'); await sleep(150);
  ok(await marks() === 0, 'under the header', await marks());
});

const sizeOf = (tab, selector) => inFrame(tab, `const r = d.querySelector('${selector}').getBoundingClientRect(); return [r.width, r.height].map(Math.round)`);
const copyEdits = async tab => { const work = (await tab.result()).work.state; return Object.entries({ ...work.edits.desktop, ...work.edits.phone }).filter(([k]) => k.startsWith('copy:')).map(([, v]) => v); };

const sizeAt = (tab, selector) => tab.frame(`(() => { const r = d.querySelector('${selector}').getBoundingClientRect(); return [r.x, r.y].map(Math.round); })()`);

const said = tab => tab.ui(`[...R.querySelectorAll('p')].map(p => p.textContent).join(' ')`);
test('K-1 new words in a duplicate give it the size that its source has with them', async b => {
  const tab = await b.first(), LONG = 'A good many more words than the part had before';
  await tab.open(page('grow', `<div style="width:420px"><button data-edit="button">Send</button><div style="display:flex"><span data-edit="chip">All</span></div><p data-edit="block">Short</p><div><em data-edit="inline">Tag</em></div></div>`,
    { css: 'body{padding:30px 30px 500px}button,span,em{background:#333;color:#fff;padding:6px 14px;border:0}p{width:160px;background:#ddd}' }));
  for (const view of ['desktop', 'phone']) {
    await tab.view(view);
    for (const name of ['button', 'chip', 'block', 'inline']) {
      const what = `${name} on ${view}`, words = `${view} ${name === 'inline' ? 'longer tag' : LONG}`;
      await tab.choose(name); await tab.press('Duplicate'); await tab.field('Words', words);
      const copy = await sizeOf(tab, '[data-edit-copy]');
      ok((await copyEdits(tab)).every(e => e.w === undefined && e.h === undefined), `no size is set: ${what}`, await copyEdits(tab));
      await tab.reload(); await tab.view(view);
      ok(String(await sizeOf(tab, '[data-edit-copy]')) === String(copy), `the same after a reload: ${what}`, [copy, await sizeOf(tab, '[data-edit-copy]')]);
      await tab.choose(name); await tab.field('Words', words); if (await tab.has('OK')) await tab.press('OK');
      const source = await sizeOf(tab, `[data-edit=${name}]`);
      ok(copy.every((n, i) => Math.abs(n - source[i]) <= 1), `the size of the source with these words: ${what}`, [copy, source]);
      await tab.open(page('grow', `<div style="width:420px"><button data-edit="button">Send</button><div style="display:flex"><span data-edit="chip">All</span></div><p data-edit="block">Short</p><div><em data-edit="inline">Tag</em></div></div>`,
        { css: 'body{padding:30px 30px 500px}button,span,em{background:#333;color:#fff;padding:6px 14px;border:0}p{width:160px;background:#ddd}' }));
      await tab.view(view);
    }
  }
});

test('K-2 words inside a duplicated card keep it as large as they need, a size that was set stays', async b => {
  const tab = await b.first();
  await tab.open(page('card-words', '<div data-edit="card"><p data-edit="name">Name</p></div>', { css: 'body{padding:30px 30px 500px}[data-edit=card]{width:200px;background:#ddd;padding:10px}p{margin:0}' }));
  await tab.choose('name'); await tab.field('Words', 'A name that needs some lines in this card, more than one');
  await tab.choose('card'); await tab.press('Duplicate');
  const tall = await sizeOf(tab, '[data-edit-copy]');
  await tab.choose('name'); await tab.field('Words', 'No');
  ok(String(await sizeOf(tab, '[data-edit-copy]')) === String(tall), 'the duplicate keeps its words and their room', [tall, await sizeOf(tab, '[data-edit-copy]')]);
  await tab.choose('copy of card'); await tab.field('Width', 500);
  await tab.reload();
  ok((await sizeOf(tab, '[data-edit-copy]'))[0] === 500, 'the width that was set stays', await sizeOf(tab, '[data-edit-copy]'));
});

const numberOf = (tab, label) => tab.ui(`Number([...R.querySelectorAll('label, .line3')].find(x => x.firstChild.textContent === '${label}' && x.offsetParent).querySelector('input').value)`);

test('K-3 Behind never puts a duplicate under the page, and names the other way where that works', async b => {
  const tab = await b.first();
  const top = () => inFrame(tab, `const r = d.querySelector('[data-edit-copy]').getBoundingClientRect(), e = d.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return (e.closest('[data-edit-copy]') || e.closest('[data-edit]')).getAttribute(e.closest('[data-edit-copy]') ? 'data-edit-copy' : 'data-edit')`);
  const css = 'body{padding:30px 30px 500px;background:#eee}section{background:#cde;padding:20px}[data-edit=card],[data-edit=other]{width:200px;height:80px;background:#fff;margin:0 0 10px}';
  await tab.open(page('behind', '<section data-edit="hero"><div data-edit="card">Card</div><div data-edit="other">Other</div></section>', { css }));
  await tab.choose('card'); await tab.press('Duplicate'); await tab.press('Behind');
  ok(await top() === 'copy:1', 'the duplicate is still seen', await top());
  ok((await said(tab)).includes('A duplicate lies above the page. To put it under'), 'the other way is named', await said(tab));
  await tab.choose('hero'); await tab.press('In front');
  ok(await top() !== 'copy:1', 'and it works', await top());
  const top2 = () => inFrame(tab, `const r = d.querySelector('[data-edit-copy="copy:2"]').getBoundingClientRect(); return d.elementFromPoint(r.x + 5, r.y + 5).closest('[data-edit-copy]')?.dataset.editCopy`);
  await tab.open(page('behind-two', '<section data-edit="hero"><div data-edit="card">Card</div><div data-edit="other">Other</div></section>', { css }));
  await tab.choose('card'); await tab.press('Duplicate'); await tab.press('Duplicate');
  await tab.choose('copy of card'); await tab.press('Behind');
  // The two on one place: the later one lies over, until it is sent behind
  await tab.choose('copy of card');
  const to = await sizeAt(tab, '[data-edit-copy="copy:1"]'), from = await sizeAt(tab, '[data-edit-copy="copy:2"]');
  const [dx, dy] = [await numberOf(tab, 'Sideways'), await numberOf(tab, 'Up/down')];
  await tab.field('Sideways', dx + from[0] - to[0]); await tab.field('Up/down', dy + from[1] - to[1]);
  await tab.press('Behind');
  ok(await top2() === 'copy:2', 'the other lies over now', await top2());
  await tab.press('In front');
  ok(await top2() === 'copy:1', 'and in front again', await top2());
  await tab.open(page('behind-stays', '<div style="position:relative;z-index:0"><div data-edit="card">Card</div><div data-edit="other">Other</div></div>', { css }));
  await tab.choose('card'); await tab.press('Duplicate'); await tab.choose('copy of card'); await tab.field('Sideways', 40); await tab.press('Behind');
  ok((await said(tab)).includes('cannot be brought in front'), 'a way that does not work is not named', await said(tab));
});

test('K-6 a part whose size was set is duplicated, also a link in a line, and no size comes from what made it grow', async b => {
  const tab = await b.first();
  await tab.open(page('set-inline', '<div><a data-edit="link" href="#">Buy</a></div><p data-edit="text">Tea <b>one<br>two</b> and more</p>', { css: 'body{padding:30px 30px 500px}' }));
  await tab.choose('link'); await tab.field('Width', 80); await tab.press('Duplicate');
  ok(await copiesIn(tab) === 1, 'the sized link is duplicated', await said(tab));
  ok((await sizeOf(tab, '[data-edit-copy]'))[0] === 80, 'as wide', await sizeOf(tab, '[data-edit-copy]'));
  // Its lines made the paragraph taller than it began: that is no size anybody set
  await tab.choose('text'); await tab.press('Duplicate');
  ok((await copyEdits(tab)).filter(e => e.h !== undefined && e.w === undefined).length === 0, 'no size is recorded', await copyEdits(tab));
});

test('K-4 the cursor shows what a press would do, also beside the words in a chosen box', async b => {
  const tab = await b.first();
  await tab.open(page('cursor', '<div data-edit="box"><h2 data-edit="head">Hi</h2></div>', { css: 'body{padding:30px 30px 500px}[data-edit=box]{width:400px;background:#ddd;padding:10px}' }));
  await tab.choose('box');
  const at = await spotOf(tab, '[data-edit=head]', 0.8);
  await tab.send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...at });
  await sleep(100);
  ok(await tab.ui(`q('.over').style.cursor`) === 'grab', 'the box would be taken', await tab.ui(`q('.over').style.cursor`));
});

test('K-5 a duplicate out of a scrolled box lies where its source is seen, also after a reload, and says that it stays', async b => {
  const tab = await b.first();
  await tab.open(page('scrolled', `<div data-s style="height:100px;width:200px;overflow:auto">${[1, 2, 3, 4, 5, 6].map(i => `<div data-edit="s${i}" style="height:40px;background:#ddd">Row ${i}</div>`).join('')}</div>`, { css: 'body{padding:30px 30px 500px}' }));
  await inView(tab, `d.querySelector('[data-s]').scrollTop = 120`);
  const seen = await sizeAt(tab, '[data-edit=s4]');
  await tab.choose('s4'); await tab.press('Duplicate');
  const made = await sizeAt(tab, '[data-edit-copy]');
  ok(Math.abs(made[1] - seen[1]) <= 100 && made[1] < 250, 'beside where the source is seen', [seen, made]);
  ok((await said(tab)).includes('lies on the page by itself'), 'it is said', await said(tab));
  await tab.reload();
  ok(String(await sizeAt(tab, '[data-edit-copy]')) === String(made), 'there after a reload', [made, await sizeAt(tab, '[data-edit-copy]')]);
});

test('I-2 a duplicate of a moved duplicate takes all that is in it along', async b => {
  const tab = await b.first();
  await tab.open(page('nest', '<div class="c" data-edit="card"><button data-edit="btn">Add</button></div>', { css: '.c{position:relative;width:200px;height:120px;margin:40px;background:#eee}button{margin:30px 8px 0}' }));
  await tab.choose('btn'); await tab.press('Duplicate');
  await tab.choose('card'); await tab.press('Duplicate'); await tab.field('Sideways', 320); await tab.field('Up/down', 20);
  await tab.press('Duplicate');
  const out = await inFrame(tab, `return [...d.querySelectorAll('[data-edit-copy]')].filter(e => e.matches('.c')).flatMap(c => { const o = c.getBoundingClientRect(), list = [...c.querySelectorAll('button')];
    return [list.length, ...list.map(x => { const r = x.getBoundingClientRect(); return r.x >= o.x && r.right <= o.right + 1 && r.y >= o.y && r.bottom <= o.bottom + 1; })]; })`);
  same(out.map(Number), [2, 1, 1, 2, 1, 1], 'both buttons are inside each duplicated card');
});

test('I-3 I-5 where a duplicate would look different, none is made, and it says why', async b => {
  const tab = await b.first();
  const kinds = [
    ['fixed', '<div data-edit="box"><p data-edit="t">words</p><span class="h" data-edit="help">HELP</span></div>', 'div{margin:40px;width:300px;height:120px;background:#eee}.h{position:fixed;right:10px;bottom:10px}', 'box'],
    ['anchored', '<div class="o" data-edit="outer"><div class="i" data-edit="inner"><p data-edit="t">words</p><span class="b" data-edit="badge">NEW</span></div></div>',
      '.o{position:relative;width:300px;height:200px;margin:40px}.i{margin:40px 0 0 3px;width:200px;height:100px;background:#cde}.b{position:absolute;top:6px;right:6px}', 'inner'],
  ];
  for (const [name, body, css, part] of kinds) {
    await tab.open(page(name, body, { css }));
    await tab.choose(part);
    const names = await nameList(tab);
    await tab.press('Duplicate');
    ok(await copiesIn(tab) === 0, `${name}: a duplicate is left`);
    same(await nameList(tab).then(x => [x.length]), [names.length], `${name}: nothing new in the list`);
    const said = await tab.ui(`q('.hand').textContent`);
    ok(said.includes('Not duplicated'), `${name}: the reason`, said);
    ok(!Object.keys((await tab.result()).work.state.copies).length, `${name}: nothing in the result`);
  }
});

// Rules that tell a copy from its source, margins that reach out of a box, and words in a line of text
const ORDINARY = ['<header data-edit="head"><nav data-edit="nav"><ul data-edit="menu"><li data-edit="item1"><a href="#" data-edit="link1">Bread</a></li><li data-edit="item2"><a href="#" data-edit="link2">Order ahead</a></li></ul></nav></header>'
  + '<section data-edit="shop"><h2 data-edit="title">Today</h2><p data-edit="first">Loaf</p></section><div class="box" data-edit="box"><div data-edit="deep"><h3 data-edit="sub">Deep</h3></div></div>'
  + '<form data-edit="form"><label data-edit="field">Time <select><option>6:30</option><option>7:30</option></select></label><p></p></form>'
  + '<footer><ul><li><strong data-edit="col1">Visit</strong><span data-edit="line1">Open every day</span></li></ul></footer>',
  { css: 'ul{list-style:none;padding:0}li{line-height:24px}li+li a{margin-left:8px;color:red}nav{display:flex}h2{margin:30px 0 10px}h3{margin:25px 0 5px}section>:first-child{color:green}.box>:last-child{font-weight:bold}[data-edit=box]{background:#eee;width:300px}strong,footer span{line-height:25.6px}[data-edit=form]{display:flex;gap:8px}p:first-of-type{letter-spacing:1px}' }];

test('I-7 every part of an ordinary page can be duplicated', async b => {
  const tab = await b.first();
  await tab.open(page('ordinary', ...ORDINARY));
  const names = await nameList(tab), refused = [];
  ok(names.length >= 16, 'the parts', names);
  for (const [i, name] of names.entries()) {
    await tab.ui(`([...R.querySelectorAll('aside.left li button')][${i}].click(), 1)`); await sleep(60);
    await tab.press('Duplicate');
    if (await copiesIn(tab)) await tab.press('Undo'); else refused.push(name);
  }
  ok(!refused.length, `refused ${refused.length} of ${names.length}`, refused);
});

test('I-4 a part that a view does not show is not chosen there', async b => {
  const tab = await b.first();
  await tab.open(page('narrow', '<nav data-edit="menu"><a href="#" data-edit="home">Home</a></nav><p data-edit="p">words here</p>', { css: '@media(max-width:600px){nav{display:none}}', settings: { views: { desktop: 1000, phone: 390 } } }));
  await tab.choose('menu'); await tab.view('phone');
  ok(await chosenNames(tab) === '', 'still chosen', await chosenNames(tab));
  ok(!await tab.has('Duplicate'), 'and Duplicate is offered');
  if ((await nameList(tab)).includes('menu')) {
    await tab.choose('menu');
    ok(!await tab.has('Duplicate'), 'chosen from the list, Duplicate is still not offered');
  }
});

test('I-6 an arrow drawn up and to the left has a positive size and keeps its direction', async b => {
  const tab = await b.first();
  await tab.open(page('arrow', '<p data-edit="p">words here</p>'));
  await tab.press('Arrow');
  await sweep(tab, [400, 250], [200, 120]);
  const size = () => tab.ui(`['Width', 'Height'].map(n => +[...R.querySelectorAll('.line3, label')].find(l => l.firstChild?.textContent === n && l.offsetParent).querySelector('input').value)`);
  ok((await size()).every(n => n > 0), 'the size', await size());
  await tab.field('Width', 100);
  const [c] = (await tab.result()).work.state.comments;
  ok(c.w === -100 && c.h < 0, 'the arrow turned round', c);
});

/* ---------- rules for every page, on random ones (rules.mjs) ---------- */

for (const from of [1, 11]) {
  test(`page rules, pages ${from} to ${from + 9}`, async b => {
    const { found, total } = await rules(b, { dir: DIR, from, to: from + 9 });
    ok(!found.length, 'rules broken', found.slice(0, 3).map(f => `seed ${f.seed} ${f.rule}: ${f.what}`));
    ok(total.moved > 8 && total.same && total.words && total.sized, 'the runs did nothing', total);
  });
}

/* ---------- the rules of groups, against a second model ---------- */

for (let part = 0; part < 8; part++) {
  test(`group rules, runs ${part * 40 + 1} to ${part * 40 + 40}`, async b => {
    const most = await groupRules(b, { url: page(`group-${part}`, ''), from: part * 40 + 1, to: part * 40 + 40 });
    ok(most.acts > 200 && most.asked > 40 && most.grown && most.boxes && most.loaded && most.copies && most.phone, 'the runs did nothing', most);
  });
}

/* ---------- random walks ---------- */

for (const seed of [1, 2, 3]) {
  test(`walk, seed ${seed}`, async b => {
    const html = [`one${seed}`, `two${seed}`].map(n => page(`walk-${n}`, WALK_BODY, { css: WALK_CSS, settings: { id: 'walk', views: { desktop: 1000, phone: 390, tablet: 768 } } }));
    const most = await walk(b, { url: html[0], twin: html[1], seed, count: 200 });
    ok(most.edits && most.shared && most.copies, 'the walk did nothing', most);
  });
}

/* ---------- a duplicate is its source with its own changes ---------- */

const VARIED = `<main style="width:520px"><h1 data-edit="title">Fresh bread daily</h1><p data-edit="lead">Baked in the night, sold from seven, gone by noon.</p>
<button data-edit="button">Order now</button><p><span data-edit="badge">Badge</span> and <a data-edit="link" href="#">a link</a></p>
<div style="display:flex"><span data-edit="chip">All</span></div><div data-edit="card"><h3 data-edit="name">Loaf</h3><p data-edit="about">Rye and <em>salt</em></p></div></main>`;
const VARIED_CSS = 'body{font:16px/1.4 sans-serif;padding:20px 40px 900px}h1{font-size:2em;margin:0 0 10px}h3{margin:0 0 4px}button{font:inherit;background:#333;color:#fff;border:0;padding:6px 14px}'
  + '[data-edit=badge]{background:#fef08a;padding:2px 6px}[data-edit=chip]{background:#ddd;padding:4px 10px}[data-edit=card]{width:220px;background:#eee;padding:10px}';
const paint = (tab, nth, value) => tab.ui(`(() => { const i = [...R.querySelectorAll('input[type=color]')].filter(x => x.offsetParent)[${nth}]; i.value = '${value}'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); return 1; })()`);
const CHANGES = {
  nothing: async () => {},
  words: (tab, name) => tab.field('Words', `New words for the ${name}, a good many of them so that they wrap`),
  lines: async (tab, name) => { await tab.field('Words', `two\n${name}`); await tab.field('Letter size', 42); },
  letters: tab => tab.field('Letter size', 34),
  colour: tab => paint(tab, 0, '#7c2d12'),
  ground: tab => paint(tab, 1, '#99ccff'),
  size: tab => tab.field('Width', 300),
};
// All of a duplicate that can be seen, but not where it lies
const picture = tab => tab.frame(`(() => { const root = d.querySelector('[data-edit-copy]'); if (!root) return null;
  const o = root.getBoundingClientRect(), range = d.createRange(); range.selectNodeContents(root);
  const all = [root, ...root.querySelectorAll('*')], place = /^(position|top|left|right|bottom|inset|translate|margin|z-index|perspective-origin|transform-origin)/;
  return { boxes: [[o.width, o.height], ...[...all.slice(1).map(x => x.getBoundingClientRect()), ...[...range.getClientRects()].filter(r => r.width)].map(r => [r.x - o.x, r.y - o.y, r.width, r.height])],
    css: all.map((x, i) => { const c = w.getComputedStyle(x); return [...c].filter(n => !(i === 0 && place.test(n))).map(n => n + ':' + c.getPropertyValue(n)).join(';'); }) }; })()`);
const differs = (a, b) => !a || !b ? ['no duplicate', !!a, !!b] : a.css.flatMap((x, i) => { const y = new Set((b.css[i] || '').split(';')); return x.split(';').filter(n => !y.has(n)); })
  .concat(a.boxes.length !== b.boxes.length || a.boxes.some((box, i) => box.some((n, j) => Math.abs(n - b.boxes[i][j]) > 0.6)) ? [a.boxes, b.boxes] : []).slice(0, 6);

for (const [part, names] of Object.entries({ text: ['title', 'lead', 'button'], line: ['badge', 'link', 'chip'], card: ['card'] })) {
  test(`L-1 a duplicate looks the same whether its changes came before it or after: ${part}`, async b => {
    const tab = await b.first(), wrong = [];
    for (const name of names) for (const [change, act] of Object.entries(CHANGES)) {
      if ((name === 'card' && (change === 'words' || change === 'lines'))) continue;
      const pictures = [];
      for (const first of [true, false]) {
        await tab.open(page(`both-${name}-${change}-${first}`, VARIED, { css: VARIED_CSS }));
        await tab.choose(name);
        if (first) await act(tab, name);
        await tab.press('Duplicate');
        // A visible ground around words that now stand on two lines cannot be drawn as it is here
        if (first && name === 'badge' && change === 'lines') { ok(!await copiesIn(tab) && (await said(tab)).includes('Not duplicated'), 'refused and said', [name, change]); break; }
        if (!first && await copiesIn(tab)) await act(tab, name);
        pictures.push(await picture(tab));
      }
      if (!pictures.length) continue;
      const off = differs(...pictures);
      if (off.length) wrong.push([name, change, off]);
    }
    ok(!wrong.length, 'both ways round', wrong);
  });
}

test('L-4 words in a line, wrapped or broken or as wide as a fraction, are duplicated where they stand', async b => {
  const tab = await b.first(), wrong = [];
  // The line around is taller than the words' own
  const body = '<div style="width:300px"><span data-edit="head" style="line-height:1.2">Head</span></div>';
  for (const words of ['A heading so much longer than its column that it has to wrap to a second line', 'Line one\nLine two', 'A b c d e f']) {
    await tab.open(page(`lines-${words.length}`, body, { css: 'body{font:16px/1.6 sans-serif;padding:20px 40px 400px}' }));
    await tab.choose('head'); await tab.field('Words', words); await tab.press('Duplicate');
    const lines = selector => inFrame(tab, `const e = d.querySelector('${selector}'); if (!e) return null; const o = e.getBoundingClientRect(), range = d.createRange(); range.selectNodeContents(e);
      return [[o.width, o.height], ...[...range.getClientRects()].filter(r => r.width).map(r => [r.x - o.x, r.y - o.y, r.width, r.height])]`);
    const source = await lines('[data-edit=head]'), copy = await lines('[data-edit-copy]');
    if (!copy || copy.length !== source.length || copy.some((box, i) => box.some((n, j) => Math.abs(n - source[i][j]) > 0.6))) wrong.push([words, source, copy]);
  }
  ok(!wrong.length, 'as its source', wrong);
});

test('L-2 a duplicate of a card takes the changes of what is in it, as tall as they make it', async b => {
  const tab = await b.first(), wrong = [];
  const boxes = selector => inFrame(tab, `const root = d.querySelector('${selector}'); if (!root) return null; const o = root.getBoundingClientRect();
    return [root, ...root.querySelectorAll('*')].map(x => { const r = x.getBoundingClientRect(), c = w.getComputedStyle(x); return [r.x - o.x, r.y - o.y, r.width, r.height, parseFloat(c.fontSize), c.color === 'rgb(124, 45, 18)' ? 1 : 0]; })`);
  for (const change of ['words', 'letters', 'colour', 'size']) {
    await tab.open(page(`inner-${change}`, VARIED, { css: VARIED_CSS }));
    await tab.choose('name'); await CHANGES[change](tab, 'name');
    await tab.choose('card'); await tab.press('Duplicate');
    const copy = await boxes('[data-edit-copy]'), source = await boxes('[data-edit=card]');
    if (!copy || copy.some((box, i) => box.some((n, j) => Math.abs(n - source[i][j]) > 0.6))) wrong.push([change, copy, source]);
  }
  ok(!wrong.length, 'as its source', wrong);
});

test('L-3 Behind with nothing left to do says so and is no step, and the drawing tools keep their cross', async b => {
  const tab = await b.first();
  const order = () => inFrame(tab, `return [...d.querySelectorAll('[data-edit-copy]')].map(e => e.getAttribute('data-edit-copy') + ':' + w.getComputedStyle(e).zIndex)`);
  const css = 'body{padding:30px 30px 500px}[data-edit=ground]{width:400px;height:200px;background:#cde}[data-edit=card]{width:200px;height:60px;background:#fff}';
  await tab.open(page('again', '<div data-edit="ground"></div><div data-edit="card">Card</div>', { css }));
  for (const id of [1, 2]) { await tab.choose('card'); await tab.press('Duplicate'); await tab.field('Sideways', 10 * id); await tab.field('Up/down', -150 + 10 * id); }
  await tab.ui(`([...R.querySelectorAll('aside.left li button')].filter(b => b.textContent.startsWith('copy')).at(-1).click(), 1)`); await sleep(80);
  const start = await order();
  await tab.press('Behind');
  const once = await order();
  ok(String(once) !== String(start), 'it went behind the other duplicate', [start, once]);
  await tab.press('Behind');
  ok(String(await order()) === String(once) && (await said(tab)).includes('A duplicate lies above the page'), 'the page under it is named', await said(tab));
  await tab.ui(`(button('Undo').click(), 1)`); await sleep(150);
  ok(String(await order()) === String(start), 'one Undo takes back the one step', [start, await order()]);
  await tab.press('Redo');
  await tab.choose('ground'); await tab.press('In front');
  // The list now names the duplicate that went behind before the other one
  await tab.ui(`([...R.querySelectorAll('aside.left li button')].find(b => b.textContent.startsWith('copy')).click(), 1)`); await sleep(80);
  await tab.press('Behind');
  const shown = await tab.ui(`[...R.querySelectorAll('p')].filter(p => p.offsetParent).map(p => p.textContent).join(' ')`);
  ok(shown.includes('It is already there') && !shown.includes('A duplicate lies above'), 'nothing to change', shown);
  await tab.ui(`(button('Undo').click(), 1)`); await sleep(150);
  ok(await inFrame(tab, `return w.getComputedStyle(d.querySelector('[data-edit=ground]')).zIndex`) === 'auto', 'the step before it was In front', await order());

  for (const shape of ['Rectangle', 'Arrow']) {
    await tab.ui(`([...R.querySelectorAll('button')].find(b => b.ariaLabel === '${shape}').click(), 1)`); await sleep(120);
    const at = await spotOf(tab, '[data-edit=card]');
    await tab.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: at.x, y: at.y }); await sleep(100);
    const cursor = await tab.ui(`getComputedStyle(q('.over')).cursor`);
    ok(cursor === 'crosshair', `the cursor of ${shape}`, cursor);
  }
});

test('L-5 labels and badges of what has scrolled out of sight are not drawn, of what is partly seen lie on that piece', async b => {
  const tab = await b.first();
  const css = 'body{margin:0;height:3000px;font:16px sans-serif}div{position:absolute;left:40px;width:300px;height:60px}[data-edit=high]{top:40px}[data-edit=low]{top:2900px}';
  await tab.open(page('far', '<div data-edit="high">High</div><div data-edit="low">Low</div>', { css }));
  const scroll = y => inFrame(tab, `w.scrollTo(0, ${y}); return w.scrollY`).then(() => sleep(150));
  const drawn = () => tab.ui(`(() => { const o = q('.over').getBoundingClientRect(); return [...R.querySelectorAll('.tag, .mark')].filter(x => x.offsetParent).map(x => { const r = x.getBoundingClientRect();
    return [x.classList[0], x.textContent, r.top >= o.top && r.bottom <= o.bottom + 1]; }); })()`);
  for (const [name, y] of [['high', 0], ['low', 3000]]) {
    await scroll(y);
    await tab.choose(name); await tab.field('Note: what should change here', `note ${name}`);
    await tab.ui(`([...R.querySelectorAll('button')].find(b => b.ariaLabel === 'Rectangle').click(), 1)`); await sleep(100);
    await tab.press('Add in the middle');
    await tab.field('What should come here', `block ${name}`);
  }
  for (const [name, y] of [['high', 0], ['low', 3000]]) {
    await scroll(y);
    const got = await drawn();
    ok(got.length === 2 && got.every(x => x[2]) && got.some(x => x[1].includes(`block ${name}`)), `only what is at the ${name} end`, got);
  }
  await scroll(1200);
  ok(!(await drawn()).length, 'nothing from either end in the middle', await drawn());
  // The first block lies in the middle of the first screen: scrolled so that only its foot is seen
  await scroll(0);
  const foot = await tab.ui(`(() => { const s = q('.over svg rect').getBoundingClientRect(), o = q('.over').getBoundingClientRect(); return (s.bottom - o.top) / (o.height / 800) - 30; })()`);
  await scroll(Math.round(foot));
  const part = (await drawn()).filter(x => x[0] === 'tag');
  ok(part.length === 1 && part[0][2], 'a label on the piece that is seen', [foot, part]);
});

test('L-7 nothing is drawn on a bar stuck to an edge of the view, or for a block that only touches the edge', async b => {
  const tab = await b.first();
  const css = 'body{margin:0;height:3000px;font:16px sans-serif}header{position:sticky;top:0;z-index:2;height:60px;background:#333}footer{position:fixed;left:0;right:0;bottom:0;z-index:2;height:50px;background:#333}div{margin:40px;width:300px;height:100px}';
  await tab.open(page('bars', '<header></header><div data-edit="a" data-edit-group="card">A</div><div data-edit="b" data-edit-group="card">B</div><footer></footer>', { css }));
  const scroll = y => tab.frame(`(w.scrollTo(0, ${y}), w.scrollY)`).then(() => sleep(150));
  // Where each label, badge and number lies, in pixels of the view
  const drawn = () => tab.ui(`(() => { const o = q('.over').getBoundingClientRect(), f = [...R.querySelectorAll('iframe')].find(f => f.style.visibility === 'visible'), z = o.width / f.offsetWidth;
    return [...R.querySelectorAll('.tag, .mark, .num')].filter(x => x.offsetParent).map(x => { const r = x.getBoundingClientRect(); return [x.classList[0], (r.top - o.top) / z, (r.bottom - o.top) / z, f.offsetHeight]; }); })()`);
  const clear = got => got.every(([, top, bottom, high]) => top >= 59 && bottom <= high - 49);
  await tab.choose('a'); await tab.field('Note: what should change here', 'n');
  await tab.ui(`([...R.querySelectorAll('button')].find(b => b.ariaLabel === 'Rectangle').click(), 1)`); await sleep(100);
  await tab.press('Add in the middle');
  await tab.field('What should come here', 'tall');
  await tab.field('From the top', 300); await tab.field('Height', 900);
  await tab.choose('a'); await tab.field('Sideways', 10);
  // The first card is half under the top bar, and so is the upper part of the block
  await scroll(120);
  let got = await drawn();
  ok(clear(got) && ['tag', 'mark', 'num'].every(k => got.some(x => x[0] === k)), 'kept, and off the bars', got);
  await scroll(600);
  got = await drawn();
  ok(clear(got) && got.some(x => x[0] === 'tag'), 'a tall block keeps its label below the bar', got);
  // All of it under the top bar
  await scroll(1145);
  got = await drawn();
  ok(!got.some(x => x[0] === 'tag'), 'nothing of the block is seen', got);
  // Its top edge on the lower edge of the view, then just above the bottom bar
  await scroll(0);
  const high = got.length ? got[0][3] : await tab.frame('w.innerHeight');
  await tab.ui(`([...R.querySelectorAll('aside.left li button')].find(b => b.textContent.startsWith('Block')).click(), 1)`); await sleep(80);
  await tab.field('From the top', high);
  ok(!(await drawn()).some(x => x[0] === 'tag'), 'only touching', await drawn());
  await tab.field('From the top', high - 80);
  got = await drawn();
  ok(clear(got) && got.some(x => x[0] === 'tag'), 'seen by a strip', got);
});

test('L-6 a shadow root is named at the start, and a policy that refuses the styles is said in a bare line', async b => {
  const tab = await b.first();
  await tab.open(page('shadow', '<div><template shadowrootmode="open"><p>In the shadow</p></template></div><p>Out</p>'));
  ok((await tab.ui(`[...R.querySelectorAll('[role=alert]')].filter(x => x.offsetParent).map(x => x.textContent).join()`)).includes('shadow root'), 'named', '');
  const strict = path.join(DIR, 'strict.html');
  fs.copyFileSync(fileURLToPath(page('plain', '<p>Plain</p>')), strict);
  fs.writeFileSync(strict, fs.readFileSync(strict, 'utf8').replace('<head>', `<head><meta http-equiv="Content-Security-Policy" content="style-src 'self'">`));
  await tab.send('Page.navigate', { url: pathToFileURL(strict).href });
  await sleep(1500);
  const got = await tab.ev(`[!!document.querySelector('edit-layer-ui'), document.body.inert, document.body.innerText]`);
  ok(!got[0] && !got[1] && got[2].includes('refuses its styles') && got[2].includes('Plain'), 'said, and the page left as it is', got);
});

/* ---------- the tenth look ---------- */

const NAMED = '<section><div data-edit="card"><p data-edit="title">Big <b>sale</b></p><style>.none{color:green}</style><p data-edit="price">5 euro</p></div></section>';
const CARD_CSS = 'body{padding:30px 30px 500px}section{padding:40px}[data-edit=card]{width:200px;height:100px;padding:10px;background:#ddd}p{margin:0}';
const otherTexts = tab => tab.frame(`[...new Set([...d.querySelectorAll('style,script')].map(x => x.textContent))]`);
const wordsOf = (tab, selector) => tab.frame(`[...d.querySelectorAll('${selector}')].map(x => x.textContent)`);

test('M-1 words go only to the part they belong to', async b => {
  const tab = await b.first();
  await tab.open(page('belong', NAMED, { css: CARD_CSS }));
  const before = await otherTexts(tab);
  await tab.choose('price'); await tab.field('Words', '6 euro');
  await tab.choose('card'); await tab.press('Duplicate'); await tab.field('Sideways', 300);
  await tab.choose('title'); await tab.field('Words', 'New title');
  for (const when of ['made', 'reloaded']) {
    ok(String(await otherTexts(tab)) === String(before), `${when}: words went elsewhere`, await otherTexts(tab));
    const got = await wordsOf(tab, '[data-edit-copy] p');
    ok(String(got) === 'Big sale,6 euro', `${when}: the words of the duplicate`, got);
    await tab.reload();
  }
  await tab.open(page('belong-raw', '<noscript data-edit="quiet">Off</noscript><p data-edit="on">On</p>'));
  if ((await nameList(tab)).includes('quiet')) await tab.choose('quiet');
  ok(!await tab.ui(`[...R.querySelectorAll('label')].some(l => l.firstChild.textContent === 'Words' && l.offsetParent)`), 'words are offered for what shows none');
});

const relative = (tab, root, selector) => inFrame(tab, `return [...d.querySelectorAll('${root}')].flatMap(c => { const o = c.getBoundingClientRect(); return [...d.querySelectorAll('${selector}')].filter(x => c.contains(x)).map(x => { const r = x.getBoundingClientRect(), css = w.getComputedStyle(x); return [r.x - o.x, r.y - o.y, r.width, r.height, parseFloat(css.fontSize)]; }); })`);

test('M-2 M-3 a duplicate inside a duplicate lies and looks as it did, whatever becomes of the original', async b => {
  const tab = await b.first();
  await tab.open(page('inside', NAMED, { css: CARD_CSS }));
  await tab.choose('price'); await tab.field('Letter size', 18); await tab.press('Duplicate');
  await tab.field('Up/down', 40);
  const seen = async () => tab.frame(`(() => { const o = d.querySelector('[data-edit=card]').getBoundingClientRect(), r = d.querySelector('[data-edit-copy="copy:1"]').getBoundingClientRect(); return [r.x - o.x, r.y - o.y, r.width, r.height, 18]; })()`);
  const source = await seen();
  await tab.choose('card'); await tab.press('Duplicate'); await tab.field('Sideways', 300);
  const nested = async () => (await relative(tab, '[data-edit-copy="copy:2"]', '[data-edit-copy="copy:2"] p')).slice(1);
  const made = await nested();
  same(made.at(-1).slice(0, 2), source.slice(0, 2), 'where it lies in the duplicated card', 1);
  await tab.choose('price'); await tab.field('Letter size', 11);
  for (const when of ['changed', 'reloaded']) {
    const got = await nested();
    ok(got.every(x => x[4] === 18), `${when}: letters of the duplicated card`, got);
    const inside = (await tab.result()).views.desktop.parts.find(p => p.selector === 'copy:2').inside;
    ok(inside.every(x => x.size === 18), `${when}: the result`, inside);
    await tab.reload();
  }
});

test('M-4 a frame chooses only what is seen', async b => {
  const tab = await b.first();
  const rows = [1, 2, 3].map(i => `<div data-edit="r${i}" style="height:40px;width:200px;background:#cde">Row ${i}</div>`).join('');
  await tab.open(page('clipped', `<div style="height:40px;overflow:auto;width:220px">${rows}</div>${[1, 2].map(i => `<div data-edit="b${i}" style="position:absolute;top:60px;left:${i * 90 - 80}px;width:60px;height:30px;background:#333;color:#fff">B${i}</div>`).join('')}`, { css: 'body{height:400px}' }));
  await pull(tab, await spotOf(tab, '[data-edit=b2]', 2, 1.6), -200, -40);
  ok(await chosenNames(tab) === 'b1,b2', 'the frame chose', await chosenNames(tab));
});

const asksToStay = tab => tab.ev(`(() => { const e = new Event('beforeunload', { cancelable: true }); dispatchEvent(e); return e.defaultPrevented; })()`);
test('M-5 "copied" holds for what was copied and nothing else', async b => {
  const tab = await b.first(), at = margin => page('revised', '<p data-edit="a">Alpha</p>', { css: `p{margin:${margin}px;width:200px}`, settings: { id: 'revised' } });
  await tab.open(at(20));
  await tab.choose('a'); await tab.field('Sideways', 15);
  await tab.result();
  await tab.reload();
  ok(!await asksToStay(tab) && (await status(tab)).includes('Copied at'), 'the same page: copied', await status(tab));
  await tab.open(at(180), false);
  if (await tab.has('Take it')) await tab.press('Take it'); else if (await tab.has('Take the other')) await tab.press('Take the other');
  await sleep(300);
  ok(await asksToStay(tab) && !(await status(tab)).includes('Copied at'), 'another page: not copied', [await status(tab), await tab.ui(`R.textContent.slice(-300)`)]);
  // Where copying is refused: a few characters of the text are not the result
  await tab.ev(`navigator.clipboard.writeText = () => Promise.reject(new Error('no'))`);
  await tab.press('Copy for the agent'); await sleep(200);
  const by = to => tab.ui(`(() => { const o = q('textarea[readonly]'); o.focus(); o.setSelectionRange(0, ${to}); o.dispatchEvent(new Event('copy', { bubbles: true })); return 1; })()`);
  await by(5);
  ok(await asksToStay(tab), 'five characters count as copied', await status(tab));
  await by('o.value.length');
  ok(!await asksToStay(tab), 'all of it counts', await status(tab));
});

test('M-6 a duplicate in a drawing changes nothing of the drawing', async b => {
  const tab = await b.first();
  const svg = `<svg width="400" height="200"><rect data-edit="one" x="10" y="10" width="40" height="40"/><rect data-edit="two" x="80" y="10" width="40" height="40"/></svg>`;
  const fills = () => tab.frame(`[...d.querySelectorAll('body rect')].map(x => w.getComputedStyle(x).fill)`);
  const fill = () => tab.frame(`w.getComputedStyle(d.querySelector('[data-edit-copy]')).fill`);
  for (const rule of ['rect{fill:blue}rect:last-child{fill:red}', 'rect{fill:blue}rect:nth-last-child(2){fill:red}', 'rect{fill:blue}']) {
    await tab.open(page('last', svg, { css: rule }));
    const was = String(await fills());
    await tab.choose('one'); await tab.press('Duplicate');
    ok(String(await fills()) === was, `${rule}: the drawing was changed`, await fills());
    ok(await copiesIn(tab) === 1 && await fill() === was.split(/,(?=rgb)/)[0], `${rule}: a duplicate like its source`, [await copiesIn(tab), was]);
    await takenAgain(tab, rule);
  }
});

/* ---------- the looks after the tenth ---------- */

test('N-1 no duplicate where something that belongs to it would be cut off', async b => {
  const tab = await b.first();
  const body = '<div data-edit="card" style="overflow:hidden;width:200px;height:90px;background:#ddd"><span data-edit="chip" style="display:inline-block;background:#fa0;width:60px;height:30px">NEW</span></div>';
  for (const [by, made] of [[20, 1], [240, 0]]) {
    await tab.open(page('clip', body, { css: 'body{padding:30px 30px 500px}' }));
    await tab.choose('chip'); await tab.press('Duplicate'); await tab.field('Sideways', by);
    await tab.choose('card'); await tab.press('Duplicate');
    ok(await copiesIn(tab) === 1 + made, `moved by ${by}: duplicates`, await copiesIn(tab));
    if (!made) ok((await tab.ui(`q('.hand').textContent`)).includes('would be cut off'), 'said', await tab.ui(`q('.hand').textContent`));
  }
  // A part that was only moved is cut in the copy as in its source
  await tab.open(page('clip', body, { css: 'body{padding:30px 30px 500px}' }));
  await tab.choose('chip'); await tab.field('Up/down', 75);
  await tab.choose('card'); await tab.press('Duplicate');
  ok(await copiesIn(tab) === 1, 'the same cut: made', await copiesIn(tab));
});

test('N-2 a duplicate in a drawing restyles nothing there, by whatever a rule computes to', async b => {
  const tab = await b.first(), svg = '<svg width="400" height="200"><rect data-edit="one" x="10" y="10" width="40" height="40"/><rect data-edit="two" x="80" y="10" width="40" height="40"/></svg>';
  const two = () => tab.frame(`(() => { const x = d.querySelector('[data-edit=two]'), css = w.getComputedStyle(x), r = x.getBoundingClientRect(); return [r.x, r.y, r.width, r.height, ...[...css].map(n => css.getPropertyValue(n))].join(); })()`);
  for (const rule of ['rect:last-child{stroke-width:10px}', 'rect:last-child{transform:translate(35px,20px)}', 'rect:last-child{stroke-dasharray:6 4}', 'rect:last-child{d:none;rx:8px}']) {
    await tab.open(page('last-all', svg, { css: rule }));
    const was = await two();
    await tab.choose('one'); await tab.press('Duplicate');
    ok(await copiesIn(tab) === 1 && await two() === was, `${rule}: made, and nothing restyled`, await copiesIn(tab));
  }
});

test('N-3 what comes in names only what the layer itself could have made', async b => {
  const tab = await b.first();
  const body = '<div data-edit="box"><p data-edit="a" class="x">A</p><p data-edit="b">B</p></div><p data-edit="gone" style="display:none">Gone</p><object data-edit="obj">Fallback</object><select><option data-edit="opt">One</option></select><p data-edit="plain">Plain</p>';
  await tab.open(page('forged', body));
  await tab.choose('plain'); await tab.field('Words', 'Reworded');
  const result = await tab.result();
  const state = result.work.state;
  for (const name of ['gone', 'obj', 'opt']) { state.shared[`[data-edit="${name}"]`] = { text: 'FORGED' }; result.work.quotes[`[data-edit="${name}"]`] = { gone: 'Gone', obj: 'Fallback', opt: 'One' }[name]; }
  state.stacks.desktop['[data-edit="box"]'] = ['[data-edit="b"]', '[data-edit="a"]'];
  Object.assign(result.work.quotes, { '[data-edit="box"]': 'AB', '[data-edit="a"]': 'A', '[data-edit="b"]': 'B' });
  await tab.ev('localStorage.clear()'); await tab.reload(); await tab.load(result);
  const said = await alertText(tab);
  if (await tab.has('Take the other')) await tab.press('Take the other');
  await sleep(300);
  const got = await tab.frame(`[[...d.querySelector('[data-edit=box]').children].map(x => x.textContent).join(), ...['gone', 'obj', 'opt', 'plain'].map(n => d.querySelector('[data-edit=' + n + ']').textContent)]`);
  ok(String(got) === 'A,B,Gone,Fallback,One,Reworded', 'written', got);
  for (const words of ['gone: it is not shown here', 'opt: it is not shown here', 'obj: its words cannot be changed here', 'box: the order inside']) ok(said.includes(words), `named: ${words}`, said);
});

test('N-4 a reload alone does not undo "copied" where the page gives no date of its own', async b => {
  const tab = await b.first();
  await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: `Object.defineProperty(Document.prototype, 'lastModified', { get: () => new Date().toLocaleString('en-US').replace(',', '') })` });
  await tab.open(page('undated', '<p data-edit="a">Alpha</p>'));
  await tab.choose('a'); await tab.field('Sideways', 15);
  await tab.result(); await sleep(1100); await tab.reload();
  ok(!await asksToStay(tab) && (await status(tab)).includes('Copied at'), 'copied', await status(tab));
});

test('N-5 a duplicate stays when the box of its source is hidden', async b => {
  const tab = await b.first();
  await tab.open(page('own-life', '<div data-edit="sec"><p data-edit="card" style="width:80px;background:#ddd">Card <b>bold</b></p></div>', { css: 'body{padding:30px 30px 500px}' }));
  await tab.choose('card'); await tab.press('Duplicate'); await tab.field('Sideways', 300);
  await tab.choose('sec'); await tab.press('Hide');
  for (const when of ['hidden', 'reloaded']) {
    const got = await tab.frame(`[...d.querySelectorAll('[data-edit-copy], [data-edit-copy] *, [data-edit=card]')].map(x => w.getComputedStyle(x).visibility).join()`);
    ok(got === 'hidden,visible,visible', `${when}: the source hidden, the duplicate and its words seen`, got);
    await tab.reload();
  }
});

test('N-6 a duplicate in a drawing is not compared again while it is dragged', async b => {
  const tab = await b.first();
  await tab.open(page('asked-once', '<svg width="400" height="200"><rect data-edit="one" x="10" y="10" width="40" height="40"/><rect data-edit="two" x="80" y="10" width="40" height="40"/></svg>'));
  // Only the comparison of a new duplicate reads what stands before an element
  await tab.frame(`(w.asked = 0, w.real = w.getComputedStyle.bind(w), w.getComputedStyle = (x, p) => (p === '::before' && w.asked++, w.real(x, p)))`);
  const asked = () => tab.frame(`[w.asked, w.asked = 0][0]`);
  await tab.choose('one'); await tab.press('Duplicate');
  ok(await asked() > 0, 'asked when made');
  await pull(tab, await spotOf(tab, '[data-edit-copy]', 0.5, 0.5), 60, 40);
  await tab.field('Sideways', 90);
  ok(await asked() === 0 && await copiesIn(tab) === 1, 'not asked on a step');
});

/* ---------- what was done is taken in again ---------- */

// The work is loaded into a fresh page, which has open only the views that a fresh page has: nothing is said,
// and the result is the same but for when the page was saved
async function takenAgain(tab, what) {
  const bare = r => { const { check, page, ...rest } = r; return JSON.stringify(rest); };
  const made = await tab.result();
  await tab.ev('localStorage.clear()'); await tab.reload(); await tab.load(made);
  const alert = await alertText(tab);
  ok(!alert, `${what}: said`, alert);
  if (alert) return made;
  const again = await tab.result();
  ok(bare(again) === bare(made), `${what}: the same result`, [bare(made).slice(0, 700), bare(again).slice(0, 700)]);
  return made;
}

test('P-1 emptied words of a part that is then duplicated', async b => {
  const tab = await b.first();
  await tab.open(page('emptied', '<div data-edit="card" style="width:200px;background:#ddd"><h3 data-edit="title">Title</h3><p data-edit="text">Text</p></div>', { css: 'body{padding:30px 30px 500px}h3{margin:0}' }));
  await tab.choose('title'); await tab.field('Words', '');
  await tab.choose('card'); await tab.press('Duplicate');
  ok(await copiesIn(tab) === 1, 'duplicated');
  await takenAgain(tab, 'emptied');
});

test('P-2 work on a part that only the tablet shows', async b => {
  const tab = await b.first();
  await tab.open(page('tablet-only', '<p data-edit="all">All</p><p data-edit="tab" class="tab">Tablet promo</p>', { css: '.tab{display:none}@media (min-width:600px) and (max-width:900px){.tab{display:block}}body{padding-bottom:500px}', settings: { views: { desktop: 1200, phone: 390 } } }));
  await tab.press('Add tablet'); await sleep(500);
  await tab.choose('tab'); await tab.field('Words', 'New promo'); await tab.field('Sideways', 20);
  await tab.field('Note: what should change here', 'Keep this');
  await takenAgain(tab, 'tablet only');
});

test('P-3 a change to repeats writes nothing that does not apply to one of them', async b => {
  const tab = await b.first();
  await tab.open(page('uneven', '<ul><li data-edit="t1" data-edit-group="t">Words</li><li data-edit="t2" data-edit-group="t" style="height:30px"><svg width="20" height="20"><rect width="20" height="20"/></svg></li></ul>'));
  await tab.choose('t1'); await tab.field('Letter size', 24);
  if (await tab.has('All 2')) { await tab.press('All 2'); await tab.press('OK'); }
  const made = await takenAgain(tab, 'letters');
  ok(!made.work.state.edits.desktop['[data-edit="t2"]'] && !made.views.desktop.parts.some(p => p.name === 't2'), 'nothing for the one without words', made.work.state);
});

test('P-4 "In front" on a drawing that stands in the page', async b => {
  const tab = await b.first();
  await tab.open(page('root-svg', '<p data-edit="words" style="width:200px;height:60px;margin:0;background:#fe0">Words</p><svg data-edit="art" width="200" height="60" style="display:block;margin-top:-30px"><rect width="200" height="60" fill="#c33"/></svg><div style="margin-top:-90px;position:relative;height:60px;width:100px;background:#33c" data-edit="over">Over</div>', { css: 'body{padding:30px 30px 500px}' }));
  await tab.choose('art'); await tab.press('In front');
  const z = await tab.frame(`[w.getComputedStyle(d.querySelector('[data-edit=art]')).zIndex, w.getComputedStyle(d.querySelector('[data-edit=art]')).position]`);
  ok(z[0] !== 'auto' && z[1] === 'relative', 'in front', z);
  await takenAgain(tab, 'front');
});

test('P-5 a duplicate in a drawing restyles nothing there, whatever is removed, ordered or hidden', async b => {
  const tab = await b.first();
  const fills = () => tab.frame(`[...d.querySelectorAll('[data-edit=art] [data-edit]')].map(x => w.getComputedStyle(x).fill).join()`);
  const art = '<svg data-edit="art" width="300" height="100"><circle data-edit="c" cx="30" cy="30" r="20"/><rect data-edit="r" x="80" y="10" width="40" height="40"/><text data-edit="s" x="150" y="40">x</text></svg>';
  await tab.open(page('neighbours', art, { css: 'body{padding:30px 30px 500px}circle{fill:#00f}circle:nth-last-child(2){fill:#f00}svg:has(>rect+rect) circle{fill:#0f0}' }));
  await tab.choose('c'); await tab.press('In front');
  const was = await fills();
  await tab.choose('r'); await tab.press('Duplicate'); await tab.choose('c'); await tab.press('Duplicate');
  ok(await copiesIn(tab) === 2 && await fills() === was, 'made, and nothing restyled', [await copiesIn(tab), was, await fills()]);
  await tab.choose('copy of r'); await tab.press('Remove this copy');
  ok(await copiesIn(tab) === 1, 'the other stays');
  // It lies over the page as other duplicates do, and in depth like them; its drawing takes no press
  const over = () => tab.frame(`(() => { const c = d.querySelector('[data-edit-copy]'), r = c.getBoundingClientRect(), h = c.parentElement, o = h.getBoundingClientRect();
    return [d.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === c, d.elementsFromPoint(o.right - 2, o.bottom - 2).includes(h), w.getComputedStyle(h).zIndex]; })()`);
  await tab.choose('copy of c');
  ok(String(await over()) === 'true,false,auto', 'on top, and only itself', await over());
  await tab.press('In front'); await tab.press('Behind');
  ok((await over())[0] === true, 'not lost below the page', await over());
  await takenAgain(tab, 'neighbours');
  // Hidden with what holds its drawing, a duplicate keeps what its source did not show
  await tab.open(page('unseen', '<div data-edit="box" style="width:300px;padding:2px"><svg data-edit="art" width="300" height="100"><g data-edit="g"><rect x="10" y="10" width="40" height="40"/><rect x="60" y="10" width="40" height="40" style="visibility:hidden"/></g></svg></div>', { css: 'body{padding:30px 30px 500px}' }));
  await tab.choose('g'); await tab.press('Duplicate');
  await tab.choose('box'); await tab.press('Hide');
  const got = await tab.frame(`[...d.querySelectorAll('[data-edit-copy] rect')].map(x => w.getComputedStyle(x).visibility).join()`);
  ok(got === 'visible,hidden', 'as its source', got);
});

test('P-6 a duplicate in a drawing is sized in the drawing\'s scale, and a sized part is duplicated as it is', async b => {
  const tab = await b.first(), one = '[data-edit=one]', two = '[data-edit-copy]';
  const forms = [['width="300" height="200" viewBox="0 0 300 200"', ''], ['width="600" height="200" viewBox="0 0 300 100"', ''], ['width="200" height="100" viewBox="0 0 400 200"', ''],
    ['style="width:100%;height:auto" viewBox="0 0 300 200"', ''], ['width="400" height="100" viewBox="0 0 100 100" preserveAspectRatio="none"', ''],
    ['width="600" height="300" viewBox="0 0 300 150"', 'rotate(25 40 40)'], ['width="600" height="300" viewBox="0 0 300 150"', 'scale(1.5)']];
  for (const [i, [attrs, turn]] of forms.entries()) {
    await tab.open(page(`sized-${i}`, `<div style="width:360px"><svg ${attrs}><g transform="${turn}"><rect data-edit="one" x="20" y="20" width="60" height="30"/></g></svg></div>`, { css: 'body{padding:30px 30px 500px}' }));
    const size = async s => (await tab.boxes([s]))[0].slice(2).map(Math.round);
    await tab.choose('one'); await tab.press('Duplicate');
    ok(await copiesIn(tab) === 1, `${i}: duplicated`);
    const was = await size(two), want = Math.round(was[0] * 1.5);
    await tab.choose('copy of one'); await tab.field('Width', want);
    const got = await size(two);
    ok(Math.abs(got[0] - want) <= 1.5 && (turn.startsWith('rotate') || Math.abs(got[1] - was[1]) <= 1.5), `${i}: the duplicate sized`, [was, want, got]);
    await takenAgain(tab, `${i}: sized duplicate`);
    ok(String(await size(two)) === String(got), `${i}: as large when loaded`, [got, await size(two)]);
    await tab.choose('copy of one'); await tab.press('Remove this copy');
    await tab.choose('one'); await tab.field('Width', want);
    const sized = await size(one);
    await tab.press('Duplicate');
    ok(await copiesIn(tab) === 1 && String(await size(two)) === String(sized), `${i}: the sized part duplicated`, [await copiesIn(tab), sized]);
    await takenAgain(tab, `${i}: duplicate of a sized part`);
  }
});

test('P-7 what a drawing only refers to stays for its duplicates when it is hidden', async b => {
  const tab = await b.first();
  await tab.open(page('referred', '<div data-edit="box" style="width:300px;padding:2px"><svg data-edit="art" width="300" height="100"><defs><clipPath id="cp"><rect x="0" y="0" width="300" height="100"/></clipPath><mask id="mk"><rect width="300" height="100" fill="#fff"/></mask><symbol id="sy"><rect width="30" height="30"/></symbol></defs><rect data-edit="a" x="10" y="10" width="40" height="40" clip-path="url(#cp)"/><rect data-edit="b" x="70" y="10" width="40" height="40" mask="url(#mk)"/><use data-edit="c" href="#sy" x="130" y="10"/></svg></div>', { css: 'body{padding:30px 30px 500px}' }));
  for (const n of ['a', 'b', 'c']) { await tab.choose(n); await tab.press('Duplicate'); }
  const seen = () => tab.frame(`[...d.querySelectorAll('[data-edit-copy]')].map(c => { const r = c.getBoundingClientRect(); return d.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === c; }).join()`);
  ok(await seen() === 'true,true,true', 'seen', await seen());
  await tab.choose('box'); await tab.press('Hide');
  ok(await seen() === 'true,true,true', 'still seen', await seen());
});

test('P-8 in a scrolled box the duplicate of a part of a drawing lies where its source is seen', async b => {
  const tab = await b.first();
  await tab.open(page('scrolled-drawing', '<div style="height:120px;width:600px;overflow:auto"><div style="height:400px;padding-top:100px"><svg width="300" height="200" style="display:block"><rect data-edit="one" x="10" y="10" width="60" height="30"/></svg></div></div>', { css: 'body{padding:30px 30px 500px}' }));
  await tab.frame(`(d.querySelector('div').scrollTop = 80, 1)`);
  await tab.choose('one'); await tab.press('Duplicate');
  const [a, c] = await tab.frame(`['[data-edit=one]', '[data-edit-copy]'].map(s => Math.round(d.querySelector(s).getBoundingClientRect().y))`);
  ok(Math.abs(a - c) <= 1, 'level with its source', [a, c]);
});

test('Q-1 words go only to the part they belong to: not over a part inside that was duplicated, in any view', async b => {
  const tab = await b.first();
  const body = '<section style="width:300px;padding:10px;background:#eee"><p>Read <a href="#">the terms</a> now</p></section>';
  const pick = label => tab.ui(`(() => { const b = [...R.querySelectorAll('aside.left li button')].filter(b => ${label}.test(b.textContent)); b[0].click(); return 1; })()`);
  const offered = () => tab.ui(`(() => { const i = [...R.querySelectorAll('label')].find(l => l.textContent.trim().startsWith('Words') && l.offsetParent)?.querySelector('textarea'); return !!i && !i.disabled; })()`);
  for (const [name, view, inside] of [['linked', 'desktop'], ['linked-phone', 'phone'], ['linked-inside', 'desktop', true]]) {
    await tab.open(page(name, body, { css: 'body{padding:40px 30px 400px}' }));
    await tab.ev('localStorage.clear()'); await tab.reload();
    await pick('/^Text/');
    ok(await offered(), `${name}: words are offered before`);
    await pick('/^Link/'); await tab.press('Duplicate');
    // Only the duplicate of the box around keeps one of the link
    if (inside) { await pick('/^Box/'); await tab.press('Duplicate'); await pick('/^copy of Link/'); await tab.press('Remove this copy'); }
    await tab.view(view);
    await pick('/^Text/');
    ok(!await offered(), `${name}: words are not offered`);
    await takenAgain(tab, name);
  }
});

test('Q-2 a frame takes nothing that a bar covers whole', async b => {
  const tab = await b.first();
  const rows = [1, 2, 3, 4].map(i => `<div data-edit="row${i}" style="height:40px;width:200px;background:#cde">Row ${i}</div>`).join('');
  await tab.open(page('barred', `<div style="position:sticky;top:0;height:60px;background:#eee;z-index:1">Bar</div><div style="padding:0 60px 20px 0;width:200px">${rows}</div><div style="height:900px"></div>`));
  await tab.frame('(w.scrollTo(0, 40), 1)');
  await sweep(tab, [230, 185], [150, 30]);
  ok(await chosenNames(tab) === 'row2,row3,row4', 'what is seen', await chosenNames(tab));
});

test('Q-4 a frame takes no row that the header of its own list covers whole', async b => {
  const tab = await b.first();
  const rows = [1, 2, 3, 4].map(i => `<div data-edit="row${i}" style="height:40px;background:#cde">Row ${i}</div>`).join('');
  await tab.open(page('own-header', `<div style="padding:20px"><div style="height:200px;width:200px;overflow:auto"><div style="position:sticky;top:0;height:60px;background:#eee">Head</div>${rows}<div style="height:300px"></div></div></div>`));
  await tab.frame(`(d.querySelector('div div').scrollTop = 40, 1)`);
  await sweep(tab, [240, 195], [150, 40]);
  ok(await chosenNames(tab) === 'row2,row3,row4', 'what is seen', await chosenNames(tab));
});

test('Q-5 a frame takes a row that shows beside a bar over its middle', async b => {
  const tab = await b.first();
  await tab.open(page('middle-bar', `<div style="padding:20px;width:240px"><div data-edit="one" style="height:40px;background:#cde">One</div><div data-edit="two" style="height:40px;background:#dec">Two</div></div><div style="position:fixed;left:70px;top:0;width:140px;height:200px;background:#eee">Bar</div>`));
  await sweep(tab, [280, 130], [230, 30]);
  ok(await chosenNames(tab) === 'one,two', 'both rows', await chosenNames(tab));
});

test('Q-3 an order in a drawing with a description and gradients is taken in again', async b => {
  const tab = await b.first();
  const kids = '<desc>About</desc><metadata>m</metadata><title>Art</title><linearGradient id="g"><stop/></linearGradient><clipPath id="c"><rect width="9" height="9"/></clipPath>';
  const art = `<svg width="300" height="120">${kids}<rect data-edit="a" x="10" y="10" width="80" height="60" fill="#999"/><rect data-edit="b" x="40" y="30" width="80" height="60" fill="#666"/><line data-edit="l" x1="0" y1="40" x2="200" y2="40" stroke="#000" stroke-width="8"/></svg>`;
  await tab.open(page('described', `<p>Art</p>${art}`));
  const order = () => tab.frame(`[...d.querySelectorAll('[data-edit]')].map(e => e.dataset.edit).join('')`);
  await tab.choose('a'); await tab.press('In front'); await tab.press('In front');
  ok(await order() === 'bla', 'in front of the line too', await order());
  const full = await tab.result();
  await takenAgain(tab, 'described');
  // As an earlier version saved it, with what has no place
  const old = structuredClone(full);
  old.work.state.stacks.desktop['body > svg:nth-of-type(1)'].unshift('body > svg:nth-of-type(1) > desc:nth-of-type(1)', 'body > svg:nth-of-type(1) > metadata:nth-of-type(1)');
  for (const n of ['desc', 'metadata']) old.work.quotes[`body > svg:nth-of-type(1) > ${n}:nth-of-type(1)`] = n === 'desc' ? 'About' : 'm';
  await tab.ev('localStorage.clear()'); await tab.reload(); await tab.load(old);
  // The one thing to say is that the file was changed by hand
  const said = await alertText(tab);
  ok(!/not shown|no longer|another/.test(said), 'nothing does not match', said);
  if (await tab.has('Take the other')) await tab.press('Take the other');
  ok(await order() === 'bla', 'in that order', await order());
});

test('Q-6 a frame past the edge of the view takes nothing that was never on the screen, and keeps what scrolled out', async b => {
  const tab = await b.first();
  const rows = [...Array(60)].map((_, i) => `<div data-edit="r${i + 10}" style="height:40px;width:200px;background:#cde">r</div>`).join('');
  await tab.open(page('past-edge', `<div style="padding:0 100px 0 20px;width:200px">${rows}</div>`));
  const h = await tab.frame('w.innerHeight'), names = (n) => [...Array(n)].map((_, i) => `r${i + 10}`);
  await sweep(tab, [260, h - 100], [150, h + 60]);
  const first = Math.floor((h - 100) / 40), got = await chosenNames(tab);
  ok(got === names(Math.ceil(h / 40)).slice(first).join(), 'only what is on the screen', got);
  // Held at the edge, the page scrolls under the frame: what left at the top stays chosen
  await tab.key('Escape');
  const at = await tab.ev(`(() => { const f = [...document.querySelector('edit-layer-ui').shadowRoot.querySelectorAll('iframe')].find(f => f.style.visibility === 'visible'),
    F = f.getBoundingClientRect(); return { x: F.x, y: F.y, z: F.width / f.offsetWidth }; })()`);
  const send = (type, x, y, buttons = 1) => tab.send('Input.dispatchMouseEvent', { type, x: at.x + x * at.z, y: at.y + y * at.z, button: 'left', buttons, clickCount: 1 });
  await send('mousePressed', 260, 10);
  await send('mouseMoved', 200, h / 2); await send('mouseMoved', 150, h - 4);
  await sleep(1500);
  await send('mouseReleased', 150, h - 4, 0);
  await sleep(150);
  const by = await tab.frame('w.scrollY'), kept = await chosenNames(tab);
  ok(by > 100, 'the page scrolled', by);
  ok(kept === names(Math.ceil((h - 4 + by) / 40)).join(), 'all that the frame went over', [by, kept]);
});

/* ---------- run ---------- */

// An argument is the start of a name, or "2/3" for the second third of all
const only = process.argv[2], third = /^(\d+)\/(\d+)$/.exec(only ?? '');
const todo = cases.filter((c, i) => third ? i % third[2] === third[1] - 1 : !only || c.name.startsWith(only));
let next = 0, failed = 0;
const started = Date.now();
await Promise.all(Array.from({ length: Math.min(4, todo.length) }, async () => {
  while (next < todo.length) {
    const { name, fn } = todo[next++];
    let browser, clock;
    try {
      browser = await launch();
      await Promise.race([fn(browser), new Promise((_, no) => clock = setTimeout(() => no(new Error('took more than 90 seconds')), 90000))]);
      console.log(`ok   ${name}`);
    } catch (e) {
      failed++;
      console.log(`FAIL ${name}\n     ${e.message.slice(0, 1500)}`);
    } finally {
      clearTimeout(clock);
      await browser?.close();
    }
  }
}));
console.log(`${todo.length - failed} passed, ${failed} failed, ${Math.round((Date.now() - started) / 1000)} s`);
process.exitCode = failed || !todo.length ? 1 : 0;
