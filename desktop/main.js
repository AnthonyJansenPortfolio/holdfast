// The desktop app for Steam, on Windows. A Steam Deck runs the same build through Proton. It shows the same page as the web version.
const { app, BrowserWindow, Menu, ipcMain, net, protocol, screen } = require('electron');
const steam = require('./steam'); // before the app is ready: see there
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');

const WWW = path.join(__dirname, '..', 'www');
// Steam Cloud watches this folder, so its place must never change: see steam/README.md.
// HOLDFAST_DATA is for tests, so they never touch a real save.
app.setPath('userData', process.env.HOLDFAST_DATA || path.join(app.getPath('appData'), 'Rival Isles'));
const DATA = app.getPath('userData'), SAVES = path.join(DATA, 'saves'), WINDOW = path.join(DATA, 'window.json');
const KEY = /^holdfast\.[\w.-]+$/;

// Written next to the old file and then swapped in, so a crash can't leave half a save.
function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file + '.tmp', text);
  fs.renameSync(file + '.tmp', file);
}
// A virus scanner or Steam can hold a file for a moment. Writing is tried again for 0.4 seconds, and only once while the file stays
// blocked, so the game does not stop for a moment at every autosave. The old file is whole all the while.
const nap = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const blocked = new Set();
function store(k, text) {
  for (let i = 0; ; i++) {
    try { write(path.join(SAVES, k + '.json'), text); blocked.delete(k); return; } catch (e) {
      const held = ['EPERM', 'EBUSY', 'EACCES'].includes(e.code);
      if (!held || blocked.has(k) || i === 8) { if (held) blocked.add(k); throw e; }
      nap(50);
    }
  }
}
// Reading is tried for 2 seconds, and only at the start. What still can't be read is never written over or deleted (locked), because
// nobody knows what is in it: the title screen then offers to try again. If the folder itself can't be read, that goes for every file.
const locked = new Set();
let shut = false;
const safe = k => KEY.test(k) && !shut && !locked.has(k);
function patient(what) {
  for (let i = 0; ; i++) try { return what(); } catch (e) { if (e.code === 'ENOENT' || i === 20) throw e; nap(100); }
}
// text: what the files hold. names: every file there is, also one that could not be read, or null without a folder. held: what is locked.
function readSaves() {
  const text = {};
  let names = null;
  shut = false; locked.clear();
  try { names = patient(() => fs.readdirSync(SAVES)).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).filter(k => KEY.test(k)); } catch (e) {
    if (e.code !== 'ENOENT') { shut = true; console.error('Could not read:', e.message); } // otherwise it is the first start
  }
  for (const k of names || []) try { text[k] = patient(() => fs.readFileSync(path.join(SAVES, k + '.json'), 'utf8')); } catch (e) {
    if (e.code !== 'ENOENT') { locked.add(k); console.error('Could not read:', e.message); }
  }
  return { text, names, held: shut ? ['holdfast.save.v1'] : [...locked] };
}
const windowed = () => { try { return JSON.parse(fs.readFileSync(WINDOW, 'utf8')); } catch (e) { return {}; } };

