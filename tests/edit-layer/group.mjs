// What a change to a repeated part does, said a second time, in plain data and apart from the layer:
// random short runs on a group of an ordinary, a padded and a turned member, and after every act each
// member has to hold what this model holds, in the work and on the page. The seed says which run

// What the page gives each member: the padded one is never narrower than its padding, the turned one
// takes no size
export const GROUP_BODY = ['a', 'b', 'c'].map((n, i) => `<p data-edit="${n}" data-edit-group="x" style="top:${40 + i * 180}px">Buy</p>`).join('');
export const GROUP_CSS = 'p{position:absolute;left:60px;width:200px;background:#ddd;margin:0}[data-edit=b]{padding:0 50px}[data-edit=c]{transform:rotate(30deg)}';
const NAMES = ['a', 'b', 'c'], WIDTH = [200, 300, 200], HEIGHT = 20, ALL = [0, 1, 2];
const least = (j, p, v) => p === 'w' && j === 1 ? Math.max(v, 100) : v;
const sized = p => p === 'w' || p === 'h';
const can = (j, p) => !(j === 2 && sized(p));

/* ---------- the rules ---------- */

// A member holds values (`val`, absent is as on the page) and, for each, from which member it came
// through the group (`via`, its number, negative where it was not taken). `reach` says whom a member's
// later changes take along, `wreach` the same for words
const start = () => ({ mem: ALL.map(() => ({ val: {}, via: {} })), reach: [null, null, null], wreach: [null, null, null] });
const copy = x => JSON.parse(JSON.stringify(x));
const PLACE = ['dx', 'dy'];
const changes = (p, a, b) => PLACE.includes(p) ? (a ?? 0) !== (b ?? 0) : a !== b;
const nothing = (p, x) => PLACE.includes(p) ? !x : x === undefined;
const follows = (m, j, p, had) => m.mem[j].via[p] !== undefined || (nothing(p, m.mem[j].val[p]) && nothing(p, had));
const covered = (i, r) => !r || r.mode === 'one' ? [] : ALL.filter(j => j !== i && (r.mode === 'all' || r.which.includes(j + 1)));
const set = (object, key, value) => { if (value === undefined) delete object[key]; else object[key] = value; };

