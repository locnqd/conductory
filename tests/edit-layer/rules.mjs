// Rules that hold for every page and every act, checked by measuring in the browser, on random pages.
//   node tests/edit-layer/rules.mjs 1 200      pages 1 to 200
// After a move or a size the part stands where it was asked, or the layer says so and keeps nothing;
// what is inside it went along. A move or a duplicate moves nothing outside, but for repeats that follow. Typing, dragging,
// the slider and several steps end the same. New words move a moved part as they move where it came from.
// Nothing marked ends above or left of the page. Undo, reload and loading give the same boxes.
// A duplicate looks as its source does, or there is none; none only where something in it is placed against
// what is outside it, or the source is words over several lines of a text, or a table cell with its words
// below its top. No box inside the page is scrolled. A part that
// nobody moved says 0 for its own move. A view does not keep a part chosen that it does not show.
// Making, moving or removing a duplicate changes no box, look or state of any element of the page itself.
// A change of words, letters, colour, ground or width gives the same duplicate before it or after it, and a
// change of a part inside is in the duplicate as in the source.
// New words in a duplicate give it the size that its source has with the same words, and no size is kept for it.
// Duplicates inside duplicates lie in them as they did beside their sources, and nothing done to an original
// afterwards changes them, and no less is seen of them there. Words go only to the part they
// belong to.
// A frame chooses nothing that the boxes around it keep out of sight.
// "In front" and "Behind" make no duplicate and no part disappear under ground that is no part.
// The result, loaded into a fresh page with no more views open than such a page has, says nothing and comes out
// the same but for times, also after words were emptied, after work in one width only, notes and Keep alone.
// Acts begin on a scrolled page now and then; a drag leaves the scroll alone and the part follows the pointer.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launch, sleep } from './browser.mjs';

const WIDTH = 800, HEIGHT = 760;

/* ---------- pages ---------- */

export function dice(seed) {
  let s = seed >>> 0 || 1;
  const next = () => (s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) >>> 0) / 4294967296;
  for (let i = 0; i < 5; i++) next();
  const d = { int: (a, b) => a + Math.floor(next() * (b - a + 1)), pick: list => list[Math.floor(next() * list.length)], chance: p => next() < p };
  return d;
}

const WORDS = ['Tea', 'Rice and beans', 'Salt', 'Fresh bread every morning', 'Oil', 'A longer line of words that may wrap onto a second one', 'Buy'];

