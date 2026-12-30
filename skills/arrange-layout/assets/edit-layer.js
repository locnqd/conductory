/* edit-layer.js: put one line into a copy of a page,  <script src="edit-layer.js"></script>,
   open it, and a person edits the real design by hand at a computer. An agent reads the differences
   as JSON. Put the line first in <head>: the page is kept from the network only from there on.

   The page is shown again inside one frame per view width, built from its rendered HTML without
   scripts, so media queries are real and nothing of the page runs or reacts. All interface lives in a
   shadow root above the page. Numbers are CSS pixels from the top left of the page (of the picture for
   an SVG), measured in the frame at scroll 0. Nothing is ever written into the page's file. */
(() => {
'use strict';
if (window.parent !== window && window.frameElement?.dataset.editFrame) return;

/* ---------- no real calls from the copy ---------- */

// A policy added by a script binds the rest of the page's life, also calls through references that the
// page kept: fetch, XMLHttpRequest, WebSocket, EventSource, sendBeacon and sending a form
const calls = [];
let warnCalls = () => {};
addEventListener('securitypolicyviolation', e => {
  if (e.violatedDirective !== 'connect-src' && e.violatedDirective !== 'form-action') return;
  const what = `${e.violatedDirective === 'form-action' ? 'form' : 'request'} ${String(e.blockedURI).slice(0, 120)}`;
  if (!calls.includes(what) && calls.length < 20) calls.push(what);
  warnCalls();
});
const guard = document.createElement('meta');
guard.httpEquiv = 'Content-Security-Policy';
guard.content = "connect-src data: blob:; form-action 'none'";
(document.head || document.documentElement).prepend(guard);

/* ---------- words ---------- */

const WORDS = {
  loading: 'Loading the page…', broken: 'The editing layer cannot start: {reason}',
  parts: 'Parts', values: 'Values', calls: 'The page tried to reach the network. It was blocked, but check that this copy has its calls cut out:',
  original: 'Original', strength: 'Strength of the original', gone: 'Undo all changes to this part', looks: 'Looks', move: 'Position', about: 'Note',
  toolbar: 'Editing tools', screen: 'Screen', desktop: 'Desktop', phone: 'Phone', picture: 'Picture', zoom: 'Zoom', fit: 'Fit',
  undo: 'Undo', redo: 'Redo', reset: 'Everything back', draw: 'Comment block',
  rect: 'Rectangle', round: 'Rounded', circle: 'Circle', arrow: 'Arrow', line: 'Line', add: 'Add in the middle',
  canvas: 'The page. Choose a part, then move it with the arrow keys; Shift moves 16 pixels, Alt changes the size.',
  hint: 'Drag to move, drag the corner to resize, double-click to change words. Alt: no snapping. Arrows: 1 px, with Shift 16 px.',
  none: 'Nothing chosen. Click a part of the page, or one in the list.', parent: 'Select what holds it', chosen: '{name} chosen',
  place: 'Place and size, in pixels', x: 'From the left', y: 'From the top', width: 'Width', height: 'Height',
  dx: 'Away from the original place, sideways', dy: 'Away from the original place, up and down',
  home: 'Back to the original place',
  text: 'Words', size: 'Letter size', color: 'Text colour', background: 'Background colour',
  front: 'In front', behind: 'Behind', hide: 'Hide', show: 'Show again: {name}', note: 'Note: what should change here',
  keep: 'Keep exactly like this', notes: 'Notes', hiddenParts: 'Hidden parts', comments: 'Comment blocks',
  comment: 'What should come here', shape: 'Shape', remove: 'Remove this block', block: 'Block {n}',
  chip: 'x {x}, y {y} ({dx}, {dy})',
  hand: 'Hand over', save: 'Save to the project folder', copy: 'Copy for the agent', download: 'Download',
  outLabel: 'Select all of this text, copy it, and paste it in the chat', loadTitle: 'Load a saved result',
  pasteLabel: 'Paste a saved or copied result', load: 'Load', fileLabel: 'Or choose a file',
  notYet: 'Not saving to a file yet.', afterReload: 'After the reload nothing is saved to the file by itself. Press "Save to the project folder" again.',
  pending: 'Changes not saved yet…', saved: 'Saved to {name}, {time}', notSaved: 'NOT saved: {reason}',
  noStorage: 'This browser keeps nothing for this page: save or copy your work before you close it.',
  copied: 'Copied. Paste it in the chat.', copyFail: 'Copying was refused. Select the text below yourself.',
  downloaded: 'Downloaded {name}.', loaded: 'Loaded. Undo takes it back.', loadedPart: 'Loaded what still fits. Not loaded:',
  refused: 'Not loaded, nothing changed: {reason}', badJson: 'this is not a result of this tool', otherPage: 'it belongs to another page',
  missing: '{name}: the part is no longer there', changedText: '{name}: its words have changed since',
  unread: 'Work kept in this browser did not fit the page any more. A copy of it has been set aside.', setAside: 'Download the work set aside',
  clash: 'There is other work on this page, from another tab or window. Nothing has been written over it. Which should stay?',
  clashShort: 'there is other work, choose above', theirs: 'Open the other work', mine: 'Keep what is on this screen',
  undone: 'Undone', redone: 'Redone', wasReset: 'Everything is back to the original. Undo takes it back.',
};

const SHAPES = ['rect', 'round', 'circle', 'arrow', 'line'];
const INLINE = 'a,abbr,b,br,cite,code,em,i,mark,q,s,small,span,strong,sub,sup,time,u';
const SVGNS = 'http://www.w3.org/2000/svg';
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const num = v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e6;
const r1 = v => Math.round(v * 10) / 10 || 0;
const clone = v => JSON.parse(JSON.stringify(v));

let settings = {}, lang = '', words = WORDS;
const t = (key, values = {}) => (Object.hasOwn(words, key) && typeof words[key] === 'string' ? words[key] : WORDS[key]).replace(/\{(\w+)\}/g, (m, k) => k in values ? values[k] : m);

/* ---------- the interface ---------- */

const CSS = `
:host{color-scheme:light dark}
*{box-sizing:border-box;margin:0;padding:0}
[hidden]{display:none!important}
.app{position:absolute;inset:0;display:flex;flex-direction:column;font:13px/1.4 system-ui,sans-serif;letter-spacing:normal;text-align:left;
  --bg:#e9ebef;--panel:#fff;--field:#f4f5f7;--line:#dde0e6;--text:#1b1e24;--soft:#636a76;--accent:#4f46e5;--on:#eeedfd;--mark:#8a2be2;--warn:#b00020;background:var(--bg);color:var(--text)}
header{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;min-height:48px;padding:8px 12px;background:var(--panel);border-bottom:1px solid var(--line)}
header h1{font-size:14px;margin-right:auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:240px}
.bar{display:flex;flex-wrap:wrap;gap:4px;align-items:center}
.seg{background:var(--field);border-radius:8px;padding:2px;gap:2px}
button,input,select,textarea{font:inherit;color:inherit;background:var(--field);border:1px solid transparent;border-radius:6px;padding:4px 8px;max-width:100%;min-height:28px}
button{cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:4px;background:transparent}
button:hover:not(:disabled){background:var(--on)}
.seg button[aria-pressed=true]{background:var(--panel);box-shadow:0 1px 3px #0003}
button[aria-pressed=true],button[aria-current=true]{background:var(--on);color:var(--accent);font-weight:600}
button:disabled{opacity:.4;cursor:default}
.solid{background:var(--accent);color:#fff}
.solid:hover:not(:disabled){background:var(--accent);filter:brightness(1.1)}
.line{border-color:var(--line)}
svg.icon{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
input[type=number]{width:100%}
input[type=range]{width:100%;padding:0;background:transparent;accent-color:var(--accent);min-height:20px}
input[type=color]{width:32px;height:28px;padding:2px}
input[type=file],textarea{width:100%}
textarea{min-height:64px;resize:vertical}
main{flex:1;display:flex;min-height:0}
.stage{flex:1;overflow:auto;padding:16px;min-width:0}
.view{position:relative;margin:0 auto;box-shadow:0 2px 16px #0003;background:#fff}
.view iframe{position:absolute;left:0;top:0;border:0;transform-origin:0 0;background:#fff;color-scheme:normal}
.over{position:absolute;inset:0;overflow:hidden;touch-action:none;cursor:default;user-select:none;-webkit-user-select:none}
.under{position:absolute;left:0;top:0;pointer-events:none;max-width:none}
.sel,.hov{position:absolute;border:1.5px solid var(--accent);pointer-events:none}
.hov{border-width:1px;opacity:.6}
.grip{position:absolute;width:12px;height:12px;border-radius:2px;background:#fff;border:1.5px solid var(--accent);cursor:nwse-resize}
.chip{position:absolute;background:#1d1f23;color:#fff;padding:2px 8px;border-radius:4px;font-size:12px;white-space:nowrap;pointer-events:none;z-index:3;font-variant-numeric:tabular-nums}
.guide{position:absolute;background:#e0007a;pointer-events:none}
.mark{position:absolute;min-width:20px;height:20px;min-height:20px;border-radius:10px;background:var(--mark);color:#fff;font:bold 12px/20px system-ui;border:0;padding:0 4px;z-index:2}
.mark:hover:not(:disabled){background:var(--mark)}
.over svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.over svg *{fill:#8a2be222;stroke:#8a2be2;stroke-width:2;stroke-dasharray:7 4}
.over svg .on{stroke-width:4}
.over svg text{fill:#4b0f8a;stroke:#fff;stroke-width:3;paint-order:stroke;stroke-dasharray:none;font:bold 13px system-ui}
.edit{position:absolute;z-index:4;background:#fff;color:#111;border-color:var(--accent);min-width:160px}
aside{width:272px;flex:none;overflow:auto;background:var(--panel);display:flex;flex-direction:column}
aside.left{width:232px;border-right:1px solid var(--line)}
aside.right{border-left:1px solid var(--line)}
section,details{display:flex;flex-direction:column;gap:8px;padding:12px;border-bottom:1px solid var(--line);flex:none}
h2,summary{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--soft)}
summary{cursor:pointer}
label{display:flex;flex-direction:column;gap:4px;color:var(--soft)}
label>*{color:var(--text)}
label.row{flex-direction:row;align-items:center;gap:8px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
ul{list-style:none;display:flex;flex-direction:column;gap:2px}
ul button{width:100%;justify-content:flex-start;text-align:left;overflow:hidden}
ul button span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bad{color:var(--warn);font-weight:700}
.small{font-size:12px;color:var(--soft)}
.alert{margin:8px 12px;padding:8px 12px;border:2px solid var(--warn);border-radius:8px;background:var(--panel)}
.hand{position:sticky;bottom:0;margin-top:auto;max-height:50%;overflow:auto;background:var(--panel);border-top:1px solid var(--line)}
.hand button{min-height:28px}
.bar input[type=range]{width:96px}
.over:focus-visible{outline-offset:4px}
.live{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.wait{margin:auto;padding:24px}
@media (prefers-color-scheme:dark){.app{--bg:#131417;--panel:#1e2025;--field:#282b32;--line:#33363f;--text:#e8eaee;--soft:#9aa1ad;--accent:#8b85ff;--on:#2f2d55;--warn:#ff8a9a}.solid{color:#131417}}
`;

// Small icons, 16 by 16
const ICONS = {
  undo: 'M6 3 2.5 6.5 6 10M2.5 6.5H10a3.5 3.5 0 0 1 0 7H7', redo: 'M10 3l3.5 3.5L10 10M13.500 6.5H6a3.5 3.500 0 0 0 0 7h3',
  reset: 'M3 8a5 5 0 1 0 1.5-3.500L3 6M3 2.500V6h3.500', rect: 'M2.500 3.500h11v9h-11z', round: 'M5.500 3.500h5a3 3 0 0 1 3 3v3a3 3 0 0 1-3 3h-5a3 3 0 0 1-3-3v-3a3 3 0 0 1 3-3z',
  circle: 'M8 2.500a5.500 5.500 0 1 0 0 11 5.500 5.500 0 0 0 0-11z', arrow: 'M3 13 13 3M6 3h7v7', line: 'M3 13 13 3', add: 'M8 3v10M3 8h10',
  desktop: 'M2 3h12v8H2zM6 14h4M8 11v3', phone: 'M5 1.500h6v13H5zM7 12.500h2', save: 'M3 3h8l2 2v8H3zM5 3v3h5V3M5 13V9h6v4',
  copy: 'M6 6h7v7H6zM3 10V3h7', download: 'M8 2v8M4.500 7 8 10.500 11.500 7M3 13.500h10', front: 'M6 6h7v7H6zM3 10V3h7', behind: 'M3 3h7v7H3zM13 6v7H6',
  hide: 'M2 8s2-4 6-4 6 4 6 4-2 4-6 4-6-4-6-4zM3 13 13 3', home: 'M3 8a5 5 0 1 0 1.500-3.500L3 6M3 2.500V6h3.500', parent: 'M8 13V3M4 7l4-4 4 4',
  trash: 'M3 4.500h10M6 4.500V3h4v1.500M4.500 4.500l.500 9h6l.500-9', original: 'M2.500 3.500h11v9h-11zM2.500 11l3.500-3.500 3 3 2-2 2.500 2.500',
  text: 'M3 4V3h10v1M8 3v10M6 13h4', image: 'M2.500 3.500h11v9h-11zM2.500 11l3.500-3.500 3 3 2-2 2.500 2.500', part: 'M3 3h10v10H3z',
};
const icon = name => { const g = s('svg', { viewBox: '0 0 16 16', class: 'icon', 'aria-hidden': 'true' }); g.append(s('path', { d: ICONS[name] || ICONS.part })); return g; };

const h = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v);
  e.append(...kids);
  return e;
};
const s = (tag, attrs) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const $ = {};   // the controls, by name
let root, app;