function give(m, j, p, v, n) {
  const x = m.mem[j];
  if (v === undefined) { delete x.val[p]; delete x.via[p]; return; }
  if (can(j, p)) x.val[p] = least(j, p, v);
  x.via[p] = can(j, p) && x.val[p] === v ? n : -n;
}
function takeBack(m, j, n, words) {
  const x = m.mem[j];
  for (const p of Object.keys(x.via)) if ((p === 'text') === words && Math.abs(x.via[p]) === n) { delete x.val[p]; delete x.via[p]; }
}
function narrow(m, i, got) {
  for (const o of ALL) {
    if (o === i || got.includes(o) || !m.wreach[o]) continue;
    const was = covered(o, m.wreach[o]), left = was.filter(k => k !== i && !got.includes(k));
    if (left.length !== was.length) m.wreach[o] = { mode: left.length ? 'some' : 'one', which: left.map(k => k + 1) };
  }
}
// The chosen reach takes what member i has that `base` had not; everybody else is as in `base`
function claim(m, base, i, words) {
  const n = i + 1, taken = covered(i, (words ? m.wreach : m.reach)[i]);
  for (const j of ALL) {
    if (j === i) continue;
    const x = m.mem[j], old = base.mem[j];
    if (words) {
      set(x.val, 'text', old.val.text); set(x.via, 'text', old.via.text); m.wreach[j] = copy(base.wreach[j]);
      if (taken.includes(j)) { set(x.val, 'text', m.mem[i].val.text); set(x.via, 'text', m.mem[i].val.text === undefined ? undefined : n); m.wreach[j] = null; }
    } else {
      const t = x.val.text, tv = x.via.text;
      m.mem[j] = copy(old); set(m.mem[j].val, 'text', t); set(m.mem[j].via, 'text', tv);
      if (!taken.includes(j)) continue;
      const was = base.mem[i].val, now = m.mem[i].val;
      for (const p of new Set([...Object.keys(was), ...Object.keys(now)])) if (p !== 'text' && changes(p, was[p], now[p])) give(m, j, p, now[p], n);
    }
  }
  if (words) narrow(m, i, taken);
}
// Had the reach covered member i alone: the others give back what came from it, it keeps what came to it
function alone(m, i, words) {
  const base = copy(m), n = i + 1;
  for (const j of ALL) if (j !== i) takeBack(base, j, n, words);
  const x = base.mem[i];
  for (const p of Object.keys(x.val)) if ((p === 'text') === words && x.via[p] === undefined) delete x.val[p];
  return base;
}
// A reach without any change left is forgotten
function prune(m) {
  for (const i of ALL) {
    if (!Object.keys(m.mem[i].val).some(p => p !== 'text')) m.reach[i] = null;
    if (m.mem[i].val.text === undefined) m.wreach[i] = null;
  }
}
// The person sets `values` on member i, whose own they are from then on; `typed` is what was asked for
// where the page gives i itself something else. Returns the state from before where a question opens
function own(m, i, values, typed = values) {
  const words = 'text' in values, reach = words ? m.wreach : m.reach, base = copy(m), had = { ...m.mem[i].val }, n = i + 1;
  const asked = !reach[i];
  if (asked) {
    const one = words ? new Set(ALL.map(j => m.mem[j].val.text ?? 'Buy')).size > 1 : Object.keys(had).some(p => p !== 'text');
    reach[i] = { mode: one ? 'one' : 'all', which: [] };
  }
  const geometry = ['dx', 'dy', 'w', 'h'], own = Object.keys(values).filter(p => !geometry.includes(p) || changes(p, had[p], typed[p]));
  for (const p of Object.keys(values)) set(m.mem[i].val, p, values[p]);
  for (const p of own) delete m.mem[i].via[p];
  const got = [];
  if (asked) claim(m, base, i, words);
  else {
    for (const j of covered(i, reach[i])) for (const p of own) {
      if (changes(p, had[p], typed[p]) && follows(m, j, p, had[p])) { give(m, j, p, values[p], n); got.push(j); }
    }
    if (words) narrow(m, i, got);
  }
  return asked ? base : null;
}
// Picks a reach, as the radio buttons and the field for numbers do
function pick(m, base, i, words, mode, which, step) {
  const reach = words ? m.wreach : m.reach;
  if (!reach[i]) return;   // forgotten meanwhile: there was no change left to give
  if (mode !== reach[i].mode) { reach[i] = { mode, which: reach[i].which }; claim(m, base, i, words); step(); }
  if (mode === 'some' && reach[i]) { reach[i] = { mode, which }; claim(m, base, i, words); step(); }
}

/* ---------- a run ---------- */

const rng = seed => () => {
  seed = seed + 0x6d2b79f5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};

// What the model holds, in the shape that is compared
const said = m => ALL.map(i => {
  const { val, via } = m.mem[i], sorted = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).sort(([a], [b]) => a < b ? -1 : 1));
  const values = { ...val };
  for (const p of PLACE) if (!values[p]) delete values[p];
  const reach = r => r ? (r.mode === 'some' ? `some ${r.which}` : r.mode) : '';
  return { member: NAMES[i], val: sorted(values), via: sorted(via), reach: reach(m.reach[i]), wreach: reach(m.wreach[i]) };
});