// One page: a body of blocks of random kinds. `marked` parts carry data-edit, every element a data-k
export function makePage(d, kind) {
  let k = 0, n = 0;
  const el = (tag, inner = '', { mark = true, style = '', attrs = '' } = {}) =>
    `<${tag} data-k="${k++}"${mark ? ` data-edit="n${n++}"` : ''}${style ? ` style="${style}"` : ''}${attrs && ` ${attrs}`}>${inner}</${tag}>`;
  const words = () => d.pick(WORDS);
  const pad = () => d.chance(0.5) ? `padding:${d.int(0, 12)}px ${d.int(0, 30)}px;` : '';
  const colour = () => `background:${d.pick(['#ddd', '#cde', '#edc', 'transparent'])};`;
  const badge = () => el('span', 'Sale', { mark: d.chance(0.6), style: `position:absolute;${d.pick(['top:4px;right:6px', 'left:10px;top:-6px', 'right:0;bottom:0', 'left:50%;top:0'])};background:#fa0;${d.chance(0.3) ? 'z-index:2;' : ''}` });
  const kinds = {
    flow: () => el('div', el('h2', words(), { style: 'margin:4px 0;font-size:18px' }) + el('p', words(), { style: pad() }), { mark: d.chance(0.5), style: `width:${d.int(200, 500)}px;${d.chance(0.4) ? 'margin:0 auto;text-align:center;' : ''}` }),
    flex: () => el('div', Array.from({ length: d.int(2, 3) }, () => el('div', words(), { style: `${pad()}${colour()}` })).join(''),
      { style: `display:flex;gap:${d.int(0, 20)}px;${d.pick(['', 'justify-content:center;', 'align-items:center;', 'flex-wrap:wrap;', 'justify-content:space-between;'])}` }),
    grid: () => el('div', Array.from({ length: d.int(3, 4) }, () => el('div', words(), { style: colour() })).join(''),
      { style: `display:grid;grid-template-columns:${d.pick(['1fr 1fr', 'auto auto', '150px 1fr'])};gap:8px;width:${d.int(300, 600)}px` }),
    table: () => el('table', Array.from({ length: 2 }, () => el('tr', el('td', words()) + el('td', words()), { mark: false })).join(''), { style: 'border-collapse:collapse;border:1px solid #999' }),
    card: () => el('div', el('div', badge() + el('p', words(), { style: pad() }), { style: `${colour()}${d.chance(0.3) ? 'position:relative;' : ''}min-height:40px;${d.chance(0.3) ? `width:${d.int(150, 260)}px;` : ''}` }),
      { style: `${d.chance(0.6) ? 'position:relative;' : ''}width:${d.int(260, 400)}px;border:1px solid #999;padding:${d.int(4, 16)}px` }),
    loose: () => el('div', badge() + el('div', words()), { style: `min-height:44px;${colour()}width:${d.int(200, 400)}px` }),
    turned: () => el('div', el('div', el('p', words(), { style: colour() }), { style: `transform:rotate(${d.pick([8, -12, 90, 180])}deg);width:${d.int(80, 140)}px` }), { mark: false, style: 'padding:40px;width:200px' }),
    scaled: () => el('div', el('div', words(), { style: `width:160px;${colour()}` }), { style: `transform:scale(${d.pick([1.25, 0.75, 1.5])});transform-origin:0 0;width:220px;margin-bottom:20px` }),
    drawing: () => {
      const shape = () => d.chance(0.5) ? el('rect', '', { attrs: `x="${d.int(10, 200)}" y="${d.int(10, 40)}" width="${d.int(20, 60)}" height="30" fill="#69c"` })
        : el('circle', '', { attrs: `cx="${d.int(30, 220)}" cy="${d.int(30, 60)}" r="${d.int(8, 20)}" fill="#c96"` });
      const group = () => el('g', Array.from({ length: d.int(1, 2) }, shape).join(''), { attrs: d.chance(0.3) ? `transform="rotate(${d.int(-10, 10)} 100 40) scale(${d.pick([1, 1.2])})"` : '' });
      // What is only referred to, and what refers to it
      const id = k, defs = `<defs><clipPath id="c${id}"><rect x="0" y="0" width="320" height="90"/></clipPath><mask id="m${id}"><rect width="320" height="90" fill="#fff"/></mask><symbol id="s${id}"><rect width="30" height="20" fill="#6c9"/></symbol></defs>`;
      const referring = () => d.pick([() => el('rect', '', { attrs: `x="${d.int(10, 200)}" y="20" width="40" height="30" fill="#96c" clip-path="url(#c${id})"` }),
        () => el('circle', '', { attrs: `cx="${d.int(30, 220)}" cy="50" r="15" fill="#9c6" mask="url(#m${id})"` }), () => el('use', '', { attrs: `href="#s${id}" x="${d.int(10, 200)}" y="${d.int(10, 60)}"` })])();
      // Drawings whose own measures are not those of the page
      const measures = d.pick(['width="320" height="90" viewBox="0 0 320 90"', 'width="480" height="135" viewBox="0 0 320 90"', 'width="200" height="60" viewBox="0 0 320 90"',
        'width="320" height="90" viewBox="0 0 320 90" preserveAspectRatio="none"', 'width="400" height="90" viewBox="0 0 320 90" preserveAspectRatio="xMinYMin meet"', 'width="70%" viewBox="0 0 320 90"', 'width="320" height="90"']);
      // Children that have no place in the order of the drawing
      const unseen = d.pick(['<desc>About</desc>', '<metadata>by hand</metadata>', '<title>Art</title>', `<linearGradient id="g${id}"><stop stop-color="#f00"/></linearGradient>`, `<clipPath id="p${id}"><rect width="9" height="9"/></clipPath>`, '']);
      return el('svg', unseen + defs + group() + group() + referring(), { attrs: measures, style: 'display:block' });
    },
    repeats: () => el('div', Array.from({ length: d.int(2, 3) }, () => el('div', el('p', words()) + el('span', d.pick(['Buy', 'Add', 'Take it']), { style: `display:inline-block;${pad()}${colour()}`, attrs: 'data-edit-group="b"' }),
      { style: `width:${d.int(120, 200)}px;${colour()}` })).join(''), { style: `display:${d.pick(['flex', 'block'])};gap:10px` }),
    stuck: () => el('div', el('p', words()), { style: `position:${d.pick(['sticky', 'relative'])};top:0;width:300px;${colour()}` })
      + el('div', 'Help', { style: 'position:fixed;right:20px;bottom:20px;background:#fc6' }),
    under: () => el('div', el('div', words() + el('i', '', { mark: d.chance(0.5), style: 'position:absolute;left:0;top:0;width:30px;height:12px;z-index:-1;background:#f99;display:block' }), { style: 'width:200px' }), { style: 'position:relative;z-index:0;width:260px' }),
    inline: () => el('p', `${words()} <b data-k="${k++}" data-edit="n${n++}">now</b> ${words()}`, { style: 'width:420px' }),
    // A box that cuts off, with a wide part and a badge in it
    cut: () => el('div', el('h3', words(), { style: 'margin:4px 0' }) + el('button', words(), { style: `width:${d.int(160, 340)}px;height:30px` }) + (d.chance(0.5) ? badge() : ''),
      { style: `overflow:${d.pick(['hidden', 'clip'])};width:${d.int(180, 360)}px;padding:${d.int(0, 10)}px;${d.chance(0.6) ? 'position:relative;' : ''}${colour()}` }),
    // Parts that a narrow view does not show
    hides: () => el('nav', el('a', words(), { attrs: 'href="#"' }) + el('a', words(), { attrs: 'href="#"' }), { style: `${colour()}width:300px`, attrs: 'class="away"' })
      + el('p', words(), { style: pad() }),
    // Parts that rules tell apart from a copy of them: by their neighbours, a mark, a line of text
    ruled: () => el('ul', [0, 1].map(() => el('li', el(d.pick(['a', 'span', 'strong']), words(), { attrs: 'href="#"' }))).join(''), { attrs: 'class="ruled"' })
      + el('div', el('h3', words()) + el('p', words()), { style: `width:260px;${colour()}`, attrs: 'class="stack"' }),
  };
  // A card with words in bold and a list, in a box of its own
  kinds.holder = () => el('div', el('div', el('h3', 'Big <b>sale</b>', { style: 'margin:4px 0' }) + '<style>.none{color:green}</style>'
    + el('p', words(), { style: pad() }) + el('ul', el('li', words()) + el('li', words())), { style: `width:${d.int(220, 340)}px;padding:${d.int(4, 16)}px;background:#ddd;${d.chance(0.4) ? 'overflow:hidden;' : ''}`, attrs: 'data-card' }), { style: `padding:${d.int(10, 30)}px;width:420px;${d.chance(0.3) ? 'overflow:hidden;' : ''}`, attrs: 'data-holder' });
  // A list that shows its first row only, and two buttons where the other rows would be
  kinds.scroller = () => {
    const row = d.int(30, 50);
    return el('div', el('div', [1, 2, 3].map(i => el('div', `Row ${i}`, { style: `height:${row}px;width:200px;background:#cde`, attrs: 'data-hidden-row' })).join(''), { mark: false, style: `height:${row}px;width:220px;overflow:${d.pick(['auto', 'hidden', 'scroll'])}` })
      + [0, 1].map(i => el('button', `B${i}`, { style: `position:absolute;left:${10 + i * 90}px;top:${row + d.int(8, 20)}px;width:60px;height:30px`, attrs: 'data-free' })).join(''),
      { mark: false, style: 'position:relative;height:140px;width:300px', attrs: 'data-scroller' });
  };
  // A list that scrolls, the page or itself, under a header which stays at its top
  kinds.barred = () => {
    const row = d.int(30, 50), bar = d.int(row, 90), own = d.chance(0.5);
    const inner = el('div', words(), { mark: false, style: `position:sticky;top:0;z-index:1;height:${bar}px;overflow:hidden;background:#eee`, attrs: 'data-bar' })
      + [0, 1, 2, 3].map(i => el('div', `Item ${i}`, { style: `height:${row}px;width:200px;background:#cde`, attrs: 'data-item' })).join('');
    return el('div', own ? el('div', inner + '<div style="height:300px"></div>', { mark: false, style: `height:${bar + 3 * row}px;width:240px;overflow:auto` }) : inner,
      { mark: false, style: 'width:300px;padding-bottom:20px', attrs: 'data-barred' });
  };
  // Parts tied to one another: a numbered list, a group of radios, the last of its box
  kinds.tied = () => el('div', el('ol', [0, 1, 2].map(() => el('li', words())).join(''), { mark: d.chance(0.5) })
    + el('div', el('label', '<input type="radio" name="size" checked> ' + words(), { attrs: 'for="x"' }) + el('label', '<input type="radio" name="size"> ' + words())), { attrs: 'class="tied"' });
  // Parts that one width only shows, and repeats of which one has no words and one is a drawing
  kinds.widths = () => el('p', words(), { attrs: 'class="tab"' }) + el('div', el('p', words()), { attrs: 'class="ph"' });
  kinds.uneven = () => el('ul', el('li', words(), { attrs: 'data-edit-group="u"' }) + el('li', '<svg width="24" height="20"><rect width="20" height="20"/></svg>', { attrs: 'data-edit-group="u"' })
    + el('li', words(), { attrs: 'data-edit-group="u"' }), { mark: false }) + el('svg', el('text', words(), { attrs: 'x="4" y="20" data-edit-group="v"' }) + el('rect', '', { attrs: 'x="4" y="26" width="40" height="8" data-edit-group="v"' }), { attrs: 'width="320" height="40"', style: 'display:block' });
  const list = kind ? [kind, d.pick(Object.keys(kinds))] : Array.from({ length: d.int(2, 3) }, () => d.pick(Object.keys(kinds)));
  const body = list.map(name => kinds[name]()).join('\n');
  return { kinds: list, html: `<!doctype html><html><head><meta charset="utf-8"><script src="edit-layer.js"></script>
<style>body{margin:0;padding:50px 60px;font:14px/20px sans-serif}p{margin:0}.ruled li{line-height:24px}.ruled li+li>*{color:#900;margin-left:8px}${d.chance(0.5) ? 'svg g>:last-child{stroke:#333;stroke-width:2px}svg>g>:nth-child(2){opacity:.7}' : ''}.stack>:first-child{margin:18px 0 6px;color:#060}.stack>:last-child{letter-spacing:1px}.tied>:last-child,.tied li:last-child{color:#060;border-bottom:3px solid}body>:last-child{outline:1px solid #f0f}[data-edit=n2]{text-transform:uppercase}@media (max-width:500px){.away{display:none}}.tab,.ph{display:none}@media (min-width:760px) and (max-width:780px){.tab{display:block}}@media (max-width:500px){.ph{display:block}}</style></head><body>${body}<div style="height:900px"></div>
<script type="application/json" id="edit-layer">{"views":{"desktop":[${WIDTH},${HEIGHT}],"phone":[400,700]}}</script></body></html>` };
}

/* ---------- what the page shows, and the acts ---------- */

