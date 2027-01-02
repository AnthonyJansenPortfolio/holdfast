// Runs before the game. The files are the real saves (Steam Cloud may have brought newer ones), so they go into the page's storage first.
const { contextBridge, ipcRenderer } = require('electron');
const { text, names, held } = ipcRenderer.sendSync('saves');
// A saved game without a file was deleted, here or on another computer. Only those: anything else in the page's storage is left alone.
if (names) for (const k of Object.keys(localStorage)) if (/^holdfast\.slot\.\d+$/.test(k) && !names.includes(k)) localStorage.removeItem(k);
for (const k in text) try { localStorage.setItem(k, text[k]); } catch (e) { /* storage full: the file is still safe */ }
contextBridge.exposeInMainWorld('holdfastNativeApi', {
  store: (k, v) => ipcRenderer.sendSync('store', k, v),
  held, // saves that are there but could not be read, because something else holds the file
  remove: k => ipcRenderer.sendSync('remove', k),
  full: () => ipcRenderer.send('full'),
  isFull: () => ipcRenderer.sendSync('isFull'),
  onFull: f => { ipcRenderer.on('full', () => f()); },
  log: line => ipcRenderer.send('log', line), // the performance log
  quit: () => ipcRenderer.send('quit'),
});