function mount() {
  const host = document.createElement('edit-layer-ui');
  // Above every z-index and safe from the page's styles; the top layer where the browser has one
  host.setAttribute('style', 'all:initial!important;position:fixed!important;inset:0!important;width:100%!important;height:100%!important;display:block!important;z-index:2147483647!important;border:0!important;padding:0!important;margin:0!important;max-width:none!important;max-height:none!important;overflow:hidden!important');
  root = host.attachShadow({ mode: 'open' });
  app = h('div', { className: 'app' });
  root.append(h('style', { textContent: CSS }), app);
  document.documentElement.append(host);
  if (host.showPopover) { host.popover = 'manual'; host.showPopover(); }
  // The page underneath is out of reach and hears nothing of the layer
  document.body.inert = true;
  document.documentElement.style.overflow = 'hidden';
  for (const type of ['keydown', 'keyup', 'keypress', 'click', 'input', 'change', 'pointerdown', 'pointerup', 'wheel']) host.addEventListener(type, e => e.stopPropagation());
}

/* ---------- the copy of the page, one frame per view ---------- */

let picture = false, views = {}, view = '', source = '';

// The page as it is rendered now, without anything that runs
function snapshot() {
  const copy = document.documentElement.cloneNode(true);
  const live = document.querySelectorAll('style'), styles = copy.querySelectorAll('style');
  live.forEach((st, i) => {   // styles that a script wrote into the rules only
    try { if (!st.textContent.trim() && st.sheet?.cssRules.length) styles[i].textContent = [...st.sheet.cssRules].map(r => r.cssText).join('\n'); } catch (e) { /* not readable */ }
  });
  const canvases = copy.querySelectorAll('canvas');
  document.querySelectorAll('canvas').forEach((c, i) => {
    try { const img = document.createElement('img'); img.src = c.toDataURL(); for (const a of canvases[i].attributes) img.setAttribute(a.name, a.value); canvases[i].replaceWith(img); } catch (e) { /* tainted: stays empty */ }
  });
  for (const e of copy.querySelectorAll('script,noscript,edit-layer-ui,meta[http-equiv=refresh i]')) e.remove();
  for (const e of copy.querySelectorAll('[loading]')) e.removeAttribute('loading');
  for (const e of copy.querySelectorAll('[autofocus],[autoplay]')) { e.removeAttribute('autofocus'); e.removeAttribute('autoplay'); }
  const body = copy.querySelector('body');
  body?.removeAttribute('inert');
  copy.style.overflow = '';
  return (document.doctype ? `<!doctype ${document.doctype.name}>` : '') + copy.outerHTML;
}

