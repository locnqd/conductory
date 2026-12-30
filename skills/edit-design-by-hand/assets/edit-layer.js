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
  original: 'Original', strength: 'Strength of the original', gone: 'Reset this part', looks: 'Looks', move: 'Position', about: 'Note',
  toolbar: 'Editing tools', screen: 'Screen', desktop: 'Desktop', phone: 'Phone', picture: 'Picture', zoom: 'Zoom', fit: 'Fit',
  undo: 'Undo', redo: 'Redo', reset: 'Reset all', draw: 'Comment block',
  rect: 'Rectangle', round: 'Rounded', circle: 'Circle', arrow: 'Arrow', line: 'Line', add: 'Add in the middle',
  canvas: 'The page. Choose a part, then move it with the arrow keys; Shift moves 16 pixels, Alt changes the size.',
  hint: 'Drag to move, drag the corner to resize, double-click to change words. Shift-click or drag over empty space: several. Hold \\ to see it as before. Alt: no snapping.',
  none: 'Nothing chosen. Click a part of the page, or one in the list.', parent: 'Select parent', chosen: '{name} chosen',
  x: 'From the left', y: 'From the top', width: 'Width', height: 'Height',
  dx: 'Sideways', dy: 'Up/down',
  home: 'Reset position',
  text: 'Words', size: 'Letter size', color: 'Text colour', background: 'Background colour',
  front: 'In front', behind: 'Behind', hide: 'Hide', show: 'Show again: {name}', note: 'Note: what should change here',
  keep: 'Keep exactly like this', notes: 'Notes', hiddenParts: 'Hidden parts', comments: 'Comment blocks',
  comment: 'What should come here', shape: 'Shape', remove: 'Remove this block', block: 'Block {n}',
  chip: 'x {x}, y {y} ({dx}, {dy})',
  hand: 'Save and send', save: 'Save as a file …', where: 'In the dialog, choose the folder "{folder}", where this page lies.', whereAny: 'In the dialog, choose the folder that this page lies in.', noWords: 'Comment blocks without words: {n}. Show the first.', copy: 'Copy for the agent', download: 'Download',
  outLabel: 'Select all of this text, copy it, and paste it in the chat', loadTitle: 'Load a saved result',
  pasteLabel: 'Paste a saved or copied result', load: 'Load', fileLabel: 'Or choose a file',
  notYet: 'No file saved yet.', afterReload: 'After the reload nothing is saved to the file by itself. Press "Save as a file …" again.',
  pending: 'Changes not saved yet…', saved: 'Saved as {name}, {time}. Only the browser knows in which folder. Not sure? Use "{copy}" instead.', notSaved: 'NOT saved: {reason}',
  noStorage: 'This browser keeps nothing for this page: save or copy your work before you close it.',
  copied: 'Copied. Paste it in the chat.', copyFail: 'Copying was refused. Select the text below yourself.',
  downloaded: 'Downloaded {name}.', loaded: 'Loaded. Undo takes it back.', loadedPart: 'Loaded what still fits. Not loaded:',
  refused: 'Not loaded, nothing changed: {reason}', badJson: 'this is not a result of this tool', otherPage: 'it belongs to another page',
  missing: '{name}: the part is no longer there', inexact: '{name}: its place or size cannot be set exactly here',
  oldVersion: 'it was made by an older version of this tool', incomplete: 'it is incomplete: a view of this page is not in it',
  differs: 'This work does not match this page. Nothing has been loaded or written over. Load it all the same?', diffRev: 'Version of the page (rev): {theirs} in the work, {mine} here',
  diffView: '{view}: {theirs} in the work, {mine} here', diffGone: '{view}: the work has nothing for it', loadAnyway: 'Load it anyway', dontLoad: 'Do not load',
  cantMove: 'This part cannot be moved or sized exactly here (a 3D transform, or a piece of text in a drawing). Write what you want in the note.',
  cantSize: 'The size of a turned or skewed part cannot be set exactly. Write what you want in the note.',
  someHeld: 'These cannot be moved exactly here and stay where they are:',
  stayed: 'Repeats that did not follow: {n} ({names}). Turned, skewed, under a 3D transform or drawing text, they cannot be moved or sized exactly.',
  unreadStays: 'Work kept in this browser did not fit the page any more, and no copy could be set aside. It stays in this browser as it was; nothing will be written over it.', changedText: '{name}: its words have changed since',
  unread: 'Work kept in this browser did not fit the page any more. A copy of it has been set aside.', setAside: 'Download the work set aside',
  clash: 'There is other work on this page, from another tab or window. Nothing has been written over it. Which should stay?',
  clashShort: 'there is other work, choose above', theirs: 'Open the other work', mine: 'Keep what is on this screen',
  undone: 'Undone', redone: 'Redone', wasReset: 'Everything is back to the original. Undo takes it back.',
  many: '{n} parts chosen', align: 'Line up', left: 'Left', centre: 'Centre', right: 'Right', top: 'Top', middle: 'Middle', bottom: 'Bottom', gapx: 'Equal gaps across', gapy: 'Equal gaps down', mixed: 'mixed', duplicate: 'Duplicate', copyOf: 'copy of {name}', drop: 'Remove this copy', askTitle: '"{name}" repeats. Which ones get this change?', one: 'This one only', some: 'These:', all: 'All {n}', which: 'Numbers, such as 1, 3, 5-7, or click them', say: 'Or say it in your own words', ok: 'OK', scopeOne: 'This change: this one only', scopeSome: 'This change: {list}', scopeAll: 'This change: all {n}', change: 'Change', likely: 'These look like repeats. Do the others get it too?', addTablet: 'Add tablet', tablet: 'Tablet', before: 'Before', beforeKey: 'Show the page as before (hold \\)', snap: 'Snap', held: '{parent} holds this part, so this would change nothing you can see. Move that one instead.', alone: 'Nothing overlaps it here, so you see no difference yet.', stuck: 'The page holds this part where it is in depth, so this would change nothing you can see.', pick: 'Select {name}', olderPage: 'This work was made on another version of this page. Check that it still fits.', moved: 'Moved from the original', colour: 'Colour',
  fill: 'Fill colour', kept: 'Kept in this browser. No file saved yet.', editHint: 'Enter: done · Shift+Enter: new line · Esc: cancel', kHeading: 'Heading', kText: 'Text', kLink: 'Link', kButton: 'Button', kImage: 'Image', kTable: 'Table', kRows: 'Rows', kRow: 'Row', kCell: 'Cell', kList: 'List', kItem: 'Item', kForm: 'Form', kLabel: 'Label', kField: 'Field', kMenu: 'Menu', kHeader: 'Header', kFooter: 'Footer', kDrawing: 'Drawing', kVideo: 'Video', kShape: 'Shape', kGroup: 'Group', kBox: 'Box',
  askWords: 'The words of "{name}": change which ones?', wordsOne: 'Words: this one only', wordsSome: 'Words: {list}', wordsAll: 'Words: all {n}', scopeSay: 'Your own words: "{say}"', untouched: 'This is the untouched page. Press "Before" again, or let go of \\, to come back.', snapped: '{axis} {d}, on the line of {part}', pageMiddle: 'the middle of the page', addShort: 'Add', copyWords: 'Words inside a copy cannot be changed here. Write the new words in its note.', moreBelow: 'More of the page below: scroll', liesOver: 'The copy lies over "{name}". Drag it away.',
};

const SHAPES = ['rect', 'round', 'circle', 'arrow', 'line'];
const INLINE = 'a,abbr,b,br,cite,code,em,i,mark,q,s,small,span,strong,sub,sup,time,u';
const SVGNS = 'http://www.w3.org/2000/svg';
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const num = v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e6;
const r1 = v => Math.round(v * 10) / 10 || 0;

