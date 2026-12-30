// A random walk: a few hundred acts by the buttons and fields of the layer, a fresh page that loads the
// result after every tenth, and everything undone at the end. The seed says which walk
const sleep = ms => new Promise(r => setTimeout(r, ms));

export const WALK_BODY = `<section data-edit="intro"><h1 data-edit="title">Fresh bread</h1><p data-edit="lead">Every morning, baked before the town wakes up and sold while it lasts</p></section>
<div class="row">${[1, 2, 3, 4].map(i => `<div data-edit="card-${i}" data-edit-group="card"><b data-edit="name-${i}">Loaf ${i}</b><p data-edit="price-${i}">${i} euro</p></div>`).join('')}</div>
<div class="mid"><button data-edit="buy">Buy</button><a data-edit="more">More about us</a></div>
<div class="turned"><p data-edit="slant">Turned</p></div>
<svg width="360" height="160" viewBox="0 0 180 80" data-edit="art"><g data-edit="pile"><rect data-edit="red" x="10" y="10" width="60" height="40" fill="#c33"/>
<rect data-edit="green" x="30" y="20" width="60" height="40" fill="#3a3"/><circle data-edit="dot" cx="80" cy="40" r="20" fill="#33c"/></g><text data-edit="sign" x="110" y="40">open</text></svg>
<table><tr><td data-edit="cell-a">One</td><td data-edit="cell-b">Two</td></tr></table><p data-edit="foot">The end</p>`;
export const WALK_CSS = `section{margin:0 auto;max-width:520px;text-align:center}.row{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;position:relative}
.row>div{width:200px;background:#ddd}.mid{display:flex;justify-content:center;align-items:center;gap:8px;margin:20px}.turned{margin:30px;width:120px;transform:rotate(30deg)}
.turned p{background:#cde;height:30px}table{margin:10px auto}td{border:1px solid #999;padding:4px}`;

const rng = seed => () => {
  seed = seed + 0x6d2b79f5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
const KINDS = { pick: 14, move: 10, size: 8, words: 5, colour: 4, letter: 2, order: 6, hide: 2, duplicate: 3, drop: 1, scope: 12, view: 6, reset: 2, undo: 5, redo: 3, note: 2, keep: 1, home: 1 };
const TOTAL = Object.values(KINDS).reduce((a, b) => a + b);

function acts(seed, n) {
  const next = rng(seed);
  return Array.from({ length: n }, () => {
    let at = next() * TOTAL;
    const kind = Object.keys(KINDS).find(k => (at -= KINDS[k]) < 0);
    return [kind, Math.floor(next() * 1000), Math.floor(next() * 121) - 60, Math.floor(next() * 1000)];
  });
}

// Runs in the page
const AGENT = `window.__act = ([kind, i, a, j]) => {
  const R = document.querySelector('edit-layer-ui').shadowRoot, shown = e => e && e.offsetParent && !e.disabled;
  const button = n => [...R.querySelectorAll('button')].find(b => (b.textContent === n || b.ariaLabel === n) && shown(b));
  const press = n => button(n)?.click();
  const labelled = n => [...R.querySelectorAll('label, .line3')].find(l => l.firstChild?.textContent === n && l.offsetParent)?.querySelector('input, textarea');
  const set = (f, value, ...events) => { if (!shown(f)) return; f.value = value; for (const e of events) f.dispatchEvent(new Event(e)); };
  if (kind === 'pick') { const list = [...R.querySelector('aside.left ul').querySelectorAll('button')]; list[i % list.length]?.click(); }
  else if (kind === 'move') set(labelled(i % 2 ? 'Sideways' : 'Up/down'), a, 'change');
  else if (kind === 'size') { const f = labelled(i % 2 ? 'Width' : 'Height'); if (shown(f)) set(f, Math.max(8, Math.round(Number(f.value) + a)), 'change'); }
  else if (kind === 'words') set(labelled('Words'), i % 7 ? 'w' + j : 'a rather long line of words that wraps ' + j, 'input', 'change');
  else if (kind === 'colour') set([...R.querySelectorAll('input[type=color]')][i % 2], '#' + (0x100000 + j * 991).toString(16).slice(0, 6), 'input', 'change');
  else if (kind === 'letter') set(R.querySelector('input[type=number][aria-label="Letter size"]'), 10 + i % 20, 'input', 'change');
  else if (kind === 'order') press(i % 2 ? 'In front' : 'Behind');
  else if (kind === 'hide') press('Hide');
  else if (kind === 'duplicate') { if (R.querySelectorAll('aside.left ul button').length < 80) press('Duplicate'); }
  else if (kind === 'drop') press('Remove this copy');
  else if (kind === 'reset') press('Reset this part');
  else if (kind === 'home') press('Reset position');
  else if (kind === 'undo') press('Undo');
  else if (kind === 'redo') press('Redo');
  else if (kind === 'note') set(labelled('Note: what should change here'), 'note ' + j, 'input', 'change');
  else if (kind === 'keep') { const f = [...R.querySelectorAll('input[type=checkbox]')].find(shown); f?.click(); }
  else if (kind === 'view') { const list = [...R.querySelectorAll('[data-view]')]; list[i % list.length].click(); }
  else if (kind === 'scope') {
    const radios = () => [...R.querySelectorAll('input[name=scope]')].filter(shown);
    if (!radios().length) press('Change');
    const list = radios();
    if (!list.length) return;
    const radio = list[i % list.length];
    radio.click();
    if (radio.value === 'some') set([...R.querySelectorAll('input[type=text]')].find(f => f.parentElement.firstChild.textContent.startsWith('Numbers') && shown(f)), j % 3 ? '1, 3' : '2-4', 'change');
    press('OK');
  }
};
window.__snap = () => [...document.querySelector('edit-layer-ui').shadowRoot.querySelectorAll('iframe')].map(f => {
  const d = f.contentDocument, w = f.contentWindow;
  // Boxes that scroll inside the page too: choosing a part may have scrolled them
  for (const e of [d.scrollingElement, ...d.querySelectorAll('body, body *')]) if (e.scrollLeft || e.scrollTop) e.scrollTo({ left: 0, top: 0, behavior: 'instant' });
  return { width: f.clientWidth, parts: [...d.body.querySelectorAll('*')].filter(e => !/^(script|style|br)$/i.test(e.tagName)).map(e => {
    const r = e.getBoundingClientRect(), css = w.getComputedStyle(e);
    return [(e.getAttribute('data-edit') || e.getAttribute('data-edit-copy') || e.tagName) + ' ' + [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim().slice(0, 60),
      [css.zIndex, css.visibility, css.color, css.backgroundColor, css.fontSize, css.fill].join(), r.x, r.y, r.width, r.height];
  }) };
}).sort((a, b) => a.width - b.width);`;

// Where two results differ, or null. Numbers may differ by the last place they are rounded to
function unlike(a, b, at) {
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) > 0.15 ? `${at}: ${a} / ${b}` : null;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return a === b ? null : `${at}: ${JSON.stringify(a)} / ${JSON.stringify(b)}`;
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = unlike(a[k], b[k], `${at}.${k}`); if (d) return d; }
  return null;
}

