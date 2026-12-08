// Writing canvas: pointer input, undo/redo/eraser, tracing guides, coverage check, and (only when an
// educator-approved stroke set exists) stroke demonstration and stroke capture. Without one, the check is
// coverage only: how much of the letter was covered and how much ink strayed. It is not recognition.
import { coverageScore, G } from '../../src/engine/coverage.js';
import { GLYPH_FRAME } from '../../src/engine/strokes.js';
import { drawStarts, replay } from './strokedraw.js';
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
export function createWriter({ guide, ink, box, onChange = () => {}, announce = () => {}, words = {} }) {
  let strokes = [], redo = [], erase = false, active = null, cur = null, mode = '', ch = '', font = 'sans-serif', colour = 1, template = null, stopDemo = null, penSeen = false, dead = false;
  const ro = new ResizeObserver(() => size()); ro.observe(box);
  function size() {
    const w = box.clientWidth; if (!w) return; const d = Math.min(devicePixelRatio || 1, 3), px = Math.round(w * d);
    if (guide.width !== px) [guide, ink].forEach(c => { c.width = c.height = px; });
    drawGuide(); redraw();
  }
  function glyph(ctx, w, m) {
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${GLYPH_FRAME.weight} ${w * GLYPH_FRAME.scale}px ${font}`;
    if (m === 'ref') { ctx.fillStyle = '#000'; ctx.fillText(ch, w / 2, w / 2); }
    else if (m === 'trace') { ctx.fillStyle = css('--ink-soft'); ctx.globalAlpha = 0.2; ctx.fillText(ch, w / 2, w / 2); ctx.globalAlpha = 0.75;
      ctx.strokeStyle = css('--ink-soft'); ctx.lineWidth = w * 0.005; ctx.setLineDash([w * 0.012, w * 0.014]); ctx.strokeText(ch, w / 2, w / 2); }
    else if (m === 'guided') { ctx.fillStyle = css('--ink-soft'); ctx.globalAlpha = 0.16; ctx.fillText(ch, w / 2, w / 2); }
    else if (m === 'reveal') { ctx.fillStyle = css('--success'); ctx.globalAlpha = 0.38; ctx.fillText(ch, w / 2, w / 2); }
    ctx.restore();
  }
  function drawGuide(m = mode, starts = true) {
    const w = guide.width, g = guide.getContext('2d'); g.clearRect(0, 0, w, w);
    g.save(); g.strokeStyle = css('--rule'); g.lineWidth = Math.max(2, w * .004); g.setLineDash([w * .016, w * .02]); g.beginPath();
    g.moveTo(w / 2, w * 0.07); g.lineTo(w / 2, w * 0.93); g.moveTo(w * 0.07, w / 2); g.lineTo(w * 0.93, w / 2); g.stroke(); g.restore();
    if (m) glyph(g, w, m);
    if (starts && template && (m === 'trace' || m === 'guided')) drawStarts(g, w, template, css('--success'));
  }
  function paint(x, w, s, from) {
    x.save(); x.lineCap = x.lineJoin = 'round'; x.lineWidth = w * (s.e ? 0.11 : 0.052); x.globalCompositeOperation = s.e ? 'destination-out' : 'source-over';
    x.strokeStyle = css(`--crayon-${s.c}`) || '#2B2F6B'; const p = s.p; x.beginPath();
    if (p.length === 1) { x.arc(p[0][0] * w, p[0][1] * w, x.lineWidth / 2, 0, 7); x.fillStyle = x.strokeStyle; x.fill(); }
    else { const f = Math.max(from - 1, 0); x.moveTo(p[f][0] * w, p[f][1] * w); for (let i = Math.max(from, 1); i < p.length; i++) x.lineTo(p[i][0] * w, p[i][1] * w); x.stroke(); }
    x.restore();
  }
  function redraw() { const w = ink.width, x = ink.getContext('2d'); x.clearRect(0, 0, w, w); strokes.forEach(s => paint(x, w, s, 0)); }
  const maskOf = c => { const t = document.createElement('canvas'); t.width = t.height = G; const x = t.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, G, G);
    const d = x.getImageData(0, 0, G, G).data, m = new Uint8Array(G * G); for (let i = 0; i < G * G; i++) m[i] = d[i * 4 + 3] > 25 ? 1 : 0; return m; };
  function score() {
    const w = ink.width; if (!w) return null;
    const rc = document.createElement('canvas'); rc.width = rc.height = w; glyph(rc.getContext('2d'), w, 'ref'); return coverageScore(maskOf(rc), maskOf(ink));
  }
  const changed = () => onChange(score());
  const endDemo = () => { if (stopDemo) { stopDemo(); stopDemo = null; drawGuide(); } };
  const pt = e => { const r = ink.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  ink.addEventListener('pointerdown', e => {
    if (e.pointerType === 'pen') penSeen = true;
    // Once a stylus is in use, ignore touches so a resting hand does not leave marks.
    if (active !== null || (e.pointerType === 'mouse' && e.button !== 0) || (penSeen && e.pointerType === 'touch')) return;
    endDemo(); active = e.pointerId; ink.setPointerCapture(e.pointerId); cur = { e: erase, c: colour, p: [pt(e)] }; strokes.push(cur); redo = []; paint(ink.getContext('2d'), ink.width, cur, 0); e.preventDefault();
  });
  // Keyboard pen, for people who cannot use a touch screen or mouse (keyboard, Switch Control, some screen-reader setups):
  // arrow keys move a visible pen, Space or Enter lowers or lifts it, Shift takes bigger steps, Escape lifts it.
  const kb = { x: 0.5, y: 0.5, down: false }, cursor = Object.assign(document.createElement('span'), { className: 'pen-cursor', hidden: true }); cursor.setAttribute('aria-hidden', 'true'); box.append(cursor);
  const place = () => { cursor.style.left = kb.x * 100 + '%'; cursor.style.top = kb.y * 100 + '%'; cursor.classList.toggle('down', kb.down); };
  const lift = () => { if (!kb.down) return; kb.down = false; active = null; place(); changed(); };
  ink.addEventListener('focus', () => { if (!ink.matches(':focus-visible')) return; cursor.hidden = false; place(); });
  ink.addEventListener('blur', () => { lift(); cursor.hidden = true; });
  ink.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], step = e.shiftKey ? 0.08 : 0.025;
    if (d) {
      e.preventDefault(); cursor.hidden = false; endDemo();
      kb.x = Math.min(1, Math.max(0, kb.x + d[0] * step)); kb.y = Math.min(1, Math.max(0, kb.y + d[1] * step));
      if (kb.down && cur) { const n = cur.p.length; cur.p.push([kb.x, kb.y]); paint(ink.getContext('2d'), ink.width, cur, n); }
      place();
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault(); cursor.hidden = false;
      if (kb.down) { lift(); announce(words.up ?? ''); }
      else if (active === null) { endDemo(); kb.down = true; active = 'kb'; cur = { e: erase, c: colour, p: [[kb.x, kb.y]] }; strokes.push(cur); redo = []; paint(ink.getContext('2d'), ink.width, cur, 0); place(); announce(words.down ?? ''); }
    } else if (e.key === 'Escape' && kb.down) { e.preventDefault(); lift(); announce(words.up ?? ''); }
  });
  ink.addEventListener('pointermove', e => { if (e.pointerId !== active) return; const n = cur.p.length; cur.p.push(pt(e)); paint(ink.getContext('2d'), ink.width, cur, n); e.preventDefault(); });
  ['pointerup', 'pointercancel'].forEach(t => ink.addEventListener(t, e => { if (e.pointerId === active) { active = null; changed(); } }));
  return {
    // Drawing waits for the bundled font, so a fallback font is never used as the model letter.
    async configure(c, f, set = null) {
      ch = c; font = f; template = set; strokes = []; redo = []; erase = false;
      try { await document.fonts.load(`${GLYPH_FRAME.weight} 100px ${f}`, c); } catch { /* keep the fallback */ }
      if (!dead) size();
    },
    setMode(m) { mode = m; strokes = []; redo = []; erase = false; size(); },
    setColour(n) { colour = n; erase = false; },
    undo() { if (strokes.length) { redo.push(strokes.pop()); redraw(); changed(); } }, redo() { if (redo.length) { strokes.push(redo.pop()); redraw(); changed(); } },
    clear() { endDemo(); strokes = []; redo = []; redraw(); drawGuide(); changed(); }, toggleErase() { erase = !erase; return erase; },
    hasInk: () => strokes.some(s => !s.e),
    score,
    // Pen strokes in stroke-data coordinates, for comparison with an approved template.
    strokes100: () => strokes.filter(s => !s.e).map(s => s.p.map(([x, y]) => [x * 100, y * 100])),
    demo(instant = false) {
      if (!template) return;
      endDemo(); strokes = []; redo = []; redraw(); changed();
      const w = guide.width, g = guide.getContext('2d');
      stopDemo = replay(g, w, template, () => { drawGuide(mode || 'guided', false); }, { colour: css('--crayon-1'), instant });
    },
    reveal() { drawGuide('reveal'); }, size, destroy() { dead = true; stopDemo?.(); ro.disconnect(); },
    strokeCount: () => strokes.length,
  };
}
