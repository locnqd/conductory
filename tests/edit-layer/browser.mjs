// A small driver for the installed Chrome over its debugging protocol, for test.mjs. No packages
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const sleep = ms => new Promise(r => setTimeout(r, ms));
const CHROME = process.env.CHROME || {
  darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  win32: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
}[process.platform] || 'google-chrome';

// Browsers that are still open, by profile, with the temporary folder that Chrome made for itself
const open = new Map(), ends = [];
let stopping = false;
const remove = folder => { try { fs.rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch {} };
const ownFolder = profile => {
  try { const own = path.dirname(fs.readlinkSync(path.join(profile, 'SingletonSocket'))); return /^(com\.google|org\.chromium)\./i.test(path.basename(own)) ? own : null; } catch { return null; }
};
const gone = proc => new Promise(r => { if (!proc.pid || proc.exitCode !== null || proc.signalCode !== null) return r(); proc.once('exit', r); });
const drop = profile => {
  for (const folder of new Set([open.get(profile)?.own, ownFolder(profile), profile])) if (folder) remove(folder);
  open.delete(profile);
};
const end = () => { for (const profile of [...open.keys()]) drop(profile); for (const fn of ends.splice(0)) fn(); };
const kill = () => { for (const { proc } of open.values()) proc.kill('SIGKILL'); };

// Removes a folder when the program ends, also when it is stopped half way
export const removeAtEnd = folder => ends.push(() => remove(folder));
process.on('exit', () => { kill(); end(); });
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, async () => {
  if (stopping) return;
  stopping = true;
  // A browser that still runs would write its folders again
  kill();
  await Promise.all([...open.values()].map(b => gone(b.proc)));
  await sleep(200);
  end();
  process.removeAllListeners(signal);
  process.kill(process.pid, signal);
});

