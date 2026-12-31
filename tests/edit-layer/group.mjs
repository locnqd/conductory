// What a change to a repeated part does, said a second time, in plain data and apart from the layer:
// random short runs on a group in a box, below a heading in the flow of the page, on desktop and phone.
// Its members differ in every value; all but the turned one are as wide as the box leaves them. The box
// is resized, the heading grows and shrinks, a member is duplicated and, in the middle of a run, the page
// is another one: its members in another order, one more and one fewer. After every act each member has to
// hold what this model holds, in the work and on the page. The seed says which run
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

// Classes, so that a duplicate, which takes no marks with it, looks the same
const CSS = 'body{margin:0;font:14px/20px sans-serif}h1{margin:0;font:14px/20px sans-serif}#box{width:300px;display:flow-root}p{margin:0 0 150px 60px;line-height:20px}.a{color:#000000;background:#dddddd}.b{margin-left:20px;padding:0 50px;font-size:16px;color:#111111;background:#cccccc}.c{width:200px;transform:rotate(30deg);color:#222222;background:#bbbbbb}.d{margin-left:40px;font-size:12px;color:#333333;background:#aaaaaa}';
const NAMES = ['a', 'b', 'c'], VIEWS = ['desktop', 'phone'];
// What the page gives each member untouched. The padded one is never narrower than its padding, the
// turned one takes no size
const ORIGINAL = {
  a: { h: 20, size: 14, color: '#000000', background: '#dddddd', text: 'Buy' },
  b: { h: 20, size: 16, color: '#111111', background: '#cccccc', text: 'Add' },
  c: { h: 20, size: 14, color: '#222222', background: '#bbbbbb', text: 'Pay' },
  d: { h: 20, size: 12, color: '#333333', background: '#aaaaaa', text: 'Get' },
};
const LEFT = { a: 60, b: 20, c: 60, d: 40 }, BOX = 300;
// How wide the page makes a member of its own: as wide as the box leaves it
const wide = (j, box) => j === 'c' ? 200 : (box ?? BOX) - LEFT[j];
const least = (j, p, v) => p === 'w' && j === 'b' ? Math.max(v, 100) : v;
const sized = p => p === 'w' || p === 'h';
const can = (j, p) => !(j === 'c' && sized(p));
// The other pages: who is on them, in this order
const PAGES = [['b', 'd', 'a'], ['d', 'c', 'a'], ['c', 'b', 'd']];
// The heading has one line, two or three
const HEADS = ['Shop', 'Shop\nis', 'Shop\nis\nopen'];
const lower = heading => (heading.split('\n').length - 1) * 20;

const page = names => `<!doctype html><html><head><meta charset="utf-8"><script src="edit-layer.js"></script><style>${CSS}</style></head><body><h1 data-edit="h">Shop</h1><div data-edit="box" id="box">${
  names.map(n => `<p class="${n}" data-edit="${n}" data-edit-group="x">${ORIGINAL[n].text}</p>`).join('')}</div>
<script type="application/json" id="edit-layer">{"id":"rules","views":{"desktop":1000,"phone":390}}</script></body></html>`;

/* ---------- the rules ---------- */

// In each view a member holds values (`val`, absent is as on the page) and, for each, from which member
// it came through the group (`via`, its name, '!' before it where it was not taken). `reach` says whom a
// member's later changes take along. The words, and whom they reach, are the same in every view. Nothing
// is ever dropped by itself; only a move by 0 is no move
const copy = x => JSON.parse(JSON.stringify(x));
const fresh = () => ({ val: {}, via: {} });
const start = () => ({
  names: [...NAMES], heading: undefined, copies: [],
  views: Object.fromEntries(VIEWS.map(v => [v, { mem: Object.fromEntries(NAMES.map(n => [n, fresh()])), reach: {}, box: undefined }])),
  words: { mem: Object.fromEntries(NAMES.map(n => [n, fresh()])), reach: {} },
});
const PLACE = ['dx', 'dy'], GEOMETRY = ['dx', 'dy', 'w', 'h'], LOOKS = ['w', 'h', 'size', 'color', 'background'];
const changes = (p, a, b) => PLACE.includes(p) ? (a ?? 0) !== (b ?? 0) : a !== b;
const kept = (p, v) => PLACE.includes(p) && !v ? undefined : v;
const set = (object, key, value) => { if (value === undefined) delete object[key]; else object[key] = value; };
const giver = x => x.replace(/^!/, '');

