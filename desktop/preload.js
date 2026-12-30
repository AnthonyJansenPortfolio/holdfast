// Runs before the game. The files are the real saves (Steam Cloud may have brought newer ones), so they go into the page's storage first.
const { contextBridge, ipcRenderer } = require('electron');
const saves = ipcRenderer.sendSync('saves');
for (const k in saves) try { localStorage.setItem(k, saves[k]); } catch (e) { /* storage full: the file is still safe */ }
contextBridge.exposeInMainWorld('holdfastNativeApi', {
  store: (k, v) => ipcRenderer.sendSync('store', k, v),
  full: () => ipcRenderer.send('full'),
  quit: () => ipcRenderer.send('quit'),
});
