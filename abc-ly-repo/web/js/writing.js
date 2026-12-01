// Writing canvas: pointer input, undo/redo/eraser, tracing guides, coverage check. Honest: coverage only.
import { coverageScore, G } from '../../src/engine/coverage.js';
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
export function createWriter({ guide, ink, box }) {
  let strokes = [], redo = [], erase = false, active = null, cur = null, mode = '', ch = '', font = 'sans-serif';
  const ro = new ResizeObserver(() => size()); ro.observe(box);
  function size() {
    const w = box.clientWidth; if (!w) return; const d = Math.min(devicePixelRatio || 1, 3);
    [guide, ink].forEach(c => { c.width = c.height = Math.round(w * d); }); drawGuide(); redraw();
  }
  function glyph(ctx, w, m) {
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `700 ${w * 0.62}px ${font}`;
    if (m === 'ref') { ctx.fillStyle = '#000'; ctx.fillText(ch, w / 2, w / 2); }
    else if (m === 'trace') { ctx.fillStyle = css('--ink-soft'); ctx.globalAlpha = 0.3; ctx.fillText(ch, w / 2, w / 2); ctx.globalAlpha = 1;
      ctx.strokeStyle = css('--ink-soft'); ctx.lineWidth = w * 0.006; ctx.setLineDash([w * 0.012, w * 0.014]); ctx.strokeText(ch, w / 2, w / 2); }
    else if (m === 'guided') { ctx.fillStyle = css('--ink-soft'); ctx.globalAlpha = 0.18; ctx.fillText(ch, w / 2, w / 2); }
    else if (m === 'reveal') { ctx.fillStyle = css('--success'); ctx.globalAlpha = 0.35; ctx.fillText(ch, w / 2, w / 2); }
    ctx.restore();
  }
  function drawGuide(m = mode) {
    const w = guide.width, g = guide.getContext('2d'); g.clearRect(0, 0, w, w);
    g.strokeStyle = css('--line'); g.lineWidth = 2; g.setLineDash([8, 10]); g.beginPath();
    g.moveTo(w / 2, w * 0.06); g.lineTo(w / 2, w * 0.94); g.moveTo(w * 0.06, w / 2); g.lineTo(w * 0.94, w / 2); g.stroke(); g.setLineDash([]);
    if (m) glyph(g, w, m);
  }
  function paint(x, w, s, from) {
    x.save(); x.lineCap = x.lineJoin = 'round'; x.lineWidth = w * (s.e ? 0.11 : 0.05); x.globalCompositeOperation = s.e ? 'destination-out' : 'source-over';
    x.strokeStyle = css('--primary') || '#2B2F6B'; const p = s.p; x.beginPath();
    if (p.length === 1) { x.arc(p[0][0] * w, p[0][1] * w, x.lineWidth / 2, 0, 7); x.fillStyle = x.strokeStyle; x.fill(); }
    else { const f = Math.max(from - 1, 0); x.moveTo(p[f][0] * w, p[f][1] * w); for (let i = Math.max(from, 1); i < p.length; i++) x.lineTo(p[i][0] * w, p[i][1] * w); x.stroke(); }
    x.restore();
  }
  function redraw() { const w = ink.width, x = ink.getContext('2d'); x.clearRect(0, 0, w, w); strokes.forEach(s => paint(x, w, s, 0)); }
  const pt = e => { const r = ink.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  ink.addEventListener('pointerdown', e => {
    if (active !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
    active = e.pointerId; ink.setPointerCapture(e.pointerId); cur = { e: erase, p: [pt(e)] }; strokes.push(cur); redo = []; paint(ink.getContext('2d'), ink.width, cur, 0); e.preventDefault();
  });
  ink.addEventListener('pointermove', e => { if (e.pointerId !== active) return; const n = cur.p.length; cur.p.push(pt(e)); paint(ink.getContext('2d'), ink.width, cur, n); e.preventDefault(); });
  ['pointerup', 'pointercancel'].forEach(t => ink.addEventListener(t, e => { if (e.pointerId === active) active = null; }));
  const maskOf = c => { const t = document.createElement('canvas'); t.width = t.height = G; const x = t.getContext('2d'); x.drawImage(c, 0, 0, G, G);
    const d = x.getImageData(0, 0, G, G).data, m = new Uint8Array(G * G); for (let i = 0; i < G * G; i++) m[i] = d[i * 4 + 3] > 25 ? 1 : 0; return m; };
  return {
    configure(c, f) { ch = c; font = f; strokes = []; redo = []; erase = false; },
    setMode(m) { mode = m; strokes = []; redo = []; erase = false; size(); },
    undo() { if (strokes.length) { redo.push(strokes.pop()); redraw(); } }, redo() { if (redo.length) { strokes.push(redo.pop()); redraw(); } },
    clear() { strokes = []; redo = []; redraw(); drawGuide(); }, toggleErase() { erase = !erase; return erase; },
    hasInk: () => strokes.some(s => !s.e),
    score() { const w = ink.width, rc = document.createElement('canvas'); rc.width = rc.height = w; glyph(rc.getContext('2d'), w, 'ref'); return coverageScore(maskOf(rc), maskOf(ink)); },
    reveal() { drawGuide('reveal'); }, size, destroy() { ro.disconnect(); },
    strokeCount: () => strokes.length,
  };
}
