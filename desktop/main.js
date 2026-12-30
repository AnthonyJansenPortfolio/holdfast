// The desktop app for Steam, on Windows. A Steam Deck runs the same build through Proton. It shows the same page as the web version.
const { app, BrowserWindow, Menu, ipcMain, net, protocol } = require('electron');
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
function readSaves() {
  const out = {};
  try {
    for (const f of fs.readdirSync(SAVES)) {
      const k = f.replace(/\.json$/, '');
      if (f.endsWith('.json') && KEY.test(k)) out[k] = fs.readFileSync(path.join(SAVES, f), 'utf8');
    }
  } catch (e) { /* first start */ }
  return out;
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
  // The computer layout is drawn for 1440 by 810 points and grows with the screen. It needs 1180 by 620 (roomy in index.html);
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
ipcMain.on('saves', e => { e.returnValue = ours(e) ? readSaves() : {}; });
ipcMain.on('store', (e, k, v) => {
  e.returnValue = false;
  if (!ours(e) || !KEY.test(k) || typeof v !== 'string') return;
  try { write(path.join(SAVES, k + '.json'), v); e.returnValue = true; } catch (err) { console.error('Could not save:', err.message); }
});
ipcMain.on('full', e => { if (ours(e) && win) win.setFullScreen(!win.isFullScreen()); });
ipcMain.on('isFull', e => { e.returnValue = ours(e) && !!win && win.isFullScreen(); });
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