// One browser with a profile of its own, thrown away by close()
export async function launch() {
  if (stopping) await new Promise(() => {});
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'edit-layer-chrome-'));
  const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check',
    // On a Mac, Chrome copies its whole program into a temporary folder at each start, and some copies stayed there
    '--disable-features=MacAppCodeSignClone', '--use-mock-keychain', '--disable-background-networking', '--disable-component-update', 'about:blank'], { stdio: 'ignore' });
  open.set(profile, { proc });
  let failed = null;
  proc.on('error', e => failed = e);
  const portFile = path.join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 400 && !(fs.existsSync(portFile) && fs.readFileSync(portFile, 'utf8').includes('\n')); i++) {
    if (failed) throw new Error(`Chrome did not start (${failed.message}). Set CHROME to its program.`);
    await sleep(50);
  }
  const [port, browser] = fs.readFileSync(portFile, 'utf8').split('\n');
  if (open.has(profile)) open.get(profile).own = ownFolder(profile);
  const targets = async () => (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const sockets = [];

  async function tab(target) {
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    sockets.push(ws);
    await new Promise(r => ws.onopen = r);
    let id = 0;
    const waiting = new Map(), events = [], handlers = [];
    ws.onmessage = m => {
      const d = JSON.parse(m.data);
      if (d.id) { const w = waiting.get(d.id); waiting.delete(d.id); if (w) d.error ? w.no(new Error(d.error.message)) : w.ok(d.result); return; }
      events.push(d);
      for (const h of handlers) h(d);
    };
    const send = (method, params = {}) => new Promise((ok, no) => { waiting.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); });
    for (const d of ['Page', 'Runtime', 'Network']) await send(`${d}.enable`);
    // The question before leaving a page is answered with "leave"; `events` keeps that it was asked
    handlers.push(d => { if (d.method === 'Page.javascriptDialogOpening') send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {}); });
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    const t = {
      send, events, on: h => handlers.push(h),
      async ev(expression) {
        const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
        if (r.exceptionDetails) throw new Error(`${expression.slice(0, 200)} -> ${r.exceptionDetails.exception?.description}`);
        return r.result.value;
      },
      async go(method, params) {
        const n = events.length;
        await send(method, params);
        for (let i = 0; i < 400 && !events.slice(n).some(e => e.method === 'Page.loadEventFired'); i++) await sleep(20);
      },
      async ready() {
        for (let i = 0; i < 300; i++) {
          if (await t.ev(`document.documentElement.dataset.editLayer === 'ready'`)) return sleep(80);
          await sleep(30);
        }
        throw new Error('the layer did not come up: ' + await t.ev(`document.querySelector('edit-layer-ui')?.shadowRoot.textContent.slice(-300)`));
      },
      async open(url, clear = true) {
        await t.go('Page.navigate', { url: 'about:blank' });
        await t.go('Page.navigate', { url });
        await t.ready();
        if (clear) { await t.ev('localStorage.clear()'); await t.go('Page.reload'); await t.ready(); }
      },
      async reload() { await t.go('Page.reload'); await t.ready(); },
      // In the layer's shadow root: R is the root, q finds one, button finds a shown button by its words
      ui: x => t.ev(`(() => { const R = document.querySelector('edit-layer-ui').shadowRoot, q = s => R.querySelector(s),
        button = n => [...R.querySelectorAll('button')].find(b => (b.textContent === n || b.ariaLabel === n) && b.offsetParent); return (${x}); })()`),
      // In the frame of the view that is shown
      frame: x => t.ev(`(() => { const f = [...document.querySelector('edit-layer-ui').shadowRoot.querySelectorAll('iframe')].find(f => f.style.visibility === 'visible'), d = f.contentDocument, w = f.contentWindow; return (${x}); })()`),
      async press(name) {
        if (!await t.ui(`(() => { const b = button(${JSON.stringify(name)}); b?.click(); return !!b; })()`)) throw new Error(`no button "${name}"`);
        await sleep(120);
      },
      has: name => t.ui(`!!button(${JSON.stringify(name)})`),
      async view(name) { await t.ui(`(q('[data-view="${name}"]').click(), 1)`); await sleep(150); },
      // Chooses a part by its name in the list
      async choose(name) {
        await t.ui(`([...R.querySelectorAll('aside.left li button')].find(b => b.textContent === ${JSON.stringify(name)}).click(), 1)`);
        await sleep(80);
      },
      async key(key, modifiers = 0) {
        const code = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Tab: 9, Enter: 13, Escape: 27, Backspace: 8 }[key];
        for (const type of ['rawKeyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key, code: key, modifiers, windowsVirtualKeyCode: code });
        await sleep(40);
      },
      async type(text) { await send('Input.insertText', { text }); await sleep(30); },
      // Types a value into the field with this label
      async field(label, value) {
        await t.ui(`(() => { const l = [...R.querySelectorAll('label, .line3')].find(x => x.firstChild.textContent === ${JSON.stringify(label)} && x.offsetParent);
          const i = l.querySelector('input, textarea'); i.scrollIntoView({ block: 'center' }); i.focus(); i.select(); return 1; })()`);
        await t.type(String(value));
        await t.key('Tab');
        await sleep(60);
      },
      async dblclick(selector) {
        const p = await t.ev(`(() => { const f = [...document.querySelector('edit-layer-ui').shadowRoot.querySelectorAll('iframe')].find(f => f.style.visibility === 'visible'),
          z = new DOMMatrix(getComputedStyle(f).transform).a, F = f.getBoundingClientRect(), r = f.contentDocument.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
          return { x: F.x + (r.x + 4) * z, y: F.y + (r.y + r.height / 2) * z }; })()`);
        for (const clickCount of [1, 2]) for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, ...p, button: 'left', clickCount });
        await sleep(120);
      },
      // What "Copy for the agent" gives
      async result() {
        await t.ev(`navigator.clipboard.writeText = async text => { window.copied = text; }`);
        await t.press('Copy for the agent');
        return JSON.parse(await t.ev('window.copied'));
      },
      async load(result) {
        await t.ui(`(q('details').open = true, q('details textarea').value = ${JSON.stringify(JSON.stringify(result))}, button('Load').click(), 1)`);
        await sleep(400);
      },
      // The rendered box of each element, from the top left of the page
      boxes: selectors => t.frame(`(() => { w.scrollTo(0, 0); return ${JSON.stringify(selectors)}.map(s => { const e = d.querySelector(s); if (!e) return null;
        const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(n => Math.round(n * 10) / 10); }); })()`),
    };
    return t;
  }

  return {
    first: async () => tab((await targets()).find(x => x.type === 'page')),
    async another(of) {
      const { targetId } = await of.send('Target.createTarget', { url: 'about:blank' });
      await sleep(200);
      return tab((await targets()).find(x => x.id === targetId));
    },
    async close() {
      for (const ws of sockets) ws.close();
      // Asked to close, Chrome removes its own temporary folder; ended by a signal, it leaves that behind
      const ask = new WebSocket(`ws://127.0.0.1:${port}${browser}`);
      let asked = false;
      ask.onopen = () => { asked = true; ask.send(JSON.stringify({ id: 1, method: 'Browser.close' })); };
      ask.onerror = () => { if (!asked) proc.kill(); };
      const hard = setTimeout(() => proc.kill('SIGKILL'), 3000);
      await gone(proc);
      clearTimeout(hard);
      await sleep(200);
      drop(profile);
    },
  };
}
