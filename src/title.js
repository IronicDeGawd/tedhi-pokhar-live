// The title screen: the loading picture with its bar swapped for "play". It also says early, in plain words, if speaking cannot work here.
import { wake } from './speak.js';
import { trouble } from './hear.js';

export function createTitle(saved) { // resolves with true to start over, false to go on from the save
  const $ = id => document.getElementById(id), box = $('load'), play = $('play'), anew = $('anew'), warn = $('warn'); if (!box) return Promise.resolve(false);
  play.textContent = saved ? 'जारी रखिए' : 'खेल शुरू कीजिए'; anew.hidden = !saved;
  box.removeAttribute('role'); for (const a of ['aria-label', 'aria-valuemin', 'aria-valuemax', 'aria-valuenow']) box.removeAttribute(a);
  $('loadbar').hidden = $('loadline').hidden = true; $('menu').hidden = false; box.classList.add('title'); if (!matchMedia('(pointer: coarse)').matches) play.focus({ preventScroll: true }); // Enter starts it
  trouble().then(t => { warn.textContent = t; warn.hidden = !t; });
  return new Promise(ok => { const go = over => { box.inert = true; wake(); ok(over); }; play.onclick = () => go(false); anew.onclick = () => go(true); }); // the press is also what lets the browser play sound
}