// One view as the rules see it: the words lie beside what the view holds
const flat = (m, view) => ({
  names: m.names,
  mem: Object.fromEntries(m.names.map(n => [n, { val: { ...m.views[view].mem[n].val, ...m.words.mem[n].val }, via: { ...m.views[view].mem[n].via, ...m.words.mem[n].via } }])),
  reach: copy(m.views[view].reach), wreach: copy(m.words.reach),
});
function store(m, view, f) {
  const part = o => { const { text, ...rest } = o; return [rest, text === undefined ? {} : { text }]; };
  for (const n of m.names) {
    const [val, words] = part(f.mem[n].val), [via, from] = part(f.mem[n].via);
    m.views[view].mem[n] = { val, via };
    m.words.mem[n] = { val: words, via: from };
  }
  m.views[view].reach = f.reach;
  m.words.reach = f.wreach;
}

const covered = (f, i, r) => !r || r.mode === 'one' ? [] : f.names.filter(j => j !== i && (r.mode === 'all' || r.which.includes(j)));
// Else than through the group, a member follows where neither it nor the changed one had anything
const follows = (f, j, p, had) => f.mem[j].via[p] !== undefined || (PLACE.includes(p) ? !f.mem[j].val[p] && !had : f.mem[j].val[p] === undefined && had === undefined);
function give(f, j, p, v, from) {
  const x = f.mem[j];
  if (kept(p, v) === undefined) { delete x.val[p]; delete x.via[p]; return; }
  if (can(j, p)) x.val[p] = least(j, p, v);
  x.via[p] = can(j, p) && x.val[p] === v ? from : `!${from}`;
}
function takeBack(f, j, from, words) {
  const x = f.mem[j];
  for (const p of Object.keys(x.via)) if ((p === 'text') === words && giver(x.via[p]) === from) { delete x.val[p]; delete x.via[p]; }
}
function narrow(f, i, got) {
  for (const o of f.names) {
    if (o === i || got.includes(o) || !f.wreach[o]) continue;
    const was = covered(f, o, f.wreach[o]), left = was.filter(k => k !== i && !got.includes(k));
    if (left.length !== was.length) f.wreach[o] = { mode: left.length ? 'some' : 'one', which: left };
  }
}
// The chosen reach takes what member i has that `base` had not; everybody else is as in `base`
function claim(f, base, i, words) {
  const taken = covered(f, i, (words ? f.wreach : f.reach)[i]);
  for (const j of f.names) {
    if (j === i) continue;
    const x = f.mem[j], old = base.mem[j];
    if (words) {
      set(x.val, 'text', old.val.text); set(x.via, 'text', old.via.text); set(f.wreach, j, base.wreach[j] && copy(base.wreach[j]));
      if (taken.includes(j)) { set(x.val, 'text', f.mem[i].val.text); set(x.via, 'text', f.mem[i].val.text === undefined ? undefined : i); delete f.wreach[j]; }
    } else {
      const text = x.val.text, via = x.via.text;
      f.mem[j] = copy(old); set(f.mem[j].val, 'text', text); set(f.mem[j].via, 'text', via);
      if (!taken.includes(j)) continue;
      const was = base.mem[i].val, now = f.mem[i].val;
      for (const p of new Set([...Object.keys(was), ...Object.keys(now)])) if (p !== 'text' && changes(p, was[p], now[p])) give(f, j, p, now[p], i);
    }
  }
  if (words) narrow(f, i, taken);
}
// Had the reach covered member i alone: the others give back what came from it, it keeps what came to it
function alone(f, i, words) {
  const base = copy(f);
  for (const j of f.names) if (j !== i) takeBack(base, j, i, words);
  const x = base.mem[i];
  for (const p of Object.keys(x.val)) if ((p === 'text') === words && x.via[p] === undefined) delete x.val[p];
  return base;
}
// A reach without any change left is forgotten, once the question about it is answered
function forget(f) {
  for (const i of f.names) {
    if (!Object.keys(f.mem[i].val).some(p => p !== 'text')) delete f.reach[i];
    if (f.mem[i].val.text === undefined) delete f.wreach[i];
  }
}
// The person sets `values` on member i, whose own they are from then on. Returns the state from before
// where a question opens
function own(f, i, values) {
  const words = 'text' in values, reach = words ? f.wreach : f.reach, base = copy(f), had = { ...f.mem[i].val };
  const changed = Object.keys(values).filter(p => !GEOMETRY.includes(p) || changes(p, had[p], values[p]));
  if (!changed.length) return null;
  const asked = !reach[i] && !(words && values.text === undefined);
  if (asked) {
    const one = words ? new Set(f.names.map(j => f.mem[j].val.text ?? ORIGINAL[j].text)).size > 1 : Object.keys(had).some(p => p !== 'text');
    reach[i] = { mode: one ? 'one' : 'all', which: [] };
  }
  for (const p of Object.keys(values)) set(f.mem[i].val, p, kept(p, values[p]));
  for (const p of changed) delete f.mem[i].via[p];
  const got = [];
  if (asked) claim(f, base, i, words);
  else {
    for (const j of covered(f, i, reach[i])) for (const p of changed) if (follows(f, j, p, had[p])) { give(f, j, p, values[p], i); got.push(j); }
    if (words && reach[i]) narrow(f, i, got);
  }
  return asked ? base : null;
}
// Picks a reach, as the radio buttons and the field for numbers do
function pick(f, base, i, words, mode, which, step) {
  const reach = words ? f.wreach : f.reach;
  if (mode !== reach[i].mode) { reach[i] = { mode, which: reach[i].which }; claim(f, base, i, words); step(); }
  if (mode === 'some') { reach[i] = { mode, which }; claim(f, base, i, words); step(); }
}
// The work on another page: what names a member that is not there goes, what it gave stays where it is
function load(m, names) {
  const gone = m.names.filter(n => !names.includes(n));
  const strip = (mem, reach) => {
    for (const n of gone) { delete mem[n]; delete reach[n]; }
    for (const n of names) {
      mem[n] ??= fresh();
      for (const [p, from] of Object.entries(mem[n].via)) if (gone.includes(giver(from))) delete mem[n].via[p];
    }
    for (const r of Object.values(reach)) r.which = r.which.filter(n => !gone.includes(n));
  };
  for (const v of VIEWS) strip(m.views[v].mem, m.views[v].reach);
  strip(m.words.mem, m.words.reach);
  m.copies = m.copies.filter(c => names.includes(c.of));
  m.names = [...names];
  // The box reads otherwise with other members: what was set on it is listed as not found, not taken
  for (const v of VIEWS) m.views[v].box = undefined;
  for (const v of VIEWS) { const f = flat(m, v); forget(f); store(m, v, f); }
}