const hashOf = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return (h >>> 0).toString(16).padStart(8, '0'); };
// Which copy the work was made on: when its file was saved, which an agent can compare, and what it held
let pageId = null;
const identify = () => {
  const d = new Date(document.lastModified), two = n => String(n).padStart(2, '0');
  return { saved: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`, hash: hashOf(source) };
};

let settings = {}, lang = '', words = WORDS;
const t = (key, values = {}) => (Object.hasOwn(words, key) && typeof words[key] === 'string' ? words[key] : WORDS[key]).replace(/\{(\w+)\}/g, (m, k) => k in values ? values[k] : m);

/* ---------- the interface ---------- */

const CSS = `
:host{color-scheme:light dark}
*{box-sizing:border-box;margin:0;padding:0}
[hidden]{display:none!important}
.app{position:absolute;inset:0;display:flex;flex-direction:column;font:13px/1.4 system-ui,sans-serif;letter-spacing:normal;text-align:left;
  --bg:#e9ebef;--panel:#fff;--field:#f4f5f7;--line:#dde0e6;--text:#1b1e24;--soft:#636a76;--accent:#4f46e5;--on:#eeedfd;--mark:#8a2be2;--warn:#b00020;background:var(--bg);color:var(--text)}
header{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;min-height:48px;padding:8px 12px;background:var(--panel);border-bottom:1px solid var(--line)}
header h1{font-size:14px;flex:1;min-width:48px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
header button{padding-inline:6px}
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
input[type=number]{width:100%;appearance:textfield}
input::-webkit-inner-spin-button,input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
.unit{position:relative;display:block}
.unit input{padding-right:22px}
.unit::after{content:'px';position:absolute;right:6px;top:50%;translate:0 -50%;font-size:11px;color:var(--soft);pointer-events:none}
input[type=range]{width:100%;padding:0;background:transparent;accent-color:var(--accent);min-height:20px}
input[type=color]{width:32px;height:28px;padding:2px}
input.mixed::-webkit-color-swatch{background-image:repeating-linear-gradient(45deg,#888 0 4px,#fff 4px 8px)}
input.mixed::-moz-color-swatch{background-image:repeating-linear-gradient(45deg,#888 0 4px,#fff 4px 8px)}
input[type=file],textarea{width:100%}
textarea{min-height:64px;resize:vertical}
main{flex:1;display:flex;min-height:0}
.stage{flex:1;overflow:auto;padding:16px;min-width:0}
.sheet{position:relative;margin:0 auto}
.view{position:relative;overflow:hidden;box-shadow:0 2px 16px #0003;background:#fff}
.track{position:absolute;left:100%;top:0;bottom:0;width:10px;margin-left:3px;border-radius:5px;background:var(--line);cursor:pointer;touch-action:none}
.thumb{position:absolute;left:1px;right:1px;border-radius:4px;background:var(--soft);cursor:grab}
.below{position:absolute;top:100%;left:0;right:0;text-align:center;font-size:11px;line-height:15px;color:var(--soft);white-space:nowrap}
.view iframe{position:absolute;left:0;top:0;border:0;transform-origin:0 0;background:#fff;color-scheme:normal}
.more{position:absolute;left:0;right:0;bottom:0;height:20px;pointer-events:none;background:linear-gradient(#0000,#0002)}
.over{position:absolute;inset:0;overflow:hidden;touch-action:none;cursor:default;user-select:none;-webkit-user-select:none}
.under{position:absolute;left:0;top:0;pointer-events:none;max-width:none}
.sel,.hov{position:absolute;border:1.5px solid var(--accent);pointer-events:none}
.hov{border-width:1px;opacity:.6}
.grip{position:absolute;width:12px;height:12px;border-radius:2px;background:#fff;border:1.5px solid var(--accent);cursor:nwse-resize;z-index:3}
.chip{position:absolute;background:#1d1f23;color:#fff;padding:2px 8px;border-radius:4px;font-size:12px;white-space:nowrap;pointer-events:none;z-index:3;font-variant-numeric:tabular-nums}
[class=chip]{white-space:pre;overflow:hidden;text-overflow:ellipsis}
.guide{position:absolute;background:#e0007a;pointer-events:none}
.mark{position:absolute;min-width:20px;height:20px;min-height:20px;border-radius:10px;background:var(--mark);color:#fff;font:bold 12px/20px system-ui;border:0;padding:0 4px;z-index:2}
.mark:hover:not(:disabled){background:var(--mark)}
.over svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.over svg *{fill:#8a2be222;stroke:#8a2be2;stroke-width:2;stroke-dasharray:7 4}
.over svg .on{stroke-width:4}
.edit{position:absolute;z-index:4;min-height:0;resize:none;background:#fff;color:#111;border-color:var(--accent)}
.editHint{z-index:5;white-space:normal;width:max-content}
::placeholder{color:var(--soft);opacity:1}
aside{width:272px;flex:none;overflow:auto;background:var(--panel);display:flex;flex-direction:column}
aside.right{overflow:hidden}
.scroll{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;
  background:linear-gradient(var(--panel) 40%,#0000) top/100% 32px no-repeat local,linear-gradient(#0000,var(--panel) 60%) bottom/100% 32px no-repeat local,
  linear-gradient(#0004,#0000) top/100% 10px no-repeat scroll,linear-gradient(#0000,#0004) bottom/100% 10px no-repeat scroll,var(--panel)}
.ask{flex:none;max-height:60%;overflow:auto;display:flex;flex-direction:column;gap:6px;margin:8px;padding:10px;border:2px solid var(--accent);border-radius:10px}
.line3{display:grid;grid-template-columns:74px 68px 1fr;gap:8px;align-items:center;color:var(--soft)}
/* A distance: its slider on a line of its own, with a mark where the original place is */
.line3.far{grid-template-columns:1fr 96px}
.rail{grid-column:1/-1;position:relative;display:block;margin-bottom:8px}
.rail::before{content:'';position:absolute;left:calc(8px + (100% - 16px) * var(--at,.5));top:-2px;bottom:-2px;width:2px;margin-left:-1px;background:var(--soft);pointer-events:none}
.rail input{position:relative;display:block}
.rail .zero{position:absolute;left:calc(8px + (100% - 16px) * var(--at,.5));top:100%;width:18px;height:12px;min-height:0;padding:0;border:0;border-radius:3px;translate:-50% 0}
.zero::before{content:'';border:5px solid transparent;border-top:0;border-bottom:7px solid var(--soft)}
.line3>*{color:var(--text)}
.line3>span{color:var(--soft)}
.six{display:grid;grid-template-columns:repeat(6,1fr);gap:2px}
.tag{position:absolute;overflow:hidden;pointer-events:none;color:#4b0f8a;font:600 12px/16px system-ui;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 3px #fff;padding:4px 6px;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical}
.num{position:absolute;min-width:20px;padding:0 4px;border-radius:4px;background:#fff;color:#111;border:1.5px solid var(--accent);font:bold 11px/17px system-ui;text-align:center;pointer-events:none;z-index:2}
.num.on{background:var(--accent);color:#fff}
.frame{position:absolute;border:1px solid var(--accent);background:#4f46e514;pointer-events:none}
aside.left{width:232px;border-right:1px solid var(--line)}
aside.right{border-left:1px solid var(--line)}
section,details{display:flex;flex-direction:column;gap:8px;padding:10px 12px;border-bottom:1px solid var(--line);flex:none}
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
.guideline{padding:4px 12px;background:var(--panel);border-bottom:1px solid var(--line);font-size:12px;color:var(--soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.alert{margin:8px 12px;padding:8px 12px;border:2px solid var(--warn);border-radius:8px;background:var(--panel)}
.hand{margin-top:auto;max-height:45%;overflow:auto;background:var(--panel);border-top:1px solid var(--line);gap:6px}
.hand button{min-height:28px}
.hand .bar{align-items:stretch}
.hand .bar button{flex:1 1 110px}
.bar input[type=range]{width:96px}
.over:focus-visible{outline:1px solid var(--soft);outline-offset:2px}
.live{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.wait{margin:auto;padding:24px}
@media (prefers-color-scheme:dark){.app{--bg:#131417;--panel:#1e2025;--field:#282b32;--line:#33363f;--text:#e8eaee;--soft:#9aa1ad;--accent:#aeaaff;--on:#2f2d55;--warn:#ff8a9a}.solid,.num.on{color:#131417}.seg button[aria-pressed=true]{background:#3a3e49;color:#fff}.edit{background:#282b32;color:#e8eaee}}
`;

// Small icons, 16 by 16
const ICONS = {
  undo: 'M6 3 2.5 6.5 6 10M2.5 6.5H10a3.5 3.5 0 0 1 0 7H7', redo: 'M10 3l3.5 3.5L10 10M13.500 6.5H6a3.5 3.500 0 0 0 0 7h3',
  reset: 'M3 8a5 5 0 1 0 1.5-3.500L3 6M3 2.500V6h3.500', rect: 'M2.500 3.500h11v9h-11z', round: 'M5.500 3.500h5a3 3 0 0 1 3 3v3a3 3 0 0 1-3 3h-5a3 3 0 0 1-3-3v-3a3 3 0 0 1 3-3z',
  circle: 'M8 2.500a5.500 5.500 0 1 0 0 11 5.500 5.500 0 0 0 0-11z', arrow: 'M3 13 13 3M6 3h7v7', line: 'M3 13 13 3', add: 'M8 3v10M3 8h10',
  desktop: 'M2 3h12v8H2zM6 14h4M8 11v3', phone: 'M5 1.500h6v13H5zM7 12.500h2', save: 'M3 3h8l2 2v8H3zM5 3v3h5V3M5 13V9h6v4',
  copy: 'M6 6h7v7H6zM3 10V3h7', download: 'M8 2v8M4.500 7 8 10.500 11.500 7M3 13.500h10', front: 'M8 2l6 3-6 3-6-3zM2 8.500l6 3 6-3', behind: 'M8 8l6 3-6 3-6-3zM2 7.500l6-3 6 3',
  hide: 'M2 8s2-4 6-4 6 4 6 4-2 4-6 4-6-4-6-4zM3 13 13 3', home: 'M2.500 8 8 3l5.500 5M4 7v6h8V7', parent: 'M8 13V3M4 7l4-4 4 4',
  duplicate: 'M6 6h7v7H6zM3 10V3h7M9.500 8v3M8 9.500h3', tablet: 'M3 1.500h10v13H3zM7 12.500h2', before: 'M2 8s2-4 6-4 6 4 6 4-2 4-6 4-6-4-6-4zM8 6.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3z',
  snap: 'M3 2v6a5 5 0 0 0 10 0V2h-3v6a2 2 0 0 1-4 0V2zM3 5h3M10 5h3',
  left: 'M2.500 2v12M5 4h8v3H5zM5 9h5v3H5z', centre: 'M8 2v12M4 4h8v3H4zM5.500 9h5v3h-5z', right: 'M13.500 2v12M3 4h8v3H3zM6 9h5v3H6z',
  top: 'M2 2.500h12M4 5h3v8H4zM9 5h3v5H9z', middle: 'M2 8h12M4 4h3v8H4zM9 5.500h3v5H9z', bottom: 'M2 13.500h12M4 3h3v8H4zM9 6h3v5H9z',
  gapx: 'M2 2v12M14 2v12M6 5h4v6H6z', gapy: 'M2 2h12M2 14h12M5 6h6v4H5z',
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

// The name of the folder that the page lies in, as text
function folderName() {
  try { return decodeURIComponent(location.pathname.split('/').slice(-2, -1)[0] || ''); } catch (e) { return ''; }
}
const samePage = id => id === settings.id || id === settings.keyId;

// A data: image, or the full address of a file in the page's own folder; else nothing. Read against the
// page's own address: a <base> in the page must not send it elsewhere
function beside(address) {
  if (/^data:image\//i.test(address)) return address;
  if (!address) return '';
  try {
    const at = new URL(address, location.href), here = new URL('.', location.href);
    return at.protocol === here.protocol && at.host === here.host && at.pathname.startsWith(here.pathname) && !/%(2f|5c)/i.test(at.pathname) ? at.href : '';
  } catch (e) { return ''; }
}

function readSettings() {
  const tag = document.getElementById('edit-layer');
  let d = {};
  if (tag) d = JSON.parse(tag.textContent);
  if (!isObj(d)) throw new Error('the settings must be an object');
  const fromName = (location.pathname.split('/').pop() || 'page').replace(/\.\w+$/, '').replace(/[^\w.-]+/g, '-').slice(0, 80) || 'page';
  if (d.id !== undefined && (typeof d.id !== 'string' || !/^[\w.-]{1,80}$/.test(d.id))) throw new Error('"id" must be 1 to 80 letters, digits, ".", "_" or "-"');
  // Many folders hold an index page: without an id, such a page takes its folder's name
  const folderId = fromName.toLowerCase() === 'index' && folderName().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^\w.-]+/g, '-').replace(/^[-.]+|[-.]+$/g, '').slice(0, 80);
  // A words file beside the layer, such as words-vi.js; the settings of the page win over it
  const file = isObj(window.editLayerWords) ? window.editLayerWords : {}, own = {};
  for (const source of [file, d.ui]) if (isObj(source)) for (const [k, v] of Object.entries(source)) if (Object.hasOwn(WORDS, k) && typeof v === 'string') own[k] = v;
  words = { ...WORDS, ...own };
  try { lang = Intl.getCanonicalLocales(String(d.lang || file.lang || document.documentElement.lang || '').replace(/_/g, '-'))[0] || ''; } catch (e) { lang = ''; }
  // An address is read as the browser reads it: without tabs, line ends and leading blanks
  const under = typeof d.underlay === 'string' ? d.underlay.replace(/[\t\n\r]/g, '').replace(/^[\0- ]+/, '') : '';
  settings = {
    // keyId names the work kept in the browser, and results saved under it still load
    id: d.id || folderId || fromName, keyId: d.id || fromName, title: typeof d.title === 'string' ? d.title.slice(0, 200) : document.title, names: isObj(d.names) ? d.names : {},
    rev: typeof d.rev === 'string' || num(d.rev) ? d.rev : undefined,
    // The flat original of a rebuilt picture: only a file beside the page or a data: image
    underlay: beside(under),
  };
  const kids = [...document.body.children].filter(e => !e.matches('script,style,noscript,link,template,edit-layer-ui'));
  picture = d.picture === true || (d.picture !== false && kids.length === 1 && kids[0].localName === 'svg');
  if (picture && !document.querySelector('body svg')) throw new Error('"picture" needs an inline svg');
  let sizes = picture ? { picture: pictureSize() } : { desktop: [1280, 800], phone: [390, 844] };
  if (!picture && isObj(d.views)) {
    sizes = {};
    for (const [name, v] of Object.entries(d.views)) {
      const [w, ht] = Array.isArray(v) ? v : [v, v < 700 ? 844 : v < 1000 ? 1024 : 800];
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

// Scroll 0 while measuring: sticky and fixed parts then stand where the agent will measure them.
// Boxes that scroll inside the page go back too, or their scroll would count as a move (`boxes`)
function atTop(v, fn, boxes = true) {
  const se = v.doc.scrollingElement;
  const was = [se, ...(boxes ? [...v.doc.querySelectorAll('body, body *')].filter(e => e !== se) : [])]
    .filter(e => e.scrollLeft || e.scrollTop).map(e => [e, e.scrollLeft, e.scrollTop]);
  for (const [e] of was) e.scrollTo(0, 0);
  try { return fn(); } finally { for (const [e, x, y] of was) e.scrollTo(x, y); }
}

// What of a part the boxes around it let through, or null: a box that scrolls or cuts off hides the rest
function uncut(v, e) {
  let { x, y, w, h: ht } = measure(v, e), place = v.win.getComputedStyle(e).position;
  const root = v.doc.documentElement;
  for (let p = e.parentElement; p && p !== root && place !== 'fixed'; p = p.parentElement) {
    // The body's overflow is the page's own, unless the root element has one
    if (p === v.doc.body && v.win.getComputedStyle(root).overflow === 'visible') break;
    const css = v.win.getComputedStyle(p);
    // An absolute part passes by the boxes that do not hold it
    if (place === 'absolute' && css.position === 'static' && css.transform === 'none') continue;
    place = css.position;
    const clipX = css.overflowX !== 'visible', clipY = css.overflowY !== 'visible';
    if (!clipX && !clipY) continue;
    const c = measure(v, p);
    if (clipX) { w = Math.min(x + w, c.x + c.w) - Math.max(x, c.x); x = Math.max(x, c.x); }
    if (clipY) { ht = Math.min(y + ht, c.y + c.h) - Math.max(y, c.y); y = Math.max(y, c.y); }
    if (w <= 0 || ht <= 0) return null;
  }
  return { x, y, w, h: ht };
}

// Call inside atTop
function measure(v, e) {
  const r = e.getBoundingClientRect(), o = v.picture ? v.picture.getBoundingClientRect() : { left: 0, top: 0 };
  return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
}

/* ---------- between the page and a part's own measures ---------- */

// A part is moved and sized in its own measures, which every box around it may scale, turn or skew.
// `put(a, b)` sets two of them; the rule is how the rendered box answers, measured rather than worked
// out, so that transforms, zoom and SVG view boxes all count. Null where the answer is no straight line,
// as under a 3D transform: then the layer does not act, instead of being nearly right
function ruleOf(v, e, put, at, step) {
  const box = (i, j) => { put(at[0] + i * step, at[1] + j * step); return measure(v, e); };
  const o = box(0, 0), a = box(1, 0), b = box(0, 1), far = box(2, 3);
  if (['x', 'y', 'w', 'h'].some(k => Math.abs(o[k] + 2 * (a[k] - o[k]) + 3 * (b[k] - o[k]) - far[k]) > 0.5)) return null;
  const by = k => [(a[k] - o[k]) / step, (b[k] - o[k]) / step];
  return { at, o, x: by('x'), y: by('y'), w: by('w'), h: by('h') };
}
// The two measures that give `want` for the two sides of the box named, such as 'x' and 'y'
function solve(rule, want, [p, q], from = rule.o, at = rule.at) {
  const [a, b] = rule[p], [c, d] = rule[q], det = a * d - b * c;
  if (Math.abs(det) < 1e-4) return null;
  const m = want[0] - from[p], n = want[1] - from[q];
  return [at[0] + (d * m - b * n) / det, at[1] + (a * n - c * m) / det];
}
const none = x => Math.abs(x) < 1e-3;
// A move shifts the box and leaves its size; both directions must be reachable
const movable = r => !!r && [...r.w, ...r.h].every(none) && !!solve(r, [0, 0], ['x', 'y']);
// A size answers one side of the box each: straight, or turned by a quarter
const sizable = r => !!r && ((none(r.w[1]) && none(r.h[0])) || (none(r.w[0]) && none(r.h[1]))) && !!solve(r, [0, 0], ['w', 'h']);

// The own width and height of a box, as its style gives them
function ownSize(v, e) {
  const css = v.win.getComputedStyle(e), n = k => parseFloat(css[k]) || 0;
  const side = (size, a, b) => css.boxSizing === 'border-box' ? n(size) : n(size) + n(`padding${a}`) + n(`padding${b}`) + n(`border${a}Width`) + n(`border${b}Width`);
  return css.width === 'auto' ? [e.offsetWidth || 0, e.offsetHeight || 0] : [side('width', 'Left', 'Right'), side('height', 'Top', 'Bottom')];
}

// Writes the two measures of a move: an inline box takes no translate
const mover = (set, inline) => inline ? (x, y) => { set('left', `${x}px`); set('top', `${y}px`); } : (x, y) => set('translate', `${x}px ${y}px`);
// ... and of a size; in SVG a size is a scale of the shape
function sizer(v, e, set) {
  if (isSvg(e)) {
    set('transform-box', 'fill-box'); set('transform-origin', '0 0');
    return { put: (a, b) => set('scale', `${a} ${b}`), at: [1, 1], step: 1 };
  }
  const at = ownSize(v, e);
  if (isInline(v, e)) set('display', 'inline-block');
  for (const [n, val] of [['box-sizing', 'border-box'], ['flex', 'none'], ['min-width', '0'], ['min-height', '0'], ['max-width', 'none'], ['max-height', 'none'], ['align-self', 'start'], ['justify-self', 'start']]) set(n, val);
  return { put: (w, ht) => { set('width', `${w}px`); set('height', `${ht}px`); }, at, step: 100 };
}

// Whether a part can be moved and sized exactly; tried once on each, and the part left as it was
function able(v, e) {
  let a = v.able.get(e);
  if (a) return a;
  const was = e.getAttribute('style');
  const back = () => was === null ? e.removeAttribute('style') : e.setAttribute('style', was);
  const set = (n, val) => e.style.setProperty(n, val, 'important');
  atTop(v, () => {
    const inline = isInline(v, e);
    if (inline && !e.originalPart) set('position', 'relative');
    const move = movable(ruleOf(v, e, mover(set, inline && !e.originalPart), [0, 0], 100));
    back();
    const s = sizer(v, e, set), size = sizable(ruleOf(v, e, s.put, s.at, s.step));
    back();
    a = { move, size: move && size };
  });
  v.able.set(e, a);
  return a;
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
  v.key = new Map(); v.el = new Map(); v.base = new Map(); v.undo = []; v.able = new WeakMap();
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
  atTop(v, () => {
    for (const e of v.key.keys()) v.base.set(e, measure(v, e));
    // The whole page as it was: how far the distance sliders reach
    const se = doc.scrollingElement;
    v.page = v.picture ? { w: v.width, h: v.height } : { w: Math.max(v.width, se.scrollWidth), h: Math.max(v.height, se.scrollHeight) };
  });
  // Words as they were, for finding the part in the source
  v.quote = new Map([...v.key.keys()].map(e => [e, e.textContent.replace(/\s+/g, ' ').trim().slice(0, 60)]));
  groups(v);
  v.copies = [];
  v.win.addEventListener('scroll', () => draw());
}

// Repeated parts: what the agent marked with data-edit-group, and, only as a question, siblings of the same build
function groups(v) {
  v.groupOf = new Map();
  const add = (name, list, likely) => {
    if (list.length < 2 || list.some(e => !v.key.has(e) || v.groupOf.has(e))) return;
    const g = { name, likely, keys: list.map(e => v.key.get(e)) };
    for (const e of list) v.groupOf.set(e, g);
  };
  const named = new Map();
  for (const e of v.doc.querySelectorAll('[data-edit-group]')) named.set(e.getAttribute('data-edit-group'), [...named.get(e.getAttribute('data-edit-group')) || [], e]);
  for (const [name, list] of named) add(name, list, false);
  for (const p of v.key.keys()) {
    const same = new Map();
    for (const c of p.children) {
      const kind = c.getAttribute('class')?.trim();
      if (!v.key.has(c) || isSvg(c) || !(kind || /^(li|tr|article)$/.test(c.localName))) continue;
      const sig = `${c.localName}${kind ? '.' + kind.split(/\s+/).join('.') : ''}`;
      same.set(sig, [...same.get(sig) || [], c]);
    }
    for (const [sig, list] of same) if (list.length >= 3 && (!marked(v) || list.every(c => c.hasAttribute('data-edit')))) add(sig, list, true);
  }
}
const CSS_ESC = v => window.CSS.escape(v);

/* ---------- parts ---------- */

const cur = () => views[view];
const isSvg = e => e.namespaceURI === SVGNS;
const MARKS = '[data-edit],[data-edit-group]';
const marked = v => v.hasMarks ??= !!v.doc.querySelector(MARKS);
const sized = r => r.w >= 2 && r.h >= 2;

// The parts that are offered in the list, snapped to and named by comment blocks
function candidates(v) {
  v.parts ??= [...v.key.keys()].filter(e => {
    if (e === v.doc.body || e === v.picture || e.hasAttribute('data-edit-copy') || !sized(v.base.get(e))) return false;
    if (marked(v)) return e.matches(MARKS);
    if (isSvg(e)) return e.localName !== 'tspan';
    return e.matches('img,svg,button,input,select,textarea,table,video,hr,ul,ol,form,nav,header,footer,section,article,aside,h1,h2,h3,h4,h5,h6,p,a')
      || v.groupOf.has(e) || [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
  });
  return [...v.parts, ...v.copies];
}

function nameOf(v, e) {
  if (e.hasAttribute('data-edit-copy')) return t('copyOf', { name: nameOf(v, e.originalPart) });
  const group = v.groupOf.get(e);
  if (group && !group.likely && !e.getAttribute('data-edit')) return `${settings.names[group.name] || group.name} ${group.keys.indexOf(v.key.get(e)) + 1}`;
  const mark = e.getAttribute('data-edit');
  if (mark) return typeof settings.names[mark] === 'string' ? settings.names[mark] : mark;
  const key = v.key.get(e);
  if (typeof settings.names[key] === 'string') return settings.names[key];
  const quote = spoken(e) || e.getAttribute('alt') || e.getAttribute('aria-label') || '';
  const kind = KINDS.find(([, tags]) => tags.includes(` ${e.localName.toLowerCase()} `));
  return `${t(kind ? kind[0] : 'kBox')}${quote ? ` "${quote.length > 30 ? quote.slice(0, 30) + '…' : quote}"` : ''}`;
}

// What an unmarked element is, in plain words
const KINDS = Object.entries({
  kHeading: 'h1 h2 h3 h4 h5 h6', kText: 'p span strong em b i small blockquote text tspan', kLink: 'a', kButton: 'button', kImage: 'img picture image',
  kTable: 'table', kRows: 'thead tbody tfoot', kRow: 'tr', kCell: 'td th', kList: 'ul ol', kItem: 'li', kForm: 'form', kLabel: 'label', kField: 'input textarea select',
  kMenu: 'nav', kHeader: 'header', kFooter: 'footer', kDrawing: 'svg', kVideo: 'video', circle: 'circle ellipse', rect: 'rect', kShape: 'path polygon polyline', line: 'line', kGroup: 'g',
}).map(([k, tags]) => [k, ` ${tags} `]);

// The words of an element as one reads them: a space between blocks and cells
function spoken(e) {
  let out = '', last = null;
  const walk = e.ownerDocument.createTreeWalker(e, 4);
  for (let n = walk.nextNode(); n && out.length < 80; n = walk.nextNode()) {
    let box = n.parentElement;
    while (box !== e && box.matches(INLINE)) box = box.parentElement;
    if (last && (box !== last || n.previousSibling?.nodeName === 'BR')) out += ' ';
    out += n.data; last = box;
  }
  return out.replace(/\s+/g, ' ').trim();
}

// Text can be changed where there is nothing but words and inline formatting
const textual = e => !!e && (isSvg(e) ? /^(text|tspan)$/.test(e.localName) && ![...e.children].length
  : !e.matches('img,input,select,textarea,br,hr,video,canvas,iframe') && !!e.textContent.trim() && [...e.querySelectorAll('*')].every(c => c.matches(INLINE)));
// New words replace all that is inside: not where a part inside is marked or has a change, in any view
const hasWork = key => !!state && (Object.hasOwn(state.shared, key) || Object.values(state.edits).some(x => Object.hasOwn(x, key)));
const writable = (v, e) => textual(e) && !(e.originalPart || e).querySelector(MARKS)
  && ![...e.querySelectorAll('*')].some(c => c.originalPart || (v.key.has(c) && hasWork(v.key.get(c))));
const textOf = e => {
  const walk = n => n.nodeType === 3 ? n.textContent.replace(/\s+/g, ' ') : n.localName === 'br' ? '\n' : [...n.childNodes].map(walk).join('');
  return walk(e).split('\n').map(l => l.trim()).join('\n').trim();
};

/* ---------- the changes ---------- */

// edits[view][selector] = {dx,dy,w,h,size,color,background,hidden,order}; shared[selector] = {text,note,keep,scope,wordScope}
// comments = [{id,view,shape,x,y,w,h,text,touches,near}]
// copies = [{id,view,of,inner}]: a duplicate is edited as the part "copy:id"; inner holds how the parts
// inside its source stood when it was made: [{of,add,inner,text, and fields as in edits}]
// scope = {mode:'one'|'some'|'all', which:[numbers], say}: whom a change of place or looks to a repeated part covers;
// wordScope is the same for its words, which are never carried over by the other
const empty = () => ({ edits: Object.fromEntries(Object.keys(views).map(v => [v, {}])), shared: {}, comments: [], copies: [] });
const parseState = text => { const st = JSON.parse(text); for (const v of Object.keys(views)) st.edits[v] ??= {}; st.copies ??= []; return st; };
let state, past = [], future = [], last = '';
let sel = null, block = null;   // the chosen part (selector) and comment block (id)
let many = [];                  // several chosen parts instead of one
let asking = null;              // the repeated part whose reach is being asked,
let askKind = 'scope';          // and which of the two: 'scope' or 'wordScope'
let askBase = null;             // the words as they stood when the question opened
let sliding = false;            // a slider is held: the question waits until it is let go
let before = false;             // showing the untouched page
let orderNote = null;           // why "in front" or "behind" did nothing

const editOf = (st, v, key) => (Object.hasOwn(st.edits[v], key) ? st.edits[v][key] : null);
const sharedOf = (st, key) => (Object.hasOwn(st.shared, key) ? st.shared[key] : null);

// What a part has is stored on the part itself, also what a change to a repeated part gave it: the order
// of the changes, a reload and another view then cannot alter it. A reach says whom a later change takes along
const put = (map, key, value) => { if (Object.keys(value).length) map[key] = value; else delete map[key]; };
const assign = (object, key, value) => { if (value === undefined) delete object[key]; else object[key] = value; };
// Whether a part can take a change of this name
const takes = (v, key, name) => name === 'dx' || name === 'dy' ? able(v, v.el.get(key)).move : name === 'w' || name === 'h' ? able(v, v.el.get(key)).size : true;
// The parts that the reach of `key` names
const reached = (v, key, kind) => { const reach = sharedOf(state, key)?.[kind]; return reach && v.el.has(key) ? covered(v, key, reach) : []; };

function setEdit(key, values) {
  const v = cur(), e = v.el.get(key);
  // What this part cannot do exactly is not noted either
  const can = e && ['dx', 'dy', 'w', 'h'].some(k => values[k] !== undefined) ? able(v, e) : null;
  values = { ...values };
  if (can && !can.move) { delete values.dx; delete values.dy; }
  if (can && !can.size) { delete values.w; delete values.h; }
  if (!Object.keys(values).length) return;
  // The first change to a repeated part asks, once, whom it covers: after a drag, not during it
  const asked = key === sel && !gesture && !sliding && askOnce(key);
  const had = editOf(state, view, key) || {}, next = { ...had };
  for (const k in values) assign(next, k, values[k]);
  put(state.edits[view], key, next);
  // A reach just asked for takes every part it names; later changes only those that still follow along
  if (asked) return claim('scope');
  for (const other of reached(v, key, 'scope')) {
    const own = { ...editOf(state, view, other) };
    for (const k in values) if (own[k] === had[k] && takes(v, other, k)) assign(own, k, next[k]);
    put(state.edits[view], other, own);
  }
}
function setShared(key, name, value) {
  const v = cur(), had = sharedOf(state, key)?.[name], words = name === 'text';
  const asked = words && key === sel && value !== undefined && askOnce(key, 'wordScope');
  const e = { ...sharedOf(state, key) };
  assign(e, name, value);
  put(state.shared, key, e);
  if (!words) return;
  if (asked) return claim('wordScope');
  const got = [];
  for (const other of reached(v, key, 'wordScope')) {
    const own = { ...sharedOf(state, other) };
    if (own.text !== had || !writable(v, v.el.get(other))) continue;
    assign(own, 'text', value);
    put(state.shared, other, own);
    got.push(other);
  }
  if (sharedOf(state, key)?.wordScope) narrow(key, got);
}

// Parts that now have words from `key` are no longer named by the reach of another
function narrow(key, got) {
  const v = cur(), gone = [key, ...got];
  for (const [other, shared] of Object.entries(state.shared)) {
    if (other === key || got.includes(other) || !shared.wordScope || !v.el.has(other)) continue;
    const before = covered(v, other, shared.wordScope), left = before.filter(k => !gone.includes(k)), group = v.groupOf.get(v.el.get(other));
    if (left.length !== before.length) state.shared[other] = { ...shared, wordScope: { ...shared.wordScope, mode: left.length ? 'some' : 'one', which: left.map(k => group.keys.indexOf(k) + 1) } };
  }
}

// `st` is the state before the change that is being asked about
function askOnce(key, kind = 'scope', st = state) {
  const v = cur(), group = v.groupOf.get(v.el.get(key));
  if (!group || sharedOf(state, key)?.[kind]) return false;
  // All, unless the group is only likely. Else: a part with changes of its own already, or words that differ
  const one = group.likely || (kind === 'scope' ? !!editOf(st, v.name, key) : new Set(group.keys.map(k => sharedOf(st, k)?.text ?? v.originalText(v.el.get(k)))).size > 1);
  askBase = JSON.stringify(st);
  state.shared[key] = { ...state.shared[key], [kind]: { mode: one ? 'one' : 'all', which: [], say: '' } };
  asking = key; askKind = kind;
  return true;
}

// Gives the parts the chosen reach names what was changed on the chosen part since `askBase`, and the
// others what they had then, so that nothing is lost by trying one choice after another
function claim(kind) {
  const v = cur(), key = sel, group = v.groupOf.get(v.el.get(key)), base = parseState(askBase);
  const taken = reached(v, key, kind);
  for (const other of group.keys.filter(k => k !== key)) {
    if (kind === 'scope') {
      for (const name of Object.keys(views)) {
        const was = editOf(base, name, key) || {}, now = editOf(state, name, key) || {}, own = { ...editOf(base, name, other) };
        if (taken.includes(other)) for (const k of new Set([...Object.keys(was), ...Object.keys(now)])) if (was[k] !== now[k] && (name !== view || takes(v, other, k))) assign(own, k, now[k]);
        put(state.edits[name], other, own);
      }
    } else {
      const own = { ...sharedOf(state, other) }, before = sharedOf(base, other) || {};
      assign(own, 'text', before.text); assign(own, 'wordScope', before.wordScope);
      if (taken.includes(other) && writable(v, v.el.get(other))) { assign(own, 'text', sharedOf(state, key).text); delete own.wordScope; }
      put(state.shared, other, own);
    }
  }
  if (kind === 'wordScope') narrow(key, taken);
}

// For a reach that is changed later: the state as it would be had the change covered this part alone
function alone(kind) {
  const v = cur(), st = JSON.parse(JSON.stringify(state)), others = reached(v, sel, kind);
  if (kind === 'scope') {
    for (const name of Object.keys(views)) {
      const source = editOf(state, name, sel) || {};
      for (const other of others) {
        const own = { ...editOf(st, name, other) };
        for (const k in source) if (own[k] === source[k]) delete own[k];
        put(st.edits[name], other, own);
      }
      delete st.edits[name][sel];
    }
  } else {
    const text = sharedOf(state, sel)?.text;
    for (const k of [sel, ...others]) if (st.shared[k]?.text === text) delete st.shared[k].text;
  }
  return JSON.stringify(st);
}

// The numbers, from 1, of the others in its group that a change to `key` covers
function covered(v, key, scope) {
  const group = v.groupOf.get(v.el.get(key));
  if (!group || scope.mode === 'one') return [];
  return group.keys.filter((k, i) => k !== key && (scope.mode === 'all' || scope.which.includes(i + 1)));
}

// The repeats that the reach of `key` names but that cannot take its move or size. Worked out from what
// is stored, so that the panel and the result still name them after a reload
function stayed(v, st, key) {
  const reach = sharedOf(st, key)?.scope, own = editOf(st, v.name, key);
  if (!reach || !own || !v.el.has(key)) return [];
  const move = !!(own.dx || own.dy), size = own.w !== undefined || own.h !== undefined;
  return covered(v, key, reach).filter(other => (move && !takes(v, other, 'dx')) || (size && !takes(v, other, 'w')));
}

// What each part gets in this view
const effective = (v, st) => ({
  edits: new Map(Object.entries(st.edits[v.name] || {})),
  words: new Map(Object.entries(st.shared).filter(([, s]) => s.text !== undefined).map(([k, s]) => [k, s.text])),
});

const depth = e => { let n = 0; while ((e = e.parentElement)) n++; return n; };
// How far the parts around this one were moved: it goes with them
function around(v, e, edits) {
  let dx = 0, dy = 0;
  for (let p = e.parentElement; p; p = p.parentElement) {
    const ed = v.key.has(p) && edits.get(v.key.get(p));
    if (ed) { dx += ed.dx || 0; dy += ed.dy || 0; }
  }
  return { dx, dy };
}

// A clone takes no marks and no copies with it, and lies on the page without taking room, so nothing moves
function cloneOf(v, original) {
  const e = original.cloneNode(true);
  // Rows out of their table lose its columns: each cell keeps the width it had
  if (original.matches('tr,thead,tbody,tfoot')) {
    const cells = original.querySelectorAll('td,th');
    e.querySelectorAll('td,th').forEach((cell, i) => { cell.style.setProperty('box-sizing', 'border-box'); cell.style.setProperty('width', `${cells[i].getBoundingClientRect().width}px`, 'important'); });
  }
  for (const n of e.querySelectorAll('[data-edit-copy]')) n.remove();
  for (const n of [e, ...e.querySelectorAll(MARKS)]) { n.removeAttribute('data-edit'); n.removeAttribute('data-edit-group'); }
  e.originalPart = original;
  if (!isSvg(e)) {
    const [w, ht] = ownSize(v, original);
    for (const [n, val] of [['position', 'absolute'], ['margin', '0'], ['box-sizing', 'border-box'], ['width', `${w}px`], ['height', `${ht}px`]]) e.style.setProperty(n, val, 'important');
  }
  return e;
}

// Gives the parts inside a copy their changes, under keys that last for this pass only
function unfold(v, copy, source, list, prefix, edits, words, keyed) {
  const from = [...source.querySelectorAll('*')].filter(x => !x.closest('[data-edit-copy]') || source.closest('[data-edit-copy]'));
  const to = [...copy.querySelectorAll('*')];
  list.forEach(({ of, add, inner, text, ...edit }, i) => {
    const src = v.el.get(of);
    let e = to[from.indexOf(src)];
    if (!e) return;
    if (add) { const extra = cloneOf(v, src); e.parentElement.append(extra); e = extra; }
    const key = `${prefix}/${i}`;
    v.key.set(e, key); v.el.set(key, e); v.base.set(e, v.base.get(src)); keyed.push(e);
    if (add || Object.keys(edit).length) edits.set(key, edit);
    if (text !== undefined) words.set(key, text);
    if (inner) unfold(v, e, src, inner, key, edits, words, keyed);
  });
}

// How the parts inside `original` stand now, to be kept by a copy of it
function innerOf(v, original, now) {
  const list = [];
  for (const d of original.querySelectorAll('*')) {
    const key = v.key.get(d);
    if (!key) continue;
    const { dx, dy, ...edit } = now.edits.get(key) || {};
    if (dx || dy) Object.assign(edit, { dx: dx || 0, dy: dy || 0 });
    const text = now.words.get(key);
    if (text !== undefined) edit.text = text;
    const inner = d.originalPart && state.copies.find(c => `copy:${c.id}` === key)?.inner;
    if (d.originalPart) list.push({ of: v.key.get(d.originalPart), add: true, ...edit, ...(inner && { inner }) });
    else if (Object.keys(edit).length) list.push({ of: key, ...edit });
  }
  return list;
}

function addCopy(v, c) {
  const original = v.el.get(c.of);
  if (!original) return;
  const e = cloneOf(v, original), key = `copy:${c.id}`;
  e.setAttribute('data-edit-copy', key);
  original.parentElement.append(e);
  v.key.set(e, key); v.el.set(key, e); v.base.set(e, v.base.get(original)); v.quote.set(e, v.quote.get(original));
  v.copies.push(e);
  v.undo.push(() => { e.remove(); v.key.delete(e); v.el.delete(key); v.base.delete(e); v.quote.delete(e); v.copies = v.copies.filter(x => x !== e); });
}

// Puts the frame back to the original, then applies everything in `st`
function apply(v, st = before ? empty() : state) {
  for (const undo of v.undo.reverse()) undo();
  v.undo = [];
  atTop(v, () => {
    for (const c of st.copies) if (c.view === v.name) addCopy(v, c);
    const { edits, words } = effective(v, st), keyed = [];
    for (const c of st.copies) {
      const e = c.view === v.name && c.inner && v.el.get(`copy:${c.id}`);
      if (e) unfold(v, e, e.originalPart, c.inner, `copy:${c.id}`, edits, words, keyed);
    }
    const list = [...new Set([...edits.keys(), ...words.keys(), ...v.copies.map(e => v.key.get(e))])]
      .map(k => [k, v.el.get(k)]).filter(([, e]) => e).sort((a, b) => depth(a[1]) - depth(b[1]));
    // First everything that can move the others, such as new words, then the places
    const set = new Map(list.map(([, e]) => [e, styler(v, e)]));
    for (const [key, e] of list) restyle(v, e, set.get(e), edits.get(key) || {}, words.get(key));
    for (const [key, e] of list) position(v, e, set.get(e), { ...(e.originalPart && { dx: 0, dy: 0 }), ...edits.get(key) }, edits);
    for (const e of keyed) { v.el.delete(v.key.get(e)); v.key.delete(e); v.base.delete(e); }
  });
}

function styler(v, e) {
  const was = e.getAttribute('style');
  v.undo.push(() => was === null ? e.removeAttribute('style') : e.setAttribute('style', was));
  return (name, value) => e.style.setProperty(name, value, 'important');
}

function restyle(v, e, set, edit, text) {
  const svg = isSvg(e);
  if (text !== undefined && writable(v, e) && e.isConnected) {
    const kids = [...e.childNodes];
    v.undo.push(() => e.replaceChildren(...kids));
    e.replaceChildren(...text.split('\n').flatMap((l, i) => i && !svg ? [v.doc.createElement('br'), l] : [l]));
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
    const base = v.base.get(e), css = v.win.getComputedStyle(e);
    const before = svg ? null : ownSize(v, e), mr = parseFloat(css.marginRight) || 0, mb = parseFloat(css.marginBottom) || 0;
    const was = e.getAttribute('style'), size = sizer(v, e, set);
    const rule = ruleOf(v, e, size.put, size.at, size.step);
    const own = sizable(rule) && solve(rule, [edit.w ?? base.w, edit.h ?? base.h], ['w', 'h']);
    if (!own) return void (was === null ? e.removeAttribute('style') : e.setAttribute('style', was));
    size.put(...own);
    // The margins give back what the size takes, so the others stay where they are
    if (!svg) { set('margin-right', `${mr - (own[0] - before[0])}px`); set('margin-bottom', `${mb - (own[1] - before[1])}px`); }
  }
}
const isInline = (v, e) => !isSvg(e) && v.win.getComputedStyle(e).display === 'inline' && !e.matches('img,input,select,textarea,video');

function position(v, e, set, edit, edits) {
  const sizing = edit.w !== undefined || edit.h !== undefined, moving = edit.dx !== undefined || edit.dy !== undefined;
  if (!sizing && !moving) return;
  const base = v.base.get(e), inline = isInline(v, e) && !sizing && !e.originalPart;
  const a = around(v, e, edits), want = [base.x + a.dx + (edit.dx || 0), base.y + a.dy + (edit.dy || 0)];
  const was = e.getAttribute('style');
  if (inline) set('position', 'relative');
  const put = mover(set, inline), rule = ruleOf(v, e, put, [0, 0], 100);
  let own = movable(rule) && solve(rule, want, ['x', 'y']);
  if (!own) return void (was === null ? e.removeAttribute('style') : e.setAttribute('style', was));
  put(...own);
  // Once more from where it landed: layout snaps to fractions of a pixel
  own = solve(rule, want, ['x', 'y'], measure(v, e), own);
  put(...own);
}

function applyAll() {
  for (const v of Object.values(views)) apply(v);
  for (const c of state.comments) if (!c.touches) nameAround(c);   // loaded without names
}

/* ---------- history ---------- */

let gesture = null;   // a drag under way: {was: state as JSON, ...}
// What is finished; a drag under way is left out
const settled = () => gesture?.was ? parseState(gesture.was) : state;

function commit() {
  stopGesture();
  const now = JSON.stringify(state);
  if (now === last) return false;
  past.push(last); if (past.length > 200) past.shift();
  future.length = 0; last = now;
  return true;
}
function done(message) {
  // A reach without any change left is forgotten
  for (const [key, shared] of Object.entries(state.shared)) {
    if (shared.scope && !shared.scope.say && !Object.keys(views).some(v => editOf(state, v, key))) delete shared.scope;
    if (shared.wordScope && !shared.wordScope.say && shared.text === undefined) delete shared.wordScope;
    if (!Object.keys(shared).length) delete state.shared[key];
  }
  if (commit()) changed(); render(); if (message) say(message);
}
function travel(from, to, message) {
  if (commit()) changed();
  if (!from.length) return;
  to.push(last); last = from.pop(); state = parseState(last); orderNote = null;
  applyAll(); changed(); render(); say(message);
}
function stopGesture() {
  if (!gesture) return;
  const g = gesture;
  gesture = null;
  clearInterval(g.timer);
  if (g.was) { state = parseState(g.was); apply(cur()); }
}

/* ---------- the result ---------- */

const rounded = r => ({ x: r1(r.x), y: r1(r.y), w: r1(r.w), h: r1(r.h) });

// The parts inside a copy, as the result tells them
const told = (v, list) => list.map(({ of, add, inner, dx, dy, w, h: ht, text, ...looks }) => {
  const e = v.el.get(of);
  return { name: nameOf(v, e), selector: of, quote: v.quote.get(e), ...(add && { add }), ...((dx || dy) && { distance: { x: dx, y: dy }, ownDistance: { x: dx, y: dy } }),
    ...(w !== undefined && { w }), ...(ht !== undefined && { h: ht }), ...looks, ...(text !== undefined && { text }), ...(inner && { inside: told(v, inner) }) };
});

// The differences only, read from what the frames really render
function result() {
  const st = settled();
  const out = { format: 'edit-layer', version: 2, id: settings.id, page: pageId };
  if (settings.rev !== undefined) out.rev = settings.rev;
  out.views = {};
  for (const v of Object.values(views)) {
    const temporary = gesture?.was || before;
    if (temporary) apply(v, st);
    const keys = [...new Set([...Object.keys(st.edits[v.name]), ...Object.keys(st.shared), ...v.copies.map(e => v.key.get(e))])].filter(k => v.el.has(k)).sort();
    // A reach alone says nothing about a view where nothing was changed
    const said = key => { const sh = sharedOf(st, key); return !sh || ['text', 'note', 'keep'].some(k => sh[k] !== undefined) || sh.scope?.say || sh.wordScope?.say || editOf(st, v.name, key) || key.startsWith('copy:'); };
    const parts = atTop(v, () => keys.filter(said).map(key => {
      const e = v.el.get(key), edit = editOf(st, v.name, key) || {}, shared = sharedOf(st, key) || {};
      const set = [];
      if (e.originalPart) set.push('copy');
      if (edit.dx !== undefined || edit.dy !== undefined) set.push('position');
      if (edit.w !== undefined || edit.h !== undefined) set.push('dimensions');
      for (const k of ['size', 'color', 'background', 'hidden', 'order']) if (edit[k]) set.push(k);
      for (const k of ['text', 'note', 'keep']) if (shared[k] !== undefined) set.push(k);
      const from = rounded(v.base.get(e)), to = rounded(measure(v, e));
      const p = { name: nameOf(v, e), selector: key, quote: v.quote.get(e), set, from, to, distance: { x: r1(to.x - from.x), y: r1(to.y - from.y) }, ownDistance: { x: edit.dx || 0, y: edit.dy || 0 } };
      const inner = e.originalPart && st.copies.find(c => `copy:${c.id}` === key)?.inner;
      if (inner) { set.push('inside'); p.inside = told(v, inner); }
      if (e.originalPart) p.copyOf = { name: nameOf(v, e.originalPart), selector: v.key.get(e.originalPart) };
      for (const k of ['size', 'color', 'background', 'hidden', 'order']) if (edit[k]) p[k] = edit[k];
      for (const k of ['text', 'note', 'keep']) if (shared[k] !== undefined) p[k] = shared[k];
      const group = v.groupOf.get(e);
      if (group && (shared.scope || shared.wordScope)) {
        const reach = ({ mode, which, say }) => ({ scope: mode, which: mode === 'some' ? which : [], say });
        const missed = stayed(v, st, key).map(k => ({ name: nameOf(v, v.el.get(k)), selector: k }));
        p.group = { name: group.name, number: group.keys.indexOf(key) + 1, count: group.keys.length, ...(shared.scope && reach(shared.scope)), ...(shared.wordScope && { words: reach(shared.wordScope) }), ...(missed.length && { notFollowed: missed }) };
      }
      return p;
    }));
    out.views[v.name] = { width: v.width, height: v.height, parts };
    if (temporary) apply(v);
  }
  out.comments = st.comments.map(c => {
    const o = { view: c.view, shape: c.shape, ...rounded(boxOf(c)), text: c.text };
    if (c.shape === 'arrow' || c.shape === 'line') { o.start = { x: r1(c.x), y: r1(c.y) }; o.end = { x: r1(c.x + c.w), y: r1(c.y + c.h) }; }
    o.touches = c.touches; o.near = c.near;
    return o;
  });
  return out;
}
const boxOf = c => ({ x: Math.min(c.x, c.x + c.w), y: Math.min(c.y, c.y + c.h), w: Math.abs(c.w), h: Math.abs(c.h) });

// What lies under and beside a comment block, as it is on the screen now. A block takes these names when
// it is drawn, moved, resized or loaded, and keeps them: it does not move with parts or a box that scrolls
function nameAround(c) {
  const v = views[c.view], box = boxOf(c), touches = [], near = [];
  atTop(v, () => {
    for (const e of candidates(v)) {
      if (v.win.getComputedStyle(e).visibility === 'hidden') continue;
      const r = uncut(v, e);
      if (!r) continue;
      const gap = Math.max(r.x - box.x - box.w, box.x - r.x - r.w, r.y - box.y - box.h, box.y - r.y - r.h);
      // A part that holds the whole block is where it stands, not what it covers
      if (gap <= 0 && !(r.x <= box.x && r.y <= box.y && r.x + r.w >= box.x + box.w && r.y + r.h >= box.y + box.h && r.w * r.h > 20 * box.w * box.h)) touches.push(nameOf(v, e));
      else if (gap > 0 && gap <= 48) near.push([gap, nameOf(v, e)]);
    }
  }, false);
  c.touches = touches.slice(0, 20);
  c.near = near.sort((a, b) => a[0] - b[0]).slice(0, 5).map(n => n[1]);
}

// The parts inside a copy, read back and checked; `source` is the element the copy was made from
function untold(v, source, list, lost, where, level = 0) {
  const bad = () => { throw new Error(t('badJson')); };
  const str = (s, max) => typeof s === 'string' && s.length <= max;
  if (!Array.isArray(list) || list.length > 500 || level > 5) bad();
  const out = [];
  for (const q of list) {
    if (!isObj(q) || !str(q.selector, 2000) || !str(q.name, 400) || !str(q.quote, 100)) bad();
    const item = {};
    for (const k of ['w', 'h', 'size', 'order']) if (q[k] !== undefined) { if (!num(q[k]) || Math.abs(q[k]) >= 1e6) bad(); item[k] = q[k]; }
    for (const k of ['color', 'background']) if (q[k] !== undefined) { if (!/^#[0-9a-f]{6}$/i.test(q[k])) bad(); item[k] = q[k]; }
    if (q.distance !== undefined) { if (!isObj(q.distance) || !num(q.distance.x) || !num(q.distance.y)) bad(); item.dx = q.distance.x; item.dy = q.distance.y; }
    if (q.hidden !== undefined) item.hidden = q.hidden === true;
    if (q.text !== undefined) { if (!str(q.text, 5000)) bad(); item.text = q.text; }
    const fits = x => x && x !== source && source.contains(x) && !x.originalPart && v.quote.get(x) === q.quote;
    let e = v.el.get(q.selector);
    if (!fits(e)) { const same = [...source.querySelectorAll('*')].filter(x => v.key.has(x) && fits(x) && (!e || x.localName === e.localName)); e = same.length === 1 ? same[0] : undefined; }
    if (!e) { lost.push(`${where}, ${t('missing', { name: q.name })}`); continue; }
    const inner = q.inside === undefined ? [] : untold(v, e, q.inside, lost, where, level + 1);
    out.push({ of: v.key.get(e), ...(q.add === true && { add: true }), ...item, ...(inner.length && { inner }) });
  }
  return out;
}

// Checks all of a pasted, loaded or stored result first; throws before anything changes.
// Returns the new state and what no longer fits.
function fromResult(r) {
  const fail = key => { throw new Error(t(key)); };
  const str = (v, max) => typeof v === 'string' && v.length <= max;
  const box = b => isObj(b) && ['x', 'y', 'w', 'h'].every(k => num(b[k])) && b.w >= 0 && b.h >= 0;
  if (isObj(r) && r.format === 'edit-layer' && r.version === 1) fail('oldVersion');
  if (!isObj(r) || r.format !== 'edit-layer' || r.version !== 2 || !isObj(r.views) || !Array.isArray(r.comments) || r.comments.length > 200) fail('badJson');
  if (!samePage(r.id)) fail('otherPage');
  // Every view of the page must be there: a result that leaves one out would empty it
  if (Object.keys(views).some(name => name !== 'tablet' && !Object.hasOwn(r.views, name))) fail('incomplete');
  const st = empty(), lost = [], differs = [];
  const said = x => x === undefined || x === '' ? '–' : String(x).slice(0, 40);
  if (said(r.rev) !== said(settings.rev)) differs.push(t('diffRev', { theirs: said(r.rev), mine: said(settings.rev) }));
  for (const [name, entry] of Object.entries(r.views)) {
    if (!Object.hasOwn(views, name) || !isObj(entry) || !num(entry.width) || !num(entry.height)) fail('badJson');
    const v = views[name];
    if (entry.width !== v.width || entry.height !== v.height) differs.push(t('diffView', { view: viewName(name), theirs: `${entry.width} × ${entry.height}`, mine: `${v.width} × ${v.height}` }));
  }
  if (views.tablet && !Object.hasOwn(r.views, 'tablet') && state && Object.keys(state.edits.tablet || {}).length) differs.push(t('diffGone', { view: viewName('tablet') }));
  for (const [name, entry] of Object.entries(r.views)) {
    if (!Array.isArray(entry.parts) || entry.parts.length > 2000) fail('badJson');
    const v = views[name], found = [];
    const seen = new Set();
    for (const p of entry.parts) {
      if (!isObj(p) || !str(p.selector, 2000) || !str(p.name, 400) || !str(p.quote, 100) || !Array.isArray(p.set) || !box(p.from) || !box(p.to)
        || !isObj(p.distance) || !num(p.distance.x) || !num(p.distance.y) || !isObj(p.ownDistance) || !num(p.ownDistance.x) || !num(p.ownDistance.y) || seen.has(p.selector)) fail('badJson');
      const has = k => p.set.includes(k);
      if (!p.set.every(k => ['copy', 'position', 'dimensions', 'size', 'color', 'background', 'hidden', 'order', 'text', 'note', 'keep', 'inside'].includes(k))) fail('badJson');
      if ((has('size') && !(num(p.size) && p.size > 0 && p.size <= 1000)) || (has('order') && !(Number.isInteger(p.order) && Math.abs(p.order) < 1e6))
        || (has('color') && !/^#[0-9a-f]{6}$/i.test(p.color)) || (has('background') && !/^#[0-9a-f]{6}$/i.test(p.background))
        || (has('hidden') && p.hidden !== true) || (has('keep') && p.keep !== true) || (has('text') && !str(p.text, 5000)) || (has('note') && !str(p.note, 5000))) fail('badJson');
      seen.add(p.selector);
      const g = p.group;
      const reach = r => isObj(r) && ['one', 'some', 'all'].includes(r.scope) && Array.isArray(r.which) && r.which.length <= 2000 && r.which.every(n => Number.isInteger(n) && n > 0) && str(r.say, 5000);
      if (g !== undefined && !(isObj(g) && (g.scope === undefined || reach(g)) && (g.words === undefined || reach(g.words)))) fail('badJson');
      // A copy is looked for by what it was made from
      let id = null, source = p.selector;
      if (has('copy')) {
        id = Number(/^copy:(\d{1,6})$/.exec(p.selector)?.[1]);
        if (!id || !isObj(p.copyOf) || !str(p.copyOf.selector, 2000) || st.copies.some(c => c.id === id)) fail('badJson');
        source = p.copyOf.selector;
      }
      // By selector, and the words must still be the same; else by the words alone
      let e = v.el.get(source);
      if (e && p.quote && v.quote.get(e) !== p.quote) e = undefined;
      if (!e && p.quote) { const same = [...v.key.keys()].filter(x => !x.originalPart && v.quote.get(x) === p.quote && x.localName === source.match(/([a-z][\w-]*)(?::nth-of-type\(\d+\))?$/i)?.[1]); if (same.length === 1) e = same[0]; }
      if (!e || e === v.doc.body || (e.originalPart && id === null)) { lost.push(`${viewName(name)}, ${t(v.el.has(source) ? 'changedText' : 'missing', { name: p.name })}`); continue; }
      if (id !== null) {
        const inner = has('inside') ? untold(v, e, p.inside, lost, viewName(name)) : [];
        st.copies.push({ id, view: name, of: v.key.get(e), ...(inner.length && { inner }) });
      }
      found.push([e, p, has, id]);
    }
    for (const [e, p, has, id] of found) {
      const key = id === null ? v.key.get(e) : `copy:${id}`, edit = {};
      const part = has('position') || has('dimensions') ? able(v, e) : null;
      if (has('position') && part.move) { edit.dx = p.ownDistance.x; edit.dy = p.ownDistance.y; }
      for (const [kind, r] of [['scope', p.group?.scope && p.group], ['wordScope', p.group?.words]]) if (r) st.shared[key] = { ...st.shared[key], [kind]: { mode: r.scope, which: r.which, say: r.say } };
      if (has('dimensions') && part.size) { edit.w = p.to.w; edit.h = p.to.h; }
      if ((has('position') && !part.move) || (has('dimensions') && !part.size)) lost.push(`${viewName(name)}, ${t('inexact', { name: p.name })}`);
      for (const k of ['size', 'color', 'background', 'hidden', 'order']) if (has(k)) edit[k] = p[k];
      if (Object.keys(edit).length) st.edits[name][key] = edit;
      for (const k of ['text', 'note', 'keep']) if (has(k)) st.shared[key] = { ...st.shared[key], [k]: p[k] };
    }
  }
  let n = 0;
  const older = isObj(r.page) && r.page.hash !== pageId.hash;
  const names = list => Array.isArray(list) && list.length <= 20 && list.every(x => str(x, 2000));
  for (const c of r.comments) {
    if (!isObj(c) || !Object.hasOwn(views, c.view) || !SHAPES.includes(c.shape) || !box(c) || !str(c.text, 5000)) fail('badJson');
    let { x, y, w, h: ht } = c;
    if (c.shape === 'arrow' || c.shape === 'line') {
      if (!isObj(c.start) || !isObj(c.end) || ![c.start.x, c.start.y, c.end.x, c.end.y].every(num)) fail('badJson');
      x = c.start.x; y = c.start.y; w = r1(c.end.x - x); ht = r1(c.end.y - y);
    }
    // On the same version of the page the block keeps its names; else they are taken anew
    st.comments.push({ id: ++n, view: c.view, shape: c.shape, x, y, w, h: ht, text: c.text, ...(!older && names(c.touches) && names(c.near) && { touches: c.touches, near: c.near }) });
  }
  return { state: st, lost, older, differs };
}

// The third width is switched on before work that has it is read
const tabletFor = r => isObj(r?.views) && Object.hasOwn(r.views, 'tablet') && !picture ? addTablet() : null;

// Asks before work of another version or another size is taken
function ask(differs, yes, no) {
  $.differs.hidden = false;
  $.differsList.replaceChildren(...differs.map(x => h('li', { textContent: x })));
  $.loadAnyway.onclick = () => { $.differs.hidden = true; yes(); };
  $.dontLoad.onclick = () => { $.differs.hidden = true; no?.(); };
  say([t('differs'), ...differs].join(' '));
}

function use(out) {
  setBefore(false); commit();
  state = out.state; sel = block = null; many = []; asking = null;
  applyAll();
}

async function load(text) {
  const refused = e => report(t('refused', { reason: e.message }), [], true);
  const go = out => {
    use(out); done();
    report([t(out.lost.length ? 'loadedPart' : 'loaded'), out.older ? t('olderPage') : ''].join(' ').trim(), out.lost, out.lost.length > 0 || out.older);
  };
  try {
    let r;
    try { r = JSON.parse(text.length > 2e7 ? '' : text); } catch (e) { throw new Error(t('badJson')); }
    await tabletFor(r);
    const out = fromResult(r);
    if (!out.differs.length) return go(out);
    ask(out.differs, () => { try { go(fromResult(r)); } catch (e) { refused(e); } });
  } catch (e) { refused(e); }
}

/* ---------- keeping and handing over ---------- */

const KEY = () => `edit-layer:${location.pathname}:${settings.keyId}:${settings.rev ?? ''}`;
let version = 0, savedVersion = 0, exported = 0, handle = null, writing = false, timer, hadFile = false;
let seen = null;       // revision of the stored work that this page knows
let lastFile = null;   // what this page last wrote to the chosen file
let written = null;    // the last text this page wrote to any file, also before a reload
let conflict = null;   // other work met in storage or in the file; nothing is written until the person chooses
let storageBad = false, locked = false, latest = '';
let kept = false;      // the latest state really is in this browser

const revisionOf = raw => { try { return JSON.parse(raw).rev; } catch (e) { return raw; } };
const storageFailed = () => { storageBad = true; $.storage.hidden = false; if (kept) { kept = false; unsaved(); } };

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
    kept = true; unsaved();
  } catch (e) { storageFailed(); }
}
// No file is chosen: say so, and where the work is meanwhile
const unsaved = () => { if (!handle && !hadFile) status(t(kept ? 'kept' : 'notYet')); };
const remember = (part, value) => { try { localStorage.setItem(`${KEY()}:${part}`, value); } catch (e) { storageFailed(); } };
function status(text, bad) { $.status.textContent = text; $.status.className = bad ? 'bad' : 'small'; }

function clash(found) {
  conflict = found;
  kept = false; unsaved();
  clearTimeout(timer);
  $.clash.hidden = false;
  if (handle) status(t('notSaved', { reason: t('clashShort') }), true);
}
async function resolve(takeOther, sure) {
  if (!conflict) return;
  commit();
  const { raw, file } = conflict;
  let out;
  try {
    const stored = raw === undefined ? null : localStorage.getItem(KEY()) ?? raw;
    const other = () => file !== undefined ? JSON.parse(file) : JSON.parse(stored).result;
    if (takeOther) {
      const r = other();
      await tabletFor(r);
      out = fromResult(r);
      if (out.differs.length && !sure) return ask(out.differs, () => resolve(true, true));
      // What does not fit this page would be gone with the next save: it is set aside first
      if (out.lost.length) putAside(JSON.stringify({ result: r }));
      use(out);
    } else {
      // The work that gives way is set aside, where the browser can keep it
      try { putAside(file !== undefined ? JSON.stringify({ result: other() }) : stored); } catch (e) { /* not readable, or no room */ }
    }
    if (raw !== undefined) seen = revisionOf(localStorage.getItem(KEY()));
  } catch (e) { return report(t('refused', { reason: e.message }), [], true); }
  if (file !== undefined) lastFile = file;
  conflict = null; $.clash.hidden = true; $.differs.hidden = true;
  latest = ''; savedVersion = -1;
  commit(); changed(); render();
  if (out?.lost.length) report(t('loadedPart'), out.lost, true);
  else if (out?.older) report(t('olderPage'), [], true);
}

// Call after every change; does nothing when the result is still the same
function changed() {
  const now = JSON.stringify(result());
  if (now === latest) return;
  latest = now;
  version++;
  // What was said about the last action is over; a warning stays
  if ($.message.className !== 'bad') { $.message.textContent = ''; $.lost.replaceChildren(); }
  keepLocally();
  if (!$.blank.hidden) wordless(true);
  if (!$.outwrap.hidden) $.out.value = latest;
  if (handle && !conflict) { status(t('pending')); clearTimeout(timer); timer = setTimeout(write, 800); }
}

// Other work in the chosen file: changed since this page wrote it, or, before the first write, anything
// there but this same work or a result of this page without any
function otherWork(found, mine) {
  if (!found || found === mine || found === written || found === lastFile) return false;
  if (lastFile !== null) return true;
  try {
    const r = JSON.parse(found);
    return !(r.format === 'edit-layer' && r.version === 2 && samePage(r.id) && !r.comments.length && Object.values(r.views).every(v => !v.parts.length)) && JSON.stringify(r) !== latest;
  } catch (e) { return true; }
}

// Reads, checks and only then replaces. False where there is other work, to be chosen by the person
async function replace(target, text) {
  const read = async () => {
    try { return await (await target.getFile()).text(); } catch (e) { if (e?.name === 'NotFoundError') return ''; throw e; }
  };
  const found = await read();
  if (target !== handle) return true;
  let raw = null;
  try { raw = localStorage.getItem(KEY()); } catch (e) { /* storage refused */ }
  if (!locked && storedElsewhere(raw)) { clash({ raw }); return false; }
  if (otherWork(found, text)) { clash({ file: found }); return false; }
  const stream = await target.createWritable();
  try {
    await stream.write(text);
    // Somebody outside the browser may have written meanwhile
    const now = await read();
    if (now !== found) { await stream.abort(); clash({ file: now }); return false; }
    await stream.close();
  } catch (e) {
    try { await stream.abort(); } catch (ignored) { /* already closed */ }
    throw e;
  }
  return true;
}

// One writer at a time, also across tabs. It goes on until the file holds the latest state.
async function write() {
  if (writing) return;
  writing = true;
  try {
    while (handle && !conflict && savedVersion !== version) {
      const target = handle;
      let v, text;
      try {
        const done = await navigator.locks.request('edit-layer-file', () => {
          v = version; text = JSON.stringify(JSON.parse(latest), null, 1) + '\n';
          return replace(target, text);
        });
        if (!done) break;
      } catch (e) {
        if (target !== handle) continue;
        status(t('notSaved', { reason: (e && (e.message || e.name)) || '?' }), true);
        break;
      }
      if (target !== handle) continue;
      savedVersion = exported = v;
      lastFile = written = text;
      remember('written', text);
      if (v === version) { status(t('saved', { name: target.name, time: new Date().toLocaleTimeString(lang || [], { hour: '2-digit', minute: '2-digit' }), copy: t('copy') })); wordless(true); }
    }
  } finally { writing = false; }
}

// Comment blocks without words are kept, but not sent off in silence
const withoutWords = () => state.comments.filter(c => !c.text.trim());
function wordless(show) {
  const n = withoutWords().length;
  $.blank.textContent = t('noWords', { n });
  $.blank.hidden = !show || !n;
}
function pickWordless() {
  const c = withoutWords()[0];
  if (!c) return;
  if (c.view !== view) show(c.view);
  chooseBlock(c.id);
  $.commentText.focus();
}

const fileName = () => `${settings.id}-layout.json`;
async function pickFile() {
  if (commit()) { changed(); render(); }
  if (conflict) return $.theirs.focus();
  try {
    // With an id the dialog opens in the folder last chosen for it; an id holds at most 32 of these characters
    handle = await window.showSaveFilePicker({ id: settings.id.replace(/[^\w-]/g, '_').slice(0, 32), suggestedName: fileName(), types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }] });
  } catch (e) {
    if (e?.name !== 'AbortError') status(t('notSaved', { reason: e?.message || '?' }), true);
    return;
  }
  $.where.hidden = true;
  savedVersion = -1; lastFile = null; hadFile = true; remember('file', '1'); status(t('pending')); write();
}
async function copy() {
  if (commit()) { changed(); render(); }
  const text = latest, at = version;
  try {
    await navigator.clipboard.writeText(text);
    exported = at; $.outwrap.hidden = true; report(t('copied')); wordless(true);
  } catch (e) {
    $.outwrap.hidden = false; $.out.value = text; $.out.focus(); $.out.select(); report(t('copyFail'), [], true); wordless(true);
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
  wordless(true);
}

// Work that did not fit the page: every copy is kept, also over several changes of the page
const setAside = () => { try { const a = JSON.parse(localStorage.getItem(`${KEY()}:unread`) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
// Throws where the browser cannot keep it
function putAside(raw) {
  const all = setAside();
  if (!all.includes(raw)) localStorage.setItem(`${KEY()}:unread`, JSON.stringify([...all, raw]));
  $.setAside.hidden = false;
}
function downloadSetAside() {
  // One list, so that the file is JSON; what cannot be read is in it as text
  const all = setAside().map(raw => { try { return JSON.parse(raw).result ?? raw; } catch (e) { return raw; } });
  const url = URL.createObjectURL(new Blob([JSON.stringify(all, null, 1) + '\n'], { type: 'application/json' }));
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
  if (marked(v)) return e.closest(`${MARKS},[data-edit-copy]`);
  if (e.closest('[data-edit-copy]')) return e.closest('[data-edit-copy]');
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

const notes = () => Object.keys(state.shared).filter(k => noteOf(state.shared[k]) && cur().el.has(k));
const chosen = () => (many.length ? many : sel ? [sel] : []).filter(k => cur().el.has(k));
const askedScope = () => (asking && asking === sel && sharedOf(state, asking)?.[askKind]) || null;
// What the person wrote about a part, their own words on its reach among it
const noteOf = sh => [sh.note, sh.scope?.say, sh.wordScope?.say].filter(Boolean).join(' · ');

// Keeps a box of w by h inside the canvas
const inside = (x, y, w, ht) => ({ left: `${Math.max(2, Math.min(cur().width * z - w - 2, x))}px`, top: `${Math.max(2, Math.min(cur().height * z - ht - 2, y))}px` });
const keepIn = (node, x, y) => Object.assign(node.style, inside(x, y, node.offsetWidth, node.offsetHeight));

// Everything drawn over the page: outline, corner, label, guides, marks and comment blocks
function draw() {
  const v = cur();
  if (!v?.doc || !state) return;
  const o = origin(v), e = part(), c = comment();
  scrollBar();
  const at = (x, y) => ({ x: (x + o.left) * z, y: (y + o.top) * z });
  $.sel.hidden = !e || before;
  let grip = null;
  if (e) {
    const r = e.getBoundingClientRect();
    place($.sel, r.left * z, r.top * z, r.width * z, r.height * z);
    if (able(v, e).size) grip = { x: r.right * z, y: r.bottom * z };
  }
  const outline = (r, className) => { const d = h('div', { className }); place(d, r.left * z, r.top * z, r.width * z, r.height * z); return d; };
  $.others.replaceChildren(...many.filter(k => !before && v.el.has(k)).map(k => outline(v.el.get(k).getBoundingClientRect(), 'sel')));
  if (gesture?.type === 'frame' && gesture.moved) {
    const d = h('div', { className: 'frame' }), b = gesture.box;
    place(d, b.x * z, b.y * z, b.w * z, b.h * z);
    $.others.append(d);
  }
  const blocks = before ? [] : state.comments.filter(x => x.view === view);
  const tags = [];
  $.shapes.replaceChildren(...blocks.map((x, i) => {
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
    // The words stay inside the shape; an arrow or a line has them beside its start
    const open = thin(x.shape), inset = x.shape === 'circle' ? 0.15 : 0;
    const room = open ? { x: a.x, y: a.y, w: 180, h: 44 } : { x: tl.x + w * inset, y: tl.y + ht * inset, w: w * (1 - 2 * inset), h: ht * (1 - 2 * inset) };
    const full = `${t('block', { n: i + 1 })}${x.text ? ': ' + x.text : ''}`;
    const tag = h('div', { className: 'tag', textContent: room.w < 70 ? String(i + 1) : full });
    place(tag, room.x, room.y, room.w, Math.max(20, room.h));
    Object.assign(tag.style, inside(room.x, room.y, room.w, Math.max(20, room.h)));
    const lines = Math.max(1, Math.floor((Math.max(20, room.h) - 8) / 16));
    tag.style.webkitLineClamp = lines; tag.style.maxHeight = `${lines * 16 + 8}px`;
    tags.push(tag);
    return shape;
  }));
  $.tags.replaceChildren(...tags);
  if (c) grip = at(c.x + c.w, c.y + c.h);
  $.grip.hidden = !grip || before;
  if (grip) place($.grip, grip.x - 8, grip.y - 8, 16, 16);
  $.marks.replaceChildren(...(before ? [] : notes()).map((key, i) => {
    const r = v.el.get(key).getBoundingClientRect();
    const m = h('button', { type: 'button', className: 'mark', textContent: i + 1, title: noteOf(state.shared[key]), tabIndex: -1 });
    Object.assign(m.style, inside(r.right * z - 10, r.top * z - 16, 24, 20));
    m.onclick = () => choose(key);
    return m;
  }));
  const scope = askedScope();
  if (scope && !before && !gesture && !sliding) {
    const group = v.groupOf.get(e), reach = new Set([sel, ...covered(v, sel, scope)]);
    $.marks.append(...group.keys.filter(k => v.el.has(k)).map(k => {
      const r = v.el.get(k).getBoundingClientRect(), n = h('div', { className: reach.has(k) ? 'num on' : 'num', textContent: group.keys.indexOf(k) + 1 });
      Object.assign(n.style, inside(r.right * z - 26, r.top * z + 2, 24, 20));
      return n;
    }));
  }
  const by = gesture?.scroll ? { x: v.doc.scrollingElement.scrollLeft - gesture.scroll.x, y: v.doc.scrollingElement.scrollTop - gesture.scroll.y } : { x: 0, y: 0 };
  $.guides.replaceChildren(...guides.map(([axis, line]) => {
    const g = h('div', { className: 'guide' }), value = line - by[axis];
    place(g, ...(axis === 'x' ? [value * z, 0, 1, v.height * z] : [0, value * z, v.width * z, 1]));
    return g;
  }));
  const se = v.doc.scrollingElement;
  $.more.hidden = se.scrollTop + se.clientHeight >= se.scrollHeight - 1;
  $.chip.hidden = !(gesture?.moved && e && (gesture.type === 'move' || gesture.type === 'size'));
  if (!$.chip.hidden && pointerAt) {
    const g = geometry(e);
    $.chip.textContent = gesture.type === 'size' ? `${g.to.w} × ${g.to.h}` : t('chip', { x: g.to.x, y: g.to.y, dx: signed(g.dx), dy: signed(g.dy) });
    for (const [axis, of] of gesture.type === 'move' && gesture.held || []) $.chip.textContent += `\n${t('snapped', { axis: t(axis), d: signed(g[axis]), part: of ? nameOf(v, of) : t('pageMiddle') })}`;
    $.chip.style.maxWidth = `${v.width * z - 4}px`;
    keepIn($.chip, pointerAt.x * z + 14, pointerAt.y * z - 30);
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
  const fit = Math.min(1, ($.stage.clientWidth - 33) / v.width, ($.stage.clientHeight - 33) / v.height);
  z = zoomChoice === 'fit' ? Math.max(0.05, fit) : Number(zoomChoice);
  Object.assign($.view.style, { width: `${v.width * z}px`, height: `${v.height * z}px` });
  $.sheet.style.width = $.view.style.width;
  for (const other of Object.values(views)) {
    other.frame.style.transform = `scale(${z})`;
    other.frame.style.visibility = other === v ? 'visible' : 'hidden';
  }
}

// The window keeps the height the page was laid out for, so a bar that is always seen says there is more
function scrollBar() {
  const v = cur(), se = v.doc.scrollingElement, more = !v.picture && se.scrollHeight > se.clientHeight + 1;
  $.track.hidden = !more;
  $.below.hidden = !more || se.scrollTop >= se.scrollHeight - se.clientHeight - 1;
  if (!more) return;
  const all = $.track.clientHeight, size = Math.max(24, all * se.clientHeight / se.scrollHeight);
  Object.assign($.thumb.style, { height: `${size}px`, top: `${(all - size) * se.scrollTop / (se.scrollHeight - se.clientHeight)}px` });
}
// A press beside the thumb goes a windowful; the thumb is dragged
function barDown(event) {
  event.preventDefault();
  const se = cur().doc.scrollingElement, box = $.thumb.getBoundingClientRect();
  if (event.target !== $.thumb) return void se.scrollBy(0, (event.clientY < box.top ? -0.9 : 0.9) * se.clientHeight);
  const start = event.clientY, was = se.scrollTop, per = (se.scrollHeight - se.clientHeight) / Math.max(1, $.track.clientHeight - box.height);
  $.thumb.setPointerCapture(event.pointerId);
  $.thumb.onpointermove = e => se.scrollTop = was + (e.clientY - start) * per;
  $.thumb.onlostpointercapture = () => $.thumb.onpointermove = null;
}

/* ---------- the panel ---------- */

const fill = (input, value) => { if (root.activeElement !== input) input.value = value; };
let listed = '';   // what the list of parts shows

function kindOf(e) {
  return e.matches('img,svg,video,picture,image') ? 'image' : textual(e) ? 'text' : isSvg(e) && e.localName === 'circle' ? 'circle' : 'part';
}

function partList() {
  const v = cur(), e = part();
  const usual = candidates(v).filter(x => x.isConnected), list = [...usual];
  if (e && !list.includes(e)) list.push(e);
  list.sort((a, b) => a.compareDocumentPosition(b) & 4 ? -1 : 1);
  const sig = view + list.map(x => v.key.get(x)).join('|');
  if (sig !== listed) {
    listed = sig;
    const inList = new Set(usual);   // one more part, chosen from outside the list, shifts no other
    $.partList.replaceChildren(...list.map(x => {
      let level = 0;
      for (let p = x.parentElement; p; p = p.parentElement) if (inList.has(p)) level++;
      const key = v.key.get(x);   // now: a copy is made anew at every change
      const b = h('button', { type: 'button', onclick: ev => ev.shiftKey ? toggle(key) : choose(key, true) }, icon(kindOf(x)), h('span', { textContent: nameOf(v, x) }));
      b.dataset.key = key; b.title = nameOf(v, x); b.style.paddingLeft = `${8 + 12 * Math.min(level, 4)}px`;
      return h('li', {}, b);
    }));
  }
  const on = new Set(before ? [] : chosen());
  for (const b of $.partList.querySelectorAll('button')) b.setAttribute('aria-current', on.has(b.dataset.key));
}

// Which colour controls make sense: none on a picture, one "fill" on a shape
function colours(v, e) {
  const media = e.matches('img,video,canvas,picture,image,iframe'), svg = isSvg(e);
  const words = !!e.textContent.trim(), shape = svg && !/^(text|tspan)$/.test(e.localName);
  const drawn = !svg && !!e.querySelector('svg');
  const style = x => v.win.getComputedStyle(x);
  const photo = !svg && /url\(/.test(style(e).backgroundImage);
  $.colorLabel.hidden = media || (!svg && !words && !drawn);
  $.backgroundLabel.hidden = media || svg || photo;
  $.colorName.textContent = shape ? t('fill') : words ? t('color') : t('colour');
  $.backgroundName.textContent = words || drawn ? t('background') : t('fill');
  // Several fills in one group: none of them may pass for the colour of all
  const fills = shape && e.childElementCount ? new Set([...e.querySelectorAll('*')].filter(x => !x.childElementCount && x.getBBox).map(x => style(x).fill)) : null;
  const mixed = !!fills && fills.size > 1;
  $.color.classList.toggle('mixed', mixed);
  if (mixed) $.colorName.textContent += `: ${t('mixed')}`;
  return fills?.size === 1 ? [...fills][0] : null;
}

function panel() {
  const v = cur(), e = part(), c = comment();
  $.beforeNote.hidden = !before;
  $.partFields.hidden = !e || before; $.empty.hidden = before || !!(e || c || many.length);
  $.manyFields.hidden = many.length < 2 || before;
  if (!$.manyFields.hidden) {
    $.manyName.textContent = t('many', { n: many.length });
    const all = chosen().map(k => geometry(v.el.get(k)));
    for (const k of ['dx', 'dy']) {
      const same = all.every(g => g[k] === all[0][k]);
      $[`m${k}`].placeholder = same ? '' : t('mixed');
      fill($[`m${k}`], same ? all[0][k] : '');
    }
    for (const b of [$.gapx, $.gapy]) b.disabled = many.length < 3;
  }
  askBox();
  $.parent.disabled = !e || !e.parentElement || e.parentElement === v.doc.body || e.parentElement === v.picture;
  partList();
  if (e) {
    const can = able(v, e);
    for (const k of ['x', 'y', 'dx', 'dy', 'dxSlider', 'dySlider']) $[k].disabled = !can.move;
    for (const k of ['w', 'h']) $[k].disabled = !can.size;
    $.cant.hidden = can.size;
    $.cant.textContent = t(can.move ? 'cantSize' : 'cantMove');
    const g = geometry(e), now = effective(v, state), edit = now.edits.get(sel) || {}, shared = sharedOf(state, sel) || {};
    const group = v.groupOf.get(e);
    for (const [kind, one, some, every] of [['scope', 'scopeOne', 'scopeSome', 'scopeAll'], ['wordScope', 'wordsOne', 'wordsSome', 'wordsAll']]) {
      const reach = shared[kind], here = group?.keys.indexOf(sel) + 1;
      $[`${kind}Row`].hidden = !(reach && group);
      if (!reach || !group) continue;
      // Own words outrank the choice, so they stand in its place
      $[`${kind}Text`].textContent = reach.say ? t('scopeSay', { say: reach.say })
        : t(reach.mode === 'one' ? one : reach.mode === 'all' ? every : some, { n: group.keys.length, list: [...new Set([here, ...reach.which])].sort((a, b) => a - b).join(', ') });
    }
    const missed = stayed(v, state, sel);
    $.stayed.hidden = !missed.length;
    $.stayed.textContent = missed.length ? t('stayed', { n: missed.length, names: missed.map(k => nameOf(v, v.el.get(k))).join(', ') }) : '';
    const held = orderNote?.key === sel ? orderNote : null;
    $.held.hidden = !held;
    if (held) {
      $.heldText.textContent = held.holder ? t('held', { parent: nameOf(v, held.holder) }) : t('stuck');
      $.pickHolder.hidden = !held.holder;
      if (held.holder) $.pickHolder.textContent = t('pick', { name: nameOf(v, held.holder) });
    }
    const copy = !!e.originalPart;
    $.hide.hidden = $.home.hidden = $.gone.hidden = copy; $.drop.hidden = !copy;
    const css = v.win.getComputedStyle(e);
    $.name.textContent = nameOf(v, e);
    for (const k of ['x', 'y', 'w', 'h']) fill($[k], g.to[k]);
    // A slider takes the part from just off one side of the page to just off the other, seen from its
    // original place, so the range stays while it moves. Further off, it stands at its end and the number tells the truth
    for (const [k, p, size] of [['dx', 'x', 'w'], ['dy', 'y', 'h']]) {
      const slider = $[`${k}Slider`];
      const min = Math.min(0, Math.round(-g.to[size] - g.from[p])), max = Math.max(0, Math.round(v.page[size] + g.to[size] - g.from[p]));
      slider.min = min; slider.max = max;
      slider.parentElement.style.setProperty('--at', max > min ? -min / (max - min) : 0);
      // Also while it has the focus, so that no key starts from an old place; not while it is held
      if (!sliding) slider.value = g[k];
      fill($[k], g[k]);
    }
    const textIt = writable(v, e);
    $.textLabel.hidden = !textIt;
    $.sizeLabel.hidden = !e.textContent.trim();
    if (textIt) fill($.text, now.words.get(sel) ?? textOf(e));
    const size = edit.size ?? r1(parseFloat(css.fontSize));
    fill($.size, size); fill($.sizeSlider, size);
    const one = colours(v, e);
    fill($.color, edit.color ?? hex(one || (isSvg(e) ? css.fill : css.color), '#000000'));
    fill($.background, edit.background ?? hex(css.backgroundColor, '#ffffff'));
    $.hide.disabled = !!edit.hidden;
    fill($.note, shared.note || '');
    $.keep.checked = !!shared.keep;
  }
  $.commentFields.hidden = !c || before;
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
  const note = notes().map((key, i) => [`${i + 1}. ${nameOf(v, v.el.get(key))}: ${noteOf(state.shared[key])}`, () => choose(key, true)]);
  const hidden = Object.keys(state.edits[view]).filter(k => state.edits[view][k].hidden && v.el.has(k))
    .map(key => [t('show', { name: nameOf(v, v.el.get(key)) }), () => { commit(); choose(key); setEdit(key, { hidden: undefined }); apply(v); done(); $.over.focus(); }]);
  const blocks = state.comments.filter(c => c.view === view).map((c, i) => [`${t('block', { n: i + 1 })} (${t(c.shape)}): ${c.text}`, () => chooseBlock(c.id)]);
  const sig = view + before + JSON.stringify([note, hidden, blocks]);
  if (sig === listSig) return;
  listSig = sig;
  for (const [name, items] of [['notes', note], ['hidden', hidden], ['comments', blocks]]) {
    $[name].replaceChildren(...items.map(([text, act]) => h('li', {}, h('button', { type: 'button', title: text, onclick: act }, h('span', { textContent: text })))));
    $[`${name}Box`].hidden = before || !items.length;
  }
}

function render() {
  layout(); draw(); panel();
  for (const b of $.views.children) b.setAttribute('aria-pressed', b.dataset.view === view);
  $.beforeButton.setAttribute('aria-pressed', before);
  $.snapButton.setAttribute('aria-pressed', snapping);
  if ($.tabletButton) $.tabletButton.hidden = !!views.tablet;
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
  if (key !== sel) { asking = null; orderNote = null; }
  sel = key; block = null; many = [];
  const e = part();
  if (e && scroll) e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  render();
  if (e) say(t('chosen', { name: nameOf(cur(), e) }));
}
function chooseBlock(id) {
  if (commit()) changed();
  block = id; sel = null; many = []; render();
}

// The part's own offset now; taken from where it is rendered when it was never moved
function offset(e) {
  const v = cur(), edit = editOf(state, view, sel) || {}, a = around(v, e, effective(v, state).edits), g = geometry(e);
  return { dx: edit.dx ?? r1(g.dx - a.dx), dy: edit.dy ?? r1(g.dy - a.dy), around: a };
}
function moveTo(e, dx, dy) { setEdit(sel, { dx: r1(dx), dy: r1(dy) }); apply(cur()); }

// A move that ends where the part would stand anyway is no change
function tidy() {
  const e = part(), edit = e && editOf(state, view, sel);
  if (!edit || edit.dx !== 0 || edit.dy !== 0 || edit.w !== undefined || edit.h !== undefined) return;
  // Under a change to a repeated part, "where it was" is a change of its own and stays
  if (e.originalPart) return;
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
    nameAround(c);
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

// The first part among those that overlap which is still on the wrong side of `e`
function overlapping(v, e) {
  const r = e.getBoundingClientRect();
  return candidates(v).filter(x => {
    const q = x.getBoundingClientRect();
    return x !== e && !e.contains(x) && !x.contains(e) && v.win.getComputedStyle(x).visibility !== 'hidden' && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top;
  });
}
function wrongSide(v, e, others, step) {
  const se = v.doc.scrollingElement, x0 = se.scrollLeft, y0 = se.scrollTop;
  try {
    return others.find(x => {
      se.scrollTo(0, 0);
      const a = e.getBoundingClientRect(), b = x.getBoundingClientRect();
      let px = (Math.max(a.left, b.left) + Math.min(a.right, b.right)) / 2, py = (Math.max(a.top, b.top) + Math.min(a.bottom, b.bottom)) / 2;
      se.scrollTo(Math.max(0, px - v.width / 2), Math.max(0, py - v.height / 2));
      px -= se.scrollLeft; py -= se.scrollTop;
      const top = v.doc.elementsFromPoint(px, py).find(n => e.contains(n) || x.contains(n));
      return !!top && e.contains(top) !== step > 0;
    });
  } finally { se.scrollTo(x0, y0); }
}
// A box around the part that keeps its own order in depth
const holds = (v, p) => {
  const c = v.win.getComputedStyle(p);
  return (c.position !== 'static' && c.zIndex !== 'auto') || c.position === 'fixed' || c.position === 'sticky' || c.transform !== 'none' || c.translate !== 'none' || c.filter !== 'none' || c.opacity < 1 || c.isolation === 'isolate';
};

function order(step) {
  const v = cur(), e = part();
  if (!e) return;
  commit();
  orderNote = null;
  const now = effective(v, state).edits.get(sel)?.order || 0;
  let next = now + step, others = [];
  if (!isSvg(e)) {   // past everything it lies on
    others = overlapping(v, e);
    const levels = others.map(x => parseInt(v.win.getComputedStyle(x).zIndex, 10) || 0);
    next = step > 0 ? Math.max(now, 0, ...levels) + 1 : Math.min(now, 0, ...levels) - 1;
  }
  const kept = JSON.stringify(state), wasAsking = asking;
  setEdit(sel, { order: next || undefined });
  apply(v);
  const blocker = !isSvg(e) && wrongSide(v, e, others, step);
  if (blocker) {
    // Nothing to be seen: nothing is changed, and the person is told what holds it
    state = parseState(kept); asking = wasAsking; apply(v);
    let holder = e.parentElement;
    for (let p = e.parentElement; p && p !== v.doc.body; p = p.parentElement) if (!p.contains(blocker) && holds(v, p)) holder = p;
    orderNote = { key: sel, holder: holder === v.doc.body || holder.contains(blocker) ? null : holder };
    say(orderNote.holder ? t('held', { parent: nameOf(v, holder) }) : t('stuck'));
    return render();
  }
  done(!isSvg(e) && !others.length ? t('alone') : '');
}

/* ---------- several parts ---------- */

// Without the parts that lie inside another chosen one: they go with it
const outermost = (v, keys) => keys.filter(k => !keys.some(o => o !== k && v.el.get(o).contains(v.el.get(k))));
function chooseMany(keys) {
  if (commit()) changed();
  const list = outermost(cur(), keys.filter(k => cur().el.has(k)));
  asking = null; orderNote = null;
  if (list.length < 2) return choose(list[0] || null);
  many = list; sel = block = null; render();
  say(t('many', { n: many.length }));
  if (list.some(k => !able(cur(), cur().el.get(k)).move)) report(t('someHeld'), list.filter(k => !able(cur(), cur().el.get(k)).move).map(k => nameOf(cur(), cur().el.get(k))), true);
}
const toggle = key => chooseMany(chosen().includes(key) ? chosen().filter(k => k !== key) : [...chosen(), key]);

// Offsets of several parts, and moving each of them by its own amount
const offsets = keys => keys.map(key => {
  const v = cur(), e = v.el.get(key), own = editOf(state, view, key) || {}, a = around(v, e, effective(v, state).edits), g = geometry(e);
  return { key, dx: own.dx ?? r1(g.dx - a.dx), dy: own.dy ?? r1(g.dy - a.dy), to: g.to, from: g.from, around: a };
});
function moveEach(list, by) {
  for (const o of list) {
    const [x, y] = by(o);
    if (x || y) setEdit(o.key, { dx: r1(o.dx + x), dy: r1(o.dy + y) });
  }
  apply(cur());
}
function align(how) {
  commit();
  const list = offsets(chosen()), x = how === 'left' || how === 'centre' || how === 'right';
  const [p, size] = x ? ['x', 'w'] : ['y', 'h'];
  const low = Math.min(...list.map(o => o.to[p])), high = Math.max(...list.map(o => o.to[p] + o.to[size]));
  const part = { left: 0, top: 0, centre: 0.5, middle: 0.5, right: 1, bottom: 1 }[how];
  moveEach(list, o => { const d = low + (high - low) * part - (o.to[p] + o.to[size] * part); return x ? [d, 0] : [0, d]; });
  done();
}
function spread(p) {
  commit();
  const size = p === 'x' ? 'w' : 'h';
  const list = offsets(chosen()).sort((a, b) => a.to[p] - b.to[p]);
  if (list.length < 3) return;
  const span = Math.max(...list.map(o => o.to[p] + o.to[size])) - list[0].to[p];
  const gap = (span - list.reduce((n, o) => n + o.to[size], 0)) / (list.length - 1);
  let at = list[0].to[p];
  for (const o of list) { o.want = at; at += o.to[size] + gap; }
  moveEach(list, o => p === 'x' ? [o.want - o.to.x, 0] : [0, o.want - o.to.y]);
  done();
}
// The same distance from its own original place, for each
function setDistance(axis, value) {
  if (!Number.isFinite(value) || Math.abs(value) >= 1e5) return;
  commit();
  for (const o of offsets(chosen())) setEdit(o.key, { dx: o.dx, dy: o.dy, [`d${axis}`]: r1(value - o.around[`d${axis}`]) });
  apply(cur()); done();
}

/* ---------- duplicates ---------- */

// Where a copy hides nothing: beside its source, else on the free ground nearest to it. Without any,
// a little off the place under it, so that it is plainly lying there, with `over` naming what it covers
function freePlace(v, original, r) {
  const page = { w: v.width, h: Math.max(v.height, v.doc.scrollingElement.scrollHeight) };
  // A background that covers nearly all of the page is ground, not something a copy could hide
  const ground = o => Math.max(0, Math.min(o.x + o.w, page.w) - Math.max(o.x, 0)) * Math.max(0, Math.min(o.y + o.h, page.h) - Math.max(o.y, 0)) >= 0.95 * page.w * page.h;
  const others = atTop(v, () => candidates(v).filter(x => x.isConnected && (x === original || !x.contains(original))).map(x => ({ e: x, ...measure(v, x) }))).filter(o => o.e === original || !ground(o));
  const inPage = (x, y) => x >= 0 && y >= 0 && x + r.w <= page.w && y + r.h <= page.h;
  const hit = (x, y) => others.filter(o => o.x < x + r.w - 0.5 && o.x + o.w > x + 0.5 && o.y < y + r.h - 0.5 && o.y + o.h > y + 0.5);
  // Free, and clearly apart from the source
  const free = (x, y) => inPage(x, y) && !hit(x, y).length && (x >= r.x + r.w + 15 || x + r.w <= r.x - 15 || y >= r.y + r.h + 15 || y + r.h <= r.y - 15);
  if (free(r.x + r.w + 16, r.y)) return { x: r.x + r.w + 16, y: r.y };
  // The source's own lines and the edges of every other part
  const xs = new Set([r.x, r.x - r.w - 16]), ys = new Set([r.y, r.y + r.h + 16, r.y - r.h - 16]);
  for (const o of others) { xs.add(o.x); xs.add(o.x + o.w + 16); xs.add(o.x - r.w - 16); ys.add(o.y); ys.add(o.y + o.h + 16); ys.add(o.y - r.h - 16); }
  let best = null, near = 600;
  for (const x of xs) for (const y of ys) { const d = Math.hypot(x - r.x, y - r.y); if (d < near && free(x, y)) { best = { x, y }; near = d; } }
  if (best) return best;
  const under = r.y + r.h + 32;
  const x = r.x + r.w + 32 <= page.w ? r.x + 32 : Math.max(0, r.x - 32), y = under + r.h <= page.h ? under : Math.max(0, r.y - r.h - 32);
  const shared = o => Math.max(0, Math.min(o.x + o.w, x + r.w) - Math.max(o.x, x)) * Math.max(0, Math.min(o.y + o.h, y + r.h) - Math.max(o.y, y));
  return { x, y, over: hit(x, y).sort((a, b) => shared(b) - shared(a))[0]?.e };
}
function duplicate() {
  const v = cur(), e = part();
  if (!e) return;
  commit();
  const original = e.originalPart || e, now = effective(v, state);
  const id = 1 + Math.max(0, ...state.copies.map(c => c.id)), key = `copy:${id}`;
  const a = around(v, original, now.edits), g = geometry(e), edit = { ...now.edits.get(sel) };
  delete edit.hidden; delete edit.order;
  // As large as it stands now, also when new words made it grow
  for (const k of ['w', 'h']) if (Math.abs(g.to[k] - g.from[k]) > 0.5) edit[k] = g.to[k];
  const at = freePlace(v, original, g.to);
  const inner = e.originalPart ? state.copies.find(c => `copy:${c.id}` === sel)?.inner : innerOf(v, original, now);
  state.copies.push({ id, view, of: v.key.get(original), ...(inner?.length && { inner }) });
  state.edits[view][key] = { ...edit, dx: r1(at.x - g.from.x - a.dx), dy: r1(at.y - g.from.y - a.dy) };
  const text = now.words.get(sel);
  if (text !== undefined) state.shared[key] = { text };
  apply(v);
  sel = key; block = null; asking = null;
  v.el.get(key).scrollIntoView({ block: 'nearest', inline: 'nearest' });
  done(t('chosen', { name: nameOf(v, v.el.get(key)) }));
  if (at.over) report(t('liesOver', { name: nameOf(v, at.over) }));
}
function dropCopy(key) {
  const id = Number(key.slice(5));
  commit();
  state.copies = state.copies.filter(c => c.id !== id);
  for (const name of Object.keys(views)) delete state.edits[name][key];
  delete state.shared[key];
  sel = null; applyAll(); done(); $.over.focus();
}

/* ---------- whom a change to a repeated part covers ---------- */

const parseNumbers = (text, count) => {
  const out = new Set();
  for (const bit of text.split(/[,;\s]+/)) {
    const m = /^(\d+)(?:\s*[-–]\s*(\d+))?$/.exec(bit);
    if (m) for (let n = Math.max(1, +m[1]); n <= Math.min(count, +(m[2] ?? m[1])); n++) out.add(n);
  }
  return [...out].sort((a, b) => a - b);
};
function setScope(values) {
  const shared = sharedOf(state, sel);
  if (!shared?.[askKind]) return;
  state.shared[sel] = { ...shared, [askKind]: { ...shared[askKind], ...values } };
  if (values.mode || values.which) claim(askKind);
  applyAll();
}
// The reach of a drag or a slide is asked when it is over
function askAfter(was) {
  if (sel && editOf(state, view, sel) && askOnce(sel, 'scope', parseState(was))) claim('scope');
  apply(cur());
}
function endSlide() {
  if (!sliding) return;
  sliding = false;
  askAfter(last); done();
}
function askBox() {
  const scope = askedScope(), coming = $.ask.hidden;
  $.ask.hidden = !scope || before || !!gesture || sliding;
  if ($.ask.hidden) return;
  // The question takes room from the panel: what the person is typing in stays in sight
  if (coming && $.values.contains(root.activeElement)) root.activeElement.scrollIntoView({ block: 'nearest' });
  const v = cur(), e = part(), group = v.groupOf.get(e);
  $.askTitle.textContent = t(askKind === 'wordScope' ? 'askWords' : group.likely ? 'likely' : 'askTitle', { name: settings.names[group.name] || group.name });
  $.allName.textContent = t('all', { n: group.keys.length });
  for (const b of [$.one, $.some, $.allOf]) b.checked = b.value === scope.mode;
  $.whichRow.hidden = scope.mode !== 'some';
  fill($.which, scope.which.join(', '));
  fill($.sayIt, scope.say);
}

function addBlock(box) {
  setBefore(false); commit();
  const c = { id: 1 + Math.max(0, ...state.comments.map(x => x.id)), view, shape: drawShape, ...box, text: '' };
  state.comments.push(c);
  nameAround(c);
  block = c.id; sel = null; many = []; drawing = false;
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
function snapLines(v, moving) {
  // Each line with the part it belongs to; the middle of the page belongs to none
  const xs = [[v.picture ? origin(v).left + v.width / 2 : v.width / 2, null]], ys = [];
  for (const x of candidates(v)) {
    if (moving.some(e => x === e || e.contains(x) || x.contains(e)) || v.win.getComputedStyle(x).visibility === 'hidden') continue;
    const r = x.getBoundingClientRect();
    for (const at of [r.left, r.left + r.width / 2, r.right]) xs.push([at, x]);
    for (const at of [r.top, r.top + r.height / 2, r.bottom]) ys.push([at, x]);
  }
  return { x: xs, y: ys };
}
function snap(lines, start, size, delta) {
  let best = null;
  for (const [line, of] of lines) for (const mine of [start, start + size / 2, start + size]) {
    const off = line - mine - delta;
    if (Math.abs(off) <= 4 / z && (!best || Math.abs(off) < Math.abs(best.off))) best = { off, line, of };
  }
  return best;
}

function down(event) {
  if (event.button || gesture || event.target === $.edit) return;
  event.preventDefault();
  if (before) return setBefore(false);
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
    const c = commentAt(p), e = c ? null : partAt(p), key = e && v.key.get(e);
    // While "these" are being picked, a click on one of the repeats takes it or leaves it
    const scope = askedScope();
    if (e && scope?.mode === 'some') {
      const group = v.groupOf.get(part()), hit = group.keys.findIndex(k => v.el.get(k)?.contains(e));
      if (hit >= 0 && group.keys[hit] !== sel) {
        setScope({ which: scope.which.includes(hit + 1) ? scope.which.filter(n => n !== hit + 1) : [...scope.which, hit + 1].sort((a, b) => a - b) });
        return done();
      }
    }
    if (c) { chooseBlock(c.id); const now = comment(); Object.assign(g, { type: 'blockMove', from: { ...now }, was: JSON.stringify(state) }); }
    else if (e) {
      // Shift on a part: a click adds or takes it, a drag moves along one axis
      if (event.shiftKey) Object.assign(g, { type: 'shift', key }); else startMove(g, key);
    } else {
      // Empty ground: a frame that chooses what it touches; a plain click there chooses nothing
      commit();
      Object.assign(g, { type: 'frame', add: event.shiftKey ? chosen() : [] });
    }
  }
  g.o = { left: o.left, top: o.top };
  const se = v.doc.scrollingElement;
  Object.assign(g, { scroll: { x: se.scrollLeft, y: se.scrollTop }, pane: { x: $.stage.scrollLeft, y: $.stage.scrollTop },
    end: { x: se.scrollWidth - se.clientWidth, y: se.scrollHeight - se.clientHeight } });
  gesture = g;
  $.over.setPointerCapture(event.pointerId);
  g.timer = setInterval(edgeScroll, 30);
}

// Lines and the dragged box are kept as they stood when the drag began
function startMove(g, key) {
  const v = cur(), together = many.includes(key);
  if (!together) choose(key); else commit();
  const list = offsets(chosen()), rects = list.map(x => v.el.get(x.key).getBoundingClientRect());
  const left = Math.min(...rects.map(r => r.left)), top = Math.min(...rects.map(r => r.top));
  const rect = { left, top, width: Math.max(...rects.map(r => r.right)) - left, height: Math.max(...rects.map(r => r.bottom)) - top };
  Object.assign(g, { type: 'move', key, together, list, rect, lines: snapLines(v, list.map(x => v.el.get(x.key))), was: JSON.stringify(state) });
}

// How far the page has scrolled under the pointer since the drag began, in page pixels
const scrolled = g => {
  const se = cur().doc.scrollingElement;
  return { x: se.scrollLeft - g.scroll.x + ($.stage.scrollLeft - g.pane.x) / z, y: se.scrollTop - g.scroll.y + ($.stage.scrollTop - g.pane.y) / z };
};

// Near an edge of what is visible, a drag scrolls by itself: first the canvas, then the page
function edgeScroll() {
  const g = gesture;
  if (!g?.moved || !g.last) return;
  const v = cur(), se = v.doc.scrollingElement, a = $.over.getBoundingClientRect(), b = $.stage.getBoundingClientRect();
  const speed = (at, low, high) => at < low + 32 ? -Math.ceil(Math.min(32, low + 32 - at) / 3) : at > high - 32 ? Math.ceil(Math.min(32, at - high + 32) / 3) : 0;
  let moved = false;
  for (const [axis, client, from, to, side] of [['x', g.last.clientX, 'left', 'right', 'scrollLeft'], ['y', g.last.clientY, 'top', 'bottom', 'scrollTop']]) {
    // Only towards where the person is dragging
    const d = speed(client, Math.max(a[from], b[from]), Math.min(a[to], b[to]));
    if (!d || Math.sign(client - g[axis]) !== Math.sign(d)) { delete g['near' + axis]; continue; }
    // Only after resting there a moment, so letting go close to an edge scrolls nothing
    if (Date.now() - (g['near' + axis] ||= Date.now()) < 300) continue;
    const before = $.stage[side];
    $.stage[side] += d;
    if ($.stage[side] !== before) { moved = true; continue; }
    const was = se[side];
    // Never past where the page ended when the drag began, so a part cannot push the end away for ever
    se[side] = d > 0 ? Math.max(was, Math.min(g.end[axis], was + d / z)) : was + d / z;
    if (se[side] !== was) moved = true;
  }
  if (moved) move(g.last);
}

function move(event) {
  const g = gesture, v = cur();
  if (!g) {
    const e = event.pointerType === 'mouse' && !drawing && event.target !== $.grip ? partAt(inFrame(event)) : null;
    $.hov.hidden = !e || before;
    $.over.style.cursor = !e ? '' : v.key.get(e) === sel && writable(v, e) && textual(e) ? 'text' : 'grab';
    if (e) { const r = e.getBoundingClientRect(); place($.hov, r.left * z, r.top * z, r.width * z, r.height * z); }
    return;
  }
  if (event.pointerId !== g.pointer) return;
  const dx = event.clientX - g.x, dy = event.clientY - g.y;
  if (!g.moved && Math.hypot(dx, dy) < g.slack) return;
  g.moved = true;
  if (g.type === 'move' || g.type === 'shift' || g.type === 'blockMove') $.over.style.cursor = 'grabbing';
  g.last = { pointerId: event.pointerId, clientX: event.clientX, clientY: event.clientY, shiftKey: event.shiftKey, altKey: event.altKey };
  $.hov.hidden = true;
  pointerAt = inFrame(event);
  // Choosing ends whatever gesture is under way, so this one steps aside for it
  if (g.type === 'shift') { gesture = null; startMove(g, g.key); gesture = g; }
  const by = scrolled(g);
  let mx = dx / z + by.x, my = dy / z + by.y;
  if (g.type === 'move') {
    // Shift locks the axis; Alt: no snapping
    const lockX = event.shiftKey && Math.abs(mx) < Math.abs(my), lockY = event.shiftKey && !lockX;
    if (lockX) mx = 0;
    if (lockY) my = 0;
    // Snapping touches an axis only once the pointer has clearly gone that way
    g.farX ||= Math.abs(mx * z) > 8;
    g.farY ||= Math.abs(my * z) > 8;
    guides = [];
    g.held = [];
    if (snapping && !event.altKey) {
      const a = !lockX && g.farX && snap(g.lines.x, g.rect.left, g.rect.width, mx), b = !lockY && g.farY && snap(g.lines.y, g.rect.top, g.rect.height, my);
      if (a) { mx += a.off; guides.push(['x', a.line]); g.held.push(['dx', a.of]); }
      if (b) { my += b.off; guides.push(['y', b.line]); g.held.push(['dy', b.of]); }
    }
    for (const o of g.list) setEdit(o.key, { dx: r1(o.dx + mx), dy: r1(o.dy + my) });
    apply(v);
  } else if (g.type === 'frame') {
    const x = g.start.x - by.x, y = g.start.y - by.y;
    g.box = { x: Math.min(x, pointerAt.x), y: Math.min(y, pointerAt.y), w: Math.abs(mx), h: Math.abs(my) };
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
  clearInterval(g.timer);
  $.over.style.cursor = '';
  if (g.type === 'shift') return toggle(g.key);
  if (g.type === 'draw') {
    let c = g.moved ? state.comments.at(-1) : null;
    state = JSON.parse(g.was);
    const x = r1(g.start.x - g.o.left), y = r1(g.start.y - g.o.top);
    const tiny = !c || Math.hypot(c.w, c.h) < 8;
    addBlock(tiny ? { x, y, w: 160, h: thin(drawShape) ? 0 : 100 } : { x: c.x, y: c.y, w: c.w, h: c.h });
  } else if (g.type === 'frame') {
    const v = cur(), b = g.box;
    if (!g.moved) { if (!g.add.length) { sel = block = null; many = []; asking = null; } render(); return; }
    // What the frame touches; a box that holds the whole frame is the ground, not a part
    const hit = candidates(v).filter(e => {
      const r = e.getBoundingClientRect();
      return v.win.getComputedStyle(e).visibility !== 'hidden' && r.left < b.x + b.w && r.right > b.x && r.top < b.y + b.h && r.bottom > b.y
        && !(r.left <= b.x && r.top <= b.y && r.right >= b.x + b.w && r.bottom >= b.y + b.h);
    }).map(e => v.key.get(e));
    chooseMany([...new Set([...g.add, ...hit])]);
  } else {
    if (g.moved && g.type === 'move' && sel) tidy();
    if (g.moved && g.was) askAfter(g.was);
    if (g.moved && (g.type === 'blockMove' || g.type === 'blockSize')) nameAround(comment());
    if (g.moved) done();
    else if (g.type === 'move' && g.together) choose(g.key);
    else draw();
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
  // The hint is measured first: the editor leaves room for it below itself
  $.editHint.hidden = false;
  $.editHint.style.maxWidth = `${v.width * z - 4}px`;
  const room = $.editHint.offsetHeight + 4;
  const w = Math.min(Math.max(160, r.width * z), v.width * z - 4), ht = Math.min(Math.max(44, r.height * z), v.height * z - room - 4);
  place($.edit, 0, 0, w, ht);
  Object.assign($.edit.style, inside(r.left * z, r.top * z, w, ht + room));
  $.edit.dataset.key = key;
  keepIn($.editHint, parseFloat($.edit.style.left), parseFloat($.edit.style.top) + ht + 2);
  $.edit.focus(); $.edit.select();
}
function setText(key, value) {
  const v = cur(), e = v.el.get(key);
  // The words it had at first are no change, also for a copy, which had those of its original
  setShared(key, 'text', value === v.originalText(e.originalPart || e) ? undefined : value.slice(0, 5000));
  applyAll(); changed(); draw(); askBox();
}

/* ---------- keys ---------- */

function keys(event) {
  const a = root.activeElement, typing = a && a.matches('textarea,input:not([type=checkbox]):not([type=range]),select');
  const key = event.key.toLowerCase();
  // The same key can reach both listeners; take it once
  if (event.defaultPrevented) return;
  if (event.key === '\\' && !(a && a.matches('textarea,input[type=text],input:not([type])'))) {
    event.preventDefault();
    if (!event.repeat) setBefore(true);
    return;
  }
  if (before) { if (event.key === 'Escape') setBefore(false); return; }
  if ((event.ctrlKey || event.metaKey) && !event.altKey && (key === 'z' || key === 'y') && !(a && a.matches('textarea,input[type=number]'))) {
    event.preventDefault();
    if (key === 'y' || event.shiftKey) travel(future, past, t('redone')); else travel(past, future, t('undone'));
    return;
  }
  if (event.key === 'Escape') {
    if (a === $.edit) { $.edit.dataset.cancel = '1'; $.edit.blur(); return; }
    if (gesture) { stopGesture(); guides = []; } else if (drawing) drawing = false; else if (askedScope()) asking = null; else if (!typing) { sel = block = null; many = []; }
    render(); return;
  }
  // Also from the list of parts, where a part was just chosen
  if (a && a !== $.over && a !== document.body && !$.partList.contains(a)) return;
  if (event.ctrlKey || event.metaKey) return;
  if ((event.key === 'Delete' || event.key === 'Backspace') && comment()) { event.preventDefault(); return removeBlock(); }
  if ((event.key === 'Delete' || event.key === 'Backspace') && part()?.originalPart) { event.preventDefault(); return dropCopy(sel); }
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
  if (!d) return;
  event.preventDefault();
  const n = event.shiftKey ? 16 : 1;
  if (many.length) { commit(); moveEach(offsets(chosen()), () => [d[0] * n, d[1] * n]); done(); }
  else if (sel || block) nudge(event.altKey ? 'size' : 'move', d[0] * n, d[1] * n);
  else scrollPage({ x: cur().width / 2, y: cur().height / 2 }, d[0] * 40, d[1] * 40);
}

/* ---------- before and after, snapping, the tablet ---------- */

let snapping = true;

// Shows the page as it was, and comes back; nothing is changed by it
function setBefore(on) {
  if (on === before) return;
  if (commit()) changed();
  if (on && !$.edit.hidden) $.edit.blur();
  before = on;
  $.hov.hidden = true;
  apply(cur()); render();
  if (!on) applyAll();
}

async function openView(v) {
  await openFrame(v, $.view);
  v.texts = new Map([...v.key.keys()].filter(textual).map(e => [e, textOf(e)]));
  v.originalText = e => v.texts.get(e) ?? textOf(e);
  $.view.append($.over);
}

function viewButtons() {
  const rank = n => ({ desktop: 0, tablet: 1, phone: 2 })[n] ?? 3;
  $.views.replaceChildren(...Object.keys(views).sort((a, b) => rank(a) - rank(b)).map(name => {
    const w = views[name].width;
    const b = h('button', { type: 'button' }, icon(name === 'picture' ? 'image' : w < 700 ? 'phone' : w < 1000 ? 'tablet' : 'desktop'), h('span', { textContent: viewName(name) }));
    b.dataset.view = name;
    return b;
  }));
}

let tabletComing = null;
function addTablet() {
  if (views.tablet) return tabletComing;
  const idle = JSON.stringify(state) === last;
  views.tablet = { name: 'tablet', width: 768, height: 1024 };
  state.edits.tablet = {};
  if (idle) last = JSON.stringify(state);
  remember('tablet', '1');
  return tabletComing = openView(views.tablet).then(() => { apply(views.tablet); viewButtons(); changed(); render(); });
}

function show(name) {
  if (commit()) changed();
  before = false; view = name; block = null; many = []; asking = null; guides = [];
  if (sel && !cur().el.has(sel)) sel = null;
  remember('view', view); applyAll(); render();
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
  const px = input => h('span', { className: 'unit' }, input);
  const number = (name, key) => h('label', {}, t(key), px(make(name, 'input', { type: 'number', step: 'any' })));
  const area = (name, key) => h('label', {}, t(key), make(name, 'textarea', { maxLength: 5000 }));
  // A distance: name and number, under them the slider. Where the track is long its pointer steps pass
  // over 0, so the mark under the original place can be pressed
  const slide = (name, key) => h('div', { className: 'line3 far' }, h('span', { textContent: t(key) }), px(make(name, 'input', { type: 'number', step: 'any', ariaLabel: t(key) })),
    h('span', { className: 'rail' }, make(`${name}Slider`, 'input', { type: 'range', step: 1, ariaLabel: t(key) }),
      make(`${name}Mark`, 'button', { type: 'button', className: 'zero', tabIndex: -1, title: `${t(key)}: 0`, ariaLabel: `${t(key)}: 0`, onclick: () => { commit(); setNumber(name, 0); tidy(); done(); } })));
  const group = (title, ...kids) => h('section', {}, h('h2', { textContent: t(title) }), ...kids);
  const list = (name, key) => make(`${name}Box`, 'section', { hidden: true }, h('h2', { textContent: t(key) }), make(name, 'ul'));

  const bar = make('header', 'header', { role: 'toolbar', ariaLabel: t('toolbar') },
    h('h1', { textContent: settings.title || settings.id, title: settings.title || settings.id }),
    h('div', { className: 'bar' }, make('views', 'div', { className: 'bar seg', role: 'group', ariaLabel: t('screen') }),
      ...(picture || views.tablet ? [] : [button('tabletButton', 'tablet', () => addTablet().then(() => show('tablet')), { glyph: 'add', title: t('addTablet'), ariaLabel: t('addTablet') })])),
    h('div', { className: 'bar' },
      make('zoom', 'select', { ariaLabel: t('zoom'), title: t('zoom') }, ...[['fit', t('fit')], ['0.5', '50 %'], ['1', '100 %'], ['2', '200 %']].map(([v, text]) => new Option(text, v))),
      button('snapButton', 'snap', () => { snapping = !snapping; remember('snap', snapping ? '1' : '0'); render(); }, { glyph: 'snap' }),
      button('beforeButton', 'before', () => setBefore(!before), { glyph: 'before', title: t('beforeKey') })),
    h('div', { className: 'bar' },
      button('undo', 'undo', () => travel(past, future, t('undone')), { glyph: 'undo', bare: true }),
      button('redo', 'redo', () => travel(future, past, t('redone')), { glyph: 'redo', bare: true }),
      button('reset', 'reset', () => { commit(); state = empty(); sel = block = asking = orderNote = null; many = []; applyAll(); done(); report(t('wasReset')); }, { glyph: 'reset' })),
    h('div', { className: 'bar', role: 'group', ariaLabel: t('draw') },
      h('span', { className: 'small', textContent: t('draw') }),
      make('shapeTools', 'div', { className: 'bar seg' }, ...SHAPES.map(shape => {
        const b = h('button', { type: 'button', title: `${t('draw')}: ${t(shape)}`, ariaLabel: t(shape), onclick: () => { drawing = !(drawing && drawShape === shape); drawShape = shape; render(); } }, icon(shape));
        b.dataset.shape = shape;
        return b;
      })),
      button('addButton', 'addShort', addInMiddle, { glyph: 'add', className: 'line', title: t('add'), ariaLabel: t('add') })),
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
  over.append(shapes, make('tags', 'div'), make('others', 'div'), make('hov', 'div', { className: 'hov', hidden: true }), make('sel', 'div', { className: 'sel', hidden: true }), make('guides', 'div'),
    make('marks', 'div'), make('grip', 'div', { className: 'grip', hidden: true }), make('chip', 'div', { className: 'chip', hidden: true }),
    make('edit', 'textarea', { className: 'edit', hidden: true, maxLength: 5000, ariaLabel: t('text') }),
    make('editHint', 'div', { className: 'chip editHint', textContent: t('editHint'), hidden: true }), make('more', 'div', { className: 'more', hidden: true }));

  const left = h('aside', { className: 'left', ariaLabel: t('parts') },
    group('parts', make('partList', 'ul')), list('notes', 'notes'), list('comments', 'comments'), list('hidden', 'hiddenParts'),
    h('details', {}, h('summary', { textContent: t('loadTitle') }),
      h('label', {}, t('pasteLabel'), make('paste', 'textarea')),
      button('load', 'load', () => load($.paste.value), { className: 'line' }),
      h('label', {}, t('fileLabel'), make('file', 'input', { type: 'file', accept: '.json,application/json' }))),
    );

  const partFields = make('partFields', 'div', { hidden: true },
    h('section', {}, make('name', 'h2'),
      h('div', { className: 'bar' },
        button('parent', 'parent', () => { const v = cur(), e = part(); if (e) choose(v.key.get((e.originalPart || e).parentElement), true); }, { glyph: 'parent', className: 'line' }),
        button('duplicate', 'duplicate', duplicate, { glyph: 'duplicate', className: 'line' })),
      ...['scope', 'wordScope'].map(kind => make(`${kind}Row`, 'div', { className: 'bar', hidden: true }, make(`${kind}Text`, 'span', { className: 'small' }),
        button(`${kind}Again`, 'change', () => { asking = sel; askKind = kind; askBase = alone(kind); render(); }, { className: 'line' }))),
      make('stayed', 'p', { className: 'bad', hidden: true })),
    group('move', make('cant', 'p', { className: 'small', hidden: true }), h('div', { className: 'grid' }, number('x', 'x'), number('y', 'y'), number('w', 'width'), number('h', 'height')),
      h('p', { className: 'small', textContent: t('moved') }), slide('dx', 'dx'), slide('dy', 'dy'),
      button('home', 'home', () => { commit(); setEdit(sel, { dx: 0, dy: 0 }); apply(cur()); tidy(); done(); }, { glyph: 'home', className: 'line' })),
    group('looks', make('textLabel', 'div', {}, area('text', 'text')),
      make('sizeLabel', 'div', { className: 'line3' }, h('span', { textContent: t('size') }), px(make('size', 'input', { type: 'number', min: 1, max: 1000, step: 'any', ariaLabel: t('size') })),
        make('sizeSlider', 'input', { type: 'range', min: 6, max: 160, step: 1, ariaLabel: t('size') })),
      make('colorLabel', 'label', { className: 'row' }, make('color', 'input', { type: 'color' }), make('colorName', 'span')),
      make('backgroundLabel', 'label', { className: 'row' }, make('background', 'input', { type: 'color' }), make('backgroundName', 'span')),
      h('div', { className: 'bar' },
        button('front', 'front', () => order(1), { glyph: 'front', className: 'line' }), button('behind', 'behind', () => order(-1), { glyph: 'behind', className: 'line' }),
        button('hide', 'hide', () => { commit(); setEdit(sel, { hidden: true }); apply(cur()); done(); $.over.focus(); }, { glyph: 'hide', className: 'line' }),
        button('drop', 'drop', () => dropCopy(sel), { glyph: 'trash', className: 'line' })),
      make('held', 'div', { hidden: true }, make('heldText', 'p', { className: 'small' }),
        make('pickHolder', 'button', { type: 'button', className: 'line', onclick: () => { const holder = orderNote?.holder; if (holder) choose(cur().key.get(holder), true); } }))),
    group('about', area('note', 'note'), h('label', { className: 'row' }, make('keep', 'input', { type: 'checkbox' }), t('keep')),
      button('gone', 'gone', () => {
        commit();
        const v = cur(), had = editOf(state, view, sel) || {}, words = sharedOf(state, sel)?.text;
        // Those that follow this part are reset with it, in this view; words and notes hold for every view
        for (const other of reached(v, sel, 'scope')) {
          const own = { ...editOf(state, view, other) };
          for (const k in had) if (own[k] === had[k]) delete own[k];
          put(state.edits[view], other, own);
        }
        for (const other of reached(v, sel, 'wordScope')) if (words !== undefined && state.shared[other]?.text === words) delete state.shared[other].text;
        delete state.edits[view][sel];
        const reach = Object.values(state.edits).some(x => Object.hasOwn(x, sel)) && sharedOf(state, sel)?.scope;
        put(state.shared, sel, reach ? { scope: reach } : {});
        asking = null; applyAll(); done();
      }, { glyph: 'reset', className: 'line' })));

  const tool = (how, key, act) => button(how, key, act, { glyph: how, bare: true, className: 'line' });
  const manyFields = make('manyFields', 'div', { hidden: true },
    h('section', {}, make('manyName', 'h2')),
    group('align', h('div', { className: 'six' }, ...['left', 'centre', 'right', 'top', 'middle', 'bottom'].map(how => tool(how, how, () => align(how)))),
      h('div', { className: 'bar' }, tool('gapx', 'gapx', () => spread('x')), tool('gapy', 'gapy', () => spread('y')))),
    group('moved', h('div', { className: 'grid' }, number('mdx', 'dx'), number('mdy', 'dy'))));

  const commentFields = make('commentFields', 'section', { hidden: true },
    h('h2', { textContent: t('comments') }),
    h('label', {}, t('shape'), make('shape', 'select', {}, ...SHAPES.map(x => new Option(t(x), x)))),
    h('div', { className: 'grid' }, number('cx', 'x'), number('cy', 'y'), number('cw', 'width'), number('ch', 'height')),
    area('commentText', 'comment'), button('remove', 'remove', removeBlock, { glyph: 'trash', className: 'line' }));

  const hand = make('hand', 'section', { className: 'hand' }, h('h2', { textContent: t('hand') }),
    make('storage', 'p', { className: 'bad', textContent: t('noStorage'), hidden: true }),
    make('where', 'p', { className: 'small', hidden: true }),
    button('save', 'save', pickFile, { glyph: 'save', className: 'solid' }),
    make('status', 'p', { role: 'status' }),
    h('div', { className: 'bar' }, button('copy', 'copy', copy, { glyph: 'copy', className: 'line' }), button('download', 'download', download, { glyph: 'download', className: 'line' })),
    make('outwrap', 'label', { hidden: true }, t('outLabel'), make('out', 'textarea', { readOnly: true })),
    make('message', 'p'), make('lost', 'ul', { className: 'small' }),
    make('blank', 'button', { type: 'button', className: 'line', hidden: true, onclick: pickWordless }),
    button('setAside', 'setAside', downloadSetAside, { glyph: 'download', className: 'line', hidden: true }));

  const beforeNote = make('beforeNote', 'section', { hidden: true }, h('h2', { textContent: t('before') }), h('p', { textContent: t('untouched') }));

  const radio = (name, value, label) => h('label', { className: 'row' }, make(name, 'input', { type: 'radio', name: 'scope', value }), label);
  const ask = make('ask', 'div', { className: 'ask', role: 'dialog', ariaLabel: t('change'), hidden: true },
    make('askTitle', 'strong'),
    radio('one', 'one', t('one')), radio('some', 'some', t('some')),
    make('whichRow', 'label', {}, t('which'), make('which', 'input', { type: 'text', maxLength: 500 })),
    radio('allOf', 'all', make('allName', 'span')),
    h('label', {}, t('say'), make('sayIt', 'input', { type: 'text', maxLength: 5000 })),
    button('askOk', 'ok', () => { asking = null; done(); $.over.focus(); }, { className: 'solid' }));

  // The question stands in the panel, so it covers nothing of the page
  const right = make('values', 'aside', { className: 'right', ariaLabel: t('values') }, ask,
    h('div', { className: 'scroll' }, beforeNote, make('empty', 'section', {}, h('p', { className: 'small', textContent: t('none') })), partFields, commentFields, manyFields), hand);

  const differsBox = make('differs', 'div', { className: 'alert', role: 'alert', hidden: true }, h('p', { textContent: t('differs') }), make('differsList', 'ul'),
    h('div', { className: 'bar' }, button('loadAnyway', 'loadAnyway', null, { className: 'line' }), button('dontLoad', 'dontLoad', null, { className: 'line' })));
  app.replaceChildren(bar, h('p', { className: 'guideline', textContent: t('hint'), title: t('hint') }), clashBox, differsBox, callBox, h('main', {}, left, make('stage', 'div', { className: 'stage' }, make('sheet', 'div', { className: 'sheet' }, make('view', 'div', { className: 'view' }),
    make('track', 'div', { className: 'track', ariaHidden: 'true' }, make('thumb', 'div', { className: 'thumb' })), make('below', 'div', { className: 'below', textContent: t('moreBelow') }))), right),
    make('live', 'div', { className: 'live', ariaLive: 'polite' }));
}

function wire() {
  const over = $.over;
  $.track.addEventListener('pointerdown', barDown);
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
    // Inside a copy only a copy that is itself plain text takes new words; else the note is the place
    const copy = cur().doc.elementFromPoint(p.x, p.y)?.closest('[data-edit-copy]');
    if (copy) {
      if (writable(cur(), copy)) return writeInPlace(copy);
      choose(cur().key.get(copy)); report(t('copyWords'));
      return $.note.focus();
    }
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
  // Enter finishes and Shift+Enter makes a line; while an input method is composing, Enter is its own
  $.edit.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $.edit.blur(); } });
  $.edit.addEventListener('blur', () => {
    if ($.edit.hidden) return;
    $.edit.hidden = $.editHint.hidden = true;
    // Also where nothing is left to commit: what was typed is already kept and may be on its way to the file
    if ($.edit.dataset.cancel) { delete $.edit.dataset.cancel; state = parseState(last); applyAll(); changed(); }
    done();
  });
  app.addEventListener('keydown', keys);
  root.addEventListener('keydown', e => e.stopPropagation());
  addEventListener('keydown', keys);
  // Letting go of \, or of the window, shows the work again
  const comeBack = e => { if (before && (e.type === 'blur' || e.key === '\\')) setBefore(false); };
  app.addEventListener('keyup', comeBack);
  for (const type of ['keyup', 'blur']) addEventListener(type, comeBack);
  for (const axis of ['x', 'y']) $[`md${axis}`].addEventListener('change', () => { const f = $[`md${axis}`]; if (f.value !== '') { const value = Number(f.value); f.blur(); setDistance(axis, value); f.focus(); } });
  for (const radio of [$.one, $.some, $.allOf]) radio.onchange = () => { commit(); setScope({ mode: radio.value }); done(); };
  $.which.addEventListener('change', () => { if (!askedScope()) return; commit(); const n = cur().groupOf.get(part()).keys.length; const which = parseNumbers($.which.value, n); $.which.blur(); setScope({ which }); done(); });
  $.sayIt.addEventListener('input', () => { setScope({ say: $.sayIt.value }); changed(); });
  $.sayIt.addEventListener('change', () => done());
  $.views.onclick = e => { const b = e.target.closest('[data-view]'); if (b) show(b.dataset.view); };
  for (const slider of [$.dxSlider, $.dySlider, $.sizeSlider]) {
    slider.addEventListener('pointerdown', () => sliding = true);
    for (const type of ['pointerup', 'pointercancel']) slider.addEventListener(type, endSlide);
  }
  // Enter takes what was typed and closes the question
  for (const field of [$.which, $.sayIt]) field.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault();
    if (field === $.which) { commit(); setScope({ which: parseNumbers(field.value, cur().groupOf.get(part()).keys.length) }); }
    asking = null; done(); $.over.focus();
  });
  $.zoom.onchange = () => { zoomChoice = $.zoom.value; render(); };
  for (const key of ['x', 'y', 'w', 'h', 'dx', 'dy']) $[key].addEventListener('change', () => {
    if ($[key].value === '') return render();
    commit(); setNumber(key, Number($[key].value)); tidy(); $[key].blur(); done(); $[key].focus();
  });
  for (const [slider, key] of [['dxSlider', 'dx'], ['dySlider', 'dy']]) {
    $[slider].addEventListener('input', () => {
      // By pointer 0 is easy to miss: next to the mark it takes hold
      if (sliding && Math.abs($[slider].value) <= 3) $[slider].value = 0;
      setNumber(key, Number($[slider].value)); draw(); panel(); changed();
    });
    $[slider].addEventListener('change', () => { tidy(); endSlide(); done(); });
    // The arrow keys step by 1 by themselves; with Shift by 16
    $[slider].addEventListener('keydown', e => {
      const d = { ArrowLeft: -16, ArrowDown: -16, ArrowRight: 16, ArrowUp: 16 }[e.key], was = $[slider].value;
      if (!d || !e.shiftKey) return;
      e.preventDefault();
      $[slider].value = Number(was) + d;
      if ($[slider].value !== was) for (const type of ['input', 'change']) $[slider].dispatchEvent(new Event(type));
    });
  }
  const style = (input, key, read) => {
    input.addEventListener('input', () => { const value = read(input.value); if (value === null || !part()) return; setEdit(sel, { [key]: value }); apply(cur()); draw(); panel(); changed(); });
    input.addEventListener('change', () => { endSlide(); done(); });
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
    commit(); c[key] = value; nameAround(c); done();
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
  // Set it aside before anything can replace it; if that fails, never write over it
  // The file may hold what this page does not show now: it then counts as other work
  const aside = lost => {
    written = null;
    let kept_ = true;
    try { putAside(raw); } catch (e) { kept_ = false; locked = true; storageFailed(); }
    report(t(kept_ ? 'unread' : 'unreadStays'), lost, true);
  };
  try {
    const stored = JSON.parse(raw), out = fromResult(stored.result);
    seen = stored.rev;
    if (out.differs.length) {
      // Nothing is written over it until the person has chosen
      locked = true; written = null;
      return ask(out.differs, () => {
        locked = false; use(out); done(); latest = ''; changed(); render();
        if (out.lost.length) aside(out.lost); else if (out.older) report(t('olderPage'), [], true);
      }, () => {
        locked = false;
        try { putAside(raw); } catch (e) { locked = true; return storageFailed(); }
        latest = ''; changed();
      });
    }
    state = out.state; kept = !out.lost.length;
    applyAll();
    if (out.lost.length) aside(out.lost); else if (out.older) report(t('olderPage'), [], true);
  } catch (e) { seen = revisionOf(raw); aside([]); }
}

async function start() {
  try {
    readSettings();
    source = snapshot();
    pageId = identify();
    // A third width that the person switched on before, or that kept work has
    try {
      const flag = localStorage.getItem(`${KEY()}:tablet`) === '1' || !!JSON.parse(localStorage.getItem(KEY()) || 'null')?.result?.views?.tablet;
      if (flag && !picture && !views.tablet) views.tablet = { name: 'tablet', width: 768, height: 1024 };
      snapping = localStorage.getItem(`${KEY()}:snap`) !== '0';
    } catch (e) { /* storage is reported by restore() */ }
    mount();
    build();
    const wait = h('p', { className: 'wait', textContent: t('loading') });
    $.view.append(wait);
    if (lang) app.lang = lang;
    for (const v of Object.values(views)) await openView(v);
    wait.remove();
    viewButtons();
    view = Object.keys(views)[0];
    state = empty();
    restore();
    $.setAside.hidden = !setAside().length;
    last = JSON.stringify(state);
    latest = JSON.stringify(result());
    const canSave = typeof window.showSaveFilePicker === 'function' && !!navigator.locks;
    $.save.hidden = !canSave;
    // A page cannot choose the folder of its save dialog, so it says which one to choose
    const folder = location.protocol === 'file:' ? folderName() : '';
    $.where.textContent = folder ? t('where', { folder }) : t('whereAny');
    $.where.hidden = !canSave;
    if (canSave && hadFile) status(t('afterReload'), true); else { hadFile = false; unsaved(); }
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
