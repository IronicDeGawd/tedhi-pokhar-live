// The loading screen in index.html: a real progress bar, then the first frames are drawn behind it so the game does not start with a stutter.
import * as T from 'three';

const BYTES = { village: 8609644, pintu: 1864540, nikhil: 1433644 }, ALL = Object.values(BYTES).reduce((a, b) => a + b); // the three big files are nearly all of the download

export function createLoading() {
  const box = document.getElementById('load'), fill = document.getElementById('loadfill'), pct = document.getElementById('loadpct'), say = document.getElementById('loadsay');
  const got = {}; let shown = 0, idle = true, freed = null;
  const show = k => { shown = Math.max(shown, Math.min(1, k)); if (fill) fill.style.transform = `scaleX(${shown})`; if (pct) pct.textContent = `${Math.round(shown * 100)}%`; box?.setAttribute('aria-valuenow', Math.round(shown * 100)); };
  T.DefaultLoadingManager.onStart = () => { idle = false; }; T.DefaultLoadingManager.onLoad = () => { idle = true; freed?.(); };
  const oops = ev => { console.error(ev.reason || ev.error || ev.message); if (!say) return; box.classList.add('oops'); say.textContent = 'गाँव खुल नहीं पाया। इंटरनेट देखकर दोबारा कोशिश कीजिए।'; document.getElementById('loadagain').hidden = false; };
  addEventListener('error', oops); addEventListener('unhandledrejection', oops);
  const breathe = () => new Promise(ok => { const t = setTimeout(ok, 120); requestAnimationFrame(() => { clearTimeout(t); setTimeout(ok); }); }); // let the browser paint the bar; a hidden tab has no frames, so do not wait for one for ever
  return {
    bytes: name => ev => { got[name] = Math.min(ev.loaded, BYTES[name] || 0); show(0.8 * Object.values(got).reduce((a, b) => a + b, 0) / ALL); },
    textures: () => (idle ? null : new Promise(ok => { freed = ok; })), // every picture has arrived
    async step(k, text) { show(k); if (say && text) say.textContent = text; await breathe(); },
    ready() { show(1); removeEventListener('error', oops); removeEventListener('unhandledrejection', oops); }, // everything is in: from here the same picture is the title screen
    done() { this.ready(); if (!box) return; box.classList.add('gone'); setTimeout(() => box.remove(), 700); },
  };
}
