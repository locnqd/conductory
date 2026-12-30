// A random walk: a few hundred acts by the buttons, fields and pointer of the layer, with a second tab
// that writes now and then. After every tenth the result is compared, number by number and word by word,
// with what stands on the page, and a fresh page loads it; at the end everything is undone. The seed says
// which walk
const sleep = ms => new Promise(r => setTimeout(r, ms));

export const WALK_BODY = `<section data-edit="intro"><h1 data-edit="title">Fresh bread</h1><p data-edit="lead">Every morning, baked before the town wakes up and sold while it lasts</p></section>
<div class="row">${[1, 2, 3, 4].map(i => `<div data-edit="card-${i}" data-edit-group="card"><b data-edit="name-${i}">Loaf ${i}</b><p data-edit="price-${i}">${i} euro</p></div>`).join('')}</div>
<div class="mid"><button data-edit="buy">Buy</button><a data-edit="more">More about us</a></div>
<div class="turned"><p data-edit="slant">Turned</p></div>
<svg width="360" height="160" viewBox="0 0 180 80" data-edit="art"><g data-edit="pile"><rect data-edit="red" x="10" y="10" width="60" height="40" fill="#c33"/>
<rect data-edit="green" x="30" y="20" width="60" height="40" fill="#3a3"/><circle data-edit="dot" cx="80" cy="40" r="20" fill="#33c"/></g><text data-edit="sign" x="110" y="40">open</text></svg>
<table><tr><td data-edit="cell-a">One</td><td data-edit="cell-b">Two</td></tr></table><p data-edit="foot">The end</p><div style="height:700px"></div>`;
export const WALK_CSS = `section{margin:0 auto;max-width:520px;text-align:center}.row{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;position:relative}
.row>div{width:200px;background:#ddd}.mid{display:flex;justify-content:center;align-items:center;gap:8px;margin:20px}.turned{margin:30px;width:120px;transform:rotate(30deg)}
.turned p{background:#cde;height:30px}table{margin:10px auto}td{border:1px solid #999;padding:4px}`;

const rng = seed => () => {
  seed = seed + 0x6d2b79f5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
const KINDS = { pick: 14, move: 10, size: 8, words: 5, colour: 4, letter: 2, order: 6, hide: 2, duplicate: 3, drop: 1, scope: 12, view: 6, reset: 2, undo: 5, redo: 3, note: 2, keep: 1, home: 1, drag: 8, draw: 2, type: 3, align: 4, other: 1 };
// These are done by the pointer, the keys and another tab, from here; the others inside the page
const OUTSIDE = ['drag', 'draw', 'type', 'other'];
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
  // Acts begin on a scrolled page now and then
  if (j % 4 === 0) [...R.querySelectorAll('iframe')].find(f => f.style.visibility === 'visible')?.contentWindow.scrollTo(0, j % 400);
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
  else if (kind === 'align') {
    const list = [...R.querySelector('aside.left ul').querySelectorAll('button')];
    if (!list.length) return;
    list[i % list.length].click();
    for (const k of [j, j * 7 + 1, ...(j % 2 ? [j * 13 + 5] : [])]) [...R.querySelector('aside.left ul').querySelectorAll('button')][k % list.length]?.dispatchEvent(new MouseEvent('click', { shiftKey: true, bubbles: true }));
    press(['Left', 'Centre', 'Right', 'Top', 'Middle', 'Bottom', 'Equal gaps across', 'Equal gaps down'][j % 8]);
  }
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

// A point on screen to take hold of: the corner of the chosen part, a part, or anywhere on the canvas
const POINT = `window.__point = (i, j, anywhere) => {
  const R = document.querySelector('edit-layer-ui').shadowRoot, f = [...R.querySelectorAll('iframe')].find(f => f.style.visibility === 'visible');
  const F = f.getBoundingClientRect(), stage = f.closest('main')?.getBoundingClientRect() || F, z = F.width / f.offsetWidth;
  const grip = [...R.querySelectorAll('.grip')].find(g => !g.hidden && g.offsetParent);
  let x, y;
  if (anywhere) { x = F.x + (i % 100) / 100 * F.width; y = F.y + (j % 100) / 100 * Math.min(F.height, 700); }
  else if (grip && i % 3 === 0) { const g = grip.getBoundingClientRect(); x = g.x + g.width / 2; y = g.y + g.height / 2; }
  else {
    const all = [...f.contentDocument.querySelectorAll('[data-edit],[data-edit-copy]')];
    const r = all[i % all.length].getBoundingClientRect();
    x = F.x + (r.x + r.width / 2) * z; y = F.y + (r.y + r.height / 2) * z;
  }
  return x > Math.max(F.left, stage.left) + 2 && x < Math.min(F.right, stage.right) - 2 && y > Math.max(F.top, stage.top) + 2 && y < Math.min(F.bottom, stage.bottom, innerHeight) - 2 ? { x, y } : null;
};`;

async function drag(tab, from, dx, dy) {
  if (!from) return;
  const at = (type, x, y, buttons) => tab.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons, clickCount: 1 });
  await at('mousePressed', from.x, from.y, 1);
  for (const k of [0.5, 1]) await at('mouseMoved', from.x + dx * k, from.y + dy * k, 1);
  await at('mouseReleased', from.x + dx, from.y + dy, 0);
}