// Runs in the page: one act by the list, the fields and the buttons, and what the work then holds
const DRIVER = `window.__do = act => {
  const R = document.querySelector('edit-layer-ui').shadowRoot, shown = e => e && e.offsetParent && !e.disabled;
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
  listed(act.name).click();
  if (act.kind === 'set') {
    const { p, v } = act;
    if (p === 'hidden') v ? press('Hide') : press('Show again: ' + act.name);
    else if (p === 'size') send(R.querySelector('input[aria-label="Letter size"]'), v, 'input', 'change');
    else if (p === 'color' || p === 'background') send([...R.querySelectorAll('input[type=color]')].filter(shown)[p === 'color' ? 0 : 1], v, 'input', 'change');
    else if (p === 'text') send(labelled('Words'), v, 'input', 'change');
    else send(labelled({ dx: 'Sideways', dy: 'Up/down', w: 'Width', h: 'Height' }[p]), v, 'change');
  } else if (act.kind === 'scope') press('Change', act.row);
  else if (act.kind === 'reset') press('Reset this part');
  else if (act.kind === 'chosen') {
    listed(act.other).dispatchEvent(new MouseEvent('click', { shiftKey: true, bubbles: true }));
    send(labelled(act.p === 'dx' ? 'Sideways' : 'Up/down'), act.v, 'change');
  }
  return answer();
};
window.__work = () => {
  const work = Object.values(localStorage).map(x => { try { return JSON.parse(x).result?.work; } catch (e) { return null; } }).find(Boolean);
  const st = work?.state, at = n => '[data-edit="' + n + '"]', d = [...document.querySelector('edit-layer-ui').shadowRoot.querySelectorAll('iframe')].find(f => f.style.visibility === 'visible').contentDocument;
  const sorted = o => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a < b ? -1 : 1));
  const reach = r => r ? (r.mode === 'some' ? 'some ' + r.which : r.mode) : '';
  return ['a', 'b', 'c'].map(n => {
    const val = { ...st?.edits.desktop[at(n)] }, via = { ...st?.marks.desktop[at(n)] }, shared = st?.shared[at(n)] || {};
    for (const p of ['dx', 'dy']) if (!val[p]) delete val[p];
    if (shared.text !== undefined) val.text = shared.text;
    if (st?.wordFrom[at(n)] !== undefined) via.text = st.wordFrom[at(n)];
    const e = d.querySelector(at(n)), r = e.getBoundingClientRect(), css = getComputedStyle(e);
    return { member: n, val: sorted(val), via: sorted(via), reach: reach(st?.reach.desktop[at(n)]), wreach: reach(shared.wordScope),
      page: { x: r.x, y: r.y, w: r.width, h: r.height, size: parseFloat(css.fontSize), color: css.color, background: css.backgroundColor, hidden: css.visibility === 'hidden', text: e.textContent } };
  });
};`;

