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
  noStyles: 'The editing layer cannot start: this page’s security policy refuses its styles. Ask the agent to take that policy out of this copy, never out of the source.',
  shadow: 'Not all of this page is shown here: some of it lies in a shadow root. Ask the agent to put that into the copy as ordinary elements.',
  parts: 'Parts', values: 'Values', calls: 'The page tried to reach the network. It was blocked, but check that this copy has its calls cut out:',
  original: 'Original', strength: 'Strength of the original', gone: 'Reset this part', looks: 'Looks', move: 'Position', about: 'Note',
  toolbar: 'Editing tools', screen: 'Screen', desktop: 'Desktop', phone: 'Phone', picture: 'Picture', zoom: 'Zoom', fit: 'Fit',
  undo: 'Undo', redo: 'Redo', reset: 'Reset all', draw: 'Comment block',
  rect: 'Rectangle', round: 'Rounded', circle: 'Circle', arrow: 'Arrow', line: 'Line', add: 'Add in the middle',
  canvas: 'The page. Choose a part, then move it with the arrow keys; Shift moves 16 pixels, Alt changes the size.',
  hint: 'Drag to move, drag the corner to resize, double-click to change words. Drag on the page or on a box’s own ground: choose several; to move a box, click it first. Shift-click: add one. Hold \\ to see it as before. Alt: no snapping.',
  none: 'Nothing chosen. Click a part of the page, or one in the list.', parent: 'Select parent', chosen: '{name} chosen',
  x: 'From the left', y: 'From the top', width: 'Width', height: 'Height',
  dx: 'Sideways', dy: 'Up/down',
  home: 'Reset position',
  text: 'Words', size: 'Letter size', color: 'Text colour', background: 'Background colour',
  front: 'In front', behind: 'Behind', copyAbove: 'A duplicate lies above the page. To put it under that part, choose the part and press "In front".', copyStays: 'A duplicate lies above the page, and this part cannot be brought in front of it.', staysPut: 'The duplicate lies on the page by itself: it does not stay or scroll with the bar or box of its source, and is not cut off as that is.', hide: 'Hide', show: 'Show again: {name}', note: 'Note: what should change here',
  keep: 'Keep exactly like this', notes: 'Notes', hiddenParts: 'Hidden parts', comments: 'Comment blocks',
  comment: 'What should come here', shape: 'Shape', remove: 'Remove this block', block: 'Block {n}',
  chip: 'x {x}, y {y} ({dx}, {dy})',
  hand: 'Send and save', save: 'Save as a file … (beta)', where: 'In the dialog, choose the folder "{folder}", where this page lies.', whereAny: 'In the dialog, choose the folder that this page lies in.', noWords: 'Comment blocks without words: {n}. Show the first.', copy: 'Copy for the agent', download: 'Download',
  outLabel: 'Select all of this text, copy it, and paste it in the chat', loadTitle: 'Load a saved result',
  pasteLabel: 'Paste a saved or copied result', load: 'Load', fileLabel: 'Or choose a file',
  notYet: 'Not copied yet.', afterReload: 'After the reload nothing is saved to the file by itself. Press "{save}" again.',
  pending: 'Changes not saved yet…', saved: 'Saved as {name}, {time}. Only the browser knows in which folder. Not sure? Use "{copy}" instead.', notSaved: 'NOT saved: {reason}',
  noStorage: 'This browser keeps nothing for this page: copy or save your work before you close it.',
  copied: 'Copied. Paste it in the chat.', copyFail: 'Copying was refused. Select the text below yourself.',
  downloaded: 'Downloaded {name}.', loaded: 'Loaded. Undo takes it back.', loadedPart: 'Loaded what still fits. Not loaded:',
  refused: 'Not loaded, nothing changed: {reason}', badJson: 'this is not a result of this tool', otherPage: 'it belongs to another page',
  missing: '{name}: the part is no longer there', inexact: '{name}: its place or size cannot be set exactly here', wordsHere: '{name}: its words cannot be changed here', copyHere: '{name}: no duplicate of it can be made here', notHere: '{name}: it is not shown here, so nothing of it can be changed', orderHere: '{name}: the order inside cannot be changed here', notFor: '{name}: a change that does not apply to it was left out',
  looksOther: '{view}, {name}: the result has {theirs}, this page shows {mine}', more: '… and {n} more differences',
  seenOther: '{view}, {name}: not as it was when this was saved ({what})', seenPlace: 'place', seenSize: 'size', seenLooks: 'looks', seenCount: '{view}: the work was saved with {theirs} marked parts, this page has {mine}',
  sizeHeld: 'The page does not let this part be {asked}; it is {real}.', tooMany: 'There is no room for more here: a result holds no more than 200 comment blocks, 500 copies, and copies 6 deep inside one another.',
  oldVersion: 'it was made by an older version of this tool and cannot be loaded', byHand: 'The file was changed by hand: only its "work" is read, not the rest',
  differs: 'This work does not match this page. Nothing has been changed.', differsKept: 'Work kept in this browser does not match this page. Nothing has been loaded or written over.', diffRev: 'Version of the page (rev): {theirs} in the work, {mine} here',
  notLanded: 'Not possible exactly here, so the page’s own place or order holds again for:',
  noCopy: 'Not duplicated: a copy would not look like this part here. Write what you want in the note.', copyCut: 'Not duplicated: something that belongs to it would be cut off here. Move it inside, or duplicate the box first.', noBox: 'This part has no box of its own in this view (it may not be shown here), so it cannot be changed here.',
  cutOff: 'Its box cuts it off here: not all of it is seen.',
  diffView: '{view}: {theirs} in the work, {mine} here', diffGone: '{view}: the work has nothing for it', byPlace: '{name}: this repeat is found only by its place in the page, check that it is the same one', orphan: '{name}: the repeat that its changes came from is not here, so it keeps them as its own', takeOther: 'Take the other', keepMine: 'Keep mine', close: 'Close',
  keptChoices: 'Take the other loads what fits of it; Keep mine goes on without it. Either way a copy of it is set aside first. Close leaves it as it is, and nothing is then kept in this browser.',
  clashChoices: 'What gives way is set aside first. Close leaves both as they are, and this tab stops saving there.', noRoom: 'No copy could be kept in this browser, so nothing was changed.',
  cantMove: 'This part cannot be moved or sized exactly here. Write what you want in the note.',
  cantSize: 'The size of a turned or skewed part cannot be set exactly. Write what you want in the note.',
  cantLayout: 'The size of this part cannot be set exactly here. Write what you want in the note.',
  someHeld: 'These cannot be moved exactly here and stay where they are:',
  stayed: 'Repeats that did not follow: {n} ({names}). The page does not let them take this move or size as it is.',
  wordsStayed: 'Repeats that did not take the words: {n} ({names}). Their words cannot be changed here.', cantCopy: 'The order inside this part of the drawing was changed, so it cannot be copied exactly. Write what you want in the note.',
  unreadStays: 'Work kept in this browser did not fit the page any more, and no copy could be set aside. It stays in this browser as it was; nothing will be written over it.', changedText: '{name}: its words have changed since',
  unread: 'Work kept in this browser did not fit the page any more. A copy of it has been set aside.', setAside: 'Download the work set aside',
  newerWork: 'Newer work arrived while the question was open; here is the question again.', clash: 'There is other work on this page, from another tab or window. Nothing has been written over it. Which should stay?',
  clashShort: 'there is other work, choose above',
  leftStored: 'This tab keeps nothing in this browser now: copy or save your work.', fileLeft: 'The file was left as it is. Press "{save}" to choose where to save.', undone: 'Undone', redone: 'Redone', wasReset: 'Everything is back to the original. Undo takes it back.',
  many: '{n} parts chosen', align: 'Line up', left: 'Left', centre: 'Centre', right: 'Right', top: 'Top', middle: 'Middle', bottom: 'Bottom', gapx: 'Equal gaps across', gapy: 'Equal gaps down', mixed: 'mixed', duplicate: 'Duplicate', copyOf: 'copy of {name}', drop: 'Remove this copy', askTitle: '"{name}" repeats. Which ones get this change?', one: 'This one only', some: 'These:', all: 'All {n}', which: 'Numbers, such as 1, 3, 5-7, or click them', say: 'Or say it in your own words', ok: 'OK', scopeOne: 'This change: this one only', scopeSome: 'This change: {list}', scopeAll: 'This change: all {n}', change: 'Change', likely: 'These look like repeats. Do the others get it too?', addTablet: 'Add tablet', tablet: 'Tablet', before: 'Before', beforeKey: 'Show the page as before (hold \\)', snap: 'Snap', held: '{parent} holds this part, so this would change nothing you can see. Move that one instead.', alone: 'Nothing overlaps it here, so you see no difference yet.', already: 'It is already there: nothing to change.', stuck: 'The page holds this part where it is in depth, so this would change nothing you can see.', pick: 'Select {name}', olderPage: 'It was made on another version of this page', moved: 'Moved by you', colour: 'Colour',
  fill: 'Fill colour', kept: 'Kept in this browser. Not yet copied since the last change.', keptHere: 'Kept in this browser.', atCopy: 'Copied at {time}.', atSave: 'Saved at {time}.', editHint: 'Enter: done · Shift+Enter: new line · Esc: cancel', kHeading: 'Heading', kText: 'Text', kLink: 'Link', kButton: 'Button', kImage: 'Image', kTable: 'Table', kRows: 'Rows', kRow: 'Row', kCell: 'Cell', kList: 'List', kItem: 'Item', kForm: 'Form', kLabel: 'Label', kField: 'Field', kMenu: 'Menu', kHeader: 'Header', kFooter: 'Footer', kDrawing: 'Drawing', kVideo: 'Video', kShape: 'Shape', kGroup: 'Group', kBox: 'Box',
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
button:disabled{opacity:.4;cursor:default}button[aria-busy]{cursor:progress}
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
.tag{position:absolute;overflow:hidden;pointer-events:none;color:#4b0f8a;font:600 12px/16px system-ui;padding:4px 6px 0;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical}
.tag span{background:#fffffff2;border-radius:3px;padding:0 3px;-webkit-box-decoration-break:clone;box-decoration-break:clone}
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
.guideline{padding:4px 12px;background:var(--panel);border-bottom:1px solid var(--line);font-size:12px;line-height:16px;color:var(--soft)}
.alert{margin:8px 12px;padding:8px 12px;border:2px solid var(--warn);border-radius:8px;background:var(--panel)}
.hand{margin-top:auto;max-height:55%;overflow:auto;background:var(--panel);border-top:1px solid var(--line);gap:6px}
.hand button{min-height:28px}
.hand .bar{align-items:stretch}
.hand .bar button{flex:1 1 110px;font-size:12px}
.hand>.solid{min-height:44px;font-size:15px;font-weight:600;flex:none}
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

let picture = false, views = {}, view = '', source = '', shadowed = false;

// The page as it is rendered now, without anything that runs
function snapshot() {
  // A copy of the markup leaves shadow roots behind. Open ones can be told, closed ones cannot
  shadowed = [...document.querySelectorAll('*')].some(e => e.shadowRoot);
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

// Layout is what asks for the fonts that new words need, and what is measured before they are there is not
// true. Whatever decides by a measurement, or writes one down, waits here, 3 s at the most
const unsettled = list => list.filter(v => v.doc.body.offsetWidth >= 0 && v.doc.fonts.status === 'loading');
const fontsThere = list => Promise.race([Promise.all(unsettled(list).map(v => v.doc.fonts.ready)), new Promise(done => setTimeout(done, 3000))]);

function openFrame(v, holder) {
  return new Promise((done, fail) => {
    // No scripts, no forms, no popups; same origin so that the layer can measure and change it
    const f = h('iframe', { srcdoc: source, tabIndex: -1, title: viewName(v.name) });
    f.setAttribute('sandbox', 'allow-same-origin');
    f.dataset.editFrame = '1';
    f.style.width = `${v.width}px`; f.style.height = `${v.height}px`;
    f.style.visibility = 'hidden';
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
  const was = [se, ...(boxes ? [...v.doc.querySelectorAll('body, body *, edit-copies *')].filter(e => e !== se) : [])]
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
// as under a 3D transform: then the layer does not act, instead of being nearly right. `keys` are the
// sides that have to answer so: a new size may throw a centred or wrapped part anywhere, and it is put
// back by a move afterwards
function ruleOf(v, e, put, at, step, keys = ['x', 'y', 'w', 'h']) {
  const box = (i, j) => { put(at[0] + i * step, at[1] + j * step); return measure(v, e); };
  const o = box(0, 0), a = box(1, 0), b = box(0, 1), far = box(2, 3);
  if (keys.some(k => Math.abs(o[k] + 2 * (a[k] - o[k]) + 3 * (b[k] - o[k]) - far[k]) > 0.5)) return null;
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
const sizeRule = (v, e, s) => ruleOf(v, e, s.put, s.at, s.step, ['w', 'h']);
// One side of the box answers both measures: the part is turned or skewed
const slanted = r => !!r && [r.w, r.h].some(side => !side.some(none));
// A size answers one side of the box each: straight, or turned by a quarter
const sizable = r => !!r && ((none(r.w[1]) && none(r.h[0])) || (none(r.w[0]) && none(r.h[1]))) && !!solve(r, [0, 0], ['w', 'h']);

// The own width and height of a box, as its style gives them
function ownSize(v, e) {
  const css = v.win.getComputedStyle(e), n = k => parseFloat(css[k]) || 0;
  const side = (size, a, b) => css.boxSizing === 'border-box' ? n(size) : n(size) + n(`padding${a}`) + n(`padding${b}`) + n(`border${a}Width`) + n(`border${b}Width`);
  if (css.width !== 'auto') return [side('width', 'Left', 'Right'), side('height', 'Top', 'Bottom')];
  // offset sizes are whole pixels, and words would wrap in what rounding took from them
  const r = e.getBoundingClientRect(), fine = (whole, got) => !whole ? 0 : Math.abs(got - whole) <= 0.5 ? got : whole + 0.5;
  return [fine(e.offsetWidth, r.width), fine(e.offsetHeight, r.height)];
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

function approach(v, e, put, want) {
  let own = want;
  for (let i = 0; i < 4; i++) {
    put(...own);
    const got = measure(v, e), off = [want[0] - got.w, want[1] - got.h];
    if (off.every(n => Math.abs(n) <= 0.25)) break;
    own = own.map((n, j) => Math.max(0, n + off[j]));
  }
  return own;
}

// Not rendered in this view, or without a box of its own: there is nothing here to act on
const boxless = e => !e.getClientRects().length;

// Whether a part can be moved and sized exactly; tried once on each, and the part left as it was
function able(v, e) {
  if (boxless(e)) return { move: false, size: false, gone: true };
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
    const rule = sizeRule(v, e, sizer(v, e, set));
    back();
    a = { move, size: move && (isSvg(e) ? sizable(rule) : !slanted(rule)), turned: slanted(rule) };
  });
  v.able.set(e, a);
  return a;
}

function prepare(v, frame) {
  const doc = frame.contentDocument;
  v.frame = frame; v.doc = doc; v.win = frame.contentWindow;
  v.source = new Map();   // of the parts inside copies, what each was made from
  const style = doc.createElement('style');
  style.textContent = '*,*::before,*::after{transition:none!important;animation-duration:0s!important;animation-delay:0s!important;animation-iteration-count:1!important;scroll-behavior:auto!important;overflow-anchor:none!important;caret-color:transparent}';
  if (picture) {
    v.picture = doc.querySelector('body svg');
    style.textContent += `html,body{margin:0!important;padding:0!important;overflow:hidden!important}`;
    v.picture.style.cssText += `;display:block;width:${v.width}px!important;height:${v.height}px!important;max-width:none!important`;
  }
  (doc.head || doc.documentElement).append(style);
  for (const e of doc.querySelectorAll('svg')) { e.pauseAnimations?.(); e.setCurrentTime?.(0); }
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
  // How every part looked untouched: compared when work comes in
  v.looks = new Map([...v.key.keys()].map(e => [e, lookOf(v, e)]));
  v.boxed = new Set([...v.key.keys()].filter(e => e !== v.doc.body && (v.base.get(e).w || v.base.get(e).h)));
  v.sighted = new Set([...v.boxed].filter(e => v.win.getComputedStyle(e).visibility !== 'hidden'));
  for (const e of v.key.keys()) learn(v, e);
  v.borders = new Map([...v.key.keys()].map(e => [e, borderOf(v, e)]));
  // Words as they were, for finding the part in the source
  v.quote = new Map([...v.key.keys()].map(e => [e, e.textContent.replace(/\s+/g, ' ').trim().slice(0, 60)]));
  groups(v);
  v.copies = [];
  // A box that cuts off without scrollbars stays as the page had it, whatever scrolls it
  const had = new Map([...doc.body.querySelectorAll('*')].filter(e => e.scrollLeft || e.scrollTop).map(e => [e, [e.scrollLeft, e.scrollTop]]));
  doc.addEventListener('scroll', ({ target }) => {
    if (target === doc) return;
    const css = v.win.getComputedStyle(target), [x, y] = had.get(target) || [0, 0];
    if (/hidden|clip/.test(css.overflowX) && target.scrollLeft !== x) target.scrollLeft = x;
    if (/hidden|clip/.test(css.overflowY) && target.scrollTop !== y) target.scrollTop = y;
  }, true);
  v.win.addEventListener('scroll', () => draw());
}

// What a person sees of a part and costs little to read, as four letters
const LOOKED = ['color', 'backgroundColor', 'fill', 'stroke', 'fontSize', 'fontWeight', 'fontStyle', 'fontFamily', 'borderStyle', 'borderColor', 'borderRadius', 'visibility', 'opacity'];
function lookOf(v, e) {
  const css = v.win.getComputedStyle(e);
  return hashOf(LOOKED.map(n => css[n]).join('|')).slice(0, 4);
}
// The widest side of the border. Kept as a number: a browser makes it fit its own pixels, at every zoom anew
// Whether a border can be seen: a clear one is only room
const bordered = css => ['Top', 'Right', 'Bottom', 'Left'].some(side => parseFloat(css[`border${side}Width`]) && !/^rgba\(.*, 0\)$|^transparent$/.test(css[`border${side}Color`]));
const borderOf = (v, e) => { const css = v.win.getComputedStyle(e); return r1(Math.max(...['Top', 'Right', 'Bottom', 'Left'].map(side => parseFloat(css[`border${side}Width`]) || 0))); };
// The marked parts and those to keep, in page order. No names: the same page gives the same list
function watched(v, st) {
  const keep = new Set(Object.keys(st.shared).filter(k => st.shared[k].keep));
  return [...v.base.keys()].filter(e => !e.originalPart && v.key.has(e) && (e.matches(MARKS) || keep.has(v.key.get(e))));
}
// Each as it lay untouched, in whole pixels, and its looks, left out where they are those of the part before
function untouched(v, st) {
  let last;
  return watched(v, st).map(e => {
    const look = v.looks.get(e), box = Object.values(v.base.get(e)).slice(0, 4).map(Math.round);
    const out = look === last ? box : [...box, look];
    last = look;
    const border = v.borders.get(e);
    return out.join() + (border ? `~${border}` : '');
  }).join(';');
}
// What of the untouched page is not as it was when the work was saved. 1 px is left to another zoom
function otherThanSeen(v, st, seen) {
  if (typeof seen !== 'string') return [];
  const parts = watched(v, st), list = seen ? seen.split(';') : [], view = viewName(v.name);
  if (parts.length !== list.length) return [t('seenCount', { view, theirs: list.length, mine: parts.length })];
  let look;
  return parts.flatMap((e, i) => {
    const [fields, border = 0] = list[i].split('~'), was = fields.split(','), box = Object.values(rounded(v.base.get(e))).map(Math.round);
    const off = from => !(Math.abs(box[from] - was[from]) <= 1 && Math.abs(box[from + 1] - was[from + 1]) <= 1);
    look = was[4] ?? look;
    const what = [...(off(0) ? ['seenPlace'] : []), ...(off(2) ? ['seenSize'] : []), ...(look !== v.looks.get(e) || !(Math.abs(border - v.borders.get(e)) <= 1.4) ? ['seenLooks'] : [])];
    return what.length ? [t('seenOther', { view, name: nameOf(v, e), what: what.map(k => t(k)).join(', ') })] : [];
  });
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

// What can be done to a part is told once, of the untouched part: `wordy` where there is nothing but words
// and inline formatting, `kinds` which of size, colour and ground change something. A clone is told what its
// original was. Words that the layer wrote, also none, change neither
const wordy = new WeakSet(), kinds = new WeakMap();
// Words go only to the part they belong to
const UNSHOWN = 'script,style,template,title,noscript,iframe,textarea,audio,video,object,canvas,meter,progress';
function learn(v, e) {
  const svg = isSvg(e), words = !!e.textContent.trim(), media = e.matches('img,video,canvas,picture,image,iframe');
  if (words && !e.closest(`head,${UNSHOWN}`) && !e.querySelector(UNSHOWN) && (svg ? /^(text|tspan)$/.test(e.localName) && !e.children.length
    : !e.matches('img,input,select,textarea,br,hr,video,canvas,iframe') && [...e.querySelectorAll('*')].every(c => c.matches(INLINE)))) wordy.add(e);
  const drawn = !svg && !!e.querySelector('svg'), photo = !svg && /url\(/.test(v.win.getComputedStyle(e).backgroundImage);
  kinds.set(e, { size: words, color: !media && (svg || words || drawn), background: !media && !svg && !photo });
}
const textual = e => !!e && wordy.has(e);
// Whether the person can have acted on a part: at some width it, or a repeat of it, has a box (`boxed`),
// for words one that is also seen (`sighted`). While work is read, the widths are those that it names
let among = null;
const offered = (v, e, had) => {
  const key = v.key.get(e.originalPart || v.source.get(e) || e);
  return [v, ...(among || Object.values(views))].some(w => {
    const x = w.el.get(key), group = x && w.groupOf.get(x);
    return !!x && (group ? group.keys.map(k => w.el.get(k)) : [x]).some(y => w[had].has(y));
  });
};
// The one question, at an act and when work comes in: can `what` be done to this part? `copy` where it is
// asked for a duplicate of it
const may = (v, e, what, copy = !!e.originalPart) => offered(v, e, what === 'words' ? 'sighted' : 'boxed')
  && (what === 'words' ? textual(e) : what === 'hidden' ? !copy : what === 'background' && copy && e.ownerSVGElement ? false : kinds.get(e)?.[what] ?? true);
// New words replace all that is inside: not where a part inside is marked, or has a change or a
// duplicate, in any view
const duplicated = (copies, key) => copies.some(c => c.of === key || duplicated(c.inner || [], key));
const hasWork = (st, key) => !!st && (Object.hasOwn(st.shared, key) || duplicated(st.copies, key)
  || Object.values(st.edits).some(x => Object.hasOwn(x, key)));
const writable = (v, e, st = state) => may(v, e, 'words') && !(e.originalPart || v.source.get(e) || e).querySelector(MARKS)
  && ![...e.querySelectorAll('*')].some(c => c.originalPart || (v.key.has(c) && hasWork(st, v.key.get(c))));
const textOf = e => {
  const walk = n => n.nodeType === 3 ? n.textContent.replace(/\s+/g, ' ') : n.localName === 'br' ? '\n' : [...n.childNodes].map(walk).join('');
  return walk(e).split('\n').map(l => l.trim()).join('\n').trim();
};

/* ---------- the changes ---------- */

// edits[view][selector] = {dx,dy,w,h,size,color,background,hidden,order}; shared[selector] = {text,note,keep,wordScope}
// reach[view][selector] = whom a change of place, size or looks to a repeated part covers, in that view
// marks[view][selector] = {dx: from, ...}: what of a repeat came through its group, `from` being the selector
// of the part it came from; '!' before it where the repeat did not take it. wordFrom[selector] = from: the same
// for words. Only these tell a value that was given from one that the person set on the part itself
// stacks[view][parent] = [selectors]: how the parts of a drawing lie in it, back to front, where that was changed
// comments = [{id,view,shape,x,y,w,h,text,touches,near}]
// copies = [{id,view,of,inner}]: a duplicate is edited as the part "copy:id"; inner holds how the parts
// inside its source stood when it was made: [{of,add,inner,text, and fields as in edits}]
// A reach = {mode:'one'|'some'|'all', which:[selectors], say}; wordScope is one for the words, which hold in every view.
// Numbers in a group change with the page, so they are only worked out for the person and the readable result
const PER_VIEW = ['edits', 'reach', 'stacks', 'marks'];
const perView = () => Object.fromEntries(Object.keys(views).map(v => [v, {}]));
const empty = () => ({ edits: perView(), reach: perView(), stacks: perView(), marks: perView(), shared: {}, wordFrom: {}, comments: [], copies: [] });
const fillViews = st => { for (const m of PER_VIEW) for (const v of Object.keys(views)) st[m][v] ??= {}; return st; };
const parseState = text => fillViews(JSON.parse(text));
const viewWork = (st, name) => PER_VIEW.some(m => Object.keys(st[m][name] || {}).length) || [...st.comments, ...st.copies].some(c => c.view === name);
const blank = st => !st.comments.length && !st.copies.length && !Object.keys(st.shared).length && PER_VIEW.every(m => Object.values(st[m]).every(x => !Object.keys(x).length));
let state, past = [], future = [], last = '';
let sel = null, block = null;   // the chosen part (selector) and comment block (id)
let many = [];                  // several chosen parts instead of one
let asking = null;              // the repeated part whose reach is being asked,
let askKind = 'scope';          // and which of the two: 'scope' or 'wordScope'
let askBase = null;             // the words as they stood when the question opened
let sliding = false;            // a slider is held: the question waits until it is let go
let before = false;             // showing the untouched page
let orderNote = null;           // why "in front" or "behind" did nothing
let sizeNote = null;            // that a part did not take the size asked for
let held = false;               // a question is open: nothing can be edited

const own = (map, key) => (Object.hasOwn(map, key) ? map[key] : null);
const editOf = (st, v, key) => own(st.edits[v], key);
const sharedOf = (st, key) => own(st.shared, key);
// The reach of one kind: 'scope' for place, size and looks, of this view; 'wordScope' for the words
const reachOf = (st, key, kind, name = view) => kind === 'scope' ? own(st.reach[name], key) : sharedOf(st, key)?.wordScope;
const setReach = (key, kind, value) => { if (kind === 'scope') state.reach[view][key] = value; else state.shared[key] = { ...state.shared[key], wordScope: value }; };

// What a part has is stored on the part itself, also what a change to a repeated part gave it: the order
// of the changes, a reload and another view then cannot alter it. A reach says whom a later change takes along
const put = (map, key, value) => { if (Object.keys(value).length) map[key] = value; else delete map[key]; };
const assign = (object, key, value) => { if (value === undefined) delete object[key]; else object[key] = value; };
// Whether a part can take a change of this name; one that new words have taken off the page takes none
const takes = (v, key, name) => { const e = v.el.get(key); return e.isConnected && may(v, e, name) && (name === 'dx' || name === 'dy' ? able(v, e).move : name === 'w' || name === 'h' ? able(v, e).size : true); };
// The parts that the reach of `key` names
const reached = (v, key, kind) => { const reach = reachOf(state, key, kind); return reach && v.el.has(key) ? covered(v, key, reach) : []; };

const PLACE = ['dx', 'dy'], GEOMETRY = [...PLACE, 'w', 'h'];
// Sizes given to repeats, still to be measured
const given = new Map();   // [view, part, side] -> the part it came from
// Whether a part's own value went from `a` to `b`; no distance at all is the same as none
const changes = (k, a, b) => PLACE.includes(k) ? (a ?? 0) !== (b ?? 0) : a !== b;
// A repeat takes a change along where the property came through the group. Else it has to have nothing of
// its own there, and already be where the changed part was
const follows = (mark, value, had, k) => mark !== undefined || [value, had].every(x => PLACE.includes(k) ? !x : x === undefined);
const numberOf = (v, key) => (v.groupOf.get(v.el.get(key))?.keys.indexOf(key) ?? -1) + 1;
const numbers = (v, key, list) => list.map(k => numberOf(v, k)).filter(Boolean).sort((a, b) => a - b);
const giverOf = mark => mark?.replace(/^!/, '');
const marksOf = (st, name, key) => own(st.marks[name], key) || {};
const setMark = (st, name, key, k, n) => { const next = { ...marksOf(st, name, key) }; assign(next, k, n); put(st.marks[name], key, next); };
// Gives a repeat one property of the part `from`
function give(v, other, k, value, from) {
  // What does not apply to a repeat is not written for it, also not as something that it did not take
  if (value !== undefined && v.el.get(other).isConnected && !may(v, v.el.get(other), k)) return;
  const can = takes(v, other, k), next = { ...editOf(state, view, other) };
  if (can || value === undefined) assign(next, k, value);
  put(state.edits[view], other, next);
  setMark(state, view, other, k, value === undefined ? undefined : can ? from : `!${from}`);
  if (can && value !== undefined && (k === 'w' || k === 'h')) given.set(JSON.stringify([view, other, k]), from);
}
// The same for words. False where the repeat cannot take them
function giveWords(v, other, text, from) {
  const can = writable(v, v.el.get(other));
  if (can) { const next = { ...sharedOf(state, other) }; assign(next, 'text', text); put(state.shared, other, next); }
  assign(state.wordFrom, other, text === undefined ? undefined : can ? from : `!${from}`);
  return can;
}
// Takes back from a repeat what it got from the part `from`
function takeBack(st, name, key, from) {
  const edit = { ...editOf(st, name, key) };
  for (const [k, mark] of Object.entries(marksOf(st, name, key))) if (giverOf(mark) === from) { delete edit[k]; setMark(st, name, key, k); }
  put(st.edits[name], key, edit);
}
function takeBackWords(st, key, from) {
  if (giverOf(own(st.wordFrom, key)) !== from) return;
  delete st.wordFrom[key];
  delete st.shared[key]?.text;
}

function setEdit(key, values, only) {
  const v = cur(), e = v.el.get(key);
  // What this part cannot do exactly is not noted either
  const can = e && ['dx', 'dy', 'w', 'h'].some(k => values[k] !== undefined) ? able(v, e) : null;
  values = { ...values };
  // A part that new words above it took off the page takes nothing
  if (e && !e.isConnected) return;
  if (e) for (const k of ['size', 'color', 'background', 'hidden']) if (values[k] !== undefined && !may(v, e, k)) delete values[k];
  if (can && !can.move) { delete values.dx; delete values.dy; }
  if (can && !can.size) { delete values.w; delete values.h; }
  // No distance is nothing: it is never stored
  for (const k of PLACE) if (values[k] === 0) values[k] = undefined;
  const had = editOf(state, view, key) || {}, next = { ...had };
  // What the person sets on a part itself is its own from now on. A place or side that is only written again,
  // as beside a new size, sets nothing
  const set = Object.keys(values).filter(k => !GEOMETRY.includes(k) || changes(k, had[k], values[k]));
  if (!set.length) return;
  // Who follows, and from where, is settled by the state at the start of the act: the last one kept
  const start = parseState(last), was = editOf(start, view, key) || {};
  // The first change to a repeated part asks, once, whom it covers: after a drag, not during it
  const asked = !only && key === sel && !gesture && !sliding && askOnce(key);
  for (const k in values) assign(next, k, values[k]);
  put(state.edits[view], key, next);
  for (const k of set) setMark(state, view, key, k);
  // Parts chosen together are changed alone: their repeats outside the choice stay where they are
  if (only) return;
  // A reach just asked for takes every part it names; later changes only those that still follow along
  if (asked || askedNow(key, 'scope')) return claim('scope');
  for (const other of reached(v, key, 'scope')) for (const k of set) {
    const mark = marksOf(start, view, other)[k], value = editOf(start, view, other)?.[k];
    if (!follows(mark, value, was[k], k)) continue;
    if (changes(k, was[k], next[k])) { give(v, other, k, next[k], key); continue; }
    // Back where the act began: so is the repeat
    const back = { ...editOf(state, view, other) };
    assign(back, k, value);
    put(state.edits[view], other, back);
    setMark(state, view, other, k, mark);
    given.delete(JSON.stringify([view, other, k]));
  }
}
function setShared(key, name, value) {
  const v = cur(), had = sharedOf(state, key)?.[name], words = name === 'text';
  if (value !== undefined && !words && v.el.has(key) && !may(v, v.el.get(key), name)) return;
  const asked = words && key === sel && value !== undefined && askOnce(key, 'wordScope');
  const start = words && parseState(last);
  const e = { ...sharedOf(state, key) };
  assign(e, name, value);
  put(state.shared, key, e);
  if (!words) return;
  delete state.wordFrom[key];
  if (asked || askedNow(key, 'wordScope')) return claim('wordScope');
  const got = [], was = sharedOf(start, key)?.text;
  for (const other of reached(v, key, 'wordScope')) {
    const mark = own(start.wordFrom, other), text = sharedOf(start, other)?.text;
    if (!follows(mark, text, was, 'text')) continue;
    if (value !== was) { if (giveWords(v, other, value, key)) got.push(other); continue; }
    const back = { ...sharedOf(state, other) };
    assign(back, 'text', text);
    put(state.shared, other, back);
    assign(state.wordFrom, other, mark);
  }
  if (sharedOf(state, key)?.wordScope) narrow(key, got);
}

// Parts that now have words from `key` are no longer named by the reach of another
function narrow(key, got) {
  const v = cur(), gone = [key, ...got];
  for (const [other, shared] of Object.entries(state.shared)) {
    if (other === key || got.includes(other) || !shared.wordScope || !v.el.has(other)) continue;
    const before = covered(v, other, shared.wordScope), left = before.filter(k => !gone.includes(k));
    if (left.length !== before.length) state.shared[other] = { ...shared, wordScope: { ...shared.wordScope, mode: left.length ? 'some' : 'one', which: left } };
  }
}

// The question was opened by the act under way
const askedNow = (key, kind) => asking === key && askKind === kind && askBase === last;

// `st` is the state before the change that is being asked about
function askOnce(key, kind = 'scope', st = state) {
  const v = cur(), group = v.groupOf.get(v.el.get(key));
  if (!group || reachOf(state, key, kind)) return false;
  // All, unless the group is only likely. Else: a part with changes of its own already, or words that differ
  const one = group.likely || (kind === 'scope' ? !!editOf(st, v.name, key) : new Set(group.keys.map(k => sharedOf(st, k)?.text ?? v.originalText(v.el.get(k)))).size > 1);
  askBase = JSON.stringify(st);
  setReach(key, kind, { mode: one ? 'one' : 'all', which: [], say: '' });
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
      const was = editOf(base, view, key) || {}, now = editOf(state, view, key) || {};
      put(state.edits[view], other, { ...editOf(base, view, other) });
      put(state.marks[view], other, { ...marksOf(base, view, other) });
      if (taken.includes(other)) for (const k of new Set([...Object.keys(was), ...Object.keys(now)])) if (changes(k, was[k], now[k])) give(v, other, k, now[k], key);
    } else {
      const next = { ...sharedOf(state, other) }, had = sharedOf(base, other) || {};
      assign(next, 'text', had.text); assign(next, 'wordScope', had.wordScope);
      put(state.shared, other, next);
      assign(state.wordFrom, other, base.wordFrom[other]);
      if (taken.includes(other) && giveWords(v, other, sharedOf(state, key).text, key)) delete state.shared[other]?.wordScope;
    }
  }
  if (kind === 'wordScope') narrow(key, taken);
}

// For a reach that is changed later: the state as it would be had the change covered this part alone.
// The others give back what they got from it, and it keeps only what came from elsewhere
function alone(kind) {
  const v = cur(), st = JSON.parse(JSON.stringify(state));
  for (const other of v.groupOf.get(v.el.get(sel)).keys) if (other !== sel) kind === 'scope' ? takeBack(st, view, other, sel) : takeBackWords(st, other, sel);
  if (kind === 'scope') {
    const given = marksOf(st, view, sel);
    put(st.edits[view], sel, Object.fromEntries(Object.entries(editOf(st, view, sel) || {}).filter(([k]) => given[k])));
  } else if (!st.wordFrom[sel]) delete st.shared[sel]?.text;
  return JSON.stringify(st);
}

// The others in its group that a change to `key` covers
function covered(v, key, scope) {
  const group = v.groupOf.get(v.el.get(key));
  if (!group || scope.mode === 'one') return [];
  return group.keys.filter(k => k !== key && (scope.mode === 'all' || scope.which.includes(k)));
}

// The repeats that did not take something of the move or size of `key`
function stayed(v, st, key) {
  const reach = reachOf(st, key, 'scope', v.name);
  return reach ? covered(v, key, reach).filter(other => Object.values(marksOf(st, v.name, other)).includes(`!${key}`)) : [];
}
// What could not be done exactly is not kept, and the part says so
function dropUnlanded() {
  for (const v of Object.values(views)) {
    const held = [];
    for (const [key, props] of v.unlanded || []) {
      const inner = key.includes('/'), edit = inner ? v.item.get(key) : editOf(state, v.name, key);
      const lost = props.filter(k => edit?.[k] !== undefined);
      if (!lost.length) continue;
      const next = { ...edit };
      for (const k of lost) {
        delete next[k];
        if (inner) { delete edit[k]; continue; }
        const from = giverOf(marksOf(state, v.name, key)[k]);
        setMark(state, v.name, key, k, from && `!${from}`);
      }
      if (!inner) put(state.edits[v.name], key, next);
      const e = v.el.get(key) || v.inner.get(key);
      held.push(e ? nameOf(v, e) : key);
    }
    if (!held.length) continue;
    apply(v);
    changed();   // what was kept while it was typed or slid goes too
    report(t('notLanded'), held, true);
  }
}
// A repeat keeps the size that it really got: measured once the act is over
function findStayed() {
  const real = new Set();
  for (const [at, from] of given) {
    const [name, key, k] = JSON.parse(at), v = views[name], asked = editOf(state, name, key)?.[k];
    if (asked === undefined || marksOf(state, name, key)[k] !== from) continue;
    if (!real.has(name)) apply(v, state);
    real.add(name);
    const e = v.el.get(key), got = e?.isConnected && atTop(v, () => measure(v, e)[k]);
    if (got === false || got === undefined || Math.abs(got - asked) <= 0.5) continue;
    const next = { ...editOf(state, name, key) };
    assign(next, k, Math.abs(got - v.base.get(e)[k]) <= 0.5 ? undefined : r1(got));
    put(state.edits[name], key, next);
    setMark(state, name, key, k, `!${from}`);
  }
  given.clear();
  for (const name of real) apply(views[name]);
}
// ... and those that the reach of the words names but that could not take them
function wordsStayed(v, st, key) {
  const sh = sharedOf(st, key);
  return sh?.wordScope && v.el.has(key) ? covered(v, key, sh.wordScope).filter(other => own(st.wordFrom, other) === `!${key}`) : [];
}

// What each part gets in this view
const effective = (v, st) => ({
  edits: new Map(Object.entries(st.edits[v.name] || {})),
  words: new Map(Object.entries(st.shared).filter(([, s]) => s.text !== undefined).map(([k, s]) => [k, s.text])),
});

const depth = e => { let n = 0; while ((e = e.parentElement)) n++; return n; };
function ordinal(item) {
  const list = item.parentElement, items = [...list.children].filter(c => c.matches('li') && !c.hasAttribute('data-edit-copy')), step = list.reversed ? -1 : 1;
  let n = list.hasAttribute('start') ? list.start : list.reversed ? items.length : 1;
  for (const c of items) { if (c.hasAttribute('value')) n = c.value; if (c === item) return n; n += step; }
}
// A clone takes no marks and no copies with it, and lies on the page without taking room, so nothing moves
function cloneOf(v, original) {
  const e = original.cloneNode(true);
  // Which element of the clone stands for which of the original: told now, while the two are alike
  const theirs = [e, ...e.querySelectorAll('*')];
  e.made = new Map([original, ...original.querySelectorAll('*')].map((x, i) => [x, theirs[i]]));
  for (const [x, y] of e.made) { if (wordy.has(x)) wordy.add(y); if (kinds.has(x)) kinds.set(y, kinds.get(x)); }
  // Rules in it apply already from where they are: said again further down they would win over later ones
  for (const n of e.querySelectorAll('style,link')) n.setAttribute('media', 'not all');
  // Rows out of their table lose its columns: each cell keeps the width it had
  if (original.matches('tr,thead,tbody,tfoot')) {
    const cells = original.querySelectorAll('td,th');
    e.querySelectorAll('td,th').forEach((cell, i) => { cell.style.setProperty('box-sizing', 'border-box'); cell.style.setProperty('width', `${cells[i].getBoundingClientRect().width}px`, 'important'); });
  }
  for (const n of e.querySelectorAll('[data-edit-copy]')) n.remove();
  for (const n of [e, ...e.querySelectorAll(MARKS)]) { n.removeAttribute('data-edit'); n.removeAttribute('data-edit-group'); }
  // Nothing in it answers to the page: no name a rule or a script looks for, no place in a group of fields
  for (const n of [e, ...e.querySelectorAll('*')]) for (const a of ['id', 'name', 'for']) n.removeAttribute(a);
  // An item of a numbered list keeps its number, which it would count anew where it lies
  if (original.matches('li') && original.parentElement.matches('ol')) e.value = ordinal(original);
  e.originalPart = original;
  if (!original.ownerSVGElement) {
    const [w, ht] = ownSize(v, original);
    for (const [n, val] of [['position', 'absolute'], ['margin', '0'], ['box-sizing', 'border-box'], ['width', `${w}px`], ['height', `${ht}px`]]) e.style.setProperty(n, val, 'important');
  }
  return e;
}

// The clone's place and size are its own; two more follow from the size
const OWN_PLACE = /^(position|top|left|right|bottom|inset|margin|width|height|inline-size|block-size|min-|max-|box-sizing)/, FROM_SIZE = /^(transform|perspective)-origin$/;
const flows = css => /^(block|list-item)$/.test(css.display) && css.float === 'none' && css.overflowX === 'visible' && css.overflowY === 'visible';
// How an element and all in it stand, to be put back: the style and the children of each
const standing = root => [root, ...root.querySelectorAll('*')].map(x => [x, x.getAttribute('style'), [...x.childNodes]]);
// ... and how the page had it, before any change of this pass
const pristine = (v, x) => [[x, ...v.plain.get(x)], ...v.plain.get(x)[1].filter(n => n.nodeType === 1).flatMap(n => pristine(v, n))];
function stand(list) {
  for (const [x, style, kids] of list) {
    if (x.getAttribute('style') !== style) style === null ? x.removeAttribute('style') : x.setAttribute('style', style);
    // Nodes that already stand there are left: taking them off would start what moves in them anew
    if (x.childNodes.length !== kids.length || kids.some((k, i) => x.childNodes[i] !== k)) x.replaceChildren(...kids);
  }
}

// A duplicate is its source with the duplicate's edits, those of the parts inside included, on the page as
// it stands now. For a moment the source gives up its own changes and wears these, as any part of the page
// would; the clone is made and dressed from that, and the source put back. Nothing read is kept.
// The copies that it holds are made the same way, each from its own edits, inside it once it lies there.
// `copy.nested` has them in the order of `inner`
function duplicateOf(v, source, edit, text, inner, place, within) {
  const now = standing(source), from = v.undo.length, unwritten = v.unwritten.length;
  stand(pristine(v, source));
  const wear = (e, { dx, dy, hidden, order, ...own }, words) => restyle(v, null, e, styler(v, e), own, words);
  wear(source, { ...edit }, text);
  for (const { of, add, text: words, ...own } of inner || []) if (!add && v.el.get(of)) wear(v.el.get(of), own, words);
  const worn = v.undo.length, copy = cloneOf(v, source);
  place(copy);
  copy.nested = (inner || []).map(({ of, add, inner: more, text: words, ...own }) => {
    const src = add && v.el.get(of), spot = src && copy.made.get(src);
    // A copy inside a copy lies beside the part that stands for its source there
    if (spot && copy.contains(spot)) return duplicateOf(v, src, own, words, more, extra => { extra.beside = spot; spot.parentElement.append(extra); }, true);
  });
  // Makes it look as the worn source does, where rules tell the two apart
  dress(v, copy, source);
  // What lies inside another copy gets from that what the boxes around do
  if (!within) inherit(v, copy, source);
  for (const undo of v.undo.splice(from, worn - from).reverse()) undo();
  v.unwritten.length = unwritten;   // words that cannot be written are named for the duplicate itself
  stand(now);
  return copy;
}
// What differs in the computed style is written on the clone, from the outside in
function dress(v, copy, source) {
  for (const [x, y] of copy.made) {
    // Copies that a part of the page holds are not part of the clone
    if (!copy.contains(y)) continue;
    const css = v.win.getComputedStyle(y), of = v.win.getComputedStyle(x);
    for (const n of of) { const val = of.getPropertyValue(n); if (!FROM_SIZE.test(n) && !(y === copy && OWN_PLACE.test(n)) && css.getPropertyValue(n) !== val) y.style.setProperty(n, val, 'important'); }
  }
  if (source.ownerSVGElement) return;
  const css = v.win.getComputedStyle(source);
  // Words that stood in a line of text have no line of their own around them
  if (css.display === 'inline' && textual(source) && source.getClientRects().length === 1) {
    const around = ['paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth'].reduce((sum, n) => sum + (parseFloat(css[n]) || 0), 0);
    copy.style.setProperty('line-height', `${source.getBoundingClientRect().height - around}px`, 'important');
    copy.style.setProperty('white-space', 'nowrap', 'important');
    return;
  }
  // Lines of an inline part begin at its words, not half a line's extra height above them. A ground or
  // a border would be drawn around the whole instead of each line, so such a part is left to be refused
  if (css.display === 'inline' && textual(source) && css.backgroundImage === 'none' && css.backgroundColor === 'rgba(0, 0, 0, 0)' && css.boxShadow === 'none'
    && ['Top', 'Right', 'Bottom', 'Left'].every(side => !parseFloat(css[`border${side}Width`]))) {
    copy.style.setProperty('text-box', 'trim-both text', 'important');
    // ... the first of them where it began in the line around them, and each as far below the one before,
    // which the line around may set wider than the part's own line height
    const [first, next] = [...source.getClientRects()].filter((r, i, all) => !i || r.top > all[i - 1].top);
    const indent = first ? first.left - source.getBoundingClientRect().left : 0;
    if (indent > 0) copy.style.setProperty('text-indent', `${indent}px`, 'important');
    if (next) copy.style.setProperty('line-height', `${next.top - first.top}px`, 'important');
  }
  // A top margin that reaches out of the source would stay inside the copy, which lies on the page by itself
  const held = /flex|grid/.test(v.win.getComputedStyle(source.parentElement).display) || css.position === 'absolute' || css.position === 'fixed';
  for (let x = source, y = copy, at = css; !(held && x === source) && flows(at) && !parseFloat(at.paddingTop) && !parseFloat(at.borderTopWidth);) {
    const i = [...x.childNodes].find(n => n.nodeType === 3 ? n.textContent.trim() : n.nodeType === 1 && !/^(absolute|fixed)$/.test(v.win.getComputedStyle(n).position) && v.win.getComputedStyle(n).display !== 'none' && v.win.getComputedStyle(n).float === 'none');
    // A margin of something in a line of words stays where it is
    if (i?.nodeType !== 1 || /^inline/.test(v.win.getComputedStyle(i).display)) break;
    y = copy.made.get(i); x = i; at = v.win.getComputedStyle(x);
    y.style.setProperty('margin-top', '0', 'important');
  }
}

// Gives the parts inside a copy their changes, under keys that last for this pass only. Each is the one
// that was made from its source; what has none there is noted in `v.unkept`, and no other takes its edit
function unfold(v, copy, list, prefix, edits, words, keyed) {
  list.forEach((item, i) => {
    const { of, add, inner, text, ...edit } = item, key = `${prefix}/${i}`, src = v.el.get(of);
    const e = add ? copy.nested[i] : copy.made.get(src);
    if (!e || !copy.contains(e)) return void v.unkept.push({ list, item, src });
    v.key.set(e, key); v.el.set(key, e); v.base.set(e, v.base.get(src)); v.inner.set(key, e); v.source.set(e, src); v.item.set(key, item); keyed.push(e);
    if (add || Object.keys(edit).length) edits.set(key, edit);
    if (text !== undefined) words.set(key, text);
    if (inner) unfold(v, add ? e : copy, inner, key, edits, words, keyed);
  });
}

// How the parts inside `original` stand now, to be kept by a copy of it
function innerOf(v, original, now, theirs = []) {
  // The copies of parts inside it lie elsewhere and belong to it all the same
  const list = [], made = v.copies.filter(c => c.originalPart !== original && original.contains(c.originalPart) && !original.contains(c));
  for (const d of [...original.querySelectorAll('*'), ...made]) {
    const key = v.key.get(d);
    if (!key) continue;
    const edit = { ...now.edits.get(key) };   // also a move by 0, which was set on purpose
    const text = now.words.get(key);
    if (text !== undefined) edit.text = text;
    const inner = d.originalPart && state.copies.find(c => `copy:${c.id}` === key)?.inner;
    if (d.originalPart) theirs[list.push({ of: v.key.get(d.originalPart), add: true, ...edit, ...(inner && { inner }) }) - 1] = key;
    else if (Object.keys(edit).length) list.push({ of: key, ...edit });
  }
  return list;
}

// Where a copy lies so that it is nobody's neighbour: after the body
function layerOf(v) {
  let layer = v.doc.querySelector(':root > edit-copies');
  if (!layer) {
    layer = v.doc.createElement('edit-copies');
    layer.setAttribute('style', 'display:contents!important');
    v.doc.documentElement.append(layer);
    v.undo.push(() => layer.remove());
  }
  return layer;
}
// A part of a drawing lies there in a drawing of its own, which takes its points as the source's drawing does
const drawingOf = e => { let root = e.ownerSVGElement; while (root.ownerSVGElement) root = root.ownerSVGElement; return root; };
const holderOf = e => e.parentElement?.hasAttribute('data-edit-holder') ? e.parentElement : null;
function holderFor(v, original) {
  const holder = v.doc.createElementNS('http://www.w3.org/2000/svg', 'svg'), root = drawingOf(original);
  holder.setAttribute('data-edit-holder', '');
  for (const n of ['viewBox', 'preserveAspectRatio']) if (root.hasAttribute(n)) holder.setAttribute(n, root.getAttribute(n));
  holder.setAttribute('style', 'all:initial!important;display:block!important;position:absolute!important;overflow:visible!important;pointer-events:none!important');
  layerOf(v).append(holder);
  // Before anything in it is dressed, sized or measured: its scale is the drawing's
  settle(v, holder, original);
  return holder;
}
// ... as large as that drawing is now, and over it: once more when the drawing has been moved
function settle(v, holder, source) {
  const root = drawingOf(source), css = v.win.getComputedStyle(root), n = k => parseFloat(css[k]) || 0, put = (k, x) => holder.style.setProperty(k, x, 'important');
  if (!root.getClientRects().length) return put('display', 'none');
  const [w, h] = ownSize(v, root), left = n('borderLeftWidth') + n('paddingLeft'), top = n('borderTopWidth') + n('paddingTop');
  put('width', `${w - left - n('borderRightWidth') - n('paddingRight')}px`); put('height', `${h - top - n('borderBottomWidth') - n('paddingBottom')}px`);
  put('left', '0px'); put('top', '0px');
  const at = measure(v, holder), of = measure(v, root);
  put('left', `${of.x + left - at.x}px`); put('top', `${of.y + top - at.y}px`);
}

// What the boxes around the source do to all that is in them, a copy elsewhere has to be told: how they
// turn and scale it, and how faint they make it
function inherit(v, copy, source) {
  const turns = css => new v.win.DOMMatrix([
    css.rotate !== 'none' && `rotate(${css.rotate})`, css.scale !== 'none' && `scale(${css.scale.replace(' ', ',')})`,
    css.transform !== 'none' && css.transform].filter(Boolean).join(' ') || undefined);
  const root = source.ownerSVGElement && copy.parentElement;
  let all = new v.win.DOMMatrix(), faint = 1;
  for (let p = source.parentElement; p && p !== root; p = p.parentElement) {
    const css = v.win.getComputedStyle(p);
    if (!root) all = turns(css).scale(parseFloat(css.zoom) || 1).multiply(all);
    faint *= parseFloat(css.opacity);
  }
  // In a drawing the boxes also shift what is in them
  if (root) all = root.getScreenCTM().inverse().multiply(source.parentElement.getScreenCTM());
  const css = v.win.getComputedStyle(copy), { a, b, c, d, e, f } = all;
  // As a filter: its own opacity stays the number that is compared with its source
  if (faint < 1) copy.style.setProperty('filter', `${css.filter === 'none' ? '' : `${css.filter} `}opacity(${faint})`, 'important');
  if (Math.abs(a - 1) + Math.abs(b) + Math.abs(c) + Math.abs(d - 1) < 0.001) return;
  const whole = new v.win.DOMMatrix([a, b, c, d, root ? e : 0, root ? f : 0]).multiply(turns(css));
  for (const [n, val] of [['rotate', 'none'], ['scale', 'none'], ['transform', whole.toString()]]) copy.style.setProperty(n, val, 'important');
}

function addCopy(v, c, { edits, words }) {
  const original = v.el.get(c.of);
  if (!original) return;
  const key = `copy:${c.id}`;
  const holder = original.ownerSVGElement ? holderFor(v, original) : null;
  const e = duplicateOf(v, original, edits.get(key), words.get(key), c.inner, copy => {
    copy.setAttribute('data-edit-copy', key);
    (holder || layerOf(v)).append(copy);
  });
  v.key.set(e, key); v.el.set(key, e); v.base.set(e, v.base.get(original)); v.quote.set(e, v.quote.get(original));
  v.copies.push(e);
  v.undo.push(() => { e.remove(); holder?.remove(); v.key.delete(e); v.el.delete(key); v.base.delete(e); v.quote.delete(e); v.copies = v.copies.filter(x => x !== e); });
}

// Said after every duplicate is made, so that none takes it from the box of its source. What a drawing draws
// only where it is referred to, perhaps by a duplicate, is not hidden with it
function hide(v, e) {
  const all = [e, ...e.querySelectorAll('*')];
  const referred = all.filter(x => x.matches('clipPath,mask,marker,pattern') && v.win.getComputedStyle(x).visibility === 'visible');
  for (const x of all) if (!x.ownerSVGElement || !x.closest('defs,clipPath,mask,marker,pattern,symbol')) styler(v, x)('visibility', 'hidden');
  for (const x of referred) styler(v, x)('visibility', 'visible');
}

// Puts the frame back to the original, then applies everything in `st`
function apply(v, st = before ? empty() : state) {
  // A page that is shorter on the way takes the scroll along: it is put back at the end
  const se = v.doc.scrollingElement, scroll = [se.scrollLeft, se.scrollTop];
  for (const undo of v.undo.reverse()) undo();
  v.undo = []; v.inner = new Map(); v.item = new Map(); v.source = new Map(); v.unwritten = []; v.unkept = []; v.unordered = new Map();
  atTop(v, () => {
    const { edits, words } = effective(v, st), keyed = [];
    const copies = st.copies.filter(c => c.view === v.name && v.el.get(c.of));
    v.plain = new Map(copies.flatMap(c => standing(v.el.get(c.of))).map(([x, ...was]) => [x, was]));
    const set = new Map();
    // Parts by depth, so that the boxes around a part come before it
    const change = keys => keys.map(k => [k, v.el.get(k)]).filter(([, e]) => e).sort((a, b) => depth(a[1].originalPart || a[1]) - depth(b[1].originalPart || b[1])).map(([key, e]) => {
      // A duplicate, and a part inside it, was made with its looks and size
      const src = e.originalPart || v.source.get(e), edit = edits.get(key) || {}, text = words.get(key);
      set.set(e, styler(v, e));
      // ... and a duplicate takes a size set for it also where its source could not
      restyle(v, st, e, set.get(e), src ? { order: edit.order, hidden: edit.hidden, ...(e.originalPart && { w: edit.w, h: edit.h }) } : edit, text);
      return [key, e];
    });
    // First everything that can move the others, such as new words, then the places. A duplicate takes
    // the page as it stands, so it is made after the parts of the page are changed
    const all = () => [...new Set([...edits.keys(), ...words.keys()])];
    const list = change(all().filter(k => v.el.has(k)));
    // The order in a drawing, too: rules can tell it, and a duplicate is dressed as its source then is.
    // What lies inside a duplicate is ordered once it is there
    const stacks = Object.entries(st.stacks[v.name] || {}), there = new Set(stacks.filter(([parent]) => v.el.has(parent)));
    for (const [parent, keys] of there) lay(v, v.el.get(parent), keys);
    for (const c of copies) addCopy(v, c, { edits, words });
    for (const c of copies) if (c.inner && v.el.get(`copy:${c.id}`)) unfold(v, v.el.get(`copy:${c.id}`), c.inner, `copy:${c.id}`, edits, words, keyed);
    for (const x of stacks) if (!there.has(x)) lay(v, v.el.get(x[0]), x[1]);
    const done = new Set(list.map(([key]) => key));
    list.push(...change([...new Set([...all(), ...v.copies.map(e => v.key.get(e))])].filter(k => !done.has(k))));
    // A duplicate is counted from where its source lies, so it comes after what can move that; what lies
    // inside one, after all that holds it
    const rank = e => { const src = e.originalPart || v.source.get(e); return src ? depth(src) + 0.5 : depth(e); };
    list.sort(([, a], [, b]) => rank(a) - rank(b));
    arrange(v, edits);
    v.home = new Map(); v.unlanded = new Map(v.unordered);
    for (const [key, e] of list) position(v, e, set.get(e), edits.get(key) || {});
    for (const [key, e] of list) if (edits.get(key)?.hidden) hide(v, e);
    for (const e of keyed) { v.el.delete(v.key.get(e)); v.key.delete(e); v.base.delete(e); }
  });
  se.scrollTo(...scroll);
}

/* SVG has no z-index: where the order among the parts of a drawing was changed, the order itself is kept */
// The parts of a drawing that have a place in that order: a description or a gradient lies nowhere
const siblings = (v, parent) => [...parent.children].filter(c => v.boxed.has(c));
function lay(v, parent, keys) {
  if (!parent) return;
  const want = keys.map(k => v.el.get(k)).filter(e => e?.parentElement === parent);
  const kids = [...parent.childNodes];
  v.undo.push(() => parent.replaceChildren(...kids));
  const spots = [...parent.children].filter(e => want.includes(e)).map(e => { const spot = v.doc.createTextNode(''); e.before(spot); return spot; });
  want.forEach((e, i) => spots[i].replaceWith(e));
}
// Puts a part of a drawing at another place among its neighbours
function restack(v, key, to) {
  const parent = v.el.get(key)?.parentElement, above = parent && v.key.get(parent);
  if (!above) return;
  const list = siblings(v, parent).map(c => v.key.get(c)), i = list.indexOf(key);
  if (i < 0) return;   // it lies nowhere at this width
  list.splice(i, 1);
  list.splice(to(i, list.length), 0, key);
  const first = [...v.el.keys()], home = [...list].sort((a, b) => first.indexOf(a) - first.indexOf(b));
  if (JSON.stringify(list) === JSON.stringify(home)) delete state.stacks[v.name][above]; else state.stacks[v.name][above] = list;
}

function styler(v, e) {
  const was = e.getAttribute('style');
  v.undo.push(() => was === null ? e.removeAttribute('style') : e.setAttribute('style', was));
  return (name, value) => e.style.setProperty(name, value, 'important');
}

function restyle(v, st, e, set, edit, text) {
  const svg = isSvg(e);
  if (text !== undefined && !(writable(v, e, st) && e.isConnected)) v.unwritten.push(v.key.get(e));
  else if (text !== undefined) {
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
  const layered = isLayered(e);
  if (layered && edit.order > 0) (holderOf(e)?.style || e.style).setProperty('z-index', String(edit.order), 'important');
  if (edit.order && !e.ownerSVGElement && !layered) {
    const inside = v.win.getComputedStyle(e).position === 'static' && boxesInside(v, e);
    if (inside) set('position', 'relative');
    if (inside && !wentAlong(v, inside, 0, 0)) { e.style.removeProperty('position'); v.unordered.set(v.key.get(e), ['order']); }
    else {
      set('z-index', String(edit.order));
      if (edit.order < 0) styler(v, e.parentElement)('isolation', 'isolate');   // stays above what holds it
    }
  }
  if (edit.w !== undefined || edit.h !== undefined) {
    const base = v.base.get(e), css = v.win.getComputedStyle(e);
    const before = svg ? null : ownSize(v, e), mr = parseFloat(css.marginRight) || 0, mb = parseFloat(css.marginBottom) || 0;
    const was = e.getAttribute('style'), size = sizer(v, e, set);
    const rule = sizeRule(v, e, size);
    const want = [edit.w ?? base.w, edit.h ?? base.h];
    let own = sizable(rule) && solve(rule, want, ['w', 'h']);
    // Where the page answers in no straight line, as a table cell does: try, look, and correct
    if (!own && !svg && !slanted(rule)) own = approach(v, e, size.put, want);
    if (!own) return void (was === null ? e.removeAttribute('style') : e.setAttribute('style', was));
    size.put(...own);
    // The margins give back what the size takes, so the others stay where they are
    if (!svg) { set('margin-right', `${mr - (own[0] - before[0])}px`); set('margin-bottom', `${mb - (own[1] - before[1])}px`); }
  }
}
// A duplicate in the layer of its own lies above the page: never below, and in order with the other duplicates
const isLayered = e => (holderOf(e) || e).parentElement?.localName === 'edit-copies';
function arrange(v, edits) {
  const layer = v.doc.querySelector(':root > edit-copies');
  const level = e => edits.get(v.key.get(e.hasAttribute('data-edit-holder') ? e.firstElementChild : e))?.order || 0;
  if (layer && [...layer.children].some(level)) layer.append(...[...layer.children].sort((a, b) => level(a) - level(b)));
}
const isInline = (v, e) => !isSvg(e) && v.win.getComputedStyle(e).display === 'inline' && !e.matches('img,input,select,textarea,video');

// A move is a distance from where the page puts the part with everything else applied. The list is by
// depth, so the boxes around a part have moved by now and took it along
// A copy is counted from the place of its source, so that what lies after their box does not move it.
// What a move did not land exactly, with everything inside it, is taken back and noted in `v.unlanded`
function position(v, e, set, edit) {
  const source = e.originalPart, holder = holderOf(e);
  if (holder) settle(v, holder, source);
  const from = measure(v, e);
  v.home.set(e, from);
  if (!source && !edit.dx && !edit.dy) return;
  const sizing = edit.w !== undefined || edit.h !== undefined, inline = isInline(v, e) && !sizing && !source;
  const at = e.beside || source;
  const home = source ? v.home.get(at) || measure(v, at) : from, want = [home.x + (edit.dx || 0), home.y + (edit.dy || 0)];
  const was = e.getAttribute('style'), back = () => was === null ? e.removeAttribute('style') : e.setAttribute('style', was);
  const inside = boxesInside(v, e);
  if (inline) set('position', 'relative');
  const put = mover(set, inline), rule = ruleOf(v, e, put, [0, 0], 100);
  let own = movable(rule) && solve(rule, want, ['x', 'y']);
  if (own) {
    put(...own);
    // Once more from where it landed: layout snaps to fractions of a pixel
    own = solve(rule, want, ['x', 'y'], measure(v, e), own);
    put(...own);
    const got = measure(v, e);
    if (Math.abs(got.x - want[0]) <= 1 && Math.abs(got.y - want[1]) <= 1 && wentAlong(v, inside, got.x - from.x, got.y - from.y)) return;
  }
  back();
  v.unlanded.set(v.key.get(e), PLACE);
}
// The boxes of what lies in a part, and whether each went along by (x, y) and kept its size: what makes a
// box move, such as a translate, can also make it the one that places what is inside it
const boxesInside = (v, e) => [...e.querySelectorAll('*')].filter(c => c.getClientRects().length).map(c => [c, measure(v, c)]);
const wentAlong = (v, boxes, x, y) => boxes.every(([c, a]) => {
  const b = measure(v, c);
  return Math.abs(b.x - a.x - x) <= 1 && Math.abs(b.y - a.y - y) <= 1 && Math.abs(b.w - a.w) <= 1 && Math.abs(b.h - a.h) <= 1;
});

function applyAll() {
  for (const v of Object.values(views)) apply(v);
  for (const c of state.comments) if (!c.touches) nameAround(c);   // loaded without names
}

/* ---------- history ---------- */

let gesture = null;   // a drag under way: {was: state as JSON, ...}
// What is finished; a drag under way is left out
const settled = () => gesture?.was ? parseState(gesture.was) : state;

// A reach without any change left is forgotten
function forget() {
  // The one that is being asked about stays until the answer is given
  const open = (key, kind, name) => key === asking && kind === askKind && name === view;
  for (const [name, map] of Object.entries(state.reach)) for (const [key, reach] of Object.entries(map)) if (!reach.say && !editOf(state, name, key) && !open(key, 'scope', name)) delete map[key];
  for (const [key, shared] of Object.entries(state.shared)) {
    if (shared.wordScope && !shared.wordScope.say && shared.text === undefined && !open(key, 'wordScope', view)) delete shared.wordScope;
    if (!Object.keys(shared).length) delete state.shared[key];
  }
}
function commit() {
  stopGesture();
  findStayed();
  dropUnlanded();
  const now = JSON.stringify(state);
  if (now === last) return false;
  past.push(last); if (past.length > 1000) past.shift();
  future.length = 0; last = now;
  return true;
}
function done(message) {
  forget();
  if (commit()) changed(); render(); if (message) say(message);
}
function travel(from, to, message) {
  if (commit()) changed();
  if (!from.length) return;
  to.push(last); last = from.pop(); state = parseState(last); orderNote = sizeNote = null;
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

// A size is rounded up: given back to the part, it must still hold its words
const r1up = v => Math.ceil(v * 10 - 0.01) / 10 || 0;
const rounded = r => ({ x: r1(r.x), y: r1(r.y), w: r1up(r.w), h: r1up(r.h) });

const LOOKS = ['size', 'color', 'background', 'hidden', 'order'];
// What of a part the person set
const setOf = edit => [...(edit.dx !== undefined || edit.dy !== undefined ? ['position'] : []), ...(edit.w !== undefined || edit.h !== undefined ? ['dimensions'] : []), ...LOOKS.filter(k => edit[k])];
const looksOf = edit => Object.fromEntries(LOOKS.filter(k => edit[k]).map(k => [k, edit[k]]));

// The parts inside a copy, told by where they are rendered in it. Call inside atTop
const told = (v, copy, list, prefix) => list.flatMap(({ of, add, inner, text, ...edit }, i) => {
  const key = `${prefix}/${i}`, e = v.inner.get(key), src = v.el.get(of);
  if (!e || !src) return [];
  const r = measure(v, e), c = measure(v, copy);
  return [{ name: nameOf(v, src), selector: of, quote: v.quote.get(src), ...(add && { add }), set: [...setOf(edit), ...(text !== undefined ? ['text'] : [])],
    at: rounded({ x: r.x - c.x, y: r.y - c.y, w: r.w, h: r.h }), ...looksOf(edit), ...(text !== undefined && { text }), ...(inner && { inside: told(v, copy, inner, key) }) }];
});

// The work as the layer holds it, which is all that is loaded again, with the words of every part it names
function workOf(st) {
  const quotes = {};
  const note = key => {
    const v = Object.values(views).find(x => x.el.has(key));
    if (v && !key.startsWith('copy:')) quotes[key] = v.quote.get(v.el.get(key));
  };
  for (const m of ['edits', 'reach', 'marks']) for (const map of Object.values(st[m])) Object.keys(map).forEach(note);
  Object.keys(st.wordFrom).forEach(note);
  // Also the parts that are only named: who gave something, and whom a reach names
  for (const map of Object.values(st.marks)) for (const marks of Object.values(map)) Object.values(marks).forEach(x => note(giverOf(x)));
  Object.values(st.wordFrom).forEach(x => note(giverOf(x)));
  for (const map of Object.values(st.reach)) for (const reach of Object.values(map)) reach.which.forEach(note);
  for (const shared of Object.values(st.shared)) shared.wordScope?.which.forEach(note);
  for (const map of Object.values(st.stacks)) for (const [parent, keys] of Object.entries(map)) [parent, ...keys].forEach(note);
  Object.keys(st.shared).forEach(note);
  const walk = list => { for (const c of list) { note(c.of); walk(c.inner || []); } };
  walk(st.copies);
  const all = Object.values(views);
  return { views: Object.fromEntries(all.map(v => [v.name, { width: v.width, height: v.height }])), state: st, quotes,
    seen: Object.fromEntries(all.map(v => [v.name, untouched(v, st)])) };
}

// What one view holds of the work `st`, which its frame has to show
function shown(v, st) {
  const keys = [...new Set([...Object.keys(st.edits[v.name] || {}), ...Object.keys(st.reach[v.name] || {}), ...Object.keys(st.shared), ...v.copies.map(e => v.key.get(e))])].filter(k => v.el.has(k)).sort();
  // A reach alone says nothing about a view where nothing was changed
  const said = key => { const sh = sharedOf(st, key) || {}; return ['text', 'note', 'keep'].some(k => sh[k] !== undefined) || sh.wordScope?.say || reachOf(st, key, 'scope', v.name)?.say || editOf(st, v.name, key) || key.startsWith('copy:'); };
  const named = k => ({ name: nameOf(v, v.el.get(k)), selector: k });
  const parts = atTop(v, () => keys.filter(said).map(key => {
    const e = v.el.get(key), edit = editOf(st, v.name, key) || {}, shared = sharedOf(st, key) || {};
    const set = [...(e.originalPart ? ['copy'] : []), ...setOf(edit), ...['text', 'note', 'keep'].filter(k => shared[k] !== undefined)];
    const p = { name: nameOf(v, e), selector: key, quote: v.quote.get(e), set, from: rounded(v.base.get(e)), to: rounded(measure(v, e)) };
    const inner = e.originalPart && st.copies.find(c => `copy:${c.id}` === key)?.inner;
    if (inner) { set.push('inside'); p.inside = told(v, e, inner, key); }
    if (e.originalPart) p.copyOf = named(v.key.get(e.originalPart));
    Object.assign(p, looksOf(edit));
    for (const k of ['text', 'note', 'keep']) if (shared[k] !== undefined) p[k] = shared[k];
    const group = v.groupOf.get(e), scope = reachOf(st, key, 'scope', v.name), words = shared.wordScope;
    if (group && (scope || words)) {
      const reach = ({ mode, which, say }, missed) => ({ scope: mode, which: mode === 'some' ? numbers(v, key, which) : [], say, ...(missed.length && { notFollowed: missed.map(named) }) });
      p.group = { name: group.name, number: group.keys.indexOf(key) + 1, count: group.keys.length, ...(scope && reach(scope, stayed(v, st, key))), ...(words && { words: reach(words, wordsStayed(v, st, key)) }) };
    }
    return p;
  }));
  const stacks = Object.entries(st.stacks[v.name] || {}).filter(([parent]) => v.el.has(parent)).map(([parent, order]) => ({ ...named(parent), order }));
  return { width: v.width, height: v.height, parts, ...(stacks.length && { stacks }) };
}

// For the agent: the differences only, read from what the frames really render. Beside it `work`, and a
// check value over both
function result() {
  const st = settled();
  const out = { format: 'edit-layer', version: 4, id: settings.id, page: pageId };
  if (settings.rev !== undefined) out.rev = settings.rev;
  out.views = {};
  for (const v of Object.values(views)) {
    // A view that is not shown may stand as it was before the last change
    const temporary = gesture?.was || before;
    if (temporary || v !== cur()) apply(v, st);
    out.views[v.name] = shown(v, st);
    if (temporary) apply(v);
  }
  out.comments = st.comments.map(c => {
    const o = { view: c.view, shape: c.shape, ...rounded(boxOf(c)), text: c.text };
    if (c.shape === 'arrow' || c.shape === 'line') { o.start = { x: r1(c.x), y: r1(c.y) }; o.end = { x: r1(c.x + c.w), y: r1(c.y + c.h) }; }
    o.touches = c.touches; o.near = c.near;
    return o;
  });
  out.work = workOf(st);
  out.check = hashOf(JSON.stringify(out));
  return out;
}
const boxOf = c => ({ x: Math.min(c.x, c.x + c.w), y: Math.min(c.y, c.y + c.h), w: Math.abs(c.w), h: Math.abs(c.h) });
// Sets the left, top, width or height of a block's box; an arrow or a line keeps its direction
function setBox(c, key, value) {
  const box = boxOf(c);
  if (key === 'x' || key === 'y') return void (c[key] = r1(c[key] + value - box[key]));
  const from = key === 'w' ? 'x' : 'y', back = c[key] < 0, size = Math.max(0, value);
  c[key] = r1(back ? -size : size);
  c[from] = r1(box[from] + (back ? size : 0));
}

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

/* ---------- work that comes in ---------- */

// The most that is loaded, and so the most that can be made
const MOST = { comments: 200, copies: 500, deep: 5, words: 5000 };
const fitsIn = (list, level = 0) => list.length <= MOST.copies && level <= MOST.deep && list.every(c => !c.inner || fitsIn(c.inner, level + 1));
const isStr = (v, max) => typeof v === 'string' && v.length <= max;
const HEX = v => /^#[0-9a-f]{6}$/i.test(v);
// What came through a group: from which part, with '!' where it was not taken
const FROM = x => isStr(x, 2001) && !!giverOf(x);
const isReach = r => isObj(r) && ['one', 'some', 'all'].includes(r.mode) && Array.isArray(r.which) && r.which.length <= 2000 && r.which.every(k => isStr(k, 2000)) && isStr(r.say, 5000);
// What a part and the words of a part may hold
const FIELDS = { dx: num, dy: num, w: num, h: num, size: v => num(v) && v > 0 && v <= 1000, color: HEX, background: HEX, hidden: v => v === true, order: Number.isInteger };
const SHARED = { text: v => isStr(v, 5000), note: v => isStr(v, 5000), keep: v => v === true, wordScope: isReach };

// Reads the `work` of a result and nothing else of it, all of it checked, and nothing here is changed.
// Returns the state, what differs from this page, and what of it cannot be applied here. `spare` is a
// frame for a tablet view that the page does not have yet
function inspect(r, spare) {
  const fail = key => { throw new Error(t(key)); };
  const need = x => { if (!x) fail('badJson'); return x; };
  if (isObj(r) && r.format === 'edit-layer' && [1, 2, 3].includes(r.version)) fail('oldVersion');
  need(isObj(r) && r.format === 'edit-layer' && r.version === 4);
  if (!samePage(r.id)) fail('otherPage');
  const work = need(isObj(r.work) && r.work), from = need(isObj(work.state) && work.state), quotes = need(isObj(work.quotes) && work.quotes);
  const at = name => (name === 'tablet' && spare) || (Object.hasOwn(views, name) ? views[name] : null);
  need(isObj(work.views) && PER_VIEW.every(m => isObj(from[m]) && Object.keys(from[m]).every(n => Object.hasOwn(work.views, n) && isObj(from[m][n]))));
  need(isObj(from.shared) && isObj(from.wordFrom) && Array.isArray(from.comments) && from.comments.length <= MOST.comments && Array.isArray(from.copies) && from.copies.length <= MOST.copies);

  // How this page differs from the one the work was made on
  const differs = [], lost = [], { check, ...rest } = r;
  if (check !== hashOf(JSON.stringify(rest))) differs.push(t('byHand'));
  const said = x => x === undefined || x === '' ? '–' : String(x).slice(0, 40);
  if (String(r.rev ?? '') !== String(settings.rev ?? '')) differs.push(t('diffRev', { theirs: said(r.rev), mine: said(settings.rev) }));
  const older = !isObj(r.page) || r.page.hash !== pageId.hash;
  if (older) differs.push(t('olderPage'));
  for (const [name, size] of Object.entries(work.views)) {
    const v = need(at(name));
    need(isObj(size) && num(size.width) && num(size.height));
    if (size.width !== v.width || size.height !== v.height) differs.push(t('diffView', { view: viewName(name), theirs: `${size.width} × ${size.height}`, mine: `${v.width} × ${v.height}` }));
  }
  // A tablet view that was only switched on here, and holds nothing, is not missed
  for (const v of Object.values(views)) if (!Object.hasOwn(work.views, v.name) && !(v.added && !viewWork(state, v.name))) differs.push(t('diffGone', { view: viewName(v.name) }));

  const first = Object.values(views)[0];
  const tagOf = selector => selector.match(/([a-z][\w-]*)(?::nth-of-type\(\d+\))?$/i)?.[1];
  // A part by its selector, its words still the same; else by the words alone, among `among`
  const find = (v, selector, among, quiet) => {
    need(isStr(selector, 2000));
    const quote = own(quotes, selector), inside = x => !among || (x !== among && among.contains(x));
    need(isStr(quote, 100));
    const e = v.el.get(selector);
    if (e && !e.originalPart && v.quote.get(e) === quote && inside(e)) return e;
    const same = quote ? [...v.base.keys()].filter(x => v.key.has(x) && !x.originalPart && v.quote.get(x) === quote && x.localName === tagOf(selector) && inside(x)) : [];
    if (same.length === 1) return same[0];
    if (!quiet) lost.push(`${viewName(v.name)}, ${t(e ? 'changedText' : 'missing', { name: quote || selector })}`);
    return null;
  };
  const fields = (q, table, skip = []) => Object.fromEntries(Object.entries(need(isObj(q) && q)).filter(([k]) => !skip.includes(k)).map(([k, val]) => [k, need(Object.hasOwn(table, k) && table[k](val)) && val]));
  const st = empty();
  for (const name of Object.keys(work.views)) for (const m of PER_VIEW) st[m][name] = {};
  const inner = (v, source, list, level) => {
    need(Array.isArray(list) && list.length <= MOST.copies && level <= MOST.deep);
    return list.flatMap(q => {
      const item = fields(q, { ...FIELDS, text: SHARED.text }, ['of', 'add', 'inner']), e = find(v, q.of, source);
      if (!e) return [];
      need(q.inner === undefined || q.add === true);
      if (!offered(v, e, 'boxed')) { lost.push(`${viewName(v.name)}, ${t('notHere', { name: nameOf(v, e) })}`); return []; }
      const within = q.inner === undefined ? [] : inner(v, e, q.inner, level + 1);
      return [{ of: v.key.get(e), ...(q.add === true && { add: true }), ...item, ...(within.length && { inner: within }) }];
    });
  };
  const copies = new Map();
  for (const c of from.copies) {
    need(isObj(c) && Number.isInteger(c.id) && c.id > 0 && c.id < 1e6 && !copies.has(`copy:${c.id}`) && Object.hasOwn(work.views, c.view));
    const v = at(c.view), e = find(v, c.of);
    copies.set(`copy:${c.id}`, e ? c.view : null);
    if (!e || e === v.doc.body) continue;
    if (!offered(v, e, 'boxed')) { lost.push(`${viewName(v.name)}, ${t('notHere', { name: nameOf(v, e) })}`); continue; }
    const within = c.inner === undefined ? [] : inner(v, e, c.inner, 0);
    st.copies.push({ id: c.id, view: c.view, of: v.key.get(e), ...(within.length && { inner: within }) });
  }
  // The key that a part has here, or null: a copy by its number, anything else by selector and words
  const keyIn = (v, key, name) => {
    if (/^copy:\d+$/.test(key)) { need(copies.has(key) && (!name || copies.get(key) === null || copies.get(key) === name)); return copies.get(key) && key; }
    const e = find(v, key);
    if (!e || offered(v, e, 'boxed')) return e && v.key.get(e);
    lost.push(`${viewName(v.name)}, ${t('notHere', { name: nameOf(v, e) })}`);
    return null;
  };
  // Another part of the group of `key` that the work only names: found again, or gone
  const mate = (v, key, named) => {
    const e = find(v, named, null, true), group = v.groupOf.get(v.el.get(key));
    return e && group && v.groupOf.get(e) === group ? v.key.get(e) : null;
  };
  const orphans = new Set();   // parts whose giver is not here: what they have is their own now
  const giver = (v, key, mark) => {
    const from = mate(v, key, giverOf(mark));
    if (from) return mark.startsWith('!') ? `!${from}` : from;
    if (!mark.startsWith('!')) orphans.add(nameOf(v, v.el.get(key)));
  };
  const reachHere = (v, key, q) => ({ mode: q.mode, which: q.which.map(k => mate(v, key, k)).filter(Boolean), say: q.say });
  const take = (map, key, value) => { if (Object.hasOwn(map, key)) lost.push(t('missing', { name: quotes[key] || key })); else map[key] = value; };
  for (const name of Object.keys(work.views)) {
    const v = at(name);
    for (const [key, q] of Object.entries(from.edits[name] || {})) {
      const edit = fields(q, FIELDS), now = keyIn(v, key, name);
      if (!now) continue;
      // What no act could have made: asked of the part, for a duplicate of the part it was made of
      const copy = /^copy:/.test(now), e = copy ? v.el.get(st.copies.find(c => `copy:${c.id}` === now)?.of) : v.el.get(now);
      for (const k of ['size', 'color', 'background', 'hidden']) if (e && edit[k] !== undefined && !may(v, e, k, copy)) {
        delete edit[k];
        lost.push(`${viewName(name)}, ${t('notFor', { name: nameOf(v, e) })}`);
      }
      if (Object.keys(edit).length) take(st.edits[name], now, edit);
    }
    for (const [key, q] of Object.entries(from.reach[name] || {})) {
      need(isReach(q));
      const now = keyIn(v, key, name);
      if (now) take(st.reach[name], now, reachHere(v, now, q));
    }
    for (const [key, q] of Object.entries(from.marks[name] || {})) {
      const marks = fields(q, Object.fromEntries(Object.keys(FIELDS).map(k => [k, FROM]))), now = keyIn(v, key, name);
      if (now) put(st.marks[name], now, Object.fromEntries(Object.entries(marks).map(([k, x]) => [k, giver(v, now, x)]).filter(([, x]) => x)));
    }
    for (const [key, list] of Object.entries(from.stacks[name] || {})) {
      need(Array.isArray(list) && list.length <= 2000 && list.every(k => isStr(k, 2000)));
      const parent = keyIn(v, key, name);
      if (!parent) continue;
      // Only a drawing has an order of its own that the layer changes
      if (v.el.get(parent) && isSvg(v.el.get(parent))) take(st.stacks[name], parent, list.filter(k => !v.el.has(k) || offered(v, v.el.get(k), 'boxed')).map(k => keyIn(v, k, name)).filter(k => k && !/^copy:\d+$/.test(k)));
      else lost.push(`${viewName(v.name)}, ${t('orderHere', { name: nameOf(v, v.el.get(parent)) })}`);
    }
  }
  for (const [key, q] of Object.entries(from.shared)) {
    const value = fields(q, SHARED), now = keyIn(first, key);
    if (now) take(st.shared, now, value.wordScope ? { ...value, wordScope: reachHere(first, now, value.wordScope) } : value);
  }
  for (const [key, mark] of Object.entries(from.wordFrom)) {
    const now = (need(FROM(mark)), keyIn(first, key)), here = now && giver(first, now, mark);
    if (here) take(st.wordFrom, now, here);
  }
  const listed = (key, names) => [...[...names].slice(0, 6).map(name => t(key, { name })), ...(names.size > 6 ? [t('more', { n: names.size - 6 })] : [])];
  differs.push(...listed('orphan', orphans));
  // On another version of the page, repeats that only their place tells apart can have changed places unseen
  if (older) differs.push(...listed('byPlace', new Set(Object.keys(work.views).flatMap(name => {
    const v = at(name);
    return [...Object.keys(st.edits[name]), ...Object.keys(st.shared)].flatMap(key => {
      // Also the last one left of a group, which is no group any more
      const e = v.el.get(key), repeat = e && key.includes(' > ') && (v.groupOf.has(e) || e.matches('[data-edit-group]') || own(st.reach[name], key) || st.shared[key]?.wordScope);
      return repeat ? [nameOf(v, e)] : [];
    });
  }))));
  const ids = new Set(), names = list => Array.isArray(list) && list.length <= 20 && list.every(x => isStr(x, 2000));
  for (const c of from.comments) {
    need(isObj(c) && Number.isInteger(c.id) && !ids.has(c.id) && Object.hasOwn(work.views, c.view) && SHAPES.includes(c.shape) && [c.x, c.y, c.w, c.h].every(num) && isStr(c.text, 5000));
    ids.add(c.id);
    // On the same version of the page a block keeps its names; else they are taken anew
    st.comments.push({ id: c.id, view: c.view, shape: c.shape, x: c.x, y: c.y, w: c.w, h: c.h, text: c.text, ...(!older && names(c.touches) && names(c.near) && { touches: [...c.touches], near: [...c.near] }) });
  }
  // What this page cannot show exactly is not taken. Measured on the untouched page
  for (const name of Object.keys(work.views)) {
    const v = at(name);
    apply(v, empty());
    for (const [key, edit] of Object.entries(st.edits[name])) {
      const e = v.el.get(key);
      if (!e) continue;
      const moves = edit.dx !== undefined || edit.dy !== undefined, sizes = edit.w !== undefined || edit.h !== undefined, can = moves || sizes ? able(v, e) : null;
      if (moves && !can.move) { delete edit.dx; delete edit.dy; }
      if (sizes && !can.size) { delete edit.w; delete edit.h; }
      if (can && ((moves && !can.move) || (sizes && !can.size))) lost.push(`${viewName(name)}, ${t('inexact', { name: nameOf(v, e) })}`);
    }
  }
  const elsewise = new Set();   // views that do not lie as they did
  const moved = Object.keys(work.views).flatMap(name => { const out = otherThanSeen(at(name), st, isObj(work.seen) && work.seen[name]); if (out.length) elsewise.add(name); return out; });
  differs.push(...moved.slice(0, 4), ...(moved.length > 4 ? [t('more', { n: moved.length - 4 })] : []));
  // Words that the page does not take, also inside copies, are not part of what is taken
  for (const name of Object.keys(work.views)) {
    const v = at(name);
    apply(v, st);
    // What cannot be made is left out: a duplicate, or what a duplicate holds
    for (const { list, item, src } of v.unkept) {
      if (list) { list.splice(list.indexOf(item), 1); lost.push(t('missing', { name: nameOf(v, src) })); continue; }
      const key = `copy:${item.id}`;
      st.copies.splice(st.copies.indexOf(item), 1);
      for (const m of PER_VIEW) delete st[m][name][key];
      delete st.shared[key];
      lost.push(t('copyHere', { name: nameOf(v, v.el.get(item.of)) }));
    }
    if (v.unkept.length) apply(v, st);
    for (const key of v.unwritten) {
      const holder = v.item.get(key) || st.shared[key];
      if (holder?.text === undefined) continue;
      delete holder.text;
      lost.push(t('wordsHere', { name: nameOf(v, v.item.has(key) ? v.source.get(v.inner.get(key)) : v.el.get(key)) }));
    }
  }
  // The last gate: what the page shows, against what the result says it showed
  const other = [];
  for (const name of Object.keys(work.views)) {
    const v = at(name);
    apply(v, st);
    const off = looksOther(isObj(r.views) && r.views[name], shown(v, st), name);
    if (off.length) elsewise.add(name);
    other.push(...off);
    if (v !== spare) apply(v);
  }
  differs.push(...other.slice(0, 6), ...(other.length > 6 ? [t('more', { n: other.length - 6 })] : []));
  // What lies around a comment block there is named anew
  for (const c of st.comments) if (elsewise.has(c.view)) { delete c.touches; delete c.near; }
  return { state: st, differs, lost, spare, raw: asKept(r) };
}

// The parts, and those inside copies, that are not where, as large or worded as `said` has them
function looksOther(said, now, name) {
  const list = x => (Array.isArray(x) ? x.filter(isObj) : []);
  const box = b => (isObj(b) ? `${b.w} × ${b.h} @ ${b.x}, ${b.y}` : '–');
  const far = (a, b) => !a || !b || ['x', 'y', 'w', 'h'].some(k => !(Math.abs(a[k] - b[k]) <= 0.501));
  const out = [];
  const walk = (theirs, mine, at) => {
    const left = [...mine];
    for (const p of theirs) {
      const i = left.findIndex(q => q.selector === p.selector), q = i < 0 ? null : left.splice(i, 1)[0];
      if (q && !far(p[at], q[at]) && p.text === q.text) walk(list(p.inside), list(q.inside), 'at');
      else out.push(t('looksOther', { view: viewName(name), name: String(p.name ?? p.selector).slice(0, 60), theirs: box(p[at]), mine: box(q?.[at]) }));
    }
    for (const q of left) out.push(t('looksOther', { view: viewName(name), name: q.name, theirs: box(null), mine: box(q[at]) }));
  };
  walk(list(isObj(said) && said.parts), now.parts, 'to');
  return out;
}

// A frame for a tablet view that is not yet part of the work
async function spareView() {
  const v = { name: 'tablet', width: 768, height: 1024, added: true };
  await openView(v);
  return v;
}
function adopt(v) {
  if (!v) return;
  if (views.tablet) return void (views.tablet === v || v.frame.remove());
  const idle = JSON.stringify(state) === last;
  views.tablet = v;
  fillViews(state);
  if (idle) last = JSON.stringify(state);
  remember('tablet', '1');
  viewButtons();
}
// The widths that the work names are the ones it was made in, the tablet frame among them
function inspectIn(r, spare) {
  const named = isObj(r?.work?.views) ? Object.keys(r.work.views) : [];
  among = [...Object.values(views), ...(spare ? [spare] : [])].filter(v => named.includes(v.name));
  try { return inspect(r, spare); } finally { among = null; }
}
// Reads a result; a tablet frame that it needs is made first, and dropped again where it is refused
async function read(r) {
  const spare = !views.tablet && !picture && isObj(r?.work?.views) && Object.hasOwn(r.work.views, 'tablet') ? await spareView() : null;
  try {
    const out = inspectIn(r, spare), all = [...new Set([...Object.values(views), ...(spare ? [spare] : [])])];
    if (!unsettled(all).length) return out;
    await fontsThere(all);
    return inspectIn(r, spare);
  } catch (e) { spare?.frame.remove(); throw e; }
}

// One question at a time, and nothing can be edited while it is open. An answer that returns false
// leaves it open
function question(title, lines, choices) {
  stopGesture();
  if (!$.edit.hidden) $.edit.blur();
  held = true;
  for (const e of [$.header, $.main]) e.inert = true;
  $.question.hidden = false;
  $.questionTitle.textContent = title;
  $.questionList.replaceChildren(...lines.map(x => h('li', { textContent: x })));
  $.choices.replaceChildren(...choices.map(([key, act]) => h('button', { type: 'button', className: 'line', textContent: t(key), onclick: async () => {
    if (await act() === false) return;
    held = false;
    for (const e of [$.header, $.main]) e.inert = false;
    $.question.hidden = true;
    const found = waiting;
    waiting = null;
    if (!found || conflict || locked) return;
    if (found.file !== undefined) return clash(found);
    try { const raw = localStorage.getItem(KEY()); if (storedElsewhere(raw)) clash({ raw }); } catch (e) { storageFailed(); }
  } })));
  say([title, ...lines].join(' '));
}

function use(out) {
  setBefore(false); commit();
  adopt(out.spare);
  state = fillViews(out.state); sel = block = null; many = []; asking = null; orderNote = sizeNote = null;
  applyAll();
}
const asKept = r => JSON.stringify({ result: r });
const noRoom = () => { report(t('noRoom'), [], true); return false; };
// Takes work that was read, once the work on screen, and what of it would not be applied, are surely kept
function takeIn(out) {
  commit();
  if (!blank(state) && !putAside(asKept(result()))) return noRoom();
  if (out.lost.length && !putAside(out.raw)) return noRoom();
  // The file holds all of it: only a part is taken, so the file is left until the person chooses again
  if (out.lost.length && handle) leaveFile();
  use(out); done();
  report(t(out.lost.length ? 'loadedPart' : 'loaded'), out.lost, out.lost.length > 0);
}
const clean = out => !out.differs.length && !out.lost.length;

async function load(text) {
  try {
    let r;
    try { r = JSON.parse(text.length > 2e7 ? '' : text); } catch (e) { throw new Error(t('badJson')); }
    const out = await read(r);
    if (clean(out)) return void takeIn(out);
    question(t('differs'), [...out.differs, ...out.lost], [['takeOther', () => takeIn(out)], ['keepMine', () => out.spare?.frame.remove()]]);
  } catch (e) { report(t('refused', { reason: e.message }), [], true); }
}

/* ---------- keeping and handing over ---------- */

const KEY = () => `edit-layer:${location.pathname}:${settings.keyId}:${settings.rev ?? ''}`;
let version = 0, savedVersion = 0, handed = null, handle = null, writing = false, timer, hadFile = false;
let seen = null;       // revision of the stored work that this page knows
let lastFile = null;   // what this page last wrote to the chosen file
let written = null;    // the last text this page wrote to any file, also before a reload
let conflict = null;   // other work met in storage or in the file; nothing is written until the person chooses
let waiting = null;    // such work met while another question was open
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
  if (conflict || locked) { if (kept) { kept = false; unsaved(); } return; }
  try {
    const raw = localStorage.getItem(KEY());
    if (storedElsewhere(raw)) return clash({ raw });
    const rev = `${Date.now()}-${Math.random()}`;
    const text = JSON.stringify({ rev, result: JSON.parse(latest) });
    localStorage.setItem(KEY(), text);
    // Kept is what was read back
    if (localStorage.getItem(KEY()) !== text) throw new Error('not kept');
    seen = rev; storageBad = false; $.storage.hidden = true;
    kept = true; unsaved();
  } catch (e) { storageFailed(); }
}
// Handed over is what was copied or saved, all of that text, however it is spaced: [its hash, when, how]
// A page that gives no date of its own has the time it was loaded: that is no other version, its hash tells
const markOf = text => {
  if (!text) return text;
  const { check, page, ...rest } = JSON.parse(text);
  return hashOf(JSON.stringify([rest, page?.hash]));
};
const isHanded = () => !!handed && handed[0] === markOf(latest);
const handedText = () => `${kept ? `${t('keptHere')} ` : ''}${t(handed[2], { time: new Date(handed[1]).toLocaleTimeString(lang || [], { hour: '2-digit', minute: '2-digit' }) })}`;
function handOver(text, how) {
  handed = [markOf(text), Date.now(), how];
  remember('handed', JSON.stringify(handed));
}
// No file is being written: say whether the work was handed over, and where it is meanwhile
const unsaved = () => {
  if (handle || (hadFile && !handed)) return;
  status(isHanded() ? handedText() : t(kept ? 'kept' : 'notYet'));
};
const remember = (part, value) => { try { localStorage.setItem(`${KEY()}:${part}`, value); } catch (e) { storageFailed(); } };
function status(text, bad) { $.status.textContent = text; $.status.className = bad ? 'bad' : 'small'; }

// Other work where this page would write. Nothing is written until the person has chosen
function clash(found) {
  kept = false; unsaved();
  if (held) return void (waiting = found);
  conflict = found;
  clearTimeout(timer);
  if (handle) status(t('notSaved', { reason: t('clashShort') }), true);
  question(t('clash'), [t('clashChoices')], [['takeOther', () => resolve(true)], ['keepMine', () => resolve(false)], ['close', leave]]);
}
const leaveFile = () => { handle = null; lastFile = written = null; status(t('fileLeft', { save: t('save') }), true); };
// Both stay as they are, and this tab writes there no more
function leave() {
  const { file } = conflict;
  conflict = null;
  if (file === undefined) { locked = true; report(t('leftStored'), [], true); } else leaveFile();
  latest = ''; changed(); render();
}
// The first question names no work, so it is answered with what is there then. What the second one lists
// is what it is about: `shown` says that it was that one that was answered
async function resolve(takeOther, shown) {
  if (!conflict) return;
  commit();
  let raw, file;
  // What is there now, where it is no longer what the question was about
  const newer = async () => {
    try {
      if (file === undefined) { const now = localStorage.getItem(KEY()); return now === null || now === raw ? null : { raw: now }; }
      const now = handle ? await (await handle.getFile()).text() : file;
      return now === file ? null : { file: now };
    } catch (e) { return null; }   // unreadable: the next write meets it
  };
  const again = found => { conflict = null; waiting = found; report(t('newerWork'), [], true); };
  ({ raw, file } = conflict);
  const since = await newer();
  if (since && shown) return again(since);
  if (since) ({ raw, file } = conflict = since);
  let out, other;
  try {
    if (takeOther) out = await read(file !== undefined ? JSON.parse(file) : JSON.parse(raw).result);
    else try { other = file !== undefined ? asKept(JSON.parse(file)) : raw; } catch (e) { other = file; }
  } catch (e) { report(t('refused', { reason: e.message }), [], true); return false; }
  const settle = () => {
    if (raw !== undefined) seen = revisionOf(raw);
    if (file !== undefined) lastFile = file;
    conflict = null; latest = ''; savedVersion = -1;
    commit(); changed(); render();
  };
  if (!takeOther) {
    // What gives way is set aside first
    if (!putAside(other)) return noRoom();
    return settle();
  }
  const take = async () => {
    const found = await newer();
    if (found) { out.spare?.frame.remove(); return again(found); }
    commit();
    if (!blank(state) && !putAside(asKept(result()))) return noRoom();
    if (out.lost.length && !putAside(out.raw)) return noRoom();
    use(out);
    if (out.lost.length && handle) leaveFile();
    settle(); done();
    if (out.lost.length) report(t('loadedPart'), out.lost, true);
  };
  if (clean(out)) return take();
  const drop = () => out.spare?.frame.remove();
  question(t('differs'), [...out.differs, ...out.lost], [['takeOther', take], ['keepMine', () => { drop(); return resolve(false, true); }], ['close', () => { drop(); leave(); }]]);
  return false;
}

// Call after every change; does nothing when the result is still the same
let awaiting = false;
function changed() {
  const now = JSON.stringify(result()), all = Object.values(views);
  if (!awaiting && unsettled(all).length) { awaiting = true; fontsThere(all).then(() => { awaiting = false; changed(); render(); }); }
  if (now === latest) return;
  latest = now;
  version++;
  // What was said about the last action is over; a warning stays
  if ($.message.className !== 'bad') { $.message.textContent = ''; $.lost.replaceChildren(); }
  keepLocally();
  if (!kept) unsaved();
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
    return !(r.format === 'edit-layer' && r.version === 4 && samePage(r.id) && blank(r.work.state)) && JSON.stringify(r) !== latest;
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
  // No browser can lock other programs out: read once more, and say so where the file is not what was written
  const after = await read();
  if (after !== text) { clash({ file: after }); return false; }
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
      savedVersion = v;
      handOver(text, 'atSave');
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
// Saving and copying wait for fonts that still load, 3 s at the most, and the button shows it. Then the
// result is made anew
async function whenSettled(button) {
  const all = Object.values(views);
  if (unsettled(all).length) {
    button.disabled = true; button.setAttribute('aria-busy', 'true');
    await fontsThere(all);
    button.disabled = false; button.removeAttribute('aria-busy');
  }
  changed();
}
async function pickFile() {
  if (commit()) { changed(); render(); }
  if (conflict) return;
  let picked;
  try {
    // With an id the dialog opens in the folder last chosen for it; an id holds at most 32 of these characters
    picked = await window.showSaveFilePicker({ id: settings.id.replace(/[^\w-]/g, '_').slice(0, 32), suggestedName: fileName(), types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }] });
  } catch (e) {
    if (e?.name !== 'AbortError') status(t('notSaved', { reason: e?.message || '?' }), true);
    return;
  }
  $.where.hidden = true;
  await whenSettled($.save);
  handle = picked; status(t('pending'));
  savedVersion = -1; lastFile = null; hadFile = true; remember('file', '1'); write();
}
async function copy() {
  if (commit()) { changed(); render(); }
  let text = latest;
  const settled = async () => { await whenSettled($.copy); return text = latest; };
  try {
    // A click opens the clipboard for a moment only, so it is handed the text before that is ready
    if (unsettled(Object.values(views)).length) await navigator.clipboard.write([new ClipboardItem({ 'text/plain': settled().then(x => new Blob([x], { type: 'text/plain' })) })]);
    else await navigator.clipboard.writeText(text);
    handOver(text, 'atCopy'); status(handedText());
    $.outwrap.hidden = true; report(t('copied')); wordless(true);
  } catch (e) {
    await settled();
    $.outwrap.hidden = false; $.out.value = text; $.out.focus(); $.out.select(); report(t('copyFail'), [], true); wordless(true);
  }
}
async function download() {
  if (commit()) { changed(); render(); }
  await whenSettled($.download);
  const url = URL.createObjectURL(new Blob([JSON.stringify(JSON.parse(latest), null, 1) + '\n'], { type: 'application/json' }));
  const a = h('a', { href: url, download: fileName() });
  root.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  handOver(latest, 'atSave'); status(handedText());
  report(t('downloaded', { name: a.download }));
  wordless(true);
}

// Work that did not fit the page: every copy is kept, also over several changes of the page
const setAside = () => { try { const a = JSON.parse(localStorage.getItem(`${KEY()}:unread`) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
// True only once the browser surely holds it
function putAside(raw) {
  try {
    const all = setAside();
    if (!all.includes(raw)) localStorage.setItem(`${KEY()}:unread`, JSON.stringify([...all, raw]));
    if (!setAside().includes(raw)) return false;
  } catch (e) { return false; }
  $.setAside.hidden = false;
  return true;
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
  while (e.parentElement && e.parentElement !== v.doc.body && !e.originalPart && ((e.localName !== 'a' && e.matches(INLINE)) || e.localName === 'tspan') && textual(e.parentElement)) e = e.parentElement;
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

// What the person wrote about a part, their own words on its reach among it
const noteOf = key => { const sh = sharedOf(state, key) || {}; return [sh.note, reachOf(state, key, 'scope')?.say, sh.wordScope?.say].filter(Boolean).join(' · '); };
const notes = () => [...new Set([...Object.keys(state.shared), ...Object.keys(state.reach[view])])].filter(k => noteOf(k) && cur().el.has(k));
const chosen = () => (many.length ? many : sel ? [sel] : []).filter(k => cur().el.has(k));
const askedScope = () => (asking && asking === sel && reachOf(state, asking, askKind)) || null;

// Keeps a box of w by h inside the canvas
const inside = (x, y, w, ht) => ({ left: `${Math.max(2, Math.min(cur().width * z - w - 2, x))}px`, top: `${Math.max(2, Math.min(cur().height * z - ht - 2, y))}px` });
// A top for something `ht` high that keeps it off the bars, in the canvas's pixels
const between = (seen, y, ht) => Math.max(seen.from * z, Math.min(seen.to * z - ht, y));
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
  // Said at a part that was changed or copied, when the boxes around it no longer let all of it through
  const cut = e && !before && !gesture && !sliding && !boxless(e) && (e.originalPart || editOf(state, view, sel)) && atTop(v, () => {
    const all = measure(v, e), seen = uncut(v, e);
    return !seen || seen.w < all.w - 1 || seen.h < all.h - 1;
  });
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
    // A label stays with what is seen of its block, and goes with it out of sight
    // A bar does not cover a block that was drawn on it: one at the top that the block reaches in the page,
    // one at the bottom that holds all of it
    const seen = seenOf(v, { left: tl.x / z, top: tl.y / z, width: box.w, height: box.h }, (p, r) =>
      r.top <= 0 ? box.y >= r.bottom - 1 : tl.y / z < r.top - 1);
    if (!seen) return shape;
    const piece = { x: seen.x * z, y: seen.y * z, w: seen.w * z, h: seen.h * z };
    const room = open ? { x: Math.min(Math.max(a.x, piece.x), piece.x + piece.w), y: Math.min(Math.max(a.y, piece.y), piece.y + piece.h), w: 180, h: 44 }
      : { x: piece.x + piece.w * inset, y: piece.y + piece.h * inset, w: piece.w * (1 - 2 * inset), h: piece.h * (1 - 2 * inset) };
    const full = `${t('block', { n: i + 1 })}${x.text ? ': ' + x.text : ''}`;
    const tag = h('div', { className: 'tag' }, h('span', { textContent: room.w < 70 ? String(i + 1) : full }));
    place(tag, room.x, room.y, room.w, Math.max(20, room.h));
    Object.assign(tag.style, inside(room.x, between(seen, room.y, Math.max(20, room.h)), room.w, Math.max(20, room.h)));
    const lines = Math.max(1, Math.floor((Math.max(20, room.h) - 8) / 16));
    tag.style.webkitLineClamp = lines; tag.style.maxHeight = `${lines * 16 + 4}px`;
    tags.push(tag);
    return shape;
  }));
  $.tags.replaceChildren(...tags);
  if (c) grip = at(c.x + c.w, c.y + c.h);
  $.grip.hidden = !grip || before;
  if (grip) place($.grip, grip.x - 8, grip.y - 8, 16, 16);
  $.marks.replaceChildren(...(before ? [] : notes()).map((key, i) => {
    const part = v.el.get(key), r = part.getBoundingClientRect(), seen = seenOf(v, r, p => !p.contains(part));
    if (!seen) return '';
    const m = h('button', { type: 'button', className: 'mark', textContent: i + 1, title: noteOf(key), tabIndex: -1 });
    Object.assign(m.style, inside(r.right * z - 10, between(seen, r.top * z - 16, 20), 24, 20));
    m.onclick = () => choose(key);
    return m;
  }));
  if (cut && seenOf(v, e.getBoundingClientRect(), p => !p.contains(e))) {
    const r = e.getBoundingClientRect(), line = h('div', { className: 'chip cut', textContent: t('cutOff') });
    $.marks.append(line);
    keepIn(line, r.left * z, r.bottom * z + 4);
  }
  const scope = askedScope();
  if (scope && !before && !gesture && !sliding) {
    const group = v.groupOf.get(e), reach = new Set([sel, ...covered(v, sel, scope)]);
    $.marks.append(...group.keys.filter(k => v.el.has(k)).map(k => {
      const at = v.el.get(k), r = at.getBoundingClientRect(), seen = seenOf(v, r, p => !p.contains(at));
      if (!seen) return '';
      const n = h('div', { className: reach.has(k) ? 'num on' : 'num', textContent: group.keys.indexOf(k) + 1 });
      Object.assign(n.style, inside(r.right * z - 26, between(seen, seen.y * z + 2, 20), 24, 20));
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

// Original and present box of a part, and its own move: 0 for a part that nobody moved
function geometry(e) {
  const v = cur(), from = rounded(v.base.get(e)), to = atTop(v, () => rounded(measure(v, e)));
  return { from, to, ...offset(v.key.get(e)) };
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
  const svg = isSvg(e);
  const words = !!e.textContent.trim(), shape = svg && !/^(text|tspan)$/.test(e.localName);
  const drawn = !svg && !!e.querySelector('svg');
  const style = x => v.win.getComputedStyle(x);
  $.colorLabel.hidden = !kinds.get(e)?.color;
  $.backgroundLabel.hidden = !kinds.get(e)?.background;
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
  const under = e && (e.originalPart || e).parentElement;
  $.parent.disabled = !under || under === v.doc.body || under === v.picture;
  partList();
  if (e) {
    const can = able(v, e);
    for (const k of ['x', 'y', 'dx', 'dy', 'dxSlider', 'dySlider']) $[k].disabled = !can.move;
    for (const k of ['w', 'h']) $[k].disabled = !can.size;
    const note = can.size && sizeNote?.key === sel ? sizeNote.text : '';
    $.cant.hidden = can.size && !note;
    $.cant.textContent = note || t(can.gone ? 'noBox' : !can.move ? 'cantMove' : can.turned ? 'cantSize' : 'cantLayout');
    for (const k of ['duplicate', 'front', 'behind', 'size', 'sizeSlider', 'color', 'background', 'text']) $[k].disabled = !!can.gone;
    const g = geometry(e), now = effective(v, state), edit = now.edits.get(sel) || {}, shared = sharedOf(state, sel) || {};
    const group = v.groupOf.get(e);
    for (const [kind, one, some, every] of [['scope', 'scopeOne', 'scopeSome', 'scopeAll'], ['wordScope', 'wordsOne', 'wordsSome', 'wordsAll']]) {
      const reach = reachOf(state, sel, kind), here = group?.keys.indexOf(sel) + 1;
      $[`${kind}Row`].hidden = !(reach && group);
      if (!reach || !group) continue;
      // Own words outrank the choice, so they stand in its place
      $[`${kind}Text`].textContent = reach.say ? t('scopeSay', { say: reach.say })
        : t(reach.mode === 'one' ? one : reach.mode === 'all' ? every : some, { n: group.keys.length, list: [...new Set([here, ...numbers(v, sel, reach.which)])].sort((a, b) => a - b).join(', ') });
    }
    const missed = [['stayed', before ? [] : stayed(v, state, sel)], ['wordsStayed', wordsStayed(v, state, sel)]].filter(([, list]) => list.length);
    $.stayed.hidden = !missed.length;
    $.stayed.textContent = missed.map(([key, list]) => t(key, { n: list.length, names: list.map(k => nameOf(v, v.el.get(k))).join(', ') })).join(' ');
    const held = orderNote?.key === sel ? orderNote : null;
    $.held.hidden = !held;
    if (held) {
      $.heldText.textContent = held.text ? held.text : held.holder ? t('held', { parent: nameOf(v, held.holder) }) : t('stuck');
      $.pickHolder.hidden = !held.holder;
      if (held.holder) $.pickHolder.textContent = t('pick', { name: nameOf(v, held.holder) });
    }
    const copy = !!e.originalPart;
    $.hide.hidden = $.home.hidden = $.gone.hidden = copy; $.drop.hidden = !copy;
    const css = v.win.getComputedStyle(e);
    $.name.textContent = nameOf(v, e);
    for (const k of ['x', 'y', 'w', 'h']) fill($[k], g.to[k]);
    // A slider takes the part from just off one side of the page to just off the other, seen from where
    // the page would put it, so the range stays while it moves. Further off, it stands at its end and the number tells the truth
    for (const [k, p, size] of [['dx', 'x', 'w'], ['dy', 'y', 'h']]) {
      const slider = $[`${k}Slider`];
      const home = g.to[p] - g[k], min = Math.min(0, Math.round(-g.to[size] - home)), max = Math.max(0, Math.round(v.page[size] + g.to[size] - home));
      slider.min = min; slider.max = max;
      slider.parentElement.style.setProperty('--at', max > min ? -min / (max - min) : 0);
      // Also while it has the focus, so that no key starts from an old place; not while it is held
      if (!sliding) slider.value = g[k];
      fill($[k], g[k]);
    }
    const textIt = writable(v, e);
    $.textLabel.hidden = !textIt;
    $.sizeLabel.hidden = !kinds.get(e)?.size;
    $.note.disabled = $.keep.disabled = !may(v, e, 'note');
    if (textIt) fill($.text, now.words.get(sel) ?? textOf(e));
    const size = edit.size ?? r1(parseFloat(css.fontSize));
    fill($.size, size); fill($.sizeSlider, size);
    const one = colours(v, e);
    fill($.color, edit.color ?? hex(one || (isSvg(e) ? css.fill : css.color), '#000000'));
    fill($.background, edit.background ?? hex(css.backgroundColor, '#ffffff'));
    $.hide.disabled = !!edit.hidden || !!can.gone;
    fill($.note, shared.note || '');
    $.keep.checked = !!shared.keep;
  }
  $.commentFields.hidden = !c || before;
  if (c) {
    fill($.shape, c.shape); fill($.commentText, c.text);
    for (const k of ['x', 'y', 'w', 'h']) fill($[`c${k}`], r1(boxOf(c)[k]));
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
  const note = notes().map((key, i) => [`${i + 1}. ${nameOf(v, v.el.get(key))}: ${noteOf(key)}`, () => choose(key, true)]);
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

// Scrolls the page itself to a part, as little as it takes. A box inside the page is never scrolled for
// it: what that box cuts off stays cut off, in the picture as in the measures
function reveal(v, e) {
  const r = e.getBoundingClientRect(), se = v.doc.scrollingElement;
  const by = (low, high, size) => low < 0 ? (high > size ? 0 : Math.max(low, high - size)) : high > size ? Math.min(low, high - size) : 0;
  se.scrollBy(by(r.left, r.right, se.clientWidth), by(r.top, r.bottom, se.clientHeight));
}

function choose(key, scroll) {
  if (commit()) changed();
  if (key !== sel) { asking = null; orderNote = null; sizeNote = null; }
  sel = key; block = null; many = [];
  const e = part();
  if (e && scroll) reveal(cur(), e);
  render();
  if (e) say(t('chosen', { name: nameOf(cur(), e) }));
}
function chooseBlock(id) {
  if (commit()) changed();
  block = id; sel = null; many = []; render();
}

// The part's own move; a place that is asked for is this and what is missing to it
function offset(key) {
  const { dx = 0, dy = 0 } = editOf(state, view, key) || {};
  return { dx, dy };
}
function moveTo(dx, dy) { setEdit(sel, { dx: r1(dx), dy: r1(dy) }); apply(cur()); }
// A new size can shift where the page puts a part, as in a centred row: it is moved back to its corner
function pin(at) {
  const to = geometry(part()).to, o = offset(sel), back = a => Math.abs(at[a] - to[a]) > 0.5 ? at[a] - to[a] : 0;
  if (back('x') || back('y')) moveTo(o.dx + back('x'), o.dy + back('y'));
}

// What the page really made of a new size is what is kept, and where that is another one, it is said
function fit(key) {
  const v = cur(), e = v.el.get(key), edit = editOf(state, view, key) || {}, sides = ['w', 'h'].filter(k => edit[k] !== undefined);
  if (!e || !sides.length) return;
  const to = geometry(e).to, base = v.base.get(e);
  if (sides.every(k => Math.abs(to[k] - edit[k]) <= 0.5)) return;
  const asked = `${edit.w ?? r1(to.w)} × ${edit.h ?? r1(to.h)}`;
  const nothing = ['w', 'h'].every(k => Math.abs(to[k] - base[k]) <= 0.5);
  setEdit(key, Object.fromEntries(sides.map(k => [k, nothing ? undefined : r1(to[k])])));
  apply(v);
  sizeNote = { key, text: t('sizeHeld', { asked, real: `${r1(to.w)} × ${r1(to.h)}` }) };
  report(sizeNote.text, [], true);
}

// key: x y (place), dx dy (distance), w h
function setNumber(key, value) {
  const e = part();
  if (!e || !Number.isFinite(value) || Math.abs(value) >= 1e5) return;
  const v = cur(), g = geometry(e);
  if (key === 'w' || key === 'h') {
    sizeNote = null;
    setEdit(sel, { w: g.to.w, h: g.to.h, [key]: Math.max(1, r1(value)) });
    apply(v);
    fit(sel);
    pin(g.to);
  } else {
    const o = offset(sel), axis = key.at(-1), d = `d${axis}`;
    o[d] += value - (key === axis ? g.to[axis] : g[d]);
    moveTo(o.dx, o.dy);
  }
}

function nudge(kind, x, y) {
  const c = comment(), e = part();
  if (!c && !e) return;
  commit();
  if (c) {
    if (kind === 'move') { c.x = r1(c.x + x); c.y = r1(c.y + y); }
    else { const b = boxOf(c); setBox(c, 'w', b.w + x); setBox(c, 'h', b.h + y); }
    nameAround(c);
  } else if (kind === 'move') {
    const o = offset(sel);
    moveTo(o.dx + x, o.dy + y);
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
  // In a drawing a step is one place among the neighbours, for this part alone
  if (e.ownerSVGElement && !isLayered(e)) { restack(v, sel, (i, n) => Math.max(0, Math.min(n, i + step))); apply(v); return done(); }
  const now = effective(v, state).edits.get(sel)?.order || 0;
  // past everything it lies on
  const layered = isLayered(e);
  let others = overlapping(v, e);
  // A duplicate goes behind other duplicates only: below the page it would be lost
  let under = layered && step < 0 ? others.filter(x => !x.closest('[data-edit-copy]')) : [];
  if (under.length) others = others.filter(x => !under.includes(x));
  // What of the page lies under it now stays there
  under = under.filter(x => !wrongSide(v, e, [x], 1));
  const moves = !layered || others.some(x => wrongSide(v, e, [x], step));
  if (under.length && !moves) {
    // The other way is named only where it works
    const front = under.filter(x => !under.some(y => y !== x && x.contains(y))).every(x => comesInFront(v, v.key.get(x), sel));
    orderNote = { key: sel, holder: null, text: t(front ? 'copyAbove' : 'copyStays') };
    say(orderNote.text);
    return render();
  }
  if (!moves) {
    orderNote = { key: sel, holder: null, text: t(others.length || overlapping(v, e).length ? 'already' : 'alone') };
    say(orderNote.text);
    return render();
  }
  const orders = effective(v, state).edits;
  const levels = others.map(x => parseInt(layered && step < 0 ? orders.get(v.key.get(x.closest('[data-edit-copy]')))?.order : v.win.getComputedStyle(holderOf(x) || x).zIndex, 10) || 0);
  const next = step > 0 ? Math.max(now, 0, ...levels) + 1 : Math.min(now, 0, ...levels) - 1;
  const kept = JSON.stringify(state), wasAsking = asking, keys = others.map(x => v.key.get(x));
  setEdit(sel, { order: next || undefined });
  apply(v);
  const me = v.el.get(sel);
  const blocker = wrongSide(v, me, keys.map(k => v.el.get(k)).filter(Boolean), step) || wrongSide(v, me, under, 1);
  if (blocker) {
    // Nothing to be seen: nothing is changed, and the person is told what holds it
    state = parseState(kept); asking = wasAsking; apply(v);
    const own = v.el.get(sel).parentElement;
    let holder = own;
    for (let p = own; p && p !== v.doc.body; p = p.parentElement) if (!p.contains(blocker) && holds(v, p)) holder = p;
    orderNote = { key: sel, holder: layered || holder === v.doc.body || holder.contains(blocker) ? null : holder };
    say(orderNote.holder ? t('held', { parent: nameOf(v, holder) }) : t('stuck'));
    return render();
  }
  done(others.length ? '' : t('alone'));
}

// Whether "In front" on a part of the page would put it over a duplicate: tried, and taken back
function comesInFront(v, key, copy) {
  const e = v.el.get(key), kept = JSON.stringify(state), wasAsking = asking;
  const levels = overlapping(v, e).map(x => parseInt(v.win.getComputedStyle(holderOf(x) || x).zIndex, 10) || 0);
  setEdit(key, { order: Math.max(effective(v, state).edits.get(key)?.order || 0, 0, ...levels) + 1 });
  apply(v);
  const does = !wrongSide(v, v.el.get(key), [v.el.get(copy)], 1);
  state = parseState(kept); asking = wasAsking; apply(v);
  return does;
}

/* ---------- several parts ---------- */

// Whether a press on a part's own ground draws a frame: it holds parts to choose, it is not chosen, and
// what lies under the press is not words of its own
// Words that lie on nothing of their own: the block around them may be far wider than they are
const bare = (v, e) => {
  if (isSvg(e) || !textual(e)) return false;
  const css = v.win.getComputedStyle(e);
  return css.backgroundImage === 'none' && /^(transparent|rgba\(.*, 0\))$/.test(css.backgroundColor) && css.boxShadow === 'none' && !bordered(css);
};
// What of a part one sees: its lines of words where it is bare, else its box
const seenBoxes = (v, e) => {
  if (!bare(v, e)) return [e.getBoundingClientRect()];
  const range = v.doc.createRange();
  range.selectNodeContents(e);
  return [...range.getClientRects()];
};
// At the point `p`, a press on a part that is not chosen means the ground: it holds other parts, or the
// point is beside its words
function isGround(v, e, key, p) {
  // Of a chosen box all is the box; beside bare words, chosen or not, is still ground
  if (chosen().includes(key) && !bare(v, e)) return false;
  if (bare(v, e) && !seenBoxes(v, e).some(r => p.x >= r.left - 6 && p.x <= r.right + 6 && p.y >= r.top - 6 && p.y <= r.bottom + 6)) return true;
  if (!candidates(v).some(o => o !== e && e.contains(o))) return false;
  return !(textual(e) && (!marked(v) || [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())));
}
// Whether somewhere in this piece of a part, in the window of its view, no stuck or fixed box lies over it,
// a few points being asked. A box that holds the part, or that the part holds, is its own. A duplicate
// that lies there is looked through. A point that only a box around the part answers, as at a scrollbar,
// tells nothing. The browser is asked what a press would hit: what lets the pointer through is not seen
function bared(v, e, left, top, right, bottom) {
  if (right <= left || bottom <= top) return false;
  const spread = (from, to) => { const edge = Math.min(0.5, (to - from) / 2); return [0, 1, 2, 3, 4].map(i => from + edge + (to - from - 2 * edge) * i / 4); };
  const pinned = n => {
    for (; n; n = n.parentElement) if (/^(fixed|sticky)$/.test(v.win.getComputedStyle(n).position) && !n.contains(e) && !e.contains(n)) return true;
    return false;
  };
  const xs = spread(left, right);
  const hit = spread(top, bottom).flatMap(y => xs.map(x => v.doc.elementsFromPoint(x, y).find(n => e.contains(n) || !n.closest('[data-edit-copy],[data-edit-holder]'))));
  const told = hit.filter(n => n && (n === e || !n.contains(e)));
  return !told.length || told.some(n => !pinned(n));
}
// What a frame means: what it touches of the parts right inside the box that holds it. A box that holds the
// whole frame, or that alone only surrounds what was hit, is looked into; no part comes with one inside it
function framed(v, b) {
  const set = new Set(candidates(v)), inside = new Map();
  for (const e of set) {
    let p = e.parentElement;
    while (p && !set.has(p)) p = p.parentElement;
    if (!inside.has(p)) inside.set(p, []);
    inside.get(p).push(e);
  }
  // Of a part only what the boxes around it leave to be seen, and no bar lies over
  const o = v.picture ? v.picture.getBoundingClientRect() : { left: 0, top: 0 };
  // What was never on the screen is not chosen: the view, and as far as its start where the page has scrolled
  const left = Math.min(0, b.from.x), top = Math.min(0, b.from.y), right = Math.max(v.width, b.from.x), bottom = Math.max(v.height, b.from.y);
  const touches = e => {
    if (v.win.getComputedStyle(e).visibility === 'hidden') return false;
    const seen = uncut(v, e);
    if (!seen) return false;
    const x = seen.x + o.left, y = seen.y + o.top;
    return seenBoxes(v, e).some(r => bared(v, e, Math.max(r.left, x, b.x, left), Math.max(r.top, y, b.y, top),
      Math.min(r.right, x + seen.w, b.x + b.w, right), Math.min(r.bottom, y + seen.h, b.y + b.h, bottom)));
  };
  const holds = r => r.left <= b.x && r.top <= b.y && r.right >= b.x + b.w && r.bottom >= b.y + b.h;
  const within = r => r.left >= b.x && r.top >= b.y && r.right <= b.x + b.w && r.bottom <= b.y + b.h;
  // Also under a box that the frame does not touch: a part may stick out of it
  const level = list => (list || []).flatMap(e => touches(e) && !holds(e.getBoundingClientRect()) ? [e] : level(inside.get(e)));
  let hit = level(inside.get(null));
  while (hit.length === 1 && !within(hit[0].getBoundingClientRect()) && level(inside.get(hit[0])).length) hit = level(inside.get(hit[0]));
  return hit.map(e => v.key.get(e));
}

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
  const g = geometry(cur().el.get(key));
  return { key, ...offset(key), to: g.to, from: g.from };
});
function moveEach(list, by) {
  for (const o of list) {
    const [x, y] = by(o);
    if (x || y) setEdit(o.key, { dx: r1(o.dx + x), dy: r1(o.dy + y) }, true);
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
  moveEach(offsets(chosen()), o => { const d = value - o[`d${axis}`]; return axis === 'x' ? [d, 0] : [0, d]; });
  done();
}

// How far the bars stuck to the top (`into` 1) or bottom edge (-1) of a view reach into it at x. `apart`
// tells the bars that lie over a box, from the one that it belongs to
function barsAt(v, x, into, apart) {
  let at = into > 0 ? 0 : v.height;
  for (let n = 0; n < 4 && !v.picture; n++) {
    let p = v.doc.elementFromPoint(x, at + into);
    while (p && p !== v.doc.body && !/^(fixed|sticky)$/.test(v.win.getComputedStyle(p).position)) p = p.parentElement;
    if (!p || p === v.doc.body) break;
    const r = p.getBoundingClientRect(), end = into > 0 ? r.bottom : r.top;
    // What fills half the view is no bar
    if (r.height > v.height / 2 || (end - at) * into <= 0 || !apart(p, r)) break;
    at = end;
  }
  return at;
}
// The piece of a box, given in the view's own pixels, that is seen: in the view, and not under such a bar.
// Null where none of it is; an edge that only touches shows nothing. `from` and `to` are what bars leave
function seenOf(v, { left, top, width, height }, apart) {
  const cut = (at, size, lo, hi) => size ? [Math.max(at, lo), Math.min(at + size, hi)] : at > lo && at < hi ? [at, at] : [hi, lo];
  const [x1, x2] = cut(left, width, 0, v.width);
  if (width ? x2 - x1 <= 0.5 : x2 < x1) return null;
  const mid = Math.min((x1 + x2) / 2, v.width - 1), from = barsAt(v, mid, 1, apart), to = barsAt(v, mid, -1, apart);
  const [y1, y2] = cut(top, height, from, to);
  return (height ? y2 - y1 > 0.5 : y2 >= y1) ? { x: x1, y: y1, w: x2 - x1, h: y2 - y1, from, to } : null;
}

/* ---------- duplicates ---------- */

// Where a copy hides nothing: beside its source, else on the free ground nearest to it. Without any,
// a little off the place under it, so that it is plainly lying there, with `over` naming what it covers
function freePlace(v, original, r) {
  const page = { w: v.width, h: Math.max(v.height, v.doc.scrollingElement.scrollHeight) };
  // A background that covers nearly all of the page is ground, not something a copy could hide
  const ground = o => Math.max(0, Math.min(o.x + o.w, page.w) - Math.max(o.x, 0)) * Math.max(0, Math.min(o.y + o.h, page.h) - Math.max(o.y, 0)) >= 0.95 * page.w * page.h;
  const others = atTop(v, () => candidates(v).filter(x => x.isConnected && (x === original || !x.contains(original))).map(x => ({ e: x, ...measure(v, x) }))).filter(o => o.e === original || !ground(o));
  // A copy lies in the same box as its source: where that box cuts off without scrollbars, a place inside it
  const room = atTop(v, () => {
    let left = 0, top = 0, right = page.w, bottom = page.h;
    for (let p = original.parentElement; p && p !== v.doc.body && p !== v.doc.documentElement; p = p.parentElement) {
      // A drawing does not cut off what lies outside it
      if (isSvg(p)) continue;
      const css = v.win.getComputedStyle(p), b = measure(v, p);
      if (/hidden|clip/.test(css.overflowX)) { left = Math.max(left, b.x); right = Math.min(right, b.x + b.w); }
      if (/hidden|clip/.test(css.overflowY)) { top = Math.max(top, b.y); bottom = Math.min(bottom, b.y + b.h); }
    }
    return { left, top, right, bottom };
  });
  const inPage = (x, y) => x >= room.left - 0.5 && y >= room.top - 0.5 && x + r.w <= room.right + 0.5 && y + r.h <= room.bottom + 0.5;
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
  const x = r.x + r.w + 32 <= room.right ? r.x + 32 : Math.max(room.left, r.x - 32);
  const y = under + r.h <= room.bottom ? under : Math.max(room.top, Math.min(r.y - r.h - 32 >= room.top ? r.y - r.h - 32 : r.y + 16, room.bottom - r.h));
  const shared = o => Math.max(0, Math.min(o.x + o.w, x + r.w) - Math.max(o.x, x)) * Math.max(0, Math.min(o.y + o.h, y + r.h) - Math.max(o.y, y));
  return { x, y, over: hit(x, y).sort((a, b) => shared(b) - shared(a))[0]?.e };
}
// Whether a copy shows what its source shows: every box and line of words in it at the same place
// within it, and every element with the same looks
function looksSame(v, source, copy, wasHidden) {
  // Words out of a line of text got a line height of their own: where they lie is compared instead
  const lined = v.win.getComputedStyle(source).display !== 'inline';
  const names = LOOKED.filter(n => !(wasHidden && n === 'visibility')).concat('backgroundImage', 'boxShadow', 'textAlign', 'textTransform', 'textDecorationLine', lined ? ['lineHeight'] : [], 'letterSpacing');
  const seen = root => {
    const all = [root, ...root.querySelectorAll('*')], at = measure(v, root), o = root.getBoundingClientRect(), range = v.doc.createRange();
    range.selectNodeContents(root);
    // A range gives the empty rect at a line's end or not, by what the browser last laid out
    const boxes = [...all.slice(1).map(x => x.getBoundingClientRect()), ...[...range.getClientRects()].filter(r => r.width)].map(r => [r.left - o.left, r.top - o.top, r.width, r.height]);
    // What takes no room lies nowhere in particular
    boxes.forEach(b => { if (!b[2] && !b[3]) b.fill(0); });
    boxes.push([0, 0, at.w, at.h]);
    const looks = all.map(x => [null, '::before', '::after'].map(pseudo => {
      const css = v.win.getComputedStyle(x, pseudo);
      return pseudo && css.content === 'none' ? '' : [...names, ...(pseudo ? ['content'] : [])].map(n => css[n]).concat(borderOf(v, x)).join('|');
    }).join());
    return { boxes, looks: looks.join(), words: root.textContent };
  };
  return atTop(v, () => {
    // Copies made inside come and go by themselves: compared is what the clone took from its source
    const extra = [source, copy].flatMap(root => [...root.querySelectorAll('*')].filter(x => x.beside)).map(x => [x, x.parentElement]);
    for (const [x] of extra) x.remove();
    const a = seen(source), b = seen(copy);
    for (const [x, parent] of extra) parent.append(x);
    return a.words === b.words && a.looks === b.looks && a.boxes.length === b.boxes.length && a.boxes.every((box, i) => box.every((n, j) => Math.abs(n - b.boxes[i][j]) <= 1));
  });
}

// ... and the copies that belong to the source, against those made inside the copy: each like its own, and
// as far from the whole. `keys` are where those of the source are found
function insideSame(v, source, copy, inner, keys, key, unseen) {
  return (inner || []).every((item, i) => {
    if (!item.add) return true;
    const a = v.el.get(keys(i)) || v.inner.get(keys(i)), b = v.inner.get(`${key}/${i}`);
    if (!a || !b) return false;
    const [from, to] = atTop(v, () => [[a, source], [b, copy]].map(([x, root]) => { const r = measure(v, x), o = measure(v, root); return [r.x - o.x, r.y - o.y]; }));
    return from.every((n, j) => Math.abs(n - to[j]) <= 1) && looksSame(v, a, b, unseen || item.hidden) && insideSame(v, source, copy, item.inner, j => `${keys(i)}/${j}`, `${key}/${i}`, unseen || item.hidden);
  });
}

// Whether less is seen of a part that belongs to the copy than of the same beside the source
function cutInside(v, inner, keys, key) {
  return (inner || []).some((item, i) => {
    const a = v.el.get(keys(i)) || v.inner.get(keys(i)), b = v.inner.get(`${key}/${i}`);
    if (!a || !b) return false;
    const [from, to] = atTop(v, () => [a, b].map(x => {
      const r = measure(v, x), u = uncut(v, x);
      return u && [u.x - r.x, u.y - r.y, u.x + u.w - r.x, u.y + u.h - r.y];
    }));
    return !!from && (!to || to[0] > from[0] + 1 || to[1] > from[1] + 1 || to[2] < from[2] - 1 || to[3] < from[3] - 1)
      || cutInside(v, item.inner, j => `${keys(i)}/${j}`, `${key}/${i}`);
  });
}

function duplicate() {
  const v = cur(), e = part();
  if (!e) return;
  commit();
  const original = e.originalPart || e, now = effective(v, state);
  if (Object.keys(state.stacks[view]).some(k => original.contains(v.el.get(k)))) return report(t('cantCopy'), [], true);
  const id = 1 + Math.max(0, ...state.copies.map(c => c.id)), key = `copy:${id}`;
  const g = geometry(e), edit = { ...now.edits.get(sel) };
  delete edit.hidden; delete edit.order; delete edit.dx; delete edit.dy;
  // Beside where the source is seen, also in a box that was scrolled
  const seen = { ...g.to };
  for (let p = original.parentElement; p && p !== v.doc.scrollingElement; p = p.parentElement) { seen.x -= p.scrollLeft; seen.y -= p.scrollTop; }
  const at = freePlace(v, original, seen);
  const theirs = [], inner = e.originalPart ? state.copies.find(c => `copy:${c.id}` === sel)?.inner : innerOf(v, original, now, theirs);
  if (state.copies.length >= MOST.copies || (inner && !fitsIn(inner))) return report(t('tooMany'), [], true);
  const kept = JSON.stringify(state);
  // Not seen now, by its own change or by its box's: the duplicate is seen all the same
  const unseen = v.win.getComputedStyle(e).visibility === 'hidden';
  state.copies.push({ id, view, of: v.key.get(original), ...(inner?.length && { inner }) });
  put(state.edits[view], key, edit);
  const text = now.words.get(sel);
  if (text !== undefined) state.shared[key] = { text };
  apply(v);
  // Its move is counted from where the page put it
  if (v.el.has(key)) {
    const landed = geometry(v.el.get(key)).to;
    put(state.edits[view], key, { ...edit, ...(r1(at.x - landed.x) && { dx: r1(at.x - landed.x) }), ...(r1(at.y - landed.y) && { dy: r1(at.y - landed.y) }) });
    apply(v);
  }
  // No half a copy: it looks as its source does, with all that is in it, or there is none
  const theirKeys = e.originalPart ? i => `${sel}/${i}` : i => theirs[i] ?? inner[i].of;
  const refused = [...v.unlanded.keys()].some(k => k === key || k.startsWith(`${key}/`)) || !v.el.get(key) || !looksSame(v, v.el.get(sel), v.el.get(key), unseen)
    || !insideSame(v, v.el.get(sel), v.el.get(key), inner, theirKeys, key, unseen) ? 'noCopy' : cutInside(v, inner, theirKeys, key) && 'copyCut';
  if (refused) {
    state = parseState(kept); apply(v);
    report(t(refused), [], true);
    return render();
  }
  // An earlier refusal is not about this copy
  if ([t('noCopy'), t('copyCut')].includes($.message.textContent)) $.message.textContent = '';
  sel = key; block = null; asking = null;
  reveal(v, v.el.get(key));
  done(t('chosen', { name: nameOf(v, v.el.get(key)) }));
  if (at.over) report(t('liesOver', { name: nameOf(v, at.over) }));
  else if (heldByBox(v, original)) report(t('staysPut'));
}
// Whether a box around the part keeps it in sight, scrolls it or cuts it off, which a duplicate does not take along
function heldByBox(v, e) {
  for (let p = e; p && p !== v.doc.body && p !== v.doc.documentElement; p = p.parentElement) {
    const css = v.win.getComputedStyle(p);
    if (/^(sticky|fixed)$/.test(css.position)) return true;
    if (p !== e && /auto|scroll|hidden|clip/.test(css.overflowX + css.overflowY) && (p.scrollHeight > p.clientHeight || p.scrollWidth > p.clientWidth)) return true;
  }
  return false;
}
function dropCopy(key) {
  const id = Number(key.slice(5));
  commit();
  state.copies = state.copies.filter(c => c.id !== id);
  for (const name of Object.keys(views)) {
    delete state.edits[name][key]; delete state.reach[name][key]; delete state.marks[name][key];
    for (const [parent, list] of Object.entries(state.stacks[name])) state.stacks[name][parent] = list.filter(k => k !== key);
  }
  delete state.shared[key]; delete state.wordFrom[key];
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
// The repeats of the chosen part that have the numbers typed
const chosenOf = text => { const keys = cur().groupOf.get(part()).keys; return parseNumbers(text, keys.length).map(n => keys[n - 1]); };
function setScope(values) {
  const reach = reachOf(state, sel, askKind);
  if (!reach) return;
  setReach(sel, askKind, { ...reach, ...values });
  if (values.mode || values.which) claim(askKind);
  applyAll();
}
// The reach of a drag or a slide is asked when it is over
function askAfter(was) {
  const start = parseState(was);
  if (sel && JSON.stringify(editOf(state, view, sel)) !== JSON.stringify(editOf(start, view, sel)) && askOnce(sel, 'scope', start)) claim('scope');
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
  fill($.which, numbers(v, sel, scope.which).join(', '));
  fill($.sayIt, scope.say);
}

function addBlock(box) {
  setBefore(false); commit();
  if (state.comments.length >= MOST.comments) { drawing = false; report(t('tooMany'), [], true); return render(); }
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

// What a press on the part `e` at `p` does: down() does it, and the cursor shows it
function pressOn(v, e, key, p, shift) {
  const ground = isGround(v, e, key, p);
  // The blank inside a chosen box, also beside the words of what it holds, is that box
  const held = ground && chosen().find(k => k !== key && v.el.get(k)?.contains(e) && !bare(v, v.el.get(k)));
  if (ground && !held) return { type: 'frame', key };
  // Shift on a part: a click adds or takes it, a drag moves along one axis. From ground it frames
  return { type: shift ? 'shift' : 'move', key: held || key };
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
    else Object.assign(g, { type: 'size', from: geometry(e).to, offset: offset(sel), was: JSON.stringify(state) });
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
        const other = group.keys[hit];
        setScope({ which: scope.which.includes(other) ? scope.which.filter(k => k !== other) : [...scope.which, other] });
        return done();
      }
    }
    if (c) { chooseBlock(c.id); const now = comment(); Object.assign(g, { type: 'blockMove', from: { ...now }, was: JSON.stringify(state) }); }
    else if (e) {
      const press = pressOn(v, e, key, p, event.shiftKey);
      if (press.type === 'move') startMove(g, press.key);
      else if (press.type === 'shift') Object.assign(g, press);
      else { commit(); Object.assign(g, { type: 'frame', add: event.shiftKey ? chosen() : [], click: key, toggles: event.shiftKey }); }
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
    const p = inFrame(event), e = event.pointerType === 'mouse' && !drawing && event.target !== $.grip ? partAt(p) : null;
    $.hov.hidden = !e || before;
    const press = e && pressOn(v, e, v.key.get(e), p, event.shiftKey);
    $.over.style.cursor = !e ? (drawing ? 'crosshair' : '') : press.type === 'frame' ? 'crosshair' : press.key === sel && v.el.get(sel) === e && writable(v, e) && textual(e) ? 'text' : 'grab';
    // Outlined is what the press takes
    if (e) { const r = v.el.get(press.key).getBoundingClientRect(); place($.hov, r.left * z, r.top * z, r.width * z, r.height * z); }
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
    for (const o of g.list) setEdit(o.key, { dx: r1(o.dx + mx), dy: r1(o.dy + my) }, g.list.length > 1);
    apply(v);
  } else if (g.type === 'frame') {
    const x = g.start.x - by.x, y = g.start.y - by.y;
    g.box = { x: Math.min(x, pointerAt.x), y: Math.min(y, pointerAt.y), w: Math.abs(mx), h: Math.abs(my), from: { x, y } };
  } else if (g.type === 'size') {
    setEdit(sel, { dx: g.offset.dx, dy: g.offset.dy, w: Math.max(4, Math.ceil(g.from.w + mx - 0.01)), h: Math.max(4, Math.ceil(g.from.h + my - 0.01)) });
    apply(v);
    pin(g.from);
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
    if (!g.moved) {
      if (g.click) (g.toggles ? toggle : choose)(g.click);
      else { if (!g.add.length) { sel = block = null; many = []; asking = null; } render(); }
      return;
    }
    chooseMany([...new Set([...g.add, ...framed(v, b)])]);
  } else {
    if (g.moved && g.was) askAfter(g.was);
    if (g.moved && g.type === 'size') { sizeNote = null; fit(sel); pin(g.from); }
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
  setShared(key, 'text', value.slice(0, 5000));
  applyAll(); changed(); draw(); askBox();
}

/* ---------- keys ---------- */

function keys(event) {
  const a = root.activeElement, typing = a && a.matches('textarea,input:not([type=checkbox]):not([type=range]),select');
  const key = event.key.toLowerCase();
  // The same key can reach both listeners; take it once
  if (event.defaultPrevented || held) return;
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

async function addTablet() {
  if (views.tablet) return;
  adopt(await spareView());
  apply(views.tablet); changed(); render();
}

function show(name) {
  if (commit()) changed();
  before = false; view = name; block = null; asking = null; guides = [];
  remember('view', view); applyAll();
  // Only what this view does not show is let go
  const shown = k => cur().el.has(k) && !boxless(cur().el.get(k));
  if (sel && !shown(sel)) sel = null;
  many = many.filter(shown);
  if (many.length === 1) [sel] = many.splice(0);
  render();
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
      make(`${name}Mark`, 'button', { type: 'button', className: 'zero', tabIndex: -1, title: `${t(key)}: 0`, ariaLabel: `${t(key)}: 0`, onclick: () => { commit(); setNumber(name, 0); done(); } })));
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
      button('reset', 'reset', () => { commit(); state = empty(); sel = block = asking = orderNote = sizeNote = null; many = []; applyAll(); done(); report(t('wasReset')); }, { glyph: 'reset' })),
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

  const questionBox = make('question', 'div', { className: 'alert', role: 'alert', hidden: true }, make('questionTitle', 'p', { className: 'bad' }), make('questionList', 'ul'),
    make('choices', 'div', { className: 'bar' }));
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
      button('home', 'home', () => { commit(); setEdit(sel, { dx: 0, dy: 0 }); apply(cur()); done(); }, { glyph: 'home', className: 'line' })),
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
        const v = cur();
        // What the others got from this part goes with it, in this view; words and notes hold for every view
        for (const other of v.groupOf.get(part())?.keys || []) if (other !== sel) { takeBack(state, view, other, sel); takeBackWords(state, other, sel); }
        delete state.edits[view][sel]; delete state.reach[view][sel]; delete state.marks[view][sel]; delete state.shared[sel]; delete state.wordFrom[sel];
        const e = part();
        if (e && e.ownerSVGElement && !isLayered(e)) {   // back to its own place among the neighbours
          const first = [...v.el.keys()];
          restack(v, sel, () => siblings(v, e.parentElement).filter(c => first.indexOf(v.key.get(c)) < first.indexOf(sel)).length);
        }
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
    button('copy', 'copy', copy, { glyph: 'copy', className: 'solid' }),
    make('status', 'p', { role: 'status' }),
    h('div', { className: 'bar' }, button('save', 'save', pickFile, { glyph: 'save', className: 'line' }), button('download', 'download', download, { glyph: 'download', className: 'line' })),
    make('where', 'p', { className: 'small', hidden: true }),
    make('outwrap', 'label', { hidden: true }, t('outLabel'), make('out', 'textarea', { readOnly: true, oncopy: ({ target: o }) => { if (o.value && o.selectionStart === 0 && o.selectionEnd === o.value.length) { handOver(o.value, 'atCopy'); status(handedText()); } } })),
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

  app.replaceChildren(bar, h('p', { className: 'guideline', textContent: t('hint'), title: t('hint') }),
    ...(shadowed ? [h('p', { className: 'alert', role: 'alert', textContent: t('shadow') })] : []), questionBox, callBox, make('main', 'main', {}, left, make('stage', 'div', { className: 'stage' }, make('sheet', 'div', { className: 'sheet' }, make('view', 'div', { className: 'view' }),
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
  // The focus comes back only to a field that had it: a change may come from the click that leaves it
  const keeping = (f, fn) => { const had = root.activeElement === f; f.blur(); fn(); if (had) f.focus(); };
  for (const axis of ['x', 'y']) $[`md${axis}`].addEventListener('change', () => { const f = $[`md${axis}`]; if (f.value !== '') { const value = Number(f.value); keeping(f, () => setDistance(axis, value)); } });
  app.addEventListener('keydown', e => {
    const f = root.activeElement;
    if (e.key !== 'Enter' || e.isComposing || !f?.matches('input[type=number]')) return;
    e.preventDefault();
    f.dispatchEvent(new Event('change'));
  });
  for (const radio of [$.one, $.some, $.allOf]) radio.onchange = () => { commit(); setScope({ mode: radio.value }); done(); };
  $.which.addEventListener('change', () => { if (!askedScope()) return; commit(); const which = chosenOf($.which.value); $.which.blur(); setScope({ which }); done(); });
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
    if (field === $.which) { commit(); setScope({ which: chosenOf(field.value) }); }
    asking = null; done(); $.over.focus();
  });
  $.zoom.onchange = () => { zoomChoice = $.zoom.value; render(); };
  for (const key of ['x', 'y', 'w', 'h', 'dx', 'dy']) $[key].addEventListener('change', () => {
    if ($[key].value === '') return render();
    commit(); setNumber(key, Number($[key].value)); keeping($[key], done);
  });
  for (const [slider, key] of [['dxSlider', 'dx'], ['dySlider', 'dy']]) {
    $[slider].addEventListener('input', () => {
      // By pointer 0 is easy to miss: next to the mark it takes hold
      if (sliding && Math.abs($[slider].value) <= 3) $[slider].value = 0;
      setNumber(key, Number($[slider].value)); draw(); panel(); changed();
    });
    $[slider].addEventListener('change', () => { endSlide(); done(); });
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
    input.addEventListener('change', () => {
      endSlide();
      // Left empty or out of range: what was typed on the way is not a choice
      if (read(input.value) === null) { state = parseState(last); applyAll(); changed(); }
      done();
    });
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
    commit(); setBox(c, key, value); nameAround(c); done();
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
    // Asked while there is work that was neither copied nor saved since its last change
    if (!isHanded() && (!blank(state) || (handle && savedVersion !== version))) e.preventDefault();
  });
}

async function restore() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY());
    const kept = localStorage.getItem(`${KEY()}:view`);
    if (Object.hasOwn(views, kept)) view = kept;
    hadFile = localStorage.getItem(`${KEY()}:file`) === '1';
    written = localStorage.getItem(`${KEY()}:written`);
    handed = JSON.parse(localStorage.getItem(`${KEY()}:handed`) || 'null');
  } catch (e) { storageFailed(); }
  try { localStorage.setItem(`${KEY()}:probe`, '1'); localStorage.removeItem(`${KEY()}:probe`); } catch (e) { storageFailed(); }
  if (raw === null) return;
  let out;
  try {
    const stored = JSON.parse(raw);
    seen = stored.rev;
    out = await read(stored.result);
  } catch (e) {
    // Not readable: a copy is set aside, or else it is never written over. The file may hold what this
    // page does not show: it then counts as other work
    seen = revisionOf(raw); written = null;
    if (!putAside(raw)) { locked = true; storageFailed(); }
    return report(t(locked ? 'unreadStays' : 'unread'), [e.message], true);
  }
  if (clean(out)) { state = out.state; kept = true; return applyAll(); }
  // Nothing is written over it until the person has chosen
  locked = true; written = null;
  const free = () => {
    if (!putAside(raw)) return noRoom();
    locked = false; latest = '';
    return true;
  };
  question(t('differsKept'), [...out.differs, ...out.lost, t('keptChoices')], [
    ['takeOther', () => { if (!free()) return false; use(out); done(); changed(); render(); if (out.lost.length) report(t('loadedPart'), out.lost, true); }],
    ['keepMine', () => { if (!free()) return false; changed(); render(); }],
    ['close', () => report(t('leftStored'), [], true)],
  ]);
}

async function start() {
  try {
    readSettings();
    source = snapshot();
    pageId = identify();
    // A third width that the person switched on before, or that kept work has
    try {
      const flag = localStorage.getItem(`${KEY()}:tablet`) === '1' || !!JSON.parse(localStorage.getItem(KEY()) || 'null')?.result?.views?.tablet;
      if (flag && !picture && !views.tablet) views.tablet = { name: 'tablet', width: 768, height: 1024, added: true };
      snapping = localStorage.getItem(`${KEY()}:snap`) !== '0';
    } catch (e) { /* storage is reported by restore() */ }
    mount();
    // A strict policy of the page refuses the layer's own styles: said in a bare line, in place of a broken surface
    if (getComputedStyle(app).display !== 'flex') {
      root.host.remove();
      document.body.inert = false;
      document.documentElement.style.overflow = '';
      document.body.prepend(h('p', { role: 'alert', textContent: t('noStyles') }));
      return;
    }
    build();
    const wait = h('p', { className: 'wait', textContent: t('loading') });
    $.view.append(wait);
    if (lang) app.lang = lang;
    for (const v of Object.values(views)) await openView(v);
    wait.remove();
    viewButtons();
    view = Object.keys(views)[0];
    state = empty();
    await restore();
    $.setAside.hidden = !setAside().length;
    last = JSON.stringify(state);
    latest = JSON.stringify(result());
    const canSave = typeof window.showSaveFilePicker === 'function' && !!navigator.locks;
    $.save.hidden = !canSave;
    // A page cannot choose the folder of its save dialog, so it says which one to choose
    const folder = location.protocol === 'file:' ? folderName() : '';
    $.where.textContent = folder ? t('where', { folder }) : t('whereAny');
    $.where.hidden = !canSave;
    if (canSave && hadFile) status(t('afterReload', { save: t('save') }), true); else { hadFile = false; unsaved(); }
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
