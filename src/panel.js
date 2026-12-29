// The ?dev panel: live speed numbers, and switches for everything that costs time.
import { LEVELS } from './stage.js';
import { EVENTS } from './events.js';

export function createPanel({ stage, speed, world, sky, water: well, events }) {
  const { renderer: R, composer, ao, sun, shade } = stage, info = R.info, water = world.group.userData.water, plants = []; world.group.traverse(o => { if (o.isInstancedMesh) plants.push(o); });
  info.autoReset = false; // count the whole frame, not just its last pass
  const gl = R.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'), card = String((ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) || 'unknown').replace(/^ANGLE \(|\)$/g, '').slice(0, 60);
  const box = document.createElement('div'); box.id = 'dev'; box.innerHTML = '<style>#dev{position:fixed;right:10px;top:10px;z-index:5;width:236px;padding:8px 10px;border-radius:8px;background:#14100bd9;color:#f4ead2;font:12px/1.5 ui-monospace,Menlo,monospace}#dev b{font-size:20px}#dev pre{margin:0 0 6px;font:inherit;white-space:pre-wrap}#dev label{display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:24px}#dev select{font:inherit;max-width:130px}#dev summary{cursor:pointer}</style><details open><summary><b></b></summary><pre></pre></details>';
  document.body.append(box); const fps = box.querySelector('b'), text = box.querySelector('pre'), body = box.querySelector('details'), rows = {};
  const row = (name, options, now, pick) => { const l = document.createElement('label'), s = document.createElement('select'); l.append(name, s); for (const [v, t] of options) s.add(new Option(t, v)); s.value = now; s.onchange = () => { pick(s.value); s.blur(); }; body.append(l); rows[name] = s; }; // blur, so WASD goes back to walking
  // Quality sets both of the next two. Choosing either by hand fixes the level first, so auto does not undo it.
  const byHand = () => { const r = rows.Sharpness.value, a = rows['Contact shade'].value; speed.set(stage.level); rows.Quality.value = String(stage.level); if (r) stage.setRatio(+r); if (a) stage.setAO(a === 'off' ? null : a); };
  row('Quality', [['auto', 'Auto'], ...LEVELS.slice(0, stage.top + 1).map((l, i) => [String(i), `${i}: ${l.ratio}x`])], 'auto', v => { rows.Sharpness.value = rows['Contact shade'].value = ''; speed.set(v); });
  row('Sharpness', [['', 'by quality'], ...[0.75, 1, 1.25, 1.5, 2].map(r => [String(r), `${r}x`])], '', byHand);
  row('Contact shade', [['', 'by quality'], ['off', 'off'], ['Performance', 'lowest'], ['Low', 'low'], ['Medium', 'medium'], ['High', 'high']], '', byHand);
  row('Shade size', [['half', 'half'], ['full', 'full']], 'half', v => { ao.configuration.halfRes = v === 'half'; });
  row('Shadows', [['kept', 'kept'], ['live', 'every frame'], ['off', 'off']], 'kept', v => { shade.live = v === 'live'; shade.stale = true; sun.castShadow = v !== 'off'; });
  row('Pond mirror', [['some', 'when needed'], ['1', 'every frame'], ['off', 'hide pond']], 'some', v => { water.visible = v !== 'off'; water.userData.every = v === '1' ? 1 : 0; });
  row('Edge smoothing', [['on', 'on'], ['off', 'off']], 'on', v => { const p = composer.passes, last = p[p.length - 1]; last.enabled = v === 'on'; p[p.length - 2].renderToScreen = v !== 'on'; });
  row('Handpump', [['', 'by the day'], ['good', 'works'], ['cough', 'coughs'], ['dry', 'dry']], '', v => { well.fixed = v || null; });
  row('Event', [['', 'by the day'], ['-', 'none'], ...Object.entries(EVENTS).map(([n, e]) => [n, e.hours ? `${n} (${e.hours[0]} to ${e.hours[1]})` : `${n} (a chapter)`])], '', v => { events.fixed = v ? v.replace('-', '') : null; });
  row('Sky',[['', 'by the clock'], ['12,0', 'day'], ['15,1', 'rain'], ['18.2,0', 'sunset'], ['20.5,0', 'night'], ['20.5,1', 'night rain']], '', v => { const [hour, rain] = v.split(',').map(Number); sky.fixed = v ? { hour, rain } : null; });
  row('Plants',[['on', 'on'], ['off', 'off']], 'on', v => { for (const o of plants) o.visible = v === 'on'; shade.stale = true; });
  let gaps = [], work = 0, last = 0, since = 0;
  return {
    frame(now, ms) { // time stamp, and how long the game's own code took
      const calls = info.render.calls, tris = info.render.triangles; info.reset(); if (last) gaps.push(now - last); last = now; work += ms; if (now - since < 500 || !gaps.length) return; since = now;
      const n = gaps.length, mean = gaps.reduce((a, b) => a + b, 0) / n, c = R.domElement, l = LEVELS[stage.level];
      fps.textContent = `${Math.round(1000 / mean)} FPS`;
      text.textContent = `frame ${mean.toFixed(1)} ms, worst ${Math.max(...gaps).toFixed(0)}\nin our loop ${(work / n).toFixed(1)} ms\n${c.width} x ${c.height} (${R.getPixelRatio()}x of ${devicePixelRatio}x)\nlevel ${stage.level} of ${stage.top}${speed.auto ? ', auto' : ', fixed'}, shade ${stage.shading || 'off'}${l.ratio === R.getPixelRatio() ? '' : ' *'}\n${calls} draws, ${(tris / 1e6).toFixed(2)}M triangles\n${info.memory.textures} textures, ${info.programs.length} shaders\n${card}`;
      gaps = []; work = 0;
    },
  };
}