// What stands on the page, measured here and not by the layer, against every number and word of the result
const CHECK = `window.__boxes = () => {
  const out = {};
  for (const f of document.querySelector('edit-layer-ui').shadowRoot.querySelectorAll('iframe')) {
    const d = f.contentDocument;
    for (const e of [d.scrollingElement, ...d.querySelectorAll('body, body *')]) if (e.scrollLeft || e.scrollTop) e.scrollTo({ left: 0, top: 0, behavior: 'instant' });
    out[f.clientWidth] = Object.fromEntries([...d.querySelectorAll('[data-edit]')].filter(e => !e.closest('[data-edit-copy]')).map(e => { const r = e.getBoundingClientRect(); return ['[data-edit="' + e.dataset.edit + '"]', [r.x, r.y, r.width, r.height]]; }));
  }
  return out;
};
window.__check = (result, untouched) => {
  const R = document.querySelector('edit-layer-ui').shadowRoot, off = [], words = e => e.textContent.replace(/\\s+/g, '');
  const near = (a, b) => Math.abs(a - b) <= 0.6, rgb = hex => 'rgb(' + [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ') + ')';
  const box = (b, r, x = 0, y = 0) => near(b.x, r.x - x) && near(b.y, r.y - y) && near(b.w, r.width) && near(b.h, r.height);
  for (const [name, view] of Object.entries(result.views)) {
    const f = [...R.querySelectorAll('iframe')].find(f => f.clientWidth === view.width), d = f.contentDocument, w = f.contentWindow;
    const say = (p, what, got) => off.push(name + ' ' + p.name + ': ' + what + ' ' + JSON.stringify(got));
    const inside = (p, holder, list) => {
      const c = holder.getBoundingClientRect();
      for (const q of list) if (![...holder.querySelectorAll('*')].some(e => box(q.at, e.getBoundingClientRect(), c.x, c.y) && (q.text === undefined || words(e) === q.text.replace(/\\s+/g, '')))) say(p, 'nothing inside stands as ' + q.name, q);
    };
    for (const p of view.parts) {
      const e = d.querySelector(p.selector.startsWith('copy:') ? '[data-edit-copy="' + p.selector + '"]' : p.selector);
      if (!e) { say(p, 'is not on the page', p.selector); continue; }
      const r = e.getBoundingClientRect(), css = w.getComputedStyle(e), svg = e.namespaceURI.endsWith('svg');
      if (!box(p.to, r)) say(p, 'to', [p.to, r]);
      const was = untouched[view.width]?.[p.selector];
      if (was && !near(p.from.x, was[0]) + !near(p.from.y, was[1]) + !near(p.from.w, was[2]) + !near(p.from.h, was[3])) say(p, 'from', [p.from, was]);
      if (p.text !== undefined && words(e) !== p.text.replace(/\\s+/g, '')) say(p, 'text', [p.text, e.textContent]);
      if (p.size && !near(parseFloat(css.fontSize), p.size)) say(p, 'size', [p.size, css.fontSize]);
      if (p.color && (svg ? css.fill : css.color) !== rgb(p.color)) say(p, 'color', [p.color, css.color, css.fill]);
      if (p.background && !svg && css.backgroundColor !== rgb(p.background)) say(p, 'background', [p.background, css.backgroundColor]);
      if (p.hidden && css.visibility !== 'hidden') say(p, 'hidden', css.visibility);
      if (p.order && !svg && css.zIndex !== String(p.order)) say(p, 'order', [p.order, css.zIndex]);
      if (p.inside) inside(p, e, p.inside);
      // A repeat that the reach covers, that holds the size set here and is not named has that size
      const g = p.group, set = result.work.state.edits[name]?.[p.selector] || {};
      if (g && g.scope && g.scope !== 'one') {
        const all = [...d.querySelectorAll('[data-edit-group="' + g.name + '"]')], missed = (g.notFollowed || []).map(x => d.querySelector(x.selector));
        all.forEach((o, k) => {
          if (k + 1 === g.number || (g.scope === 'some' && !g.which.includes(k + 1)) || missed.includes(o)) return;
          const q = o.getBoundingClientRect();
          // One whose side came from this part, which still holds it as its own, has it as large
          const marks = result.work.state.marks[name] || {}, theirs = Object.entries(marks).find(([k]) => !k.startsWith('copy:') && d.querySelector(k) === o)?.[1] || {};
          const given = k => set[k] !== undefined && !marks[p.selector]?.[k] && theirs[k] === p.selector;
          if ((given('w') && !near(q.width, r.width)) || (given('h') && !near(q.height, r.height))) say(p, 'a repeat has another size and is not named', [k + 1, q.width, q.height, r.width, r.height]);
        });
      }
    }
  }
  // The comment blocks of the view that is shown
  const f = [...R.querySelectorAll('iframe')].find(f => f.style.visibility === 'visible'), F = f.getBoundingClientRect(), z = F.width / f.offsetWidth;
  const name = Object.keys(result.views).find(n => result.views[n].width === f.clientWidth), here = result.comments.filter(c => c.view === name);
  const shapes = [...R.querySelectorAll('svg > [data-id]')];
  if (shapes.length === here.length) here.forEach((c, k) => {
    if (c.shape === 'arrow' || c.shape === 'line') return;
    const r = shapes[k].getBBox();
    if (!near(c.x, r.x / z) || !near(c.y, r.y / z) || !near(c.w, r.width / z) || !near(c.h, r.height / z)) off.push('comment ' + k + ': ' + JSON.stringify([c, r]));
  }); else off.push('comment blocks drawn ' + shapes.length + ', in the result ' + here.length);
  return off.slice(0, 5);
};`;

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
  const install = async tab => { await tab.ev(AGENT); await tab.ev(POINT); await tab.ev(CHECK); };
  await install(first);
  const third = await browser.another(first);
  let last = null, others = 0;
  const fail = (at, what) => { throw Object.assign(new Error(`seed ${seed}, after act ${at}: ${what}`), { result: last }); };
  const result = async tab => { const r = await tab.result(); return { r, snap: (await tab.ev('window.__snap()')) }; };
  // The twin shows the views that the walk has, so that the untouched page is compared view by view
  const untouched = await result(first), places = await first.ev('window.__boxes()');
  const asked = tab => tab.ui(`q('[role=alert]:not([hidden])')?.textContent || ''`);
  const outside = async (at, [kind, i, a, j]) => {
    const point = anywhere => first.ev(`window.__point(${i}, ${j}, ${anywhere})`);
    // A tab behind the others answers the pointer only slowly
    await first.send('Page.bringToFront');
    if (kind === 'drag') await drag(first, await point(i % 11 === 0), a, (j % 81) - 40);
    else if (kind === 'draw') {
      await first.ui(`(button(${JSON.stringify(['Rectangle', 'Rounded', 'Circle', 'Arrow', 'Line'][i % 5])})?.click(), 1)`);
      await drag(first, await point(true), a, (j % 121) - 40);
      await first.ui(`(() => { const note = [...R.querySelectorAll('label')].find(l => l.firstChild.textContent === 'What should come here' && l.offsetParent)?.querySelector('textarea');
        if (note) { note.value = 'block ${j}'; note.dispatchEvent(new Event('input')); } return 1; })()`);
    } else if (kind === 'type') {
      const label = i % 4 ? 'Words' : 'Letter size';
      const there = await first.ui(`(() => { const l = [...R.querySelectorAll('label, .line3')].find(x => x.firstChild.textContent === '${label}' && x.offsetParent), f = l?.querySelector('input, textarea');
        if (!f || f.disabled) return false; f.focus(); f.select(); return true; })()`);
      if (!there) return;
      await first.key('Backspace');
      for (const letter of label === 'Words' ? 'typed ' + (j % 90) : String(9 + j % 30)) await first.type(letter);
      await first.key('Tab');
    } else {
      // Another tab of this page writes; this one asks, and either answer keeps what the other wrote
      await third.go('Page.navigate', { url }); await third.ready();
      const theirs = await asked(third);
      if (theirs) fail(at, `the kept work is asked about in a new tab: ${theirs}`);
      const mark = `OTHER ${seed}.${++others}`;
      await third.ui(`(() => { [...R.querySelectorAll('aside.left ul button')][0]?.click(); const f = [...R.querySelectorAll('label')].find(l => l.firstChild.textContent === 'Note: what should change here' && l.offsetParent).querySelector('textarea');
        f.value = '${mark}'; f.dispatchEvent(new Event('input')); f.dispatchEvent(new Event('change')); return 1; })()`);
      await third.go('Page.navigate', { url: 'about:blank' });
      await sleep(100);
      if (!/other work/i.test(await asked(first))) fail(at, `another tab wrote and nothing is asked: ${await asked(first)}`);
      await first.press(j % 2 ? 'Keep mine' : 'Take the other');
      await sleep(100);
      if (await asked(first)) fail(at, `still asked: ${await asked(first)}`);
      if (!(await first.ev(`Object.values(localStorage).join()`)).includes(mark)) fail(at, `${mark} is gone`);
    }
    await sleep(20);
  };
  const list = acts(seed, count), most = {};
  for (let at = 0; at < count; at += 10) {
    const some = list.slice(at, at + 10);
    for (const [k, act] of some.entries()) {
      if (OUTSIDE.includes(act[0])) await outside(at + k + 1, act); else await first.ev(`window.__act(${JSON.stringify(act)})`);
    }
    await sleep(30);
    if (await first.ui(`!!q('[role=alert]:not([hidden])')`)) fail(at + 10, `a question or warning: ${await first.ui(`q('[role=alert]:not([hidden])').textContent`)}`);
    const now = await result(first);
    // Chrome does not draw a tab that lies behind another one, so the blocks would still lie as before the scrolling
    await first.send('Page.bringToFront');
    await first.ev('new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(1))))');
    await sleep(60);
    const wrong = await first.ev(`window.__check(${JSON.stringify(now.r)}, ${JSON.stringify(places)})`);
    last = now.r;
    if (wrong.length) fail(at + 10, `the result does not say what stands there: ${wrong.join(' | ')}`);
    const work = (last = now.r).work.state, sum = name => Object.values(work[name]).reduce((n, x) => n + Object.keys(x).length, 0);
    for (const [k, v] of Object.entries({ edits: sum('edits'), reach: sum('reach'), stacks: sum('stacks'), shared: Object.keys(work.shared).length, copies: work.copies.length })) most[k] = Math.max(most[k] || 0, v);
    await second.ev('localStorage.clear()'); await second.reload(); await install(second);
    await second.load(now.r);
    const said = await asked(second);
    if (said) fail(at + 10, `loading asks: ${said}`);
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
