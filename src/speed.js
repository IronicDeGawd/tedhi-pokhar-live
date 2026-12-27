// Keeps the game smooth: picks the sharpest picture level the machine can hold. `pick` measures while the loading screen is up, `frame` watches afterwards.
const SMOOTH = 1000 / 60, SKIP = 20, COUNT = 45, PATIENCE = 12; // SKIP frames are ignored after a change, then COUNT frames make one reading

export function createSpeed(stage) {
  let auto = true, best = stage.top, last = 0, gaps = [], skip = SKIP, good = 0, wait = PATIENCE, fall = null, useless = false;
  const go = i => { stage.setLevel(i); gaps = []; skip = SKIP; good = 0; };
  return {
    get auto() { return auto; },
    set(level) { auto = level === 'auto'; fall = null; useless = false; wait = PATIENCE; go(auto ? best : +level); }, // a level number, or 'auto'
    // Draw a few frames at each level and time them right to the end of the graphics card's work. The answer is also the sharpest `frame` will ever use.
    pick(draw, now = () => performance.now()) {
      const gl = stage.renderer.getContext(), px = new Uint8Array(4), finish = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const time = () => { for (let i = 0; i < 3; i++) draw(); finish(); const t = now(); for (let i = 0; i < 6; i++) { draw(); finish(); } return (now() - t) / 6; };
      let ms = time();
      if (ms > SMOOTH) while (ms > SMOOTH && stage.level > 0) { go(stage.level - 1); ms = time(); }
      else while (ms < SMOOTH * 0.5 && stage.level < stage.top) { go(stage.level + 1); ms = time(); if (ms > SMOOTH * 0.85) { go(stage.level - 1); break; } }
      best = stage.level;
    },
    // Called with every frame's time stamp. Steps down when frames are late, and tries the sharper level again after a long smooth stretch, waiting twice as long each time.
    frame(now) {
      const gap = now - last; last = now; if (!auto || useless || gap > 250 || gap <= 0) return; // a hidden tab is not a slow machine
      if (skip > 0) { skip--; return; } gaps.push(gap); if (gaps.length < COUNT) return;
      const mean = gaps.reduce((a, b) => a + b, 0) / COUNT; gaps = [];
      if (mean > SMOOTH * 1.22) {
        if (stage.level > 0) { fall ??= { from: stage.level, mean }; wait *= 2; go(Math.max(0, stage.level - (mean > SMOOTH * 2 ? 2 : 1))); }
        else if (fall && mean > fall.mean * 0.9) { useless = true; go(fall.from); } // far fewer pixels did not help, so pixels are not the problem (a browser saving battery caps at 30, for one): give the sharper picture back
        return;
      }
      good = mean < SMOOTH * 1.06 ? good + 1 : 0; if (good >= wait && stage.level < best) go(stage.level + 1); else if (good && stage.level === best) fall = null;
    },
  };
}