/* ---------- a run ---------- */

const rng = seed => () => {
  seed = seed + 0x6d2b79f5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};

const sorted = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).sort(([a], [b]) => a < b ? -1 : 1));
const reachSaid = r => r ? (r.mode === 'some' ? `some ${[...r.which].sort()}` : r.mode) : '';
// What the model holds, in the shape that is compared
const said = m => ({
  members: VIEWS.flatMap(v => [...m.names].sort().map(n => ({ view: v, member: n, val: sorted({ ...m.views[v].mem[n].val, ...m.words.mem[n].val }),
    via: sorted({ ...m.views[v].mem[n].via, ...m.words.mem[n].via }), reach: reachSaid(m.views[v].reach[n]), wreach: reachSaid(m.words.reach[n]) }))),
  boxes: VIEWS.map(v => m.views[v].box ?? null), copies: m.copies.map(({ at, box, ...c }) => c), heading: m.heading ?? null,
});

// Runs in the page: one act by the list, the fields and the buttons, and what the work then holds
const DRIVER = `window.__R = () => document.querySelector('edit-layer-ui').shadowRoot;
window.__view = view => __R().querySelector('[data-view="' + view + '"]').click();
window.__do = act => {
  const R = __R(), shown = e => e && e.offsetParent && !e.disabled;
  const buttons = n => [...R.querySelectorAll('button')].filter(b => (b.textContent === n || b.ariaLabel === n) && shown(b));
  const press = (n, at = 0) => { const b = buttons(n)[at]; if (!b) throw new Error('no button ' + n); b.click(); };
  const listed = n => [...R.querySelectorAll('aside.left li button')].find(b => b.textContent === n);
  const send = (f, value, ...events) => { if (!shown(f)) throw new Error('no field for ' + JSON.stringify(act)); f.value = value; for (const e of events) f.dispatchEvent(new Event(e)); };
  const labelled = n => [...R.querySelectorAll('label, .line3')].find(l => l.firstChild?.textContent === n && l.offsetParent)?.querySelector('input, textarea');
  const radios = () => [...R.querySelectorAll('input[name=scope]')].filter(shown);
  const answer = () => {
    const list = radios();
    if (!list.length) return false;
    if (act.mode) list.find(r => r.value === act.mode).click();
    if (act.mode === 'some') send([...R.querySelectorAll('input[type=text]')].find(f => shown(f) && f.parentElement.firstChild.textContent.startsWith('Numbers')), act.which.join(', '), 'change');
    press('OK');
    return true;
  };
  __view(act.view);
  listed(act.name).click();
  if (act.kind === 'set') {
    const { p, v } = act;
    if (p === 'hidden') v ? press('Hide') : press('Show again: ' + act.name);
    else if (p === 'size') send(R.querySelector('input[aria-label="Letter size"]'), v, 'input', 'change');
    else if (p === 'color' || p === 'background') send([...R.querySelectorAll('input[type=color]')].filter(shown)[p === 'color' ? 0 : 1], v, 'input', 'change');
    else if (p === 'text') send(labelled('Words'), v, 'input', 'change');
    else send(labelled({ dx: 'Sideways', dy: 'Up/down', w: 'Width', h: 'Height' }[p]), v, 'change');
  } else if (act.kind === 'grow') send(labelled('Words'), act.v, 'input', 'change');
  else if (act.kind === 'box') send(labelled('Width'), act.v, 'change');
  else if (act.kind === 'duplicate') press('Duplicate');
  else if (act.kind === 'scope') press('Change', act.row);
  else if (act.kind === 'reset') press('Reset this part');
  else if (act.kind === 'chosen') {
    listed(act.other).dispatchEvent(new MouseEvent('click', { shiftKey: true, bubbles: true }));
    send(labelled(act.p === 'dx' ? 'Sideways' : 'Up/down'), act.v, 'change');
  }
  return answer();
};
window.__work = (view, names) => {
  __view(view);
  const result = Object.values(localStorage).map(x => { try { return JSON.parse(x).result; } catch (e) { return null; } }).find(Boolean);
  const st = result?.work.state, at = n => '[data-edit="' + n + '"]', d = [...__R().querySelectorAll('iframe')].find(f => f.style.visibility === 'visible').contentDocument;
  const sorted = o => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a < b ? -1 : 1));
  const name = s => String(s).replace(/\\[data-edit="(\\w)"\\]/, '$1');
  const reach = r => r ? (r.mode === 'some' ? 'some ' + r.which.map(name).sort() : r.mode) : '';
  const wrong = [];
  const members = ['desktop', 'phone'].flatMap(v => [...names].sort().map(n => {
    const val = { ...st?.edits[v][at(n)] }, via = { ...st?.marks[v][at(n)] }, shared = st?.shared[at(n)] || {};
    if (shared.text !== undefined) val.text = shared.text;
    if (st?.wordFrom[at(n)] !== undefined) via.text = st.wordFrom[at(n)];
    for (const p in via) via[p] = name(via[p]);
    // The readable part tells the same reach in the numbers of this page
    const said = result?.views[v].parts.find(x => x.selector === at(n))?.group, held = st?.reach[v][at(n)];
    for (const [r, told] of [[held, said], [shared.wordScope, said?.words]]) if (r?.mode === 'some' && told) {
      const numbers = r.which.map(k => names.indexOf(name(k)) + 1).sort((a, b) => a - b);
      if (String(told.which) !== String(numbers)) wrong.push(n + ' is numbered ' + told.which + ' for ' + numbers);
    }
    return { view: v, member: n, val: sorted(val), via: sorted(via), reach: reach(held), wreach: reach(shared.wordScope) };
  }));
  // A move is not part of what a duplicate is made of: where it lies is looked at on the page
  const copies = (st?.copies || []).map(c => { const { dx, dy, ...entry } = st.edits[c.view]['copy:' + c.id] || {};
    return { view: c.view, of: name(c.of), entry: sorted(entry), text: st.shared['copy:' + c.id]?.text ?? null }; });
  const look = (member, e) => { const r = e.getBoundingClientRect(), css = d.defaultView.getComputedStyle(e);
    return { member, x: r.x + d.defaultView.scrollX, y: r.y + d.defaultView.scrollY, w: r.width, h: r.height, size: parseFloat(css.fontSize), color: css.color, background: css.backgroundColor, hidden: css.visibility === 'hidden', text: e.textContent }; };
  const pages = [...names].map(n => look(n, d.querySelector(at(n))));
  const made = [...d.querySelectorAll('[data-edit-copy]')].map(e => look('copy', e));
  const boxes = ['desktop', 'phone'].map(v => st?.edits[v][at('box')]?.w ?? null);
  return { said: { members, boxes, copies, heading: st?.shared[at('h')]?.text ?? null }, pages, made, wrong };
};`;