const rgb = hex => `rgb(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;
// What of the model the page does not show
function offPage(m, work, untouched) {
  return ALL.flatMap(i => {
    const { val } = m.mem[i], was = untouched[i].page, is = work[i].page;
    const want = { x: was.x + (val.dx || 0), y: was.y + (val.dy || 0), ...(i !== 2 && { w: val.w ?? was.w, h: val.h ?? was.h }), size: val.size ?? was.size,
      color: val.color ? rgb(val.color) : was.color, background: val.background ? rgb(val.background) : was.background, hidden: !!val.hidden, text: val.text ?? was.text };
    // A turned part moves as one; its box is its own
    return Object.entries(want).filter(([k, x]) => typeof x === 'number' ? Math.abs(x - is[k]) > 0.6 : x !== is[k]).map(([k, x]) => `${NAMES[i]} ${k}: ${is[k]} for ${x}`);
  });
}

const VALUES = { dx: [-20, 0, 15, 40], dy: [-10, 0, 25], w: [80, 150, 240], h: [30, 60], size: [10, 16, 30], color: ['#cc0000', '#00aa00', '#0000cc'],
  background: ['#ffee00', '#99ccff'], hidden: [true, undefined], text: ['Pay', 'Get', 'Take'] };

export async function groupRules(browser, { url, from, to, acts = 8 }) {
  const tab = await browser.first();
  await tab.open(url);
  const count = { acts: 0, asked: 0 };
  for (let seed = from; seed <= to; seed++) {
    await tab.ev('localStorage.clear()'); await tab.reload(); await tab.ev(DRIVER);
    const next = rng(seed), of = list => list[Math.floor(next() * list.length)], log = [];
    const untouched = await tab.ev('__work()');
    let m = start(), history = [JSON.stringify(said(m))], states = [copy(m)];
    const step = () => { prune(m); const now = JSON.stringify(said(m)); if (now !== history.at(-1)) { history.push(now); states.push(copy(m)); } else states[states.length - 1] = copy(m); };
    for (let k = 0; k < acts; k++) {
      const roll = next(), i = of(ALL), name = NAMES[i];
      const answer = () => { const mode = of([undefined, 'one', 'some', 'all', 'all']); return { mode, ...(mode === 'some' && { which: of([[1], [2], [3], [1, 2], [2, 3], [1, 3]]) }) }; };
      let act;
      if (roll < 0.5) {
        const p = of(Object.keys(VALUES).filter(p => can(i, p))), val = m.mem[i].val;
        const now = PLACE.includes(p) ? val[p] || 0 : p === 'w' ? val.w ?? WIDTH[i] : p === 'h' ? val.h ?? HEIGHT : p === 'size' ? val.size ?? 14 : val[p];
        const v = p === 'hidden' ? (val.hidden ? undefined : true) : of(VALUES[p].filter(x => x !== now));
        act = { kind: 'set', name, p, v, ...answer() };
      } else if (roll < 0.68) {
        const words = next() < 0.3, reach = (words ? m.wreach : m.reach)[i];
        if (!reach) continue;
        const a = answer();
        act = { kind: 'scope', name, words, row: words && m.reach[i] ? 1 : 0, ...a, mode: a.mode || 'one', ...(!a.mode && { mode: 'one' }) };
      } else if (roll < 0.75) act = { kind: 'reset', name };
      else if (roll < 0.83) act = { kind: 'chosen', name, other: of(NAMES.filter(n => n !== name)), p: of(PLACE), v: of([-15, 0, 20, 35]) };
      else if (roll < 0.93) act = { kind: 'undo' };
      else act = { kind: 'reload' };
      log.push(act);
      count.acts++;

      let asked = false, got;
      if (act.kind === 'undo') {
        if (history.length > 1) {
          history.pop(); states.pop(); m = copy(states.at(-1));
          const before = JSON.stringify(await tab.ev('__work()'));
          // The layer may hold a step that changed nothing anybody can see
          for (let n = 0; n < 4; n++) { await tab.press('Undo'); if (JSON.stringify(await tab.ev('__work()')) !== before) break; }
        }
      } else if (act.kind === 'reload') {
        await tab.reload(); await tab.ev(DRIVER);
        history = [history.at(-1)]; states = [copy(m)];
      } else {
        asked = await tab.ev(`__do(${JSON.stringify(act)})`);
        let base = null;
        if (act.kind === 'set') {
          const { p, v } = act, val = m.mem[i].val;
          let typed = { [p]: v };
          if (sized(p) || PLACE.includes(p)) typed = { dx: val.dx || 0, dy: val.dy || 0, ...(sized(p) && { w: val.w ?? WIDTH[i], h: val.h ?? HEIGHT }), ...typed };
          const values = Object.fromEntries(Object.entries(typed).map(([q, x]) => [q, sized(q) ? least(i, q, x) : x]));
          if (i === 2) { delete values.w; delete values.h; delete typed.w; delete typed.h; }
          base = own(m, i, values, typed);
          // A move back to where the part stood is no change
          if (PLACE.includes(p) && !m.mem[i].val.dx && !m.mem[i].val.dy && m.mem[i].val.w === undefined && m.mem[i].val.h === undefined) { delete m.mem[i].val.dx; delete m.mem[i].val.dy; }
          step();
          if (base && act.mode) pick(m, base, i, p === 'text', act.mode, act.which, step);
        } else if (act.kind === 'scope') {
          pick(m, alone(m, i, act.words), i, act.words, act.mode, act.which, step);
          step();
        } else if (act.kind === 'reset') {
          for (const j of ALL) if (j !== i) { takeBack(m, j, i + 1, false); takeBack(m, j, i + 1, true); }
          m.mem[i] = { val: {}, via: {} }; m.reach[i] = m.wreach[i] = null;
          step();
        } else {
          for (const j of [i, NAMES.indexOf(act.other)]) {
            const x = m.mem[j], values = { dx: x.val.dx || 0, dy: x.val.dy || 0, [act.p]: act.v };
            if (changes(act.p, x.val[act.p], act.v)) delete x.via[act.p];
            Object.assign(x.val, values);
          }
          step();
        }
        // The question goes with its reach, which a move back to where the part stood can end at once
        const wanted = act.kind === 'scope' || (!!base && !!(act.p === 'text' ? m.wreach : m.reach)[i]);
        if (asked !== wanted) fail(`asked: ${asked} for ${wanted}`);
        count.asked += asked;
      }
      got = await tab.ev('__work()');
      const mine = said(m), theirs = got.map(({ page, ...x }) => x);
      const wrong = ALL.filter(j => JSON.stringify(mine[j]) !== JSON.stringify(theirs[j]));
      if (wrong.length) fail(wrong.map(j => `the model has ${JSON.stringify(mine[j])}, the layer ${JSON.stringify(theirs[j])}`).join('; '));
      const off = offPage(m, got, untouched);
      if (off.length) fail(off.slice(0, 3).join('; '));
    }
    function fail(what) { throw new Error(`seed ${seed}: ${what}\n     ${log.map(a => JSON.stringify(a)).join('\n     ')}`); }
  }
  return count;
}