const IN = `(() => { const R = document.querySelector('edit-layer-ui').shadowRoot, f = [...R.querySelectorAll('iframe')].find(f => f.style.visibility === 'visible'), d = f.contentDocument, w = f.contentWindow;`;
const measure = tab => tab.ev(`${IN} w.scrollTo(0, 0);
  const box = e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(n => Math.round(n * 10) / 10); };
  const all = [...d.querySelectorAll('[data-k]')].filter(e => !e.closest('[data-edit-copy]'));
  return { parts: all.map(e => ({ k: e.dataset.k, name: e.dataset.edit || '', box: box(e), svg: e instanceof w.SVGElement, group: e.dataset.editGroup || '',
      up: (() => { const list = []; for (let p = e.parentElement; p; p = p.parentElement) if (p.dataset.k) list.push(p.dataset.k); return list; })(),
      words: !e.children.length && !!e.textContent.trim(), away: !!e.closest('.away'), unshown: !!e.closest('.tab,.ph') })),
    copies: [...d.querySelectorAll('[data-edit-copy]')].map(box) }; })()`);
// Every element of the page itself: its box from the top of the page, what it looks like, its state
const itself = tab => tab.ev(`${IN} w.scrollTo(0, 0); return [...d.body.querySelectorAll('*')].filter(e => !e.closest('[data-edit-copy]') && !/^(script|style)$/i.test(e.tagName)).map(e => {
    const r = e.getBoundingClientRect(), css = w.getComputedStyle(e);
    return [e.dataset.edit || e.localName, Math.round(r.x + w.scrollX), Math.round(r.y + w.scrollY), Math.round(r.width), Math.round(r.height), ...[...css].map(n => n + ':' + css.getPropertyValue(n)), e.checked || ''].join(); }); })()`);
// Pulls a part down on a page scrolled to it: what is wrong with the scroll or with where the part is
async function pulled(tab, name, lift) {
  await tab.ev(`${IN} const e = d.querySelector('[data-edit="${name}"]'); w.scrollTo(0, Math.max(0, e.getBoundingClientRect().y + w.scrollY - ${lift})); })()`);
  const from = await spot(tab, name, true);
  if (!from) return null;
  const at = () => tab.ev(`${IN} const r = d.querySelector('[data-edit="${name}"]').getBoundingClientRect(); return [w.scrollY, r.y + w.scrollY, f.getBoundingClientRect().bottom]; })()`);
  const [scroll, y, bottom] = await at();
  if (from.y + 30 * from.z > Math.min(bottom, await tab.ev('innerHeight')) - 40) return null;
  const ev = (type, dy) => tab.send('Input.dispatchMouseEvent', { type, x: from.x, y: from.y + dy * from.z, button: 'left', modifiers: 1, clickCount: 1, buttons: 1 });
  await ev('mousePressed', 0);
  let wrong = null;
  for (const dy of [12, 20, 26]) {
    await ev('mouseMoved', dy); await sleep(40);
    const [s1, y1] = await at();
    // A part that the page does not let move stays
    if (s1 !== scroll) wrong ||= `the scroll went from ${scroll} to ${s1}`;
    else if (Math.abs(y1 - y - dy) > 1.5 && Math.abs(y1 - y) > 1.5) wrong ||= `the pointer went ${dy}, the part ${Math.round(y1 - y)}`;
  }
  await ev('mouseReleased', 26); await sleep(60);
  return wrong;
}
const ui = (tab, x) => tab.ui(x);
const alerted = tab => ui(tab, `[...R.querySelectorAll('[role=alert], .bad')].filter(x => x.matches('[role=alert]') ? !x.hidden : x.offsetParent).map(x => x.textContent).join(' ')`);
const edits = tab => tab.ev(`(Object.values(localStorage).map(x => { try { return JSON.parse(x).result.work.state.edits.desktop; } catch (e) { return null; } }).find(Boolean) || {})`);
// As a click would: the field that was typed in loses the focus, so the panel fills it anew
const choose = async (tab, name) => { await tab.ui('(R.activeElement?.blur(), 1)'); await tab.choose(name); };
// The question about repeats, where one is open, is answered with what is preselected
async function answer(tab) { if (await tab.has('OK')) await tab.press('OK'); }
const field = (tab, label) => ui(tab, `(() => { const l = [...R.querySelectorAll('label, .line3')].find(x => x.firstChild?.textContent === ${JSON.stringify(label)} && x.offsetParent);
  const i = l?.querySelector('input, textarea'); return i && !i.disabled ? i.value : null; })()`);
const send = (tab, label, value, events) => ui(tab, `(() => { const l = [...R.querySelectorAll('label, .line3')].find(x => x.firstChild?.textContent === ${JSON.stringify(label)} && x.offsetParent);
  const i = l?.querySelector('input, textarea'); if (!i || i.disabled) return false; i.value = ${JSON.stringify(String(value))};
  for (const e of ${JSON.stringify(events)}) i.dispatchEvent(new Event(e)); return true; })()`);
const type = async (tab, label, value) => { const done = await send(tab, label, value, label === 'Words' ? ['input', 'change'] : ['change']); await sleep(30); return done; };
const AXIS = ['Sideways', 'Up/down'];

async function slide(tab, label, value) {
  const done = await ui(tab, `(() => { const s = R.querySelector('input[type=range][aria-label="${label}"]'); if (!s || s.disabled || ${value} < +s.min || ${value} > +s.max) return false;
    const from = +s.value, ev = (e, x) => s.dispatchEvent(x || new Event(e));
    ev('', new PointerEvent('pointerdown', { bubbles: true }));
    // Through other values on the way, past where it began
    for (const x of [Math.round(from - 20), Math.round((from + ${value}) / 2), ${value}]) { s.value = x; ev('input'); }
    ev('', new PointerEvent('pointerup', { bubbles: true })); ev('change'); return s.value === String(${value}); })()`);
  await sleep(30);
  return done;
}

// A point where a press takes hold of this part and no other
const spot = (tab, name, scrolled) => tab.ev(`${IN} ${scrolled ? '' : 'w.scrollTo(0, 0);'} const e = d.querySelector('[data-edit="${name}"]'), r = e.getBoundingClientRect(), F = f.getBoundingClientRect(), z = F.width / f.offsetWidth;
  for (const fy of [0.3, 0.5, 0.15, 0.7]) for (const fx of [0.3, 0.5, 0.1, 0.7, 0.02, 0.95]) {
    const x = r.x + r.width * fx, y = r.y + r.height * fy, hit = d.elementsFromPoint(x, y)[0], words = d.createRange();
    words.selectNodeContents(e);
    if (e.textContent.trim() && ![...words.getClientRects()].some(q => x >= q.left && x <= q.right && y >= q.top && y <= q.bottom)) continue;
    if (hit?.closest('[data-edit],[data-edit-copy]') === e && Math.hypot(r.right - x, r.bottom - y) > 14) return { x: F.x + x * z, y: F.y + y * z, z };
  }
  return null; })()`);
async function drag(tab, from, dx, dy) {
  const ev = (type, x, y, more) => tab.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', modifiers: 1, ...more });
  await ev('mousePressed', from.x, from.y, { clickCount: 1, buttons: 1 });
  // Out and past the start on the way
  for (const [a, b] of [[-12, -9], [dx / 2, dy / 2], [dx, dy]]) await ev('mouseMoved', from.x + a * from.z, from.y + b * from.z, { buttons: 1 });
  await ev('mouseReleased', from.x + dx * from.z, from.y + dy * from.z, { clickCount: 1 });
  await sleep(60);
}

/* ---------- the rules ---------- */

const near = (a, b, slack = 1) => a.every((n, i) => Math.abs(n - b[i]) <= slack);
const moved = (a, b) => [b.box[0] - a.box[0], b.box[1] - a.box[1]];
const differ = (a, b, slack) => {
  const bad = a.parts.filter((p, i) => !near(p.box, b.parts[i].box, slack)).map(p => `${p.name || 'k' + p.k} ${p.box} for ${b.parts[a.parts.indexOf(p)].box}`);
  if (a.copies.length !== b.copies.length || a.copies.some((c, i) => !near(c, b.copies[i], slack))) bad.push(`copies ${JSON.stringify(a.copies)} for ${JSON.stringify(b.copies)}`);
  return bad.slice(0, 4).join('; ');
};