function pictureSize() {
  const svg = document.querySelector('body svg');
  const box = (svg.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
  const px = a => /^\s*[\d.]+(px)?\s*$/.test(svg.getAttribute(a) || '') ? parseFloat(svg.getAttribute(a)) : 0;
  const r = svg.getBoundingClientRect();
  return [px('width') || box[2] || r.width || 800, px('height') || box[3] || r.height || 600];
}

function readSettings() {
  const tag = document.getElementById('edit-layer');
  let d = {};
  if (tag) d = JSON.parse(tag.textContent);
  if (!isObj(d)) throw new Error('the settings must be an object');
  const fromName = (location.pathname.split('/').pop() || 'page').replace(/\.\w+$/, '').replace(/[^\w.-]+/g, '-').slice(0, 80) || 'page';
  if (d.id !== undefined && (typeof d.id !== 'string' || !/^[\w.-]{1,80}$/.test(d.id))) throw new Error('"id" must be 1 to 80 letters, digits, ".", "_" or "-"');
  const own = {};
  if (isObj(d.ui)) for (const [k, v] of Object.entries(d.ui)) if (Object.hasOwn(WORDS, k) && typeof v === 'string') own[k] = v;
  words = { ...WORDS, ...own };
  try { lang = Intl.getCanonicalLocales(String(d.lang || document.documentElement.lang || '').replace(/_/g, '-'))[0] || ''; } catch (e) { lang = ''; }
  settings = {
    id: d.id || fromName, title: typeof d.title === 'string' ? d.title.slice(0, 200) : document.title, names: isObj(d.names) ? d.names : {},
    rev: typeof d.rev === 'string' || num(d.rev) ? d.rev : undefined,
    // The flat original of a rebuilt picture: only a file beside the page or a data: image
    underlay: typeof d.underlay === 'string' && /^(data:image\/|(?![a-z][a-z0-9+.-]*:|\/\/))/i.test(d.underlay) ? d.underlay : '',
  };
  const kids = [...document.body.children].filter(e => !e.matches('script,style,noscript,link,template,edit-layer-ui'));
  picture = d.picture === true || (d.picture !== false && kids.length === 1 && kids[0].localName === 'svg');
  if (picture && !document.querySelector('body svg')) throw new Error('"picture" needs an inline svg');
  let sizes = picture ? { picture: pictureSize() } : { desktop: [1280, 800], phone: [390, 844] };
  if (!picture && isObj(d.views)) {
    sizes = {};
    for (const [name, v] of Object.entries(d.views)) {
      const [w, ht] = Array.isArray(v) ? v : [v, v < 700 ? 844 : 800];
      if (!/^[\w-]{1,20}$/.test(name) || !(w >= 100 && w <= 10000 && ht >= 100 && ht <= 10000)) throw new Error('"views" must be names with widths');
      sizes[name] = [w, ht];
    }
  }
  views = {};
  for (const [name, [w, ht]] of Object.entries(sizes)) views[name] = { name, width: w, height: ht };
  if (!Object.keys(views).length) throw new Error('"views" is empty');
}

const viewName = v => Object.hasOwn(WORDS, v) ? t(v) : v;

function openFrame(v, holder) {
  return new Promise((done, fail) => {
    // No scripts, no forms, no popups; same origin so that the layer can measure and change it
    const f = h('iframe', { srcdoc: source, tabIndex: -1, title: viewName(v.name) });
    f.setAttribute('sandbox', 'allow-same-origin');
    f.dataset.editFrame = '1';
    f.style.width = `${v.width}px`; f.style.height = `${v.height}px`;
    const timer = setTimeout(() => fail(new Error('the page did not load into the frame')), 30000);
    f.onload = async () => {
      if (!f.contentDocument?.body?.childNodes.length) return;
      clearTimeout(timer);
      try { await f.contentDocument.fonts.ready; prepare(v, f); done(); } catch (e) { fail(e); }
    };
    holder.append(f);
  });
}

// Scroll 0 while measuring: sticky and fixed parts then stand where the agent will measure them
function atTop(v, fn) {
  const se = v.doc.scrollingElement, x = se.scrollLeft, y = se.scrollTop;
  se.scrollTo(0, 0);
  try { return fn(); } finally { se.scrollTo(x, y); }
}

// Call inside atTop
function measure(v, e) {
  const r = e.getBoundingClientRect(), o = v.picture ? v.picture.getBoundingClientRect() : { left: 0, top: 0 };
  return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
}

function prepare(v, frame) {
  const doc = frame.contentDocument;
  v.frame = frame; v.doc = doc; v.win = frame.contentWindow;
  const style = doc.createElement('style');
  style.textContent = '*,*::before,*::after{transition:none!important;animation-duration:0s!important;animation-delay:0s!important;animation-iteration-count:1!important;scroll-behavior:auto!important;caret-color:transparent}';
  if (picture) {
    v.picture = doc.querySelector('body svg');
    style.textContent += `html,body{margin:0!important;padding:0!important;overflow:hidden!important}`;
    v.picture.style.cssText += `;display:block;width:${v.width}px!important;height:${v.height}px!important;max-width:none!important`;
  }
  (doc.head || doc.documentElement).append(style);
  for (const e of doc.querySelectorAll('a,area,button,input,select,textarea,summary,iframe,video,audio,[tabindex],[contenteditable]')) e.setAttribute('tabindex', '-1');

  // Every element gets its selector and its original box now, before anything is changed
  v.key = new Map(); v.el = new Map(); v.base = new Map(); v.undo = [];
  const unique = sel => doc.querySelectorAll(sel).length === 1;
  const add = (e, sel) => {
    v.key.set(e, sel); v.el.set(sel, e);
    const mark = e.getAttribute('data-edit');
    const counts = {};
    for (const c of e.children) {
      const n = counts[c.localName] = (counts[c.localName] || 0) + 1;
      if (c.matches('script,style,link,meta,template,title,defs *,defs')) continue;
      const m = c.getAttribute('data-edit');
      let cs = m !== null && `[data-edit="${CSS_ESC(m)}"]`;
      if (!cs || !unique(cs)) cs = c.id && unique(`#${CSS_ESC(c.id)}`) ? `#${CSS_ESC(c.id)}` : `${sel} > ${CSS_ESC(c.localName)}:nth-of-type(${n})`;
      add(c, cs);
    }
  };
  add(doc.body, 'body');
  atTop(v, () => { for (const e of v.key.keys()) v.base.set(e, measure(v, e)); });
  // Words as they were, for finding the part in the source
  v.quote = new Map([...v.key.keys()].map(e => [e, e.textContent.replace(/\s+/g, ' ').trim().slice(0, 60)]));
  v.win.addEventListener('scroll', () => draw());
}
const CSS_ESC = v => window.CSS.escape(v);

/* ---------- parts ---------- */

const cur = () => views[view];
const isSvg = e => e.namespaceURI === SVGNS;
const marked = v => v.hasMarks ??= !!v.doc.querySelector('[data-edit]');
const sized = r => r.w >= 2 && r.h >= 2;

// The parts that are offered in the list, snapped to and named by comment blocks
function candidates(v) {
  return v.parts ??= [...v.key.keys()].filter(e => {
    if (e === v.doc.body || e === v.picture || !sized(v.base.get(e))) return false;
    if (marked(v)) return e.hasAttribute('data-edit');
    if (isSvg(e)) return e.localName !== 'tspan';
    return e.matches('img,svg,button,input,select,textarea,table,video,hr,ul,ol,form,nav,header,footer,section,article,aside,h1,h2,h3,h4,h5,h6,p,a')
      || [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
  });
}

function nameOf(v, e) {
  const mark = e.getAttribute('data-edit');
  if (mark) return typeof settings.names[mark] === 'string' ? settings.names[mark] : mark;
  const key = v.key.get(e);
  if (typeof settings.names[key] === 'string') return settings.names[key];
  const quote = v.quote.get(e) || e.getAttribute('alt') || e.getAttribute('aria-label') || '';
  return `${e.localName}${e.id ? '#' + e.id : ''}${quote ? ` "${quote.length > 30 ? quote.slice(0, 30) + '…' : quote}"` : ''}`;
}

// Text can be changed where there is nothing but words and inline formatting
const textual = e => !!e && (isSvg(e) ? /^(text|tspan)$/.test(e.localName) && ![...e.children].length
  : !e.matches('img,input,select,textarea,br,hr,video,canvas,iframe') && !!e.textContent.trim() && [...e.querySelectorAll('*')].every(c => c.matches(INLINE)));
const writable = (v, e) => textual(e) && ![...e.querySelectorAll('*')].some(c => c.hasAttribute('data-edit') || (v.key.has(c) && Object.keys(state?.edits[v.name] || {}).includes(v.key.get(c))));
const textOf = e => {
  const walk = n => n.nodeType === 3 ? n.textContent.replace(/\s+/g, ' ') : n.localName === 'br' ? '\n' : [...n.childNodes].map(walk).join('');
  return walk(e).split('\n').map(l => l.trim()).join('\n').trim();
};

/* ---------- the changes ---------- */

// edits[view][selector] = {dx,dy,w,h,size,color,background,hidden,order}; shared[selector] = {text,note,keep}
const empty = () => ({ edits: Object.fromEntries(Object.keys(views).map(v => [v, {}])), shared: {}, comments: [] });
let state, past = [], future = [], last = '';
let sel = null, block = null;   // the chosen part (selector) and comment block (id)

const editOf = (st, v, key) => (Object.hasOwn(st.edits[v], key) ? st.edits[v][key] : null);
const sharedOf = (st, key) => (Object.hasOwn(st.shared, key) ? st.shared[key] : null);

function setEdit(key, values) {
  const e = { ...editOf(state, view, key), ...values };
  for (const k in e) if (e[k] === undefined) delete e[k];
  if (Object.keys(e).length) state.edits[view][key] = e; else delete state.edits[view][key];
}
function setShared(key, name, value) {
  const e = { ...sharedOf(state, key) };
  if (value === undefined) delete e[name]; else e[name] = value;
  if (Object.keys(e).length) state.shared[key] = e; else delete state.shared[key];
}

const depth = e => { let n = 0; while ((e = e.parentElement)) n++; return n; };
// How far the parts around this one were moved: it goes with them
function around(v, st, e) {
  let dx = 0, dy = 0;
  for (let p = e.parentElement; p; p = p.parentElement) {
    const ed = v.key.has(p) && editOf(st, v.name, v.key.get(p));
    if (ed) { dx += ed.dx || 0; dy += ed.dy || 0; }
  }
  return { dx, dy };
}

// Puts the frame back to the original, then applies everything in `st`
function apply(v, st = state) {
  for (const undo of v.undo.reverse()) undo();
  v.undo = [];
  const keys = new Set([...Object.keys(st.edits[v.name]), ...Object.keys(st.shared)]);
  const list = [...keys].map(k => [k, v.el.get(k)]).filter(([, e]) => e).sort((a, b) => depth(a[1]) - depth(b[1]));
  // First everything that can move the others, such as new words, then the places
  atTop(v, () => {
    const set = new Map(list.map(([key, e]) => [e, styler(v, e)]));
    for (const [key, e] of list) restyle(v, e, set.get(e), editOf(st, v.name, key) || {}, sharedOf(st, key) || {});
    for (const [key, e] of list) position(v, st, e, set.get(e), editOf(st, v.name, key) || {});
  });
}

function styler(v, e) {
  const was = e.getAttribute('style');
  v.undo.push(() => was === null ? e.removeAttribute('style') : e.setAttribute('style', was));
  return (name, value) => e.style.setProperty(name, value, 'important');
}

function restyle(v, e, set, edit, shared) {
  const svg = isSvg(e);
  if (shared.text !== undefined && writable(v, e) && e.isConnected) {
    const kids = [...e.childNodes];
    v.undo.push(() => e.replaceChildren(...kids));
    e.replaceChildren(...shared.text.split('\n').flatMap((l, i) => i && !svg ? [v.doc.createElement('br'), l] : [l]));
  }
  if (edit.size) set('font-size', `${edit.size}px`);
  if (edit.color) {
    set(svg ? 'fill' : 'color', edit.color);
    for (const c of e.querySelectorAll('*')) styler(v, c)(svg ? 'fill' : 'color', edit.color);
  }
  if (edit.background && !svg) { set('background-color', edit.background); set('background-image', 'none'); }
  if (edit.hidden) { set('visibility', 'hidden'); for (const c of e.querySelectorAll('*')) styler(v, c)('visibility', 'hidden'); }
  if (edit.order) {
    if (svg) {   // SVG has no z-index: the order among its neighbours decides
      const parent = e.parentNode, next = e.nextSibling;
      v.undo.push(() => parent.insertBefore(e, next));
      const kids = [...parent.children], i = kids.indexOf(e);
      const to = Math.max(0, Math.min(kids.length - 1, i + edit.order));
      parent.insertBefore(e, edit.order > 0 ? kids[to].nextSibling : kids[to]);
    } else {
      if (v.win.getComputedStyle(e).position === 'static') set('position', 'relative');
      set('z-index', String(edit.order));
      if (edit.order < 0) styler(v, e.parentElement)('isolation', 'isolate');   // stays above what holds it
    }
  }
  if (edit.w !== undefined || edit.h !== undefined) {
    const base = v.base.get(e), css = v.win.getComputedStyle(e), inline = isInline(v, e);
    const w = edit.w ?? base.w, ht = edit.h ?? base.h;
    if (svg) {
      set('transform-box', 'fill-box'); set('transform-origin', '0 0');
      set('scale', `${w / (base.w || 1)} ${ht / (base.h || 1)}`);
    } else {
      if (inline) set('display', 'inline-block');
      // The margins give back what the size takes, so the others stay where they are
      const before = e.getBoundingClientRect(), mr = parseFloat(css.marginRight) || 0, mb = parseFloat(css.marginBottom) || 0;
      for (const [n, val] of [['box-sizing', 'border-box'], ['flex', 'none'], ['min-width', '0'], ['min-height', '0'], ['max-width', 'none'], ['max-height', 'none'], ['align-self', 'start'], ['justify-self', 'start']]) set(n, val);
      set('width', `${w}px`); set('height', `${ht}px`);
      set('margin-right', `${mr - (w - before.width)}px`); set('margin-bottom', `${mb - (ht - before.height)}px`);
    }
  }
}
const isInline = (v, e) => !isSvg(e) && v.win.getComputedStyle(e).display === 'inline' && !e.matches('img,input,select,textarea,video');

function position(v, st, e, set, edit) {
  const sizing = edit.w !== undefined || edit.h !== undefined, moving = edit.dx !== undefined || edit.dy !== undefined;
  if (!sizing && !moving) return;
  const base = v.base.get(e), inline = isInline(v, e);
  // Move until the part is rendered where it was put; a scaled holder is corrected by measuring
  const a = around(v, st, e);
  const want = { x: base.x + a.dx + (edit.dx || 0), y: base.y + a.dy + (edit.dy || 0) };
  if (inline && !sizing) set('position', 'relative');
  const relative = inline && !sizing;
  let tx = 0, ty = 0, kx = 1, ky = 1;
  const put = () => { if (relative) { set('left', `${tx}px`); set('top', `${ty}px`); } else set('translate', `${tx}px ${ty}px`); };
  put();
  let now = measure(v, e);
  for (let i = 0; i < 3; i++) {
    const ex = want.x - now.x, ey = want.y - now.y;
    if (Math.abs(ex) < 0.03 && Math.abs(ey) < 0.03) break;
    const sx = ex / kx, sy = ey / ky;
    tx += sx; ty += sy; put();
    const next = measure(v, e);
    if (Math.abs(sx) > 1) kx = (next.x - now.x) / sx || 1;
    if (Math.abs(sy) > 1) ky = (next.y - now.y) / sy || 1;
    now = next;
  }
}

const applyAll = () => { for (const v of Object.values(views)) apply(v); };

/* ---------- history ---------- */

let gesture = null;   // a drag under way: {was: state as JSON, ...}
// What is finished; a drag under way is left out
const settled = () => gesture ? JSON.parse(gesture.was) : state;

function commit() {
  stopGesture();
  const now = JSON.stringify(state);
  if (now === last) return false;
  past.push(last); if (past.length > 200) past.shift();
  future.length = 0; last = now;
  return true;
}
function done(message) { if (commit()) changed(); render(); if (message) say(message); }
function travel(from, to, message) {
  if (commit()) changed();
  if (!from.length) return;
  to.push(last); last = from.pop(); state = JSON.parse(last);
  applyAll(); changed(); render(); say(message);
}
function stopGesture() {
  if (!gesture) return;
  const g = gesture;
  gesture = null;
  if (g.was) { state = JSON.parse(g.was); apply(cur()); }
}

/* ---------- the result ---------- */

const rounded = r => ({ x: r1(r.x), y: r1(r.y), w: r1(r.w), h: r1(r.h) });

// The differences only, read from what the frames really render
function result() {
  const st = settled();
  const out = { format: 'edit-layer', version: 1, id: settings.id };
  if (settings.rev !== undefined) out.rev = settings.rev;
  out.views = {};
  for (const v of Object.values(views)) {
    if (gesture?.was) apply(v, st);
    const keys = [...new Set([...Object.keys(st.edits[v.name]), ...Object.keys(st.shared)])].filter(k => v.el.has(k)).sort();
    const parts = atTop(v, () => keys.map(key => {
      const e = v.el.get(key), edit = editOf(st, v.name, key) || {}, shared = sharedOf(st, key) || {};
      const set = [];
      if (edit.dx !== undefined || edit.dy !== undefined) set.push('position');
      if (edit.w !== undefined || edit.h !== undefined) set.push('dimensions');
      for (const k of ['size', 'color', 'background', 'hidden', 'order']) if (edit[k]) set.push(k);
      for (const k of ['text', 'note', 'keep']) if (shared[k] !== undefined) set.push(k);
      const from = rounded(v.base.get(e)), to = rounded(measure(v, e));
      const p = { name: nameOf(v, e), selector: key, quote: v.quote.get(e), set, from, to, distance: { x: r1(to.x - from.x), y: r1(to.y - from.y) } };
      for (const k of ['size', 'color', 'background', 'hidden', 'order']) if (edit[k]) p[k] = edit[k];
      for (const k of ['text', 'note', 'keep']) if (shared[k] !== undefined) p[k] = shared[k];
      return p;
    }));
    out.views[v.name] = { width: v.width, height: v.height, parts };
    if (gesture?.was) apply(v);
  }
  out.comments = st.comments.map(c => {
    const v = views[c.view], box = boxOf(c);
    const o = { view: c.view, shape: c.shape, ...rounded(box), text: c.text };
    if (c.shape === 'arrow' || c.shape === 'line') { o.start = { x: r1(c.x), y: r1(c.y) }; o.end = { x: r1(c.x + c.w), y: r1(c.y + c.h) }; }
    const touches = [], near = [];
    atTop(v, () => {
      for (const e of candidates(v)) {
        if (v.win.getComputedStyle(e).visibility === 'hidden') continue;
        const r = measure(v, e);
        const gap = Math.max(r.x - box.x - box.w, box.x - r.x - r.w, r.y - box.y - box.h, box.y - r.y - r.h);
        // A part that holds the whole block is where it stands, not what it covers
        if (gap <= 0 && !(r.x <= box.x && r.y <= box.y && r.x + r.w >= box.x + box.w && r.y + r.h >= box.y + box.h && r.w * r.h > 20 * box.w * box.h)) touches.push(nameOf(v, e));
        else if (gap > 0 && gap <= 48) near.push([gap, nameOf(v, e)]);
      }
    });
    o.touches = touches.slice(0, 20);
    o.near = near.sort((a, b) => a[0] - b[0]).slice(0, 5).map(n => n[1]);
    return o;
  });
  return out;
}
const boxOf = c => ({ x: Math.min(c.x, c.x + c.w), y: Math.min(c.y, c.y + c.h), w: Math.abs(c.w), h: Math.abs(c.h) });

// Checks all of a pasted, loaded or stored result first; throws before anything changes.
// Returns the new state and what no longer fits.
function fromResult(r) {
  const fail = key => { throw new Error(t(key)); };
  const str = (v, max) => typeof v === 'string' && v.length <= max;
  const box = b => isObj(b) && ['x', 'y', 'w', 'h'].every(k => num(b[k])) && b.w >= 0 && b.h >= 0;
  if (!isObj(r) || r.format !== 'edit-layer' || r.version !== 1 || !isObj(r.views) || !Array.isArray(r.comments) || r.comments.length > 200) fail('badJson');
  if (r.id !== settings.id) fail('otherPage');
  const st = empty(), lost = [];
  for (const [name, entry] of Object.entries(r.views)) {
    if (!Object.hasOwn(views, name) || !isObj(entry) || !Array.isArray(entry.parts) || entry.parts.length > 2000) fail('badJson');
    const v = views[name], found = [];
    const seen = new Set();
    for (const p of entry.parts) {
      if (!isObj(p) || !str(p.selector, 2000) || !str(p.name, 400) || !str(p.quote, 100) || !Array.isArray(p.set) || !box(p.from) || !box(p.to)
        || !isObj(p.distance) || !num(p.distance.x) || !num(p.distance.y) || seen.has(p.selector)) fail('badJson');
      const has = k => p.set.includes(k);
      if (!p.set.every(k => ['position', 'dimensions', 'size', 'color', 'background', 'hidden', 'order', 'text', 'note', 'keep'].includes(k))) fail('badJson');
      if ((has('size') && !(num(p.size) && p.size > 0 && p.size <= 1000)) || (has('order') && !(Number.isInteger(p.order) && Math.abs(p.order) < 1e6))
        || (has('color') && !/^#[0-9a-f]{6}$/i.test(p.color)) || (has('background') && !/^#[0-9a-f]{6}$/i.test(p.background))
        || (has('hidden') && p.hidden !== true) || (has('keep') && p.keep !== true) || (has('text') && !str(p.text, 5000)) || (has('note') && !str(p.note, 5000))) fail('badJson');
      seen.add(p.selector);
      // By selector, and the words must still be the same; else by the words alone
      let e = v.el.get(p.selector);
      if (e && p.quote && v.quote.get(e) !== p.quote) e = undefined;
      if (!e && p.quote) { const same = [...v.key.keys()].filter(x => v.quote.get(x) === p.quote && x.localName === p.selector.match(/([a-z][\w-]*)(?::nth-of-type\(\d+\))?$/i)?.[1]); if (same.length === 1) e = same[0]; }
      if (!e || e === v.doc.body) { lost.push(`${viewName(name)}, ${t(v.el.has(p.selector) ? 'changedText' : 'missing', { name: p.name })}`); continue; }
      found.push([e, p, has]);
    }
    found.sort((a, b) => depth(a[0]) - depth(b[0]));
    for (const [e, p, has] of found) {
      const key = v.key.get(e), edit = {};
      if (has('position')) { const a = around(v, st, e); edit.dx = r1(p.distance.x - a.dx); edit.dy = r1(p.distance.y - a.dy); }
      if (has('dimensions')) { edit.w = p.to.w; edit.h = p.to.h; }
      for (const k of ['size', 'color', 'background', 'hidden', 'order']) if (has(k)) edit[k] = p[k];
      if (Object.keys(edit).length) st.edits[name][key] = edit;
      for (const k of ['text', 'note', 'keep']) if (has(k)) st.shared[key] = { ...st.shared[key], [k]: p[k] };
    }
  }
  let n = 0;
  for (const c of r.comments) {
    if (!isObj(c) || !Object.hasOwn(views, c.view) || !SHAPES.includes(c.shape) || !box(c) || !str(c.text, 5000)) fail('badJson');
    let { x, y, w, h: ht } = c;
    if (c.shape === 'arrow' || c.shape === 'line') {
      if (!isObj(c.start) || !isObj(c.end) || ![c.start.x, c.start.y, c.end.x, c.end.y].every(num)) fail('badJson');
      x = c.start.x; y = c.start.y; w = r1(c.end.x - x); ht = r1(c.end.y - y);
    }
    st.comments.push({ id: ++n, view: c.view, shape: c.shape, x, y, w, h: ht, text: c.text });
  }
  return { state: st, lost };
}

function load(text) {
  let out;
  try {
    let r;
    try { r = JSON.parse(text.length > 2e7 ? '' : text); } catch (e) { throw new Error(t('badJson')); }
    out = fromResult(r);
  } catch (e) { return report(t('refused', { reason: e.message }), [], true); }
  commit();
  state = out.state; sel = block = null;
  applyAll(); done();
  report(t(out.lost.length ? 'loadedPart' : 'loaded'), out.lost, out.lost.length > 0);
}

/* ---------- keeping and handing over (as on the board) ---------- */

const KEY = () => `edit-layer:${location.pathname}:${settings.id}:${settings.rev ?? ''}`;
let version = 0, savedVersion = 0, exported = 0, handle = null, writing = false, timer, hadFile = false;
let seen = null;       // revision of the stored work that this page knows
let lastFile = null;   // what this page last wrote to the chosen file
let written = null;    // the last text this page wrote to any file, also before a reload
let conflict = null;   // other work met in storage or in the file; nothing is written until the person chooses
let storageBad = false, locked = false, latest = '';

const revisionOf = raw => { try { return JSON.parse(raw).rev; } catch (e) { return raw; } };
const storageFailed = () => { storageBad = true; $.storage.hidden = false; };

function storedElsewhere(raw) {
  if (raw === null || revisionOf(raw) === seen) return false;
  try { if (JSON.stringify(JSON.parse(raw).result) === latest) { seen = revisionOf(raw); return false; } } catch (e) { /* damaged: ask */ }
  return true;
}
function keepLocally() {
  if (conflict || locked) return;
  try {
    const raw = localStorage.getItem(KEY());
    if (storedElsewhere(raw)) return clash({ raw });
    const rev = `${Date.now()}-${Math.random()}`;
    localStorage.setItem(KEY(), JSON.stringify({ rev, result: JSON.parse(latest) }));
    seen = rev; storageBad = false; $.storage.hidden = true;
  } catch (e) { storageFailed(); }
}
const remember = (part, value) => { try { localStorage.setItem(`${KEY()}:${part}`, value); } catch (e) { storageFailed(); } };
function status(text, bad) { $.status.textContent = text; $.status.className = bad ? 'bad' : 'small'; }

function clash(found) {
  conflict = found;
  clearTimeout(timer);
  $.clash.hidden = false;
  if (handle) status(t('notSaved', { reason: t('clashShort') }), true);
}
function resolve(takeOther) {
  if (!conflict) return;
  commit();
  const { raw, file } = conflict;
  try {
    if (takeOther) {
      const other = file !== undefined ? JSON.parse(file) : JSON.parse(localStorage.getItem(KEY()) ?? raw).result;
      state = fromResult(other).state; sel = block = null; applyAll();
    }
    if (raw !== undefined) seen = revisionOf(localStorage.getItem(KEY()));
  } catch (e) { return report(t('refused', { reason: e.message }), [], true); }
  if (file !== undefined) lastFile = file;
  conflict = null; $.clash.hidden = true;
  latest = ''; savedVersion = -1;
  commit(); changed(); render();
}

// Call after every change; does nothing when the result is still the same
function changed() {
  const now = JSON.stringify(result());
  if (now === latest) return;
  latest = now;
  version++;
  keepLocally();
  if (!$.outwrap.hidden) $.out.value = latest;
  if (handle && !conflict) { status(t('pending')); clearTimeout(timer); timer = setTimeout(write, 800); }
}

// Other work in the chosen file: changed since this page wrote it, or, before the first write, other work of this page
function otherWork(found, mine) {
  if (!found || found === mine || found === written || found === lastFile) return false;
  if (lastFile !== null) return true;
  try { const r = JSON.parse(found); return r.id === settings.id && (r.comments.length > 0 || Object.values(r.views).some(v => v.parts.length)) && JSON.stringify(r) !== latest; }
  catch (e) { return false; }
}

// One writer at a time. It goes on until the file holds the latest state.
async function write() {
  if (writing) return;
  writing = true;
  try {
    while (handle && !conflict && savedVersion !== version) {
      const target = handle, v = version;
      const text = JSON.stringify(JSON.parse(latest), null, 1) + '\n';
      let stream;
      try {
        let found = '';
        try { found = await (await target.getFile()).text(); } catch (e) { /* no file yet */ }
        if (target !== handle) continue;
        let raw = null;
        try { raw = localStorage.getItem(KEY()); } catch (e) { /* storage refused */ }
        if (!locked && storedElsewhere(raw)) { clash({ raw }); break; }
        if (otherWork(found, text)) { clash({ file: found }); break; }
        stream = await target.createWritable();
        await stream.write(text);
        await stream.close();
      } catch (e) {
        try { await stream.abort(); } catch (ignored) { /* already closed */ }
        if (target !== handle) continue;
        status(t('notSaved', { reason: (e && (e.message || e.name)) || '?' }), true);
        break;
      }
      if (target !== handle) continue;
      savedVersion = exported = v;
      lastFile = written = text;
      remember('written', text);
      if (v === version) status(t('saved', { name: target.name, time: new Date().toLocaleTimeString(lang || [], { hour: '2-digit', minute: '2-digit' }) }));
    }
  } finally { writing = false; }
}

const fileName = () => `${settings.id}-layout.json`;
async function pickFile() {
  if (commit()) { changed(); render(); }
  if (conflict) return $.theirs.focus();
  try {
    handle = await window.showSaveFilePicker({ suggestedName: fileName(), types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }] });
  } catch (e) {
    if (e?.name !== 'AbortError') status(t('notSaved', { reason: e?.message || '?' }), true);
    return;
  }
  savedVersion = -1; lastFile = null; hadFile = true; remember('file', '1'); status(t('pending')); write();
}
async function copy() {
  if (commit()) { changed(); render(); }
  const text = latest, at = version;
  try {
    await navigator.clipboard.writeText(text);
    exported = at; $.outwrap.hidden = true; report(t('copied'));
  } catch (e) {
    $.outwrap.hidden = false; $.out.value = text; $.out.focus(); $.out.select(); report(t('copyFail'), [], true);
  }
}
function download() {
  if (commit()) { changed(); render(); }
  const url = URL.createObjectURL(new Blob([JSON.stringify(JSON.parse(latest), null, 1) + '\n'], { type: 'application/json' }));
  const a = h('a', { href: url, download: fileName() });
  root.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  exported = version;
  report(t('downloaded', { name: a.download }));
}

// Work that did not fit the page: every copy is kept, also over several changes of the page
const setAside = () => { try { const a = JSON.parse(localStorage.getItem(`${KEY()}:unread`) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
function downloadSetAside() {
  const url = URL.createObjectURL(new Blob([setAside().map(raw => { try { return JSON.stringify(JSON.parse(raw).result, null, 1); } catch (e) { return raw; } }).join('\n\n')], { type: 'application/json' }));
  const a = h('a', { href: url, download: `${settings.id}-set-aside.json` });
  root.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

const say = text => { $.live.textContent = ''; $.live.textContent = text; };
function report(text, list = [], bad = false) {
  $.message.textContent = text;
  $.message.className = bad ? 'bad' : 'small';
  $.lost.replaceChildren(...list.map(x => h('li', { textContent: x })));
  say([text, ...list].join(' '));
}

/* ---------- where things are on screen ---------- */

let z = 1, zoomChoice = 'fit', drawing = false, drawShape = 'rect', showOriginal = false, guides = [], pointerAt = null;

// Offset of page coordinates from the frame's window, now
const origin = v => v.picture ? v.picture.getBoundingClientRect() : { left: -v.win.scrollX, top: -v.win.scrollY };
// The pointer in the frame's window, in CSS pixels of the page
const inFrame = e => { const r = $.over.getBoundingClientRect(); return { x: (e.clientX - r.left) / z, y: (e.clientY - r.top) / z }; };
const place = (node, x, y, w, ht) => Object.assign(node.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${ht}px` });
const part = () => (sel && cur().el.get(sel)) || null;
const comment = () => state.comments.find(c => c.id === block && c.view === view) || null;

// The part under a point of the frame's window
function partAt(p, deepest) {
  const v = cur();
  let e = v.doc.elementsFromPoint(p.x, p.y).find(x => v.key.has(x) && x !== v.doc.body && x !== v.picture);
  if (!e) return null;
  if (deepest) return e;
  if (marked(v)) return e.closest('[data-edit]');
  while (e.parentElement && e.parentElement !== v.doc.body && ((e.localName !== 'a' && e.matches(INLINE)) || e.localName === 'tspan') && textual(e.parentElement)) e = e.parentElement;
  return e;
}

function commentAt(p) {
  const v = cur(), o = origin(v), x = p.x - o.left, y = p.y - o.top;
  return [...state.comments].reverse().find(c => {
    if (c.view !== view) return false;
    if (c.shape === 'arrow' || c.shape === 'line') {
      const k = Math.max(0, Math.min(1, ((x - c.x) * c.w + (y - c.y) * c.h) / (c.w * c.w + c.h * c.h || 1)));
      return Math.hypot(x - c.x - k * c.w, y - c.y - k * c.h) <= 8 / z;
    }
    const b = boxOf(c);
    return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
  });
}

const notes = () => Object.keys(state.shared).filter(k => state.shared[k].note && cur().el.has(k));

// Everything drawn over the page: outline, corner, label, guides, marks and comment blocks
function draw() {
  const v = cur();
  if (!v?.doc || !state) return;
  const o = origin(v), e = part(), c = comment();
  const at = (x, y) => ({ x: (x + o.left) * z, y: (y + o.top) * z });
  $.sel.hidden = !e;
  let grip = null;
  if (e) {
    const r = e.getBoundingClientRect();
    place($.sel, r.left * z, r.top * z, r.width * z, r.height * z);
    grip = { x: r.right * z, y: r.bottom * z };
  }
  $.shapes.replaceChildren(...state.comments.filter(x => x.view === view).flatMap((x, i) => {
    const a = at(x.x, x.y), b = at(x.x + x.w, x.y + x.h), box = boxOf(x), tl = at(box.x, box.y);
    const on = x.id === block ? 'on' : '', w = box.w * z, ht = box.h * z;
    let shape;
    if (x.shape === 'circle') shape = s('ellipse', { cx: tl.x + w / 2, cy: tl.y + ht / 2, rx: w / 2, ry: ht / 2, class: on });
    else if (x.shape === 'line') shape = s('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: on });
    else if (x.shape === 'arrow') {
      const k = Math.atan2(b.y - a.y, b.x - a.x), head = d => `${b.x - 14 * Math.cos(k + d)} ${b.y - 14 * Math.sin(k + d)}`;
      shape = s('path', { d: `M${a.x} ${a.y}L${b.x} ${b.y}M${head(0.45)}L${b.x} ${b.y}L${head(-0.45)}`, class: on });
    } else shape = s('rect', { x: tl.x, y: tl.y, width: w, height: ht, rx: x.shape === 'round' ? Math.min(24 * z, w / 2, ht / 2) : 0, class: on });
    shape.dataset.id = x.id;
    const label = s('text', { x: tl.x + 6, y: tl.y + 16 });
    label.textContent = `${t('block', { n: i + 1 })}${x.text ? ': ' + (x.text.length > 30 ? x.text.slice(0, 30) + '…' : x.text) : ''}`;
    return [shape, label];
  }));
  if (c) grip = at(c.x + c.w, c.y + c.h);
  $.grip.hidden = !grip;
  if (grip) place($.grip, grip.x - 8, grip.y - 8, 16, 16);
  $.marks.replaceChildren(...notes().map((key, i) => {
    const r = v.el.get(key).getBoundingClientRect();
    const m = h('button', { type: 'button', className: 'mark', textContent: i + 1, title: state.shared[key].note, tabIndex: -1 });
    Object.assign(m.style, { left: `${r.right * z - 10}px`, top: `${r.top * z - 10}px` });
    m.onclick = () => choose(key);
    return m;
  }));
  $.guides.replaceChildren(...guides.map(([axis, value]) => {
    const g = h('div', { className: 'guide' });
    place(g, ...(axis === 'x' ? [value * z, 0, 1, v.height * z] : [0, value * z, v.width * z, 1]));
    return g;
  }));
  $.chip.hidden = !(gesture?.moved && e && (gesture.type === 'move' || gesture.type === 'size'));
  if (!$.chip.hidden && pointerAt) {
    const g = geometry(e);
    $.chip.textContent = gesture.type === 'size' ? `${g.to.w} × ${g.to.h}` : t('chip', { x: g.to.x, y: g.to.y, dx: signed(g.dx), dy: signed(g.dy) });
    Object.assign($.chip.style, { left: `${pointerAt.x * z + 14}px`, top: `${pointerAt.y * z - 30}px` });
  }
}
const signed = n => n > 0 ? `+${n}` : String(n);

// Original and present box of a part, and its distance
function geometry(e) {
  const v = cur(), from = rounded(v.base.get(e)), to = atTop(v, () => rounded(measure(v, e)));
  return { from, to, dx: r1(to.x - from.x), dy: r1(to.y - from.y) };
}

function layout() {
  const v = cur();
  const fit = Math.min(1, ($.stage.clientWidth - 30) / v.width, ($.stage.clientHeight - 30) / v.height);
  z = zoomChoice === 'fit' ? Math.max(0.05, fit) : Number(zoomChoice);
  Object.assign($.view.style, { width: `${v.width * z}px`, height: `${v.height * z}px` });
  for (const other of Object.values(views)) {
    other.frame.style.transform = `scale(${z})`;
    other.frame.style.visibility = other === v ? 'visible' : 'hidden';
  }
}

/* ---------- the panel ---------- */

const fill = (input, value) => { if (root.activeElement !== input) input.value = value; };
let listed = '';   // what the list of parts shows

function kindOf(e) {
  return e.matches('img,svg,video,picture,image') ? 'image' : textual(e) ? 'text' : isSvg(e) && e.localName === 'circle' ? 'circle' : 'part';
}

function partList() {
  const v = cur(), e = part();
  const list = candidates(v).filter(x => x.isConnected);
  if (e && !list.includes(e)) list.push(e);
  const sig = view + list.map(x => v.key.get(x)).join('|');
  if (sig !== listed) {
    listed = sig;
    const inList = new Set(list);
    $.partList.replaceChildren(...list.map(x => {
      let level = 0;
      for (let p = x.parentElement; p; p = p.parentElement) if (inList.has(p)) level++;
      const b = h('button', { type: 'button', onclick: () => choose(v.key.get(x), true) }, icon(kindOf(x)), h('span', { textContent: nameOf(v, x) }));
      b.dataset.key = v.key.get(x); b.title = nameOf(v, x); b.style.paddingLeft = `${8 + 12 * Math.min(level, 4)}px`;
      return h('li', {}, b);
    }));
  }
  for (const b of $.partList.querySelectorAll('button')) b.setAttribute('aria-current', b.dataset.key === sel);
}

function panel() {
  const v = cur(), e = part(), c = comment();
  $.partFields.hidden = !e; $.empty.hidden = !!(e || c);
  $.parent.disabled = !e || !e.parentElement || e.parentElement === v.doc.body || e.parentElement === v.picture;
  partList();
  if (e) {
    const g = geometry(e), edit = editOf(state, view, sel) || {}, shared = sharedOf(state, sel) || {};
    const css = v.win.getComputedStyle(e);
    $.name.textContent = nameOf(v, e);
    for (const k of ['x', 'y', 'w', 'h']) fill($[k], g.to[k]);
    for (const [k, range] of [['dx', v.width], ['dy', 800]]) {
      const slider = $[`${k}Slider`], reach = Math.max(range, Math.ceil(Math.abs(g[k])));
      slider.min = -reach; slider.max = reach;
      fill(slider, g[k]); fill($[k], g[k]);
    }
    const textIt = writable(v, e);
    $.textLabel.hidden = !textIt;
    $.sizeLabel.hidden = !e.textContent.trim();
    if (textIt) fill($.text, shared.text ?? textOf(e));
    const size = edit.size ?? r1(parseFloat(css.fontSize));
    fill($.size, size); fill($.sizeSlider, size);
    fill($.color, edit.color ?? hex(isSvg(e) ? css.fill : css.color, '#000000'));
    fill($.background, edit.background ?? hex(css.backgroundColor, '#ffffff'));
    $.backgroundLabel.hidden = isSvg(e);
    $.hide.disabled = !!edit.hidden;
    fill($.note, shared.note || '');
    $.keep.checked = !!shared.keep;
  }
  $.commentFields.hidden = !c;
  if (c) {
    fill($.shape, c.shape); fill($.commentText, c.text);
    for (const k of ['x', 'y', 'w', 'h']) fill($[`c${k}`], r1(c[k]));
  }
  lists();
}

function hex(color, fallback) {
  const m = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/.exec(color);
  return m && m[4] !== '0' ? '#' + m.slice(1, 4).map(n => Number(n).toString(16).padStart(2, '0')).join('') : fallback;
}

let listSig = '';
function lists() {
  const v = cur();
  const note = notes().map((key, i) => [`${i + 1}. ${nameOf(v, v.el.get(key))}: ${state.shared[key].note}`, () => choose(key, true)]);
  const hidden = Object.keys(state.edits[view]).filter(k => state.edits[view][k].hidden && v.el.has(k))
    .map(key => [t('show', { name: nameOf(v, v.el.get(key)) }), () => { commit(); sel = key; block = null; setEdit(key, { hidden: undefined }); apply(v); done(); $.over.focus(); }]);
  const blocks = state.comments.filter(c => c.view === view).map((c, i) => [`${t('block', { n: i + 1 })} (${t(c.shape)}): ${c.text}`, () => chooseBlock(c.id)]);
  const sig = view + JSON.stringify([note, hidden, blocks]);
  if (sig === listSig) return;
  listSig = sig;
  for (const [name, items] of [['notes', note], ['hidden', hidden], ['comments', blocks]]) {
    $[name].replaceChildren(...items.map(([text, act]) => h('li', {}, h('button', { type: 'button', title: text, onclick: act }, h('span', { textContent: text })))));
    $[`${name}Box`].hidden = !items.length;
  }
}

function render() {
  layout(); draw(); panel();
  for (const b of $.views.children) b.setAttribute('aria-pressed', b.dataset.view === view);
  for (const b of $.shapeTools.children) b.setAttribute('aria-pressed', drawing && b.dataset.shape === drawShape);
  if ($.under) {
    $.under.hidden = !showOriginal;
    Object.assign($.under.style, { width: `${cur().width * z}px`, height: `${cur().height * z}px`, opacity: $.strength.value / 100 });
    $.originalButton.setAttribute('aria-pressed', showOriginal);
    $.strength.hidden = !showOriginal;
  }
  $.over.style.cursor = drawing ? 'crosshair' : 'default';
  $.undo.disabled = !past.length; $.redo.disabled = !future.length;
}

/* ---------- actions ---------- */

function choose(key, scroll) {
  if (commit()) changed();
  sel = key; block = null;
  const e = part();
  if (e && scroll) e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  render();
  if (e) say(t('chosen', { name: nameOf(cur(), e) }));
}
function chooseBlock(id) {
  if (commit()) changed();
  block = id; sel = null; render();
}

// The part's own offset now; taken from where it is rendered when it was never moved
function offset(e) {
  const v = cur(), edit = editOf(state, view, sel) || {}, a = around(v, state, e), g = geometry(e);
  return { dx: edit.dx ?? r1(g.dx - a.dx), dy: edit.dy ?? r1(g.dy - a.dy), around: a };
}
function moveTo(e, dx, dy) { setEdit(sel, { dx: r1(dx), dy: r1(dy) }); apply(cur()); }

// A move that ends where the part would stand anyway is no change
function tidy() {
  const e = part(), edit = e && editOf(state, view, sel);
  if (!edit || edit.dx !== 0 || edit.dy !== 0 || edit.w !== undefined || edit.h !== undefined) return;
  setEdit(sel, { dx: undefined, dy: undefined }); apply(cur());
  const g = geometry(e);
  if (g.dx || g.dy) { setEdit(sel, { dx: 0, dy: 0 }); apply(cur()); }
}

// key: x y (place), dx dy (distance), w h
function setNumber(key, value) {
  const e = part();
  if (!e || !Number.isFinite(value) || Math.abs(value) >= 1e5) return;
  const v = cur(), g = geometry(e);
  if (key === 'w' || key === 'h') {
    const o = offset(e);
    setEdit(sel, { w: g.to.w, h: g.to.h, dx: o.dx, dy: o.dy, [key]: Math.max(1, r1(value)) });
    apply(v);
  } else {
    const o = offset(e), axis = key.at(-1), d = axis === 'x' ? 'dx' : 'dy';
    o[d] = (key === 'x' || key === 'y' ? value - g.from[axis] : value) - o.around[d];
    moveTo(e, o.dx, o.dy);
  }
}

function nudge(kind, x, y) {
  const c = comment(), e = part();
  if (!c && !e) return;
  commit();
  if (c) {
    if (kind === 'move') { c.x = r1(c.x + x); c.y = r1(c.y + y); }
    else { c.w = r1(c.w + x); c.h = r1(c.h + y); }
  } else if (kind === 'move') {
    const o = offset(e);
    moveTo(e, o.dx + x, o.dy + y);
    tidy();
  } else {
    const g = geometry(e);
    setNumber(x ? 'w' : 'h', x ? g.to.w + x : g.to.h + y);
  }
  done();
}

function order(step) {
  const v = cur(), e = part();
  if (!e) return;
  commit();
  const now = editOf(state, view, sel)?.order || 0;
  let next = now + step;
  if (!isSvg(e)) {   // past everything it lies on
    const r = e.getBoundingClientRect();
    const others = candidates(v).filter(x => {
      const q = x.getBoundingClientRect();
      return x !== e && !e.contains(x) && !x.contains(e) && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top;
    }).map(x => parseInt(v.win.getComputedStyle(x).zIndex, 10) || 0);
    next = step > 0 ? Math.max(now, 0, ...others) + 1 : Math.min(now, 0, ...others) - 1;
  }
  setEdit(sel, { order: next || undefined });
  apply(v); done();
}

function addBlock(box) {
  commit();
  const c = { id: 1 + Math.max(0, ...state.comments.map(x => x.id)), view, shape: drawShape, ...box, text: '' };
  state.comments.push(c);
  block = c.id; sel = null; drawing = false;
  done();
  $.commentText.focus();
}
const thin = shape => shape === 'arrow' || shape === 'line';
function addInMiddle() {
  const v = cur(), o = origin(v);
  const w = Math.min(200, v.width - 40), x = r1(v.width / 2 - w / 2 - (v.picture ? 0 : o.left)), y = r1(v.height / 2 - 60 - o.top);
  addBlock({ x, y, w, h: thin(drawShape) ? 0 : 120 });
}
function removeBlock() {
  commit();
  state.comments = state.comments.filter(c => c.id !== block);
  block = null; done(); $.over.focus();
}

/* ---------- pointer ---------- */

// The edges and middles of the other parts, to snap to
function snapLines(v, e) {
  const xs = [v.picture ? origin(v).left + v.width / 2 : v.width / 2], ys = [];
  for (const x of candidates(v)) {
    if (x === e || e.contains(x) || x.contains(e) || v.win.getComputedStyle(x).visibility === 'hidden') continue;
    const r = x.getBoundingClientRect();
    xs.push(r.left, r.left + r.width / 2, r.right); ys.push(r.top, r.top + r.height / 2, r.bottom);
  }
  return { x: xs, y: ys };
}
function snap(lines, start, size, delta) {
  let best = null;
  for (const line of lines) for (const mine of [start, start + size / 2, start + size]) {
    const off = line - mine - delta;
    if (Math.abs(off) <= 6 / z && (!best || Math.abs(off) < Math.abs(best.off))) best = { off, line };
  }
  return best;
}

function down(event) {
  if (event.button || gesture || event.target === $.edit) return;
  event.preventDefault();
  if (!$.edit.hidden) $.edit.blur();
  $.over.focus({ preventScroll: true });
  const p = inFrame(event), v = cur();
  const g = { pointer: event.pointerId, start: p, x: event.clientX, y: event.clientY, moved: false, slack: event.pointerType === 'touch' ? 8 : 4 };
  const o = origin(v);
  if (event.target === $.grip) {
    commit();
    const c = comment(), e = part();
    if (c) Object.assign(g, { type: 'blockSize', from: { ...c }, was: JSON.stringify(state) });
    else Object.assign(g, { type: 'size', from: geometry(e).to, offset: offset(e), was: JSON.stringify(state) });
  } else if (drawing) {
    commit();
    g.type = 'draw';
    g.was = JSON.stringify(state);
  } else {
    const c = commentAt(p), e = c ? null : partAt(p);
    if (c) { chooseBlock(c.id); const now = comment(); Object.assign(g, { type: 'blockMove', from: { ...now }, was: JSON.stringify(state) }); }
    else if (e) {
      choose(v.key.get(e));
      Object.assign(g, { type: 'move', offset: offset(e), rect: e.getBoundingClientRect(), lines: snapLines(v, e), was: JSON.stringify(state) });
    } else { sel = block = null; render(); return; }
  }
  g.o = { left: o.left, top: o.top };
  gesture = g;
  $.over.setPointerCapture(event.pointerId);
}

function move(event) {
  const g = gesture, v = cur();
  if (!g) {
    const e = event.pointerType === 'mouse' && !drawing && event.target !== $.grip ? partAt(inFrame(event)) : null;
    $.hov.hidden = !e;
    if (e) { const r = e.getBoundingClientRect(); place($.hov, r.left * z, r.top * z, r.width * z, r.height * z); }
    return;
  }
  if (event.pointerId !== g.pointer) return;
  const dx = event.clientX - g.x, dy = event.clientY - g.y;
  if (!g.moved && Math.hypot(dx, dy) < g.slack) return;
  g.moved = true;
  $.hov.hidden = true;
  pointerAt = inFrame(event);
  let mx = dx / z, my = dy / z;
  if (g.type === 'move') {
    // An axis that the pointer did not really move along keeps its number; Alt: no snapping
    const alongX = Math.abs(dx) >= g.slack, alongY = Math.abs(dy) >= g.slack;
    if (!alongX) mx = 0;
    if (!alongY) my = 0;
    guides = [];
    if (!event.altKey) {
      const a = alongX && snap(g.lines.x, g.rect.left, g.rect.width, mx), b = alongY && snap(g.lines.y, g.rect.top, g.rect.height, my);
      if (a) { mx += a.off; guides.push(['x', a.line]); }
      if (b) { my += b.off; guides.push(['y', b.line]); }
    }
    setEdit(sel, { dx: alongX ? r1(g.offset.dx + mx) : g.offset.dx, dy: alongY ? r1(g.offset.dy + my) : g.offset.dy });
    apply(v);
  } else if (g.type === 'size') {
    setEdit(sel, { dx: g.offset.dx, dy: g.offset.dy, w: Math.max(4, Math.round(g.from.w + mx)), h: Math.max(4, Math.round(g.from.h + my)) });
    apply(v);
  } else if (g.type === 'draw') {
    const x = r1(g.start.x - g.o.left), y = r1(g.start.y - g.o.top);
    state = JSON.parse(g.was);
    state.comments.push({ id: 1 + Math.max(0, ...state.comments.map(c => c.id)), view, shape: drawShape, x, y, w: r1(mx), h: r1(my), text: '' });
  } else {
    const c = comment();
    if (g.type === 'blockMove') { c.x = r1(g.from.x + mx); c.y = r1(g.from.y + my); }
    else { c.w = r1(g.from.w + mx); c.h = r1(g.from.h + my); }
  }
  draw(); panel();
}

function up(event) {
  const g = gesture;
  if (!g || event.pointerId !== g.pointer) return;
  gesture = null; guides = [];
  if (g.type === 'draw') {
    let c = g.moved ? state.comments.at(-1) : null;
    state = JSON.parse(g.was);
    const x = r1(g.start.x - g.o.left), y = r1(g.start.y - g.o.top);
    const tiny = !c || Math.hypot(c.w, c.h) < 8;
    addBlock(tiny ? { x, y, w: 160, h: thin(drawShape) ? 0 : 100 } : { x: c.x, y: c.y, w: c.w, h: c.h });
  } else {
    if (g.moved && g.type === 'move') tidy();
    if (g.moved) done(); else draw();
  }
}
const cancel = e => { if (gesture && e.pointerId === gesture.pointer) { stopGesture(); guides = []; render(); } };

// Scrolls what is under the point inside the page; false when nothing there can
function scrollPage(p, x, y) {
  const v = cur(), se = v.doc.scrollingElement;
  const can = e => (y && (y < 0 ? e.scrollTop > 0 : e.scrollTop + e.clientHeight < e.scrollHeight - 1))
    || (x && (x < 0 ? e.scrollLeft > 0 : e.scrollLeft + e.clientWidth < e.scrollWidth - 1));
  let e = v.doc.elementFromPoint(p.x, p.y);
  while (e && e !== v.doc.body && e !== se && !(can(e) && /auto|scroll/.test(v.win.getComputedStyle(e).overflow))) e = e.parentElement;
  if (!e || e === v.doc.body) e = se;
  if (!can(e)) return false;
  e.scrollBy(x, y); draw();
  return true;
}

/* ---------- words in place ---------- */

function writeInPlace(e) {
  const v = cur(), key = v.key.get(e);
  choose(key);
  const r = e.getBoundingClientRect();
  $.edit.hidden = false;
  $.edit.value = sharedOf(state, key)?.text ?? textOf(e);
  place($.edit, r.left * z, r.top * z, Math.max(140, r.width * z), Math.max(44, r.height * z));
  $.edit.dataset.key = key;
  $.edit.focus(); $.edit.select();
}
function setText(key, value) {
  const v = cur(), e = v.el.get(key);
  // The same words as before are no change
  setShared(key, 'text', value === v.originalText(e) ? undefined : value.slice(0, 5000));
  applyAll(); changed(); draw();
}

/* ---------- keys ---------- */

function keys(event) {
  const a = root.activeElement, typing = a && a.matches('textarea,input:not([type=checkbox]):not([type=range]),select');
  const key = event.key.toLowerCase();
  if ((event.ctrlKey || event.metaKey) && !event.altKey && (key === 'z' || key === 'y') && !(a && a.matches('textarea,input[type=number]'))) {
    event.preventDefault();
    if (key === 'y' || event.shiftKey) travel(future, past, t('redone')); else travel(past, future, t('undone'));
    return;
  }
  if (event.key === 'Escape') {
    if (a === $.edit) { $.edit.dataset.cancel = '1'; $.edit.blur(); return; }
    if (gesture) { stopGesture(); guides = []; } else if (drawing) drawing = false; else if (!typing) sel = block = null;
    render(); return;
  }
  // Also from the list of parts, where a part was just chosen
  if (a && a !== $.over && a !== document.body && !$.partList.contains(a)) return;
  if (event.ctrlKey || event.metaKey) return;
  if ((event.key === 'Delete' || event.key === 'Backspace') && comment()) { event.preventDefault(); return removeBlock(); }
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
  if (!d) return;
  event.preventDefault();
  const n = event.shiftKey ? 16 : 1;
  if (sel || block) nudge(event.altKey ? 'size' : 'move', d[0] * n, d[1] * n);
  else scrollPage({ x: cur().width / 2, y: cur().height / 2 }, d[0] * 40, d[1] * 40);
}

/* ---------- building and wiring the interface ---------- */

function build() {
  const make = (name, tag, attrs = {}, ...kids) => ($[name] = h(tag, attrs, ...kids));
  // A button with an icon; without words the label is its title
  const button = (name, key, onclick, { glyph, bare, ...attrs } = {}) => {
    const b = make(name, 'button', { type: 'button', onclick, title: t(key), ...attrs }, ...(glyph ? [icon(glyph)] : []), ...(bare ? [] : [h('span', { textContent: t(key) })]));
    if (bare) b.ariaLabel = t(key);
    return b;
  };
  const number = (name, key) => h('label', {}, t(key), make(name, 'input', { type: 'number', step: 'any' }));
  const area = (name, key) => h('label', {}, t(key), make(name, 'textarea', { maxLength: 5000 }));
  const slide = (name, key) => h('label', {}, t(key), make(name, 'input', { type: 'number', step: 'any', ariaLabel: t(key) }), make(`${name}Slider`, 'input', { type: 'range', step: 1, ariaLabel: t(key) }));
  const group = (title, ...kids) => h('section', {}, h('h2', { textContent: t(title) }), ...kids);
  const list = (name, key) => make(`${name}Box`, 'section', { hidden: true }, h('h2', { textContent: t(key) }), make(name, 'ul'));

  const bar = make('header', 'header', { role: 'toolbar', ariaLabel: t('toolbar') },
    h('h1', { textContent: settings.title || settings.id }),
    make('views', 'div', { className: 'bar seg', role: 'group', ariaLabel: t('screen') }, ...Object.keys(views).map(name => {
      const b = h('button', { type: 'button' }, icon(name === 'picture' ? 'image' : views[name].width < 700 ? 'phone' : 'desktop'), h('span', { textContent: viewName(name) }));
      b.dataset.view = name;
      return b;
    })),
    make('zoom', 'select', { ariaLabel: t('zoom'), title: t('zoom') }, ...[['fit', t('fit')], ['0.5', '50 %'], ['1', '100 %'], ['2', '200 %']].map(([v, text]) => new Option(text, v))),
    h('div', { className: 'bar' },
      button('undo', 'undo', () => travel(past, future, t('undone')), { glyph: 'undo', bare: true }),
      button('redo', 'redo', () => travel(future, past, t('redone')), { glyph: 'redo', bare: true }),
      button('reset', 'reset', () => { commit(); state = empty(); sel = block = null; applyAll(); done(); report(t('wasReset')); }, { glyph: 'reset' })),
    h('div', { className: 'bar', role: 'group', ariaLabel: t('draw') },
      h('span', { className: 'small', textContent: t('draw') }),
      make('shapeTools', 'div', { className: 'bar seg' }, ...SHAPES.map(shape => {
        const b = h('button', { type: 'button', title: `${t('draw')}: ${t(shape)}`, ariaLabel: t(shape), onclick: () => { drawing = !(drawing && drawShape === shape); drawShape = shape; render(); } }, icon(shape));
        b.dataset.shape = shape;
        return b;
      })),
      button('addButton', 'add', addInMiddle, { glyph: 'add', bare: true })),
    ...(settings.underlay ? [h('div', { className: 'bar' },
      button('originalButton', 'original', () => { showOriginal = !showOriginal; render(); }, { glyph: 'original' }),
      make('strength', 'input', { type: 'range', min: 10, max: 100, value: 50, ariaLabel: t('strength'), oninput: () => render() }))] : []));
  if (!settings.underlay) delete $.under;

  const clashBox = make('clash', 'div', { className: 'alert', role: 'alert', hidden: true }, h('p', { textContent: t('clash') }),
    h('div', { className: 'bar' }, button('theirs', 'theirs', () => resolve(true), { className: 'line' }), button('mine', 'mine', () => resolve(false), { className: 'line' })));
  const callBox = make('callBox', 'div', { className: 'alert', role: 'alert', hidden: true }, h('p', { className: 'bad', textContent: t('calls') }), make('callList', 'ul'));

  const over = make('over', 'div', { className: 'over', tabIndex: 0, role: 'application', ariaLabel: t('canvas') });
  const shapes = document.createElementNS(SVGNS, 'svg');
  $.shapes = shapes;
  if (settings.underlay) over.append(make('under', 'img', { className: 'under', src: settings.underlay, alt: '', hidden: true }));
  over.append(shapes, make('hov', 'div', { className: 'hov', hidden: true }), make('sel', 'div', { className: 'sel', hidden: true }), make('guides', 'div'),
    make('marks', 'div'), make('grip', 'div', { className: 'grip', hidden: true }), make('chip', 'div', { className: 'chip', hidden: true }),
    make('edit', 'textarea', { className: 'edit', hidden: true, maxLength: 5000, ariaLabel: t('text') }));

  const left = h('aside', { className: 'left', ariaLabel: t('parts') },
    group('parts', make('partList', 'ul')), list('notes', 'notes'), list('comments', 'comments'), list('hidden', 'hiddenParts'),
    h('details', {}, h('summary', { textContent: t('loadTitle') }),
      h('label', {}, t('pasteLabel'), make('paste', 'textarea')),
      button('load', 'load', () => load($.paste.value), { className: 'line' }),
      h('label', {}, t('fileLabel'), make('file', 'input', { type: 'file', accept: '.json,application/json' }))),
    h('section', {}, h('p', { className: 'small', textContent: t('hint') })));

  const partFields = make('partFields', 'div', { hidden: true },
    h('section', {}, make('name', 'h2'), button('parent', 'parent', () => { const v = cur(), e = part(); if (e) choose(v.key.get(e.parentElement), true); }, { glyph: 'parent', className: 'line' })),
    group('move', h('div', { className: 'grid' }, number('x', 'x'), number('y', 'y'), number('w', 'width'), number('h', 'height')),
      slide('dx', 'dx'), slide('dy', 'dy'),
      button('home', 'home', () => { commit(); setEdit(sel, { dx: 0, dy: 0 }); apply(cur()); tidy(); done(); }, { glyph: 'home', className: 'line' })),
    group('looks', make('textLabel', 'div', {}, area('text', 'text')),
      make('sizeLabel', 'label', {}, t('size'), h('div', { className: 'grid' }, make('size', 'input', { type: 'number', min: 1, max: 1000, step: 'any', ariaLabel: t('size') }),
        make('sizeSlider', 'input', { type: 'range', min: 6, max: 160, step: 1, ariaLabel: t('size') }))),
      h('label', { className: 'row' }, make('color', 'input', { type: 'color' }), t('color')),
      make('backgroundLabel', 'label', { className: 'row' }, make('background', 'input', { type: 'color' }), t('background')),
      h('div', { className: 'bar' },
        button('front', 'front', () => order(1), { glyph: 'front', className: 'line' }), button('behind', 'behind', () => order(-1), { glyph: 'behind', className: 'line' }),
        button('hide', 'hide', () => { commit(); setEdit(sel, { hidden: true }); apply(cur()); done(); $.over.focus(); }, { glyph: 'hide', className: 'line' }))),
    group('about', area('note', 'note'), h('label', { className: 'row' }, make('keep', 'input', { type: 'checkbox' }), t('keep')),
      button('gone', 'gone', () => { commit(); delete state.edits[view][sel]; delete state.shared[sel]; applyAll(); done(); }, { glyph: 'trash', className: 'line' })));

  const commentFields = make('commentFields', 'section', { hidden: true },
    h('h2', { textContent: t('comments') }),
    h('label', {}, t('shape'), make('shape', 'select', {}, ...SHAPES.map(x => new Option(t(x), x)))),
    h('div', { className: 'grid' }, number('cx', 'x'), number('cy', 'y'), number('cw', 'width'), number('ch', 'height')),
    area('commentText', 'comment'), button('remove', 'remove', removeBlock, { glyph: 'trash', className: 'line' }));

  const hand = make('hand', 'section', { className: 'hand' }, h('h2', { textContent: t('hand') }),
    make('storage', 'p', { className: 'bad', textContent: t('noStorage'), hidden: true }),
    button('save', 'save', pickFile, { glyph: 'save', className: 'solid' }),
    make('status', 'p', { role: 'status' }),
    h('div', { className: 'bar' }, button('copy', 'copy', copy, { glyph: 'copy', className: 'line' }), button('download', 'download', download, { glyph: 'download', className: 'line' })),
    make('outwrap', 'label', { hidden: true }, t('outLabel'), make('out', 'textarea', { readOnly: true })),
    make('message', 'p'), make('lost', 'ul', { className: 'small' }),
    button('setAside', 'setAside', downloadSetAside, { glyph: 'download', className: 'line', hidden: true }));

  const right = h('aside', { className: 'right', ariaLabel: t('values') },
    make('empty', 'section', {}, h('p', { className: 'small', textContent: t('none') })), partFields, commentFields, hand);

  app.replaceChildren(bar, clashBox, callBox, h('main', {}, left, make('stage', 'div', { className: 'stage' }, make('view', 'div', { className: 'view' })), right),
    make('live', 'div', { className: 'live', ariaLive: 'polite' }));
}

function wire() {
  const over = $.over;
  over.addEventListener('pointerdown', down);
  over.addEventListener('pointermove', move);
  over.addEventListener('pointerup', up);
  over.addEventListener('pointercancel', cancel);
  over.addEventListener('lostpointercapture', cancel);
  over.addEventListener('pointerleave', () => $.hov.hidden = true);
  over.addEventListener('dblclick', event => {
    if (drawing || event.target === $.edit) return;
    const p = inFrame(event);
    if (commentAt(p)) return $.commentText.focus();
    let e = partAt(p, true);
    while (e && !writable(cur(), e)) e = e.parentElement;
    // Words with formatting inside belong to the element around the formatting
    while (e && e.parentElement && (e.localName === 'tspan' || (e.localName !== 'a' && e.matches(INLINE))) && writable(cur(), e.parentElement)) e = e.parentElement;
    if (e && cur().key.has(e)) writeInPlace(e);
  });
  over.addEventListener('wheel', event => {
    if (event.ctrlKey) return;
    const k = event.deltaMode === 1 ? 16 : 1;
    if (scrollPage(inFrame(event), event.deltaX * k / z, event.deltaY * k / z)) event.preventDefault();
  }, { passive: false });
  $.edit.addEventListener('input', () => setText($.edit.dataset.key, $.edit.value));
  $.edit.addEventListener('blur', () => {
    if ($.edit.hidden) return;
    $.edit.hidden = true;
    if ($.edit.dataset.cancel) { delete $.edit.dataset.cancel; state = JSON.parse(last); applyAll(); }
    done();
  });
  app.addEventListener('keydown', keys);
  root.addEventListener('keydown', e => e.stopPropagation());
  addEventListener('keydown', keys);
  $.views.onclick = e => { const b = e.target.closest('[data-view]'); if (!b) return; if (commit()) changed(); view = b.dataset.view; block = null; guides = []; remember('view', view); render(); };
  $.zoom.onchange = () => { zoomChoice = $.zoom.value; render(); };
  for (const key of ['x', 'y', 'w', 'h', 'dx', 'dy']) $[key].addEventListener('change', () => {
    if ($[key].value === '') return render();
    commit(); setNumber(key, Number($[key].value)); tidy(); $[key].blur(); done(); $[key].focus();
  });
  for (const [slider, key] of [['dxSlider', 'dx'], ['dySlider', 'dy']]) {
    $[slider].addEventListener('input', () => { setNumber(key, Number($[slider].value)); draw(); panel(); changed(); });
    $[slider].addEventListener('change', () => { tidy(); done(); });
  }
  const style = (input, key, read) => {
    input.addEventListener('input', () => { const value = read(input.value); if (value === null || !part()) return; setEdit(sel, { [key]: value }); apply(cur()); draw(); panel(); changed(); });
    input.addEventListener('change', () => done());
  };
  const size = v => Number(v) >= 1 && Number(v) <= 1000 ? Number(v) : null;
  style($.size, 'size', size); style($.sizeSlider, 'size', size);
  style($.color, 'color', v => v); style($.background, 'background', v => v);
  $.text.addEventListener('input', () => setText(sel, $.text.value));
  $.note.addEventListener('input', () => { setShared(sel, 'note', $.note.value || undefined); changed(); draw(); lists(); });
  $.text.addEventListener('change', () => done());
  $.note.addEventListener('change', () => done());
  $.keep.onchange = () => { commit(); setShared(sel, 'keep', $.keep.checked || undefined); done(); };
  $.shape.onchange = () => { commit(); comment().shape = $.shape.value; done(); };
  for (const key of ['x', 'y', 'w', 'h']) $[`c${key}`].addEventListener('change', () => {
    const value = Number($[`c${key}`].value), c = comment();
    if (!c || $[`c${key}`].value === '' || !num(value)) return render();
    commit(); c[key] = value; done();
  });
  $.commentText.addEventListener('input', () => { const c = comment(); if (c) { c.text = $.commentText.value; changed(); draw(); lists(); } });
  $.commentText.addEventListener('change', () => done());
  $.file.onchange = async () => {
    const f = $.file.files[0];
    if (f) load(f.size > 2e7 ? '' : await f.text().catch(() => ''));
    $.file.value = '';
  };
  addEventListener('resize', render);
  addEventListener('storage', e => { if (e.key === KEY() && !conflict && !locked && storedElsewhere(e.newValue)) clash({ raw: e.newValue }); });
  addEventListener('beforeunload', e => {
    if ((handle && savedVersion !== version) || ((conflict || storageBad) && exported !== version)) e.preventDefault();
  });
}

function restore() {
  let raw = null, unread = false;
  try {
    raw = localStorage.getItem(KEY());
    const kept = localStorage.getItem(`${KEY()}:view`);
    if (Object.hasOwn(views, kept)) view = kept;
    hadFile = localStorage.getItem(`${KEY()}:file`) === '1';
    written = localStorage.getItem(`${KEY()}:written`);
  } catch (e) { storageFailed(); }
  try { localStorage.setItem(`${KEY()}:probe`, '1'); localStorage.removeItem(`${KEY()}:probe`); } catch (e) { storageFailed(); }
  if (raw === null) return;
  let lost = [];
  try {
    const stored = JSON.parse(raw), out = fromResult(stored.result);
    state = out.state; seen = stored.rev; lost = out.lost;
    unread = lost.length > 0;
    applyAll();
  } catch (e) { unread = true; seen = revisionOf(raw); }
  if (unread) {
    // Set it aside before anything can replace it; if that fails, never write over it
    try { const all = setAside(); if (!all.includes(raw)) localStorage.setItem(`${KEY()}:unread`, JSON.stringify([...all, raw])); } catch (e) { locked = true; storageFailed(); }
    report(t('unread'), lost, true);
  }
}

async function start() {
  try {
    readSettings();
    source = snapshot();
    mount();
    build();
    const wait = h('p', { className: 'wait', textContent: t('loading') });
    $.view.append(wait);
    if (lang) app.lang = lang;
    for (const v of Object.values(views)) {
      await openFrame(v, $.view);
      v.originalText = e => v.texts.get(e) ?? textOf(e);
      v.texts = new Map([...v.key.keys()].filter(textual).map(e => [e, textOf(e)]));
    }
    wait.remove();
    $.view.append($.over);
    view = Object.keys(views)[0];
    state = empty();
    restore();
    $.setAside.hidden = !setAside().length;
    last = JSON.stringify(state);
    latest = JSON.stringify(result());
    const canSave = typeof window.showSaveFilePicker === 'function';
    $.save.hidden = !canSave;
    status(canSave ? t(hadFile ? 'afterReload' : 'notYet') : '', hadFile);
    wire();
    warnCalls = () => { $.callBox.hidden = !calls.length; $.callList.replaceChildren(...calls.map(c => h('li', { textContent: c }))); };
    warnCalls();
    new ResizeObserver(() => render()).observe($.stage);
    render();
    document.documentElement.dataset.editLayer = 'ready';
  } catch (e) {
    console.warn(e);
    if (!app) mount();
    app.replaceChildren(h('p', { className: 'wait bad', role: 'alert', textContent: t('broken', { reason: (e && e.message) || '?' }) }));
  }
}

if (document.readyState === 'complete') setTimeout(start); else addEventListener('load', () => setTimeout(start));
})();