const rgb = hex => `rgb(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;
// What of the model the page does not show. A move counts from where the page puts the member now
function offPage(m, view, pages, made, untouched) {
  const down = lower(m.heading ?? 'Shop'), box = m.views[view].box;
  const off = (j, is, want) => Object.entries(want).filter(([k, x]) => typeof x === 'number' ? Math.abs(x - is[k]) > 0.6 : x !== is[k]).map(([k, x]) => `${j} ${k}: ${is[k]} for ${x}`);
  const members = pages.flatMap(is => {
    const j = is.member, val = { ...m.views[view].mem[j].val, ...m.words.mem[j].val }, was = untouched.find(x => x.member === j), o = ORIGINAL[j];
    // A turned part moves as one; its box is its own
    return off(j, is, { x: was.x + (val.dx || 0), y: was.y + down + (val.dy || 0), ...(j !== 'c' && { w: val.w ?? wide(j, box), h: val.h ?? o.h }), size: val.size ?? o.size,
      color: rgb(val.color ?? o.color), background: rgb(val.background ?? o.background), hidden: !!val.hidden, text: val.text ?? o.text });
  });
  // A duplicate stays as far from its source as it was put, below the same words
  const copies = m.copies.filter(c => c.view === view).flatMap((c, n) => {
    const was = untouched.find(x => x.member === c.of);
    return made[n] ? off('copy', made[n], { ...c.box, x: was.x + c.box.x, y: was.y + down + c.box.y, w: c.entry.w ?? wide(c.of, box) }) : ['no duplicate on the page'];
  });
  return [...members, ...copies];
}

const VALUES = { dx: [-20, 0, 0, 15, 40], dy: [-40, -20, 0, 0, 25, 40], w: [80, 150, 240, 280], h: [20, 30, 60], size: [12, 14, 16, 30], color: ['#000000', '#111111', '#cc0000'],
  background: ['#dddddd', '#ffee00', '#99ccff'], hidden: [true, undefined], text: ['Buy', 'Add', 'Take'] };

export async function groupRules(browser, { url, from, to, acts = 10 }) {
  const file = fileURLToPath(url), tab = await browser.first();
  const count = { acts: 0, asked: 0, grown: 0, loaded: 0, copies: 0, phone: 0, boxes: 0 };
  const open = async names => { fs.writeFileSync(file, page(names)); await tab.reload(); await tab.ev(DRIVER); };
  fs.writeFileSync(file, page(NAMES));
  await tab.open(url);
  // Every page untouched: where its members stand
  const untouched = new Map();
  for (const names of [NAMES, ...PAGES]) {
    await tab.ev('localStorage.clear()'); await open(names);
    untouched.set(String(names), (await tab.ev(`__work('desktop', ${JSON.stringify(names)})`)).pages);
  }
  for (let seed = from; seed <= to; seed++) {
    await tab.ev('localStorage.clear()'); await open(NAMES);
    const next = rng(seed), of = list => list[Math.floor(next() * list.length)], log = [];
    let m = start(), view = 'desktop', history = [JSON.stringify(said(m))], states = [copy(m)];
    const read = () => tab.ev(`__work(${JSON.stringify(view)}, ${JSON.stringify(m.names)})`);
    const step = () => { const now = JSON.stringify(said(m)); if (now !== history.at(-1)) { history.push(now); states.push(copy(m)); } else states[states.length - 1] = copy(m); };
    for (let k = 0; k < acts; k++) {
      const roll = next(), i = of(m.names), name = i;
      if (next() < 0.2) view = of(VIEWS);
      const answer = () => { const mode = of([undefined, 'one', 'some', 'all', 'all']); return { mode, ...(mode === 'some' && { which: of([[1], [2], [3], [1, 2], [2, 3], [1, 3]]) }) }; };
      // Numbers as typed, as the members that have them on this page
      const members = which => which?.map(n => m.names[n - 1]);
      let f = flat(m, view), act;
      const down = lower(m.heading ?? 'Shop'), box = m.views[view].box;
      // The distance that the fields show is the part's own move, wherever the words above have pushed it
      const shownAt = (val, p) => val[p] ?? 0;
      // Keeps what was done to the view and notes it as one step of the history
      const done = () => { store(m, view, f); step(); };
      if (roll < 0.44) {
        const p = of(Object.keys(VALUES).filter(p => can(i, p))), val = f.mem[i].val;
        const now = PLACE.includes(p) ? shownAt(val, p) : p === 'w' ? val.w ?? wide(i, box) : p === 'hidden' ? val.hidden : val[p] ?? ORIGINAL[i][p];
        const v = p === 'hidden' ? (val.hidden ? undefined : true) : of(VALUES[p].filter(x => x !== now));
        act = { kind: 'set', view, name, p, v, ...answer() };
      } else if (roll < 0.55) {
        const words = next() < 0.3, reach = (words ? f.wreach : f.reach)[i];
        if (!reach) continue;
        const a = answer();
        act = { kind: 'scope', view, name, words, row: words && f.reach[i] ? 1 : 0, ...a, mode: a.mode || 'one' };
      } else if (roll < 0.6) act = { kind: 'reset', view, name };
      else if (roll < 0.66) act = { kind: 'chosen', view, name, other: of(m.names.filter(n => n !== i)), p: of(PLACE), v: of([-15, 0, 20, 40]) };
      else if (roll < 0.73) act = { kind: 'grow', view, name: 'h', v: of(HEADS.filter(x => x !== (m.heading ?? 'Shop'))) };
      else if (roll < 0.79) act = { kind: 'box', view, name: 'box', v: of([250, 300, 500].filter(x => x !== (box ?? BOX))) };
      else if (roll < 0.83) { if (m.copies.length || i === 'c') continue; act = { kind: 'duplicate', view, name }; }
      else if (roll < 0.89) { if (String(m.names) !== String(NAMES)) continue; act = { kind: 'load', names: of(PAGES) }; }
      else if (roll < 0.96) act = { kind: 'undo' };
      else act = { kind: 'reload' };
      log.push(act);
      count.acts++;
      count.phone += view === 'phone';

      let asked = false;
      if (act.kind === 'undo') {
        if (history.length > 1) {
          history.pop(); states.pop(); m = copy(states.at(-1));
          const before = JSON.stringify((await read()).said);
          // The layer may hold a step that changed nothing anybody can see
          for (let n = 0; n < 4; n++) { await tab.press('Undo'); if (JSON.stringify((await read()).said) !== before) break; }
        }
      } else if (act.kind === 'reload') {
        await tab.reload(); await tab.ev(DRIVER);
        history = [history.at(-1)]; states = [copy(m)];
      } else if (act.kind === 'load') {
        await open(act.names);
        if (await tab.has('Take the other')) await tab.press('Take the other');
        // Once more, so that both begin a new history
        await tab.reload(); await tab.ev(DRIVER);
        load(m, act.names);
        history = [JSON.stringify(said(m))]; states = [copy(m)];
        count.loaded++;
      } else {
        asked = await tab.ev(`__do(${JSON.stringify(act)})`);
        let base = null;
        if (act.kind === 'set') {
          const { p, v } = act, val = f.mem[i].val;
          let values = { [p]: v };
          if (PLACE.includes(p)) values = { [p]: v };
          // A size is written with both sides, each as it is now where the person set none
          if (sized(p)) values = { w: least(i, 'w', p === 'w' ? v : val.w ?? wide(i, box)), h: p === 'h' ? v : val.h ?? ORIGINAL[i].h };
          base = own(f, i, values);
          // The change with its question, and each answer, are steps of their own
          if (base) { done(); if (act.mode) pick(f, base, i, p === 'text', act.mode, members(act.which), done); }
          forget(f); done();
        } else if (act.kind === 'scope') {
          const other = alone(f, i, act.words);
          pick(f, other, i, act.words, act.mode, members(act.which), done);
          forget(f); done();
        } else if (act.kind === 'reset') {
          for (const j of m.names) if (j !== i) { takeBack(f, j, i, false); takeBack(f, j, i, true); }
          f.mem[i] = fresh(); delete f.reach[i]; delete f.wreach[i];
          forget(f); done();
        } else if (act.kind === 'chosen') {
          for (const j of [i, act.other]) {
            const x = f.mem[j], v = act.v;
            if (changes(act.p, x.val[act.p], v)) { delete x.via[act.p]; set(x.val, act.p, kept(act.p, v)); }
          }
          forget(f); done();
        } else if (act.kind === 'grow') {
          m.heading = act.v; count.grown += act.v !== 'Shop';
          step();
        } else if (act.kind === 'box') {
          m.views[view].box = act.v; count.boxes++;
          step();
        } else {
          // A duplicate has what its source has and what was set for it, no move, no hiding; else it is as wide as the
          // box leaves its source, then and later
          const val = f.mem[i].val, o = ORIGINAL[i], w = val.w ?? wide(i, box);
          const entry = sorted({ size: val.size, color: val.color, background: val.background, h: val.h, w: val.w });
          const got = await read(), made = got.made.at(-1);
          const want = { w, h: val.h ?? o.h, size: val.size ?? o.size, color: rgb(val.color ?? o.color), background: rgb(val.background ?? o.background), hidden: false, text: val.text ?? o.text };
          const differs = Object.entries(want).filter(([key, x]) => typeof x === 'number' ? Math.abs(x - made?.[key]) > 0.6 : x !== made?.[key]);
          if (differs.length) fail(`the duplicate of ${i} has not ${JSON.stringify(differs)}: ${JSON.stringify(made)}`);
          const over = got.pages.find(x => x.member !== 'c' && !x.hidden && made.x < x.x + x.w - 1 && x.x < made.x + made.w - 1 && made.y < x.y + x.h - 1 && x.y < made.y + made.h - 1);
          if (over) fail(`the duplicate of ${i} lies on ${over.member}`);
          // From here on it keeps that place, below whatever the heading becomes
          m.copies.push({ view, of: i, entry, text: val.text ?? null, box: { x: made.x - untouched.get(String(m.names)).find(x => x.member === i).x, y: made.y - down - untouched.get(String(m.names)).find(x => x.member === i).y, w: made.w, h: made.h } });
          count.copies++;
          step();
        }
        const wanted = act.kind === 'scope' || !!base;
        if (asked !== wanted) fail(`asked: ${asked} for ${wanted}`);
        count.asked += asked;
      }
      const got = await read(), mine = said(m);
      const wrong = mine.members.map((x, n) => [x, got.said.members[n]]).filter(([x, y]) => JSON.stringify(x) !== JSON.stringify(y));
      if (wrong.length) fail(wrong.slice(0, 3).map(([x, y]) => `the model has ${JSON.stringify(x)}, the layer ${JSON.stringify(y)}`).join('; '));
      const rest = x => JSON.stringify([x.boxes, x.copies, x.heading]);
      if (rest(mine) !== rest(got.said)) fail(`box, copies or heading: ${rest(mine)} for ${rest(got.said)}`);
      const off = [...got.wrong, ...offPage(m, view, got.pages, got.made, untouched.get(String(m.names)))];
      if (off.length) fail(off.slice(0, 3).join('; '));
    }
    function fail(what) { throw new Error(`seed ${seed}: ${what}\n     ${log.map(a => JSON.stringify(a)).join('\n     ')}`); }
  }
  return count;
}