export async function pageRules(tab, url, seed, { acts = 5 } = {}) {
  const d = dice(seed * 7919 + 1), log = [], found = [];
  const tally = { moved: 0, refused: 0, sized: 0, words: 0, same: 0, copies: 0, flowed: 0 };
  const fail = (rule, what) => found.push({ rule, what, act: log.at(-1) });
  await tab.open(url);
  const first = await measure(tab);
  const undo = async () => { await tab.press('Undo'); };
  const back = async (was, what) => { await undo(); const now = await measure(tab), bad = differ(now, was, 0.5); if (bad) fail('f', `undo after ${what}: ${bad}`); return now; };
  let now = first;
  const elsewhere = () => tab.ev(`${IN} return [...new Set([...d.querySelectorAll('style,script')].map(x => x.textContent))].join('\\n'); })()`);
  const written = await elsewhere();
  if (await tab.ev(`${IN} return !!d.querySelector('[data-scroller]'); })()`)) {
    // A frame from the ground beside the buttons, over them and over where the rows that are cut off would be
    log.push('a frame over a cut-off list');
    const ends = await tab.ev(`${IN} d.querySelector('[data-scroller]').scrollIntoView({ block: 'center' }); const F = f.getBoundingClientRect(), z = F.width / f.offsetWidth, [a, b] = [...d.querySelectorAll('[data-scroller] [data-free]')].map(x => x.getBoundingClientRect());
      return { x: F.x + (b.right + 40) * z, y: F.y + (b.bottom + 6) * z, to: [a.left - b.right - 45, a.top - b.bottom - 9], z, names: [...d.querySelectorAll('[data-scroller] [data-free]')].slice(0, 2).map(x => x.dataset.edit) }; })()`);
    await drag(tab, ends, ...ends.to);
    const chosen = await ui(tab, `[...R.querySelectorAll('aside.left li button[aria-current=true]')].map(b => b.textContent).sort().join()`);
    if (chosen !== ends.names.sort().join()) fail('s', `the frame chose ${chosen} for ${ends.names}`);
    tally.framed = 1;
    await tab.key('Escape');
    await tab.ev(`${IN} w.scrollTo(0, 0); })()`);
  }
  const card = await tab.ev(`${IN} const c = d.querySelector('[data-card]'); return c && { card: c.dataset.edit, holder: c.parentElement.dataset.edit, title: c.querySelector('h3').dataset.edit, price: c.querySelector('p').dataset.edit }; })()`);
  if (card) await nested(card);
  async function nested({ card, holder, title, price }) {
    // Each top duplicate, from its own corner: where all in it lies, its letters and its words
    const pictures = () => tab.ev(`${IN} w.scrollTo(0, 0); return [...d.querySelectorAll('[data-edit-copy]')].map(c => { const o = c.getBoundingClientRect(); return [c.dataset.editCopy, [c, ...c.querySelectorAll('*')].map(x => { const r = x.getBoundingClientRect(); return [x.localName, ...[r.x - o.x, r.y - o.y, r.width, r.height].map(Math.round), w.getComputedStyle(x).fontSize, x.children.length ? '' : x.textContent].join(); })]; }); })()`);
    const step = async (what, run) => { log.push(what); await run(); await answer(tab); };
    await choose(tab, price);
    if (d.chance(0.5)) await step('letters of the price', () => type(tab, 'Letter size', d.pick([9, 18, 24])));
    if (!await tab.has('Duplicate')) return;
    await step('duplicate the price', () => tab.press('Duplicate'));
    if (d.chance(0.6)) await step('words in the duplicate', () => type(tab, 'Words', d.pick(['No', 'Two\nlines'])));
    if (d.chance(0.6)) await step('move the duplicate', () => type(tab, 'Up/down', d.int(20, 70)));
    if (d.chance(0.3)) await step('move the duplicate aside', () => type(tab, 'Sideways', d.int(-40, 260)));
    // Where the duplicates lie in what they are duplicates beside
    const placed = () => tab.ev(`${IN} w.scrollTo(0, 0); const at = (x, o) => { const r = x.getBoundingClientRect(), a = o.getBoundingClientRect(); return [r.x - a.x, r.y - a.y, r.width, r.height].map(Math.round); };
      const source = d.querySelector('[data-edit="${card}"]'), one = d.querySelector('[data-edit-copy="copy:1"]'), made = [...d.querySelectorAll('[data-edit-copy]')].find(c => c.querySelector('h3'));
      return one && [at(one, source), made ? at([...made.querySelectorAll('p')].at(-1), made) : null]; })()`);
    // How much of each, in its own measures, the boxes around it let be seen
    const seen = () => tab.ev(`${IN} w.scrollTo(0, 0); const of = x => { const r = x.getBoundingClientRect(); let [a, b, c, e] = [r.left, r.top, r.right, r.bottom];
        for (let p = x.parentElement; p && p !== d.body; p = p.parentElement) if (w.getComputedStyle(p).overflow !== 'visible') { const o = p.getBoundingClientRect(); [a, b, c, e] = [Math.max(a, o.left), Math.max(b, o.top), Math.min(c, o.right), Math.min(e, o.bottom)]; }
        return [Math.max(0, c - a), Math.max(0, e - b)].map(Math.round); };
      const one = d.querySelector('[data-edit-copy="copy:1"]'), made = [...d.querySelectorAll('[data-edit-copy]')].find(c => c.querySelector('h3'));
      return one && [of(one), made ? of([...made.querySelectorAll('p')].at(-1)) : null]; })()`);
    await choose(tab, card);
    if (!await tab.has('Duplicate')) return;
    await step('duplicate the card', () => tab.press('Duplicate'));
    const both = await placed();
    if (both?.[1] && !near(both[0], both[1], 1.5)) fail('r', `inside the duplicated card the duplicate lies at ${both[1]}, beside its source at ${both[0]}`);
    if (both?.[1]) tally.nested = 1;
    const shows = await seen();
    if (shows?.[1] && (shows[1][0] < shows[0][0] - 2 || shows[1][1] < shows[0][1] - 2)) fail('t', `of the duplicate inside the duplicated card ${shows[1]} is seen, beside its source ${shows[0]}`);
    if (/would be cut off/.test(await ui(tab, `R.querySelector('.hand').textContent`))) tally.cut = 1;
    if (d.chance(0.5)) { await step('move it', () => type(tab, 'Sideways', d.int(20, 200))); }
    await choose(tab, holder);
    if (await tab.has('Duplicate')) await step('duplicate what holds the card', () => tab.press('Duplicate'));
    const made = await pictures();
    if ((await tab.result()).work.state.copies.some(c => c.inner?.some(i => i.inner))) tally.deep = 1;
    for (const [what, part, label, value] of [['title words', title, 'Words', 'New title'], ['price letters', price, 'Letter size', 11], ['price words', price, 'Words', 'Gone']]) {
      await choose(tab, part);
      await step(`then ${what} of the original`, () => type(tab, label, value));
      const still = await pictures(), bad = made.find(([key, list], i) => JSON.stringify(still[i]?.[1]) !== JSON.stringify(list));
      if (bad) { fail('r', `the ${what} of the original changed ${bad[0]}: ${JSON.stringify(bad[1]).slice(0, 200)} to ${JSON.stringify(still.find(x => x[0] === bad[0])?.[1]).slice(0, 200)}`); break; }
      if (await elsewhere() !== written) { fail('q', `words went elsewhere after the ${what}`); break; }
    }
    now = await measure(tab);
  }
  if (await tab.ev(`${IN} return !!d.querySelector('[data-barred]'); })()`)) {
    // A frame from the ground below a list into the bar that covers its first row
    log.push('a frame into a bar over a list');
    // Where the list scrolls by itself, it shows three rows at first: the first under the header, then two
    const ends = await tab.ev(`${IN} const head = d.querySelector('[data-barred] [data-bar]'), box = head.parentElement, rows = [...box.querySelectorAll('[data-item]')], own = !box.hasAttribute('data-barred');
      w.scrollTo(0, box.getBoundingClientRect().y + w.scrollY + (own ? -30 : rows[0].offsetHeight)); if (own) box.scrollTop = rows[0].offsetHeight;
      const F = f.getBoundingClientRect(), z = F.width / f.offsetWidth, a = rows[0].getBoundingClientRect(), bar = head.getBoundingClientRect(), b = rows[own ? 2 : 3].getBoundingClientRect();
      return { x: F.x + (b.right + 60) * z, y: F.y + (b.bottom - 2) * z, to: [-90, bar.y + bar.height / 2 - b.bottom + 2], z, under: a.bottom <= bar.bottom + 0.5, names: rows.slice(1, own ? 3 : 4).map(x => x.dataset.edit) }; })()`);
    if (ends.under) {
      await drag(tab, ends, ...ends.to);
      const chosen = await ui(tab, `[...R.querySelectorAll('aside.left li button[aria-current=true]')].map(b => b.textContent).sort().join()`);
      if (chosen !== ends.names.sort().join()) fail('s', `the frame chose ${chosen} for ${ends.names}`);
      tally.barred = 1;
      await tab.key('Escape');
    }
    await tab.ev(`${IN} w.scrollTo(0, 0); for (const e of d.querySelectorAll('[data-barred] div')) e.scrollTop = 0; })()`);
  }
  for (let act = 0; act < acts; act++) {
    const prior = now, marked = now.parts.filter(p => p.name && !p.unshown), target = d.pick(marked), name = target.name, roll = d.int(1, 100);
    const at = p => now.parts.indexOf(p);
    // Who goes along: what is inside, and the repeats of a repeat with all of theirs
    const family = () => new Set([target, ...(target.group ? marked.filter(p => p.group === target.group) : [])].map(p => p.k));
    const within = (p, set) => set.has(p.k) || p.up.some(k => set.has(k));
    // A drawing's group is as large as what is in it
    const holds = p => p.svg && target.up.includes(p.k);
    const outside = (after, set) => now.parts.filter(p => !within(p, set) && !holds(p) && !near(p.box, after.parts[at(p)].box));
    await choose(tab, name);
    if (d.chance(0.25)) {
      const kept = JSON.stringify(await edits(tab));
      log.push(`pull ${name} on the scrolled page`);
      const wrong = await pulled(tab, name, d.int(150, 400));
      if (wrong) fail('m', `${name}: ${wrong}`);
      await answer(tab);
      for (let i = 0; i < 4 && JSON.stringify(await edits(tab)) !== kept; i++) await undo();
      const bad = differ(await measure(tab), now, 0.5); if (bad) fail('f', `undo after a pull: ${bad}`);
      await choose(tab, name);
    }
    if (d.chance(0.3)) await tab.ev(`${IN} w.scrollTo(0, ${d.int(20, 500)}); })()`);
    if (roll <= 45) {
      const axis = d.int(0, 1), label = AXIS[axis];
      let by = d.pick([-30, -10, 10, 30, 60]);
      if (target.box[axis] + by < 2) by = 20;
      const shown = await field(tab, label);
      if (shown === null) { tally.refused++; continue; }
      const want = Math.round((+shown + by) * 10) / 10;
      log.push(`type ${name} ${label} ${want} (by ${by})`);
      const kept = JSON.stringify(await edits(tab));
      await type(tab, label, want); await answer(tab);
      const after = await measure(tab), got = moved(target, after.parts[at(target)]), said = await alerted(tab);
      const asked = axis ? [0, by] : [by, 0];
      if (!near(got, asked, 1.2)) {
        if (!near(got, [0, 0]) || !/holds again for/.test(said)) fail('a', `${name} went by ${got} for ${asked}; said "${said.trim().slice(0, 90)}"`);
        else if (JSON.stringify(await edits(tab)) !== kept) fail('a', `refused, but kept: ${JSON.stringify((await edits(tab))[`[data-edit="${name}"]`])}`);
        else tally.refused++;
        const bad = differ(after, now, 1); if (bad) fail('b', `refused move changed: ${bad}`);
        now = after;
        continue;
      }
      tally.moved++;
      const set = family(), followers = new Set(marked.filter(p => set.has(p.k) && p !== target && near(moved(p, after.parts[at(p)]), got, 1.2)).map(p => p.k));
      const going = new Set([target.k, ...followers]);
      for (const p of now.parts) if (within(p, going) && !near(moved(p, after.parts[at(p)]), got, 1.2)) { fail('b', `${p.name || p.k} inside went by ${moved(p, after.parts[at(p)])}, ${name} by ${got}`); break; }
      const others = outside(after, going);
      if (others.length) fail('b', `moving ${name} moved outside: ${others.slice(0, 3).map(p => `${p.name || p.k} ${p.box} to ${after.parts[at(p)].box}`).join('; ')}`);
      if (d.chance(0.25)) { await back(now, 'a move'); await tab.press('Redo'); const again = await measure(tab), bad = differ(again, after, 0.5); if (bad) fail('f', `redo: ${bad}`); }
      now = after;
    } else if (roll <= 60) {
      // The same move by typing, by dragging, by the slider and in two steps
      const dx = d.pick([-20, 20, 40]), dy = d.pick([-10, 20, 30]);
      if (target.box[0] + dx < 2 || target.box[1] + dy < 2 || await field(tab, 'Sideways') === null) continue;
      const own = [+await field(tab, 'Sideways'), +await field(tab, 'Up/down')], want = [own[0] + dx, own[1] + dy].map(Math.round);
      // Whole numbers, as a slider takes
      const by = [want[0] - own[0], want[1] - own[1]];
      log.push(`same move of ${name} to ${want}`);
      const ways = {
        typed: async () => { for (const i of [0, 1]) { await type(tab, AXIS[i], want[i]); await answer(tab); } return true; },
        slid: async () => { for (const i of [0, 1]) { if (!await slide(tab, AXIS[i], want[i])) return false; await answer(tab); } return true; },
        steps: async () => { for (const i of [0, 1]) for (const v of [Math.round(want[i] - by[i] / 3), want[i]]) { await type(tab, AXIS[i], v); await answer(tab); } return true; },
        dragged: async () => {
          const from = await spot(tab, name);
          if (!from || Math.hypot(...by) * from.z < 8 || Math.min(Math.abs(by[0]), Math.abs(by[1])) * from.z < 9) return false;
          await drag(tab, from, by[0], by[1]); await answer(tab); return true;
        },
      };
      let typed = null;
      for (const [way, run] of Object.entries(ways)) {
        await choose(tab, name);
        const start = await ui(tab, `R.querySelector('[aria-label="Undo"]')?.disabled ?? null`);
        const before = JSON.stringify(await edits(tab));
        const ran = await run();
        const after = await measure(tab);
        if (ran && !typed) typed = after;
        else if (ran) { const bad = differ(after, typed, 1.2); if (bad) fail('c', `${way} ends other than typed: ${bad}`); else tally.same++; }
        // Undo back to where this way began
        for (let i = 0; i < 8 && JSON.stringify(await edits(tab)) !== before; i++) await undo();
        const restored = differ(await measure(tab), now, 0.5);
        if (restored) { fail('f', `undo after ${way}: ${restored}`); return { found, tally, log }; }
      }
    } else if (roll <= 72) {
      const label = d.pick(['Width', 'Height']), i = label === 'Width' ? 2 : 3;
      const shown = await field(tab, label);
      if (shown === null) { tally.refused++; continue; }
      const want = Math.max(10, Math.round(+shown.replace(',', '.') + d.pick([-20, 15, 40])));
      log.push(`type ${name} ${label} ${want}`);
      const kept = JSON.stringify(await edits(tab));
      await type(tab, label, want); await answer(tab);
      const after = await measure(tab), said = await alerted(tab), got = after.parts[at(target)].box[i];
      // A turned box has no width of its own on the page
      if (Math.abs(got - want) > 1.2 && !/holds again for|cannot|×/.test(said)) fail('a', `${name} ${label} is ${got} for ${want}, and nothing is said`);
      tally.sized++;
      // A size takes or gives room, and the page flows around it as its CSS says: counted, no fault
      if (outside(after, family()).some(p => !target.up.includes(p.k))) tally.flowed++;
      // A size the page does not give is not kept: then there is nothing to take back
      if (d.chance(0.3) && JSON.stringify(await edits(tab)) !== kept) { await back(now, 'a size'); await tab.press('Redo'); }
      now = await measure(tab);
    } else if (roll <= 90) {
      const texts = marked.filter(p => p.words);
      if (!texts.length) continue;
      const text = d.pick(texts), words = d.pick(['No', 'Much longer words than before,\nover\nthree lines and more of them', 'Two\nlines']);
      // Where each moved part stands with its own move taken out
      const own = await edits(tab), movedParts = marked.filter(p => { const e = own[`[data-edit="${p.name}"]`]; return e && (e.dx || e.dy); });
      const distances = async () => {
        const list = [];
        for (const p of movedParts.slice(0, 3)) {
          await choose(tab, p.name);
          const here = (await measure(tab)).parts[at(p)].box;
          const kept = JSON.stringify(await edits(tab));
          await tab.press('Reset position'); await answer(tab);
          const there = (await measure(tab)).parts[at(p)].box;
          for (let i = 0; i < 4 && JSON.stringify(await edits(tab)) !== kept; i++) await undo();
          list.push([here[0] - there[0], here[1] - there[1]]);
        }
        return list;
      };
      const before = await distances();
      await choose(tab, text.name);
      log.push(`words ${text.name} ${JSON.stringify(words.slice(0, 12))}`);
      if (!await type(tab, 'Words', words)) continue;
      await answer(tab);
      tally.words++;
      const after = await distances();
      // A repeat that took the words may have been moved back to the start; the rest keep their distance
      before.forEach((was, i) => { if (!near(was, after[i], 1.2)) fail('d', `${movedParts[i].name} was ${was} from its place, after the words ${after[i]}`); });
      now = await measure(tab);
    } else {
      if (!await tab.has('Duplicate')) continue;
      log.push(`duplicate ${name}`);
      const had = await tab.ev(`${IN} return JSON.stringify([...d.querySelectorAll('[data-edit-copy]')].map(c => c.dataset.editCopy)); })()`);
      // A copy is refused only for what in it is placed against the window or against a box outside it, and for
      // words that run over more than one line of a text: they have no box
      const outward = () => tab.ev(`${IN} const e = d.querySelector('[data-edit="${name}"]');
        return w.getComputedStyle(e).display === 'inline' && (e.getClientRects().length > 1 || e.children.length > 0) || [...e.querySelectorAll('*')].some(x => { const p = w.getComputedStyle(x).position; return p === 'fixed' || p === 'absolute' && !e.contains(x.offsetParent); }); })()`);
      // ... and for words that a table cell holds below its top: a block has no such place for them
      const centred = () => tab.ev(`${IN} const e = d.querySelector('[data-edit="${name}"]'), css = w.getComputedStyle(e), words = d.createRange(); words.selectNodeContents(e);
        const first = words.getClientRects()[0]; return css.display === 'table-cell' && !!first && first.top - e.getBoundingClientRect().top > parseFloat(css.paddingTop) + parseFloat(css.borderTopWidth) + 4; })()`);
      const whole = await itself(tab);
      const unchanged = async what => { const now2 = await itself(tab), i = whole.findIndex((x, j) => x !== now2[j]); if (i >= 0 || now2.length !== whole.length) fail('l', `${what} the duplicate of ${name} changed the page: ${whole[i]} to ${now2[i]}`); };
      await tab.press('Duplicate');
      await unchanged('making');
      const after = await measure(tab), why = await ui(tab, `R.querySelector('.hand').textContent`);
      const made = await tab.ev(`${IN} return [...d.querySelectorAll('[data-edit-copy]')].some(c => !${had}.includes(c.dataset.editCopy)); })()`);
      // ... or for what a box in it that cuts off would cut away
      const cuts = () => tab.ev(`${IN} const e = d.querySelector('[data-edit="${name}"]'); return [e, ...e.querySelectorAll('*')].some(x => !(x instanceof w.SVGElement) && w.getComputedStyle(x).overflow !== 'visible'); })()`);
      // In a drawing whose rules would tell one more child apart there is none
      if (!made && /Not duplicated/.test(why) && !target.svg && !await outward() && !await centred() && !(/would be cut off/.test(why) && await cuts()) && target.box[2] && target.box[3]) fail('k', `${name} is not duplicated`);
      if (after.copies.length > now.copies.length) {
        const unlike = await tab.ev(`${IN} w.scrollTo(0, 0);
          const inside = e => { const o = e.getBoundingClientRect(), range = d.createRange(); range.selectNodeContents(e);
            return [o.width, o.height, ...[...e.querySelectorAll('*')].map(x => x.getBoundingClientRect()).concat([...range.getClientRects()].filter(r => r.width)).flatMap(r => r.width || r.height ? [r.x - o.x, r.y - o.y, r.width, r.height] : [0, 0, 0, 0])]; };
          const copy = [...d.querySelectorAll('[data-edit-copy]')].find(c => !${had}.includes(c.dataset.editCopy));
          // What was duplicated inside the source is made again inside the duplicate
          [...copy.querySelectorAll('*')].filter(x => x.beside).forEach(x => x.remove());
          const a = inside(d.querySelector('[data-edit="${name}"]')), b = inside(copy);
          return a.length === b.length && a.every((n, i) => Math.abs(n - b[i]) <= 1.2) ? null : [a.map(Math.round), b.map(Math.round)]; })()`);
        if (unlike) fail('i', `the duplicate of ${name} looks different: ${JSON.stringify(unlike).slice(0, 200)}`);
      }
      if (after.parts.length === now.parts.length) {
        tally.copies++;
        const others = now.parts.filter(p => !holds(p) && !near(p.box, after.parts[at(p)].box));
        if (others.length) fail('b', `duplicating ${name} moved: ${others.slice(0, 3).map(p => `${p.name || p.k} ${p.box} to ${after.parts[at(p)].box}`).join('; ')}`);
      }
      // One more thing done with the new duplicate, which is chosen
      const then = made ? d.int(0, 4) : -1;
      if (then === 0 && target.words) {
        const words = d.pick(['No', 'Much longer words than before, far more than fit', 'Two\nlines']);
        const size = which => tab.ev(`${IN} w.scrollTo(0, 0); const e = ${which}, r = e.getBoundingClientRect(); return [r.width, r.height]; })()`);
        const copy = `[...d.querySelectorAll('[data-edit-copy]')].find(c => !${had}.includes(c.dataset.editCopy))`;
        const sizes = async () => Object.entries(await edits(tab)).filter(([k]) => k.startsWith('copy:')).map(([k, e]) => [k, e.w, e.h]).join();
        const set = await sizes();
        log.push(`words in the duplicate ${JSON.stringify(words.slice(0, 12))}`);
        if (await type(tab, 'Words', words)) {
          await answer(tab);
          if (await sizes() !== set) fail('n', `words in the duplicate of ${name} set its size: ${set} to ${await sizes()}`);
          const got = await size(copy);
          await choose(tab, name);
          if (await type(tab, 'Words', words)) {
            await answer(tab);
            const want = await size(`d.querySelector('[data-edit="${name}"]')`), now2 = await size(copy);
            if (!near(got, want, 1.5) || !near(now2, got, 1.5)) fail('n', `the duplicate of ${name} with the words is ${got}, then ${now2}, its source ${want}`);
            tally.worded = (tally.worded || 0) + 1;
            await undo();
          }
          await undo();
        }
      }
      else if (then === 2) {
        // What is seen of each duplicate and part: itself, or another of them over it
        const seen = () => tab.ev(`${IN} const all = [...d.querySelectorAll('[data-edit], [data-edit-copy]')], out = [];
          for (const e of all) {
            // Only the page is scrolled: scrollIntoView would also scroll a box that cuts off, which the layer puts
            // back a frame later, so that what is read in between is not what a person sees
            const at = e.getBoundingClientRect();
            w.scrollBy(at.x + at.width / 2 - w.innerWidth / 2, at.y + at.height / 2 - w.innerHeight / 2);
            const r = e.getBoundingClientRect();
            out.push([0.1, 0.5, 0.9].some(fx => [0.1, 0.5, 0.9].some(fy => { const top = d.elementsFromPoint(r.x + r.width * fx, r.y + r.height * fy)[0], p = top?.closest('[data-edit], [data-edit-copy]');
              return !!p && (e.contains(top) || !p.contains(e)); })) ? e.dataset.editCopy || e.dataset.edit : null);
          }
          w.scrollTo(0, 0);
          const scrolled = [...d.body.querySelectorAll('*')].filter(e => e.scrollTop || e.scrollLeft).map(e => e.dataset.edit || e.localName);
          if (scrolled.length) throw new Error('looking scrolled ' + scrolled);
          return out.filter(Boolean); })()`);
        for (let n = 0; n < 3; n++) {
          const onCopy = d.chance(0.7), button = d.pick(['Behind', 'Behind', 'In front']);
          if (!onCopy) await choose(tab, name);
          if (!await tab.has(button)) break;
          const were = await seen(), kept = JSON.stringify(await edits(tab));
          log.push(`${button} on ${onCopy ? 'the duplicate' : name}`);
          await tab.press(button); await answer(tab);
          const are = await seen(), gone = were.filter(x => !are.includes(x));
          if (gone.length) fail('o', `${button} on ${onCopy ? 'the duplicate of ' : ''}${name} made ${gone} disappear`);
          tally.ordered = (tally.ordered || 0) + 1;
          if (JSON.stringify(await edits(tab)) !== kept) await undo();
          if (!onCopy) break;
        }
      }
      else if (then === 3) {
        // The same change before and after duplicating, and a change of a part inside
        await undo();
        const inner = marked.filter(p => p.up.includes(target.k)), on = inner.length && d.chance(0.4) ? d.pick(inner) : target;
        const what = d.pick([...(on.words ? ['words'] : []), 'letters', 'colour', 'ground', ...(on === target ? ['width', 'width', 'width'] : [])]);
        const words = d.pick(['No', 'Much longer words than before, far more than fit', 'Two\nlines']), letters = d.pick([9, 24, 34]), by = d.pick([-20, 40]);
        const change = async () => {
          if (what === 'words') return type(tab, 'Words', words);
          if (what === 'letters') return type(tab, 'Letter size', letters);
          if (what === 'width') { const shown = await field(tab, 'Width'); return shown !== null && type(tab, 'Width', Math.max(20, Math.round(+shown + by))); }
          return tab.ui(`(() => { const i = [...R.querySelectorAll('input[type=color]')].filter(x => x.offsetParent)[${what === 'colour' ? 0 : 1}]; if (!i) return false; i.value = '#7c2d12'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
        };
        const made2 = `[...d.querySelectorAll('[data-edit-copy]')].find(c => !${had}.includes(c.dataset.editCopy))`;
        const picture = () => tab.ev(`${IN} w.scrollTo(0, 0); const root = ${made2}; if (!root) return null; const o = root.getBoundingClientRect(), range = d.createRange(); range.selectNodeContents(root);
          const all = [root, ...root.querySelectorAll('*')];
          return { boxes: [o.width, o.height, ...[...all.slice(1).map(x => x.getBoundingClientRect()), ...[...range.getClientRects()].filter(r => r.width)].flatMap(r => [r.x - o.x, r.y - o.y, r.width, r.height])],
            looks: all.map(x => { const c = w.getComputedStyle(x); return [c.color, c.backgroundColor, c.backgroundImage, c.fontSize, c.lineHeight, c.fontWeight, c.whiteSpace, c.borderStyle, c.borderColor].join(); }) }; })()`);
        const start = JSON.stringify(await edits(tab)), restore = async () => { for (let i = 0; i < 8 && JSON.stringify(await edits(tab)) !== start; i++) await undo(); };
        await choose(tab, on.name);
        log.push(`${what} of ${on.name}, then duplicate ${name}`);
        if (await change()) {
          await answer(tab); await choose(tab, name);
          if (await tab.has('Duplicate')) {
            const hard = await outward() || await centred();
            await tab.press('Duplicate');
            const before = await picture();
            if (!before && !hard) fail('p', `after the ${what} of ${on.name}, ${name} is not duplicated`);
            await restore();
            if (before && on === target) {
              await choose(tab, name); await tab.press('Duplicate');
              log.push(`duplicate ${name}, then ${what} of the duplicate`);
              if (await picture() && await change()) {
                await answer(tab);
                const after = await picture();
                if (before.looks.join(';') !== after.looks.join(';') || before.boxes.length !== after.boxes.length || before.boxes.some((n, i) => Math.abs(n - after.boxes[i]) > 1.2))
                  fail('p', `the ${what} of ${name} gives ${JSON.stringify(before).slice(0, 200)} before duplicating and ${JSON.stringify(after).slice(0, 200)} after`);
                tally.both = (tally.both || 0) + 1;
              }
            }
          }
        }
        await restore();
      }
      else if (then === 4) {
        // The duplicate takes a size, or says that it does not
        const shown = await field(tab, 'Width');
        if (shown !== null) {
          const want = Math.max(20, Math.round(+shown.replace(',', '.') * d.pick([0.7, 1.5])));
          log.push(`size the duplicate to ${want}`);
          await type(tab, 'Width', want); await answer(tab);
          const got = +(await field(tab, 'Width') ?? NaN), box = await tab.ev(`${IN} return [...d.querySelectorAll('[data-edit-copy]')].find(c => !${had}.includes(c.dataset.editCopy)).getBoundingClientRect().width; })()`);
          if ((Math.abs(box - want) > 1.5 || Math.abs(got - want) > 1.5) && !/holds again for|cannot|×|does not let/.test(await alerted(tab) + await ui(tab, `R.querySelector('.hand').textContent`))) fail('a', `the duplicate of ${name} is ${box} wide for ${want}, and nothing is said`);
          // A collapsed one is wrong whatever is said
          if (box < Math.min(+shown, want) / 2) fail('a', `the duplicate of ${name} shrank to ${box} for ${want}`);
          tally.copySized = (tally.copySized || 0) + 1;
        }
      }
      else if (then === 1) {
        await type(tab, 'Sideways', d.int(-40, 60)); await answer(tab); await unchanged('moving');
        await tab.press('Remove this copy'); await unchanged('removing');
        await undo();
      }
      now = await measure(tab);
    }
    now = await measure(tab);
    if (await elsewhere() !== written) fail('q', 'words went elsewhere');
    const scrolled = await tab.ev(`${IN} return [...d.body.querySelectorAll('*')].filter(e => (e.scrollLeft || e.scrollTop) && /hidden|clip/.test(w.getComputedStyle(e).overflow)).map(e => e.dataset.edit || e.localName); })()`);
    if (scrolled.length) fail('g', `a box inside the page is scrolled: ${scrolled}`);
    const moves = await edits(tab), still = now.parts.filter(p => { const e = moves[`[data-edit="${p.name}"]`]; return p.name && p.box[2] >= 2 && p.box[3] >= 2 && !e?.dx && !e?.dy; });
    if (still.length) {
      const p = d.pick(still);
      await choose(tab, p.name);
      const shown = [await field(tab, 'Sideways'), await field(tab, 'Up/down')];
      if (shown.some(n => n !== null && +n !== 0)) fail('h', `${p.name} was not moved and says ${shown}`);
    }
    // Above or left of the page only where it began there
    const gone = (p, i) => p.box[i] < -1 && !(first.parts[now.parts.indexOf(p)].box[i] < 0);
    const lost = now.parts.filter(p => p.name && p.box[2] && (gone(p, 0) || gone(p, 1)));
    // A move may put it there: that was asked
    const asked = /^(type n\d+ (Sideways|Up)|same move)/.test(log.at(-1) || '');
    if (lost.length && !asked) fail('e', `above or left of the page: ${lost.map(p => `${p.name} ${p.box}`)}`);
    // A copy that a move took off the page, with the part it is in, stays there
    const off = list => list.filter(c => c[0] < -1 || c[1] < -1).length;
    if (!asked && off(now.copies) > off(prior.copies)) fail('e', `a copy above or left of the page: ${JSON.stringify(now.copies)}`);
  }
  const away = page => page.parts.find(p => p.name && p.away);
  const gone = away(now);
  if (gone) {
    log.push(`switch to phone with ${gone.name} chosen`);
    await choose(tab, gone.name);
    await tab.view('phone');
    if (await tab.has('Duplicate') || await tab.ui(`!!R.querySelector('aside.left li button[aria-current=true]')`)) fail('j', `${gone.name} stays chosen in a view that does not show it`);
    await tab.view('desktop');
  }
  await whatIsKept();
  now = await measure(tab);
  // Acts that leave little or nothing to measure, in every width: all of it must be taken in again
  async function whatIsKept() {
    const views = ['desktop', 'phone'];
    if (d.chance(0.5) && await tab.has('Add tablet')) { log.push('add tablet'); await tab.press('Add tablet'); await sleep(400); views.push('tablet'); }
    // Where acts go wrong more easily: parts that one width shows, repeats, and what holds an emptied part
    const all = await tab.ev(`${IN} return [...d.querySelectorAll('[data-edit]')].map(e => ({ name: e.dataset.edit, odd: !!e.closest('.tab,.ph') || /^[uv]$/.test(e.dataset.editGroup || ''),
      words: !e.children.length && !!e.textContent.trim(), up: (() => { const list = []; for (let p = e; p; p = p.parentElement) if (p.dataset.edit) list.push(p.dataset.edit); return list; })() })); })()`);
    let emptied;
    for (let n = d.int(3, 7); n; n--) {
      const view = d.pick(views);
      await tab.ui('(R.activeElement?.blur(), 1)');
      await tab.view(view);
      const names = await tab.ui(`[...R.querySelectorAll('aside.left li button')].map(b => b.textContent)`);
      if (!names.length) continue;
      const some = list => list.length && d.pick(list);
      let what = d.pick(['empty', 'empty', 'note', 'keep', 'hide', 'duplicate', 'duplicate', 'In front', 'letters', 'ground', 'colour', 'move']);
      let name = d.chance(0.5) && some(all.filter(p => p.odd && names.includes(p.name)).map(p => p.name)) || d.pick(names);
      if (what === 'empty') name = some(all.filter(p => p.words && names.includes(p.name)).map(p => p.name)) || name;
      if (emptied && d.chance(0.4)) { what = 'duplicate'; name = some(emptied.up.filter(x => names.includes(x))) || name; }
      if (what === 'empty') emptied = all.find(p => p.name === name);
      log.push(`in ${view}: ${what} ${name}`);
      await tab.ui('(R.activeElement?.blur(), 1)');
      if (!await tab.ui(`(() => { const b = [...R.querySelectorAll('aside.left li button')].find(b => b.textContent === ${JSON.stringify(name)}); b?.click(); return !!b; })()`)) { fail('x', `no ${name} in ${await tab.ui(`[...R.querySelectorAll('aside.left li button')].map(b => b.textContent).join()`)}; had ${names}`); continue; }
      await sleep(80);
      if (what === 'empty') await type(tab, 'Words', '');
      else if (what === 'note') await type(tab, 'Note: what should change here', 'here');
      else if (what === 'keep') await tab.ui(`(() => { const i = [...R.querySelectorAll('label')].find(l => l.textContent.trim() === 'Keep exactly like this' && l.offsetParent)?.querySelector('input'); if (i && !i.disabled) i.click(); return 1; })()`);
      else if (what === 'letters') await type(tab, 'Letter size', d.pick([9, 24]));
      else if (what === 'move') await type(tab, 'Sideways', d.int(-30, 40));
      else if (what === 'ground' || what === 'colour') await tab.ui(`(() => { const i = [...R.querySelectorAll('input[type=color]')].filter(x => x.offsetParent)[${what === 'colour' ? 0 : 1}]; if (!i || i.disabled) return 1; i.value = '#7c2d12'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); return 1; })()`);
      else {
        const button = { hide: 'Hide', duplicate: 'Duplicate', 'In front': 'In front' }[what];
        if (await tab.has(button)) await tab.ui(`(() => { const b = button('${button}'); if (!b.disabled) b.click(); return 1; })()`);
      }
      await sleep(60); await answer(tab);
    }
    await tab.ui('(R.activeElement?.blur(), 1)');
    await tab.view('desktop');
  }
  log.push('reload');
  now = await measure(tab);
  const result = await tab.result();
  await tab.reload();
  let bad = differ(await measure(tab), now, 0.6);
  if (bad) fail('f', `reload: ${bad}`);
  log.push('load');
  await tab.ev('localStorage.clear()'); await tab.reload(); await tab.load(result);
  if (await elsewhere() !== written) fail('q', 'loading sent words elsewhere');
  bad = differ(await measure(tab), now, 0.6);
  if (bad) fail('f', `loading: ${bad}`);
  // In a fresh page, which has open only the views that such a page has: nothing is said, and the result is
  // the same but for when the page was saved
  const said = await alerted(tab);
  if (said) fail('u', `loading says: ${said.slice(0, 200)}`);
  else {
    const bare = r => { const { check, page, ...rest } = r; return JSON.stringify(rest); }, a = bare(result), b = bare(await tab.result());
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    if (a !== b) fail('u', `the result was ${a.slice(i - 80, i + 80)} and is ${b.slice(i - 80, i + 80)}`);
  }
  return { found, tally, log };
}

// Runs pages `from` to `to` in one browser
export async function rules(browser, { dir, from, to, acts, kind, each }) {
  const tab = await browser.first(), total = {}, all = [];
  for (let seed = from; seed <= to; seed++) {
    const page = makePage(dice(seed), kind), file = path.join(dir, `rules-${seed}.html`);
    fs.writeFileSync(file, page.html);
    let got;
    try { got = await pageRules(tab, pathToFileURL(file).href, seed, { acts }); }
    catch (e) { got = { found: [{ rule: 'x', what: e.message.slice(0, 300) }], tally: {}, log: [] }; }
    for (const [key, n] of Object.entries(got.tally)) total[key] = (total[key] || 0) + n;
    for (const f of got.found) all.push({ seed, kinds: page.kinds, ...f, log: got.log });
    each?.(seed, page.kinds, got);
  }
  return { found: all, total };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [from = 1, to = 20] = process.argv.slice(2).map(Number);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edit-layer-rules-'));
  fs.copyFileSync(path.join(process.env.LAYER || path.join(path.dirname(fileURLToPath(import.meta.url)), '../../skills/edit-design-by-hand/assets'), 'edit-layer.js'), path.join(dir, 'edit-layer.js'));
  const browser = await launch();
  try {
    const { found, total } = await rules(browser, { dir, from, to, kind: process.env.KIND, each: (seed, kinds, got) => {
      for (const f of got.found) console.log(`FAIL seed ${seed} [${kinds}] rule ${f.rule}: ${f.what}\n     after ${f.act}; log ${got.log.slice(0, got.log.indexOf(f.act) + 1).join(' | ')}`);
    } });
    console.log(`pages ${from}-${to}: ${found.length} findings ${JSON.stringify(total)}`);
  } finally {
    await browser.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
