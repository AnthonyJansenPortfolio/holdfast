// Loaded before the game in the iOS and Android apps. Phones may clear a web page's storage when space runs low,
// so saves are also kept in the app's own storage and brought back from there.
(() => {
  const { Capacitor, registerPlugin } = window.capacitorExports || {};
  if (!Capacitor || !Capacitor.isNativePlatform()) return;
  const Preferences = registerPlugin('Preferences'), App = registerPlugin('App'), waiting = new Map();
  // The game saves every 5 seconds. The second copy is written every 30, and at once when the app is left.
  // null means deleted. What fails is tried again next time, unless something newer is waiting by then.
  const flush = () => {
    const all = [...waiting]; waiting.clear();
    return Promise.all(all.map(([key, value]) => (value === null ? Preferences.remove({ key }) : Preferences.set({ key, value }))
      .catch(e => { console.error('Could not save: ' + e.message); if (!waiting.has(key)) waiting.set(key, value); })));
  };
  setInterval(flush, 30000);
  addEventListener('pagehide', () => setTimeout(flush));
  document.addEventListener('visibilitychange', () => { if (document.hidden) setTimeout(flush); }); // after the game's own save

  const native = window.holdfastNative = { kind: 'mobile', store: (k, v) => { waiting.set(k, v); }, back: null,
    // At once, so a deleted game can't come back from here. The rest goes along, in case it was moved out of the deleted one.
    remove: k => { waiting.delete(k); waiting.set(k, null); flush(); } };
  // Android only: Apple does not let an app close itself. Leaves once the second copy is written, or after a second.
  if (Capacitor.getPlatform() === 'android') native.quit = () => Promise.race([flush(), new Promise(r => setTimeout(r, 1000))]).then(() => App.exitApp());
  App.addListener('backButton', () => { if (!native.back || !native.back()) App.minimizeApp(); });

  // Only when the page's storage is empty: otherwise it is the newer one.
  (async () => {
    const { keys } = await Preferences.keys(), lost = keys.filter(k => k.startsWith('holdfast.') && localStorage.getItem(k) === null);
    if (!lost.includes('holdfast.save.v1')) return;
    for (const key of lost) { const { value } = await Preferences.get({ key }); if (value !== null && localStorage.getItem(key) === null) localStorage.setItem(key, value); }
    if (localStorage.getItem('holdfast.save.v1') !== null) location.reload();
  })().catch(e => console.error('Could not look for saves: ' + e.message));
})();