// Where two snapshots differ, or null
function differ(a, b) {
  for (const [i, view] of a.entries()) {
    const other = b[i];
    if (other?.width !== view.width) return `views ${a.map(v => v.width)} / ${b.map(v => v.width)}`;
    const n = Math.max(view.parts.length, other.parts.length);
    for (let k = 0; k < n; k++) {
      const p = view.parts[k], q = other.parts[k];
      if (!p || !q || p[0] !== q[0] || p[1] !== q[1] || [2, 3, 4, 5].some(c => Math.abs(p[c] - q[c]) > 1)) return `width ${view.width}, part ${k}: ${JSON.stringify(p)} / ${JSON.stringify(q)}`;
    }
  }
  return null;
}

// `url` and `twin` show the same page from two files
export async function walk(browser, { url, twin, seed, count = 300 }) {
  const first = await browser.first();
  await first.open(url);
  const second = await browser.another(first);
  await second.open(twin);
  const install = async tab => { await tab.ev(AGENT); };
  await install(first);
  let last = null;
  const fail = (at, what) => { throw Object.assign(new Error(`seed ${seed}, after act ${at}: ${what}`), { result: last }); };
  const result = async tab => { const r = await tab.result(); return { r, snap: (await tab.ev('window.__snap()')) }; };
  // The twin shows the views that the walk has, so that the untouched page is compared view by view
  const untouched = await result(first);
  const list = acts(seed, count), most = {};
  for (let at = 0; at < count; at += 10) {
    const some = list.slice(at, at + 10);
    await first.ev(`${JSON.stringify(some)}.forEach(window.__act)`);
    await sleep(30);
    if (await first.ui(`!!q('[role=alert]:not([hidden])')`)) fail(at + 10, `a question or warning: ${await first.ui(`q('[role=alert]:not([hidden])').textContent`)}`);
    const now = await result(first), work = (last = now.r).work.state, sum = name => Object.values(work[name]).reduce((n, x) => n + Object.keys(x).length, 0);
    for (const [k, v] of Object.entries({ edits: sum('edits'), reach: sum('reach'), stacks: sum('stacks'), shared: Object.keys(work.shared).length, copies: work.copies.length })) most[k] = Math.max(most[k] || 0, v);
    await second.ev('localStorage.clear()'); await second.reload(); await install(second);
    await second.load(now.r);
    const asked = await second.ui(`q('[role=alert]:not([hidden])')?.textContent || ''`);
    if (asked) fail(at + 10, `loading asks: ${asked}`);
    const loaded = await result(second);
    const d = differ(now.snap, loaded.snap);
    if (d) fail(at + 10, `loaded page differs, ${d}`);
    const r = unlike({ ...now.r, page: 0, check: 0 }, { ...loaded.r, page: 0, check: 0 }, 'result');
    if (r) fail(at + 10, r);
  }
  await first.ui(`(() => { for (let i = 0; i < 1100; i++) q('button[aria-label="Undo"]').click(); return 1; })()`);
  const end = await result(first);
  const d = differ(untouched.snap, end.snap);
  if (d) fail(count, `all undone differs from the untouched page, ${d}`);
  return most;   // the most that the work held, so that a walk that does nothing is seen
}