// A fixed address of its own, because the browser part keeps storage per address.
protocol.registerSchemesAsPrivileged([{ scheme: 'holdfast', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

let win = null;
function open() {
  const was = windowed();
  win = new BrowserWindow({
    width: 1280, height: 720, minWidth: 800, minHeight: 450, ...was.size, useContentSize: true,
    fullscreen: was.full !== false, backgroundColor: '#14302c', title: 'Rival Isles', show: false,
    icon: path.join(WWW, 'icon-512.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false },
  });
  // The computer layout is drawn for 1440 by 810 points and grows with the screen. It needs 1180 by 620 (roomy in game/ui/device.js);
  // a smaller window gets the phone's layout.
  const fit = () => {
    if (!win) return;
    const [w, h] = win.getContentSize();
    win.webContents.setZoomFactor(Math.min(4, Math.max(.8, Math.min(w / 1440, h / 810))));
  };
  const remember = () => { try { write(WINDOW, JSON.stringify({ full: win.isFullScreen(), size: win.isFullScreen() ? windowed().size : { width: win.getContentSize()[0], height: win.getContentSize()[1] } })); } catch (e) { /* not worth stopping for */ } };
  win.on('resize', fit);
  win.webContents.on('dom-ready', fit);
  const turned = () => { remember(); win.webContents.send('full'); }; // the Settings page shows which one it is
  win.on('enter-full-screen', turned);
  win.on('leave-full-screen', turned);
  win.on('close', remember);
  win.on('closed', () => { win = null; });
  win.once('ready-to-show', () => { fit(); win.show(); });
  win.webContents.on('before-input-event', (e, i) => {
    if (i.type === 'keyDown' && !i.isAutoRepeat && (i.key === 'F11' || (i.key === 'Enter' && i.alt))) { e.preventDefault(); win.setFullScreen(!win.isFullScreen()); }
  });
  // The game has no links. Anything else that tries to open goes nowhere.
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('holdfast://game/')) e.preventDefault(); });
  win.loadURL('holdfast://game/index.html');
}

// Only the game's own page may use these.
const ours = e => !!e.senderFrame && e.senderFrame.url.startsWith('holdfast://game/');
ipcMain.on('saves', e => { e.returnValue = ours(e) ? readSaves() : { text: {}, names: null, held: [] }; });
// The first value given to returnValue is sent at once and is the answer, so each of these sets it exactly once, when the work is done.
const answer = (what, work) => ipcMain.on(what, (e, k, v) => {
  let done = false;
  if (ours(e) && safe(k)) try { done = work(k, v); } catch (err) { console.error(`Could not ${what}:`, err.message); }
  e.returnValue = done;
});
answer('store', (k, v) => { if (typeof v !== 'string') return false; store(k, v); return true; });
answer('remove', k => { fs.rmSync(path.join(SAVES, k + '.json'), { force: true }); return true; });
ipcMain.on('full', e => { if (ours(e) && win) win.setFullScreen(!win.isFullScreen()); });
ipcMain.on('isFull', e => { e.returnValue = ours(e) && !!win && win.isFullScreen(); });
// The performance log, for finding out later why a game was slow: the page's own numbers (game/ui/perf.js) with the memory and processor use of
// each part of the app beside them. It stays on this computer, outside the saves folder, so Steam Cloud leaves it alone. At 1 MB it starts over.
const LOG = path.join(DATA, 'logs', 'performance.log');
function log(what, x) {
  try {
    fs.mkdirSync(path.dirname(LOG), { recursive: true });
    if (fs.existsSync(LOG) && fs.statSync(LOG).size > 1e6) fs.renameSync(LOG, LOG.replace('.log', '.old.log'));
    fs.appendFile(LOG, JSON.stringify({ at: new Date().toISOString(), what, ...x }) + '\n', () => {});
  } catch (e) { /* never worth stopping for */ }
}
// Name, memory in MB, and seconds of processor time since the start.
const parts = () => app.getAppMetrics().map(m => [m.type, Math.round((m.memory.privateBytes || m.memory.workingSetSize) / 1024), Math.round((m.cpu.cumulativeCPUUsage || 0) * 10) / 10]);
ipcMain.on('log', (e, line) => {
  if (!ours(e) || typeof line !== 'string' || line.length > 20000) return;
  let x; try { x = JSON.parse(line); } catch (err) { return; }
  const d = win && screen.getDisplayMatching(win.getBounds());
  log('play', { ...x, parts: parts(), screen: d && [d.size.width, d.size.height, d.scaleFactor, d.displayFrequency], focus: !!win && win.isFocused() });
});
app.on('child-process-gone', (e, d) => log('gone', { type: d.type, reason: d.reason, code: d.exitCode }));
app.on('render-process-gone', (e, w, d) => log('gone', { type: 'page', reason: d.reason, code: d.exitCode }));
app.whenReady().then(async () => {
  await new Promise(done => setTimeout(done, 5000)); // asked sooner, the graphics card is not known yet
  let gpu = null; try { gpu = (await app.getGPUInfo('basic')).gpuDevice.map(g => [g.vendorId, g.deviceId, g.active]); } catch (e) { /* not known */ }
  log('start', { version: app.getVersion(), electron: process.versions.electron, steam: steam.on(), memory: Math.round(process.getSystemMemoryInfo().total / 1024), gpu, features: app.getGPUFeatureStatus().gpu_compositing, screens: screen.getAllDisplays().map(d => [d.size.width, d.size.height, d.scaleFactor, d.displayFrequency]) });
});
ipcMain.on('quit', e => { if (ours(e)) app.quit(); });

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(() => {
    protocol.handle('holdfast', q => {
      const file = path.join(WWW, path.normalize(decodeURIComponent(new URL(q.url).pathname)));
      if (!file.startsWith(WWW + path.sep)) return new Response('', { status: 404 });
      return net.fetch(pathToFileURL(file).toString());
    });
    Menu.setApplicationMenu(null);
    open();
  });
}
