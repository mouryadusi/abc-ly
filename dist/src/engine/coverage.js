// Tracing check on a G x G grid: how much of the reference letter the ink covers, and how much ink stays near it.
// This is coverage and stray-ink only. It is NOT stroke order and NOT handwriting recognition.
export const G = 64;
export const count = m => m.reduce((a, b) => a + b, 0);
export function dilate(m, r = 3, g = G) {
  const o = new Uint8Array(g * g);
  for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) {
    let hit = 0;
    for (let dy = -r; dy <= r && !hit; dy++) for (let dx = -r; dx <= r; dx++) {
      const a = x + dx, b = y + dy;
      if (a >= 0 && b >= 0 && a < g && b < g && m[b * g + a]) { hit = 1; break; }
    }
    o[y * g + x] = hit;
  }
  return o;
}
export function coverageScore(ref, ink, { g = G, r = 3, minInk = 8 } = {}) {
  if (count(ink) < minInk || count(ref) === 0) return null;
  const id = dilate(ink, r, g), rd = dilate(ref, r, g);
  let cov = 0, pre = 0;
  for (let i = 0; i < g * g; i++) { if (ref[i] && id[i]) cov++; if (ink[i] && rd[i]) pre++; }
  return { cov: cov / count(ref), pre: pre / count(ink) };
}
// Thresholds are guesses until tuned on real children's writing (audit item 12).
export const passes = s => !!s && s.cov >= 0.55 && s.pre >= 0.65;
