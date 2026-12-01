// Lipi, the ABC LY mascot: a drop of ink that loves letters. Original vector art drawn for this app.
// Decorative by default (aria-hidden); the text beside it always carries the meaning.
const face = {
  happy: `<g class="eyes"><ellipse cx="45" cy="86" rx="11" ry="13" fill="#fff"/><ellipse cx="75" cy="86" rx="11" ry="13" fill="#fff"/><circle cx="47" cy="88" r="6.5" fill="#1F2430"/><circle cx="73" cy="88" r="6.5" fill="#1F2430"/><circle cx="49.5" cy="85" r="2.4" fill="#fff"/><circle cx="75.5" cy="85" r="2.4" fill="#fff"/></g><path d="M50 104q10 9 20 0" fill="none" stroke="#1F2430" stroke-width="3.6" stroke-linecap="round"/>`,
  cheer: `<g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M36 88q9-12 18 0"/><path d="M66 88q9-12 18 0"/></g><path d="M47 100h26q-1 17-13 17t-13-17z" fill="#1F2430"/><path d="M53 112q7-6 14 0q-7 7-14 0z" fill="#F4798E"/>`,
  think: `<g class="eyes"><ellipse cx="45" cy="86" rx="11" ry="13" fill="#fff"/><ellipse cx="75" cy="86" rx="11" ry="13" fill="#fff"/><circle cx="49" cy="81" r="6.5" fill="#1F2430"/><circle cx="79" cy="81" r="6.5" fill="#1F2430"/><circle cx="51" cy="78.5" r="2.4" fill="#fff"/><circle cx="81" cy="78.5" r="2.4" fill="#fff"/></g><ellipse cx="60" cy="108" rx="5" ry="4.5" fill="#1F2430"/>`,
  sleep: `<g fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"><path d="M36 86q9 8 18 0"/><path d="M66 86q9 8 18 0"/></g><path d="M54 106q6 4 12 0" fill="none" stroke="#1F2430" stroke-width="3" stroke-linecap="round"/><g class="zzz" fill="none" stroke="#F2A33A" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M92 40h12l-12 14h12"/><path d="M104 18h9l-9 10h9"/></g>`,
};
const arms = {
  happy: `<path d="M22 100q-12 4-14 16"/><path d="M98 100q12 4 14 16"/>`,
  cheer: `<path d="M23 90Q8 78 8 60"/><path d="M97 90q15-12 15-30"/>`,
  think: `<path d="M22 100q-12 4-14 16"/><path d="M99 104q8 18-18 18"/>`,
  sleep: `<path d="M22 106q-8 8-6 16"/><path d="M98 106q8 8 6 16"/>`,
  wave: `<path d="M22 100q-12 4-14 16"/><path class="wave" d="M97 90q17-8 16-30"/>`,
};
export function lipi(mood = 'happy', { colour = 'indigo', cls = '' } = {}) {
  return `<svg class="lipi lipi-${mood} buddy-${colour} ${cls}" viewBox="0 0 120 148" aria-hidden="true" focusable="false">
<ellipse class="lipi-shadow" cx="60" cy="141" rx="31" ry="5.5"/>
<g class="lipi-body"><g class="lipi-limbs" fill="none" stroke-width="8" stroke-linecap="round">${arms[mood] ?? arms.happy}<path d="M47 128v9h-6"/><path d="M73 128v9h6"/></g>
<path class="lipi-drop" d="M60 6C66 24 104 58 104 92a44 41 0 0 1-88 0C16 58 54 24 60 6z"/>
<path d="M33 76c2-13 10-24 18-33" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="7" stroke-linecap="round"/>
<ellipse cx="31" cy="102" rx="7" ry="4.5" fill="#FF8FA3" opacity=".75"/><ellipse cx="89" cy="102" rx="7" ry="4.5" fill="#FF8FA3" opacity=".75"/>
${face[mood === 'wave' ? 'happy' : mood] ?? face.happy}</g></svg>`;
}
