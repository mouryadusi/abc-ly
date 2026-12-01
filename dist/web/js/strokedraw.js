// Draws approved stroke data (100 x 100 coordinates): numbered start points, direction arrows and a replay.
// Used by the lesson screen and by the educator tool, so both show exactly the same thing.
import { resample } from '../../src/engine/strokes.js';
const at = (p, w) => [p[0] * w / 100, p[1] * w / 100];
export function drawStarts(ctx, w, set, colour = '#1F6F4F') {
  ctx.save();
  // Drawn last to first, so where start points crowd together the earlier number stays on top.
  [...set.strokes.entries()].reverse().forEach(([i, s]) => {
    const pts = resample(s.points, 24), [x, y] = at(pts[0], w), [ax, ay] = at(pts[4], w), a = Math.atan2(ay - y, ax - x), r = w * 0.036;
    ctx.fillStyle = ctx.strokeStyle = colour; ctx.lineWidth = w * 0.012; ctx.lineCap = 'round';
    const tx = x + Math.cos(a) * r * 2.5, ty = y + Math.sin(a) * r * 2.5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tx + Math.cos(a) * r * .7, ty + Math.sin(a) * r * .7);
    ctx.lineTo(tx + Math.cos(a + 2.3) * r * .7, ty + Math.sin(a + 2.3) * r * .7); ctx.lineTo(tx + Math.cos(a - 2.3) * r * .7, ty + Math.sin(a - 2.3) * r * .7); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = `700 ${r * 1.25}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1), x, y);
  });
  ctx.restore();
}
// Animates the strokes in order. `redraw` paints the background before each frame. Returns a cancel function.
export function replay(ctx, w, set, redraw, { colour = '#2B2F6B', msPerStroke = 900, instant = false } = {}) {
  let raf = 0, start = null;
  const paths = set.strokes.map(s => resample(s.points, 60));
  const frame = now => {
    start ??= now;
    const t = instant ? paths.length : (now - start) / msPerStroke;
    redraw();
    ctx.save(); ctx.strokeStyle = colour; ctx.lineWidth = w * 0.05; ctx.lineCap = ctx.lineJoin = 'round';
    paths.forEach((p, i) => {
      const n = Math.floor(Math.min(1, Math.max(0, t - i)) * (p.length - 1));
      if (t <= i) return;
      ctx.beginPath(); ctx.moveTo(...at(p[0], w)); for (let k = 1; k <= n; k++) ctx.lineTo(...at(p[k], w)); ctx.stroke();
    });
    ctx.restore();
    if (t < paths.length) raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
