// One illustrated "world" per learning language. Original vector art; nature scenes only.
// Purely decorative (aria-hidden). Colours are fixed so each world keeps its identity in both themes.
const cloud = (x, y, s, o = 1) => `<g class="drift" opacity="${o}"><g transform="translate(${x} ${y}) scale(${s})" fill="#fff"><circle cx="18" cy="16" r="14"/><circle cx="36" cy="10" r="18"/><circle cx="56" cy="17" r="13"/><rect x="10" y="16" width="56" height="15" rx="7.5"/></g></g>`;
const mangoTree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-4 0h8l-1-34h-6z" fill="#8A5A34"/><circle cy="-52" r="27" fill="#2F8F5B"/><circle cx="-19" cy="-40" r="18" fill="#3AA568"/><circle cx="19" cy="-40" r="19" fill="#27804F"/>
${[[-16, -50], [6, -62], [17, -38], [-4, -36]].map(([a, b]) => `<path d="M${a} ${b}c7 1 8 11 1 13-6 1-10-6-7-10 1-2 3-3 6-3z" fill="#FFC531"/><path d="M${a} ${b}v-4" stroke="#8A5A34" stroke-width="1.5"/>`).join('')}</g>`;
const lotus = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="6" rx="26" ry="7" fill="#1F8A70"/><path d="M0 4C-26 4-26-12-24-14-10-14-4-6 0 4z" fill="#F58AAE"/><path d="M0 4C26 4 26-12 24-14 10-14 4-6 0 4z" fill="#F58AAE"/><path d="M0 4C-18-4-16-20-12-24-3-18 0-8 0 4z" fill="#FF9FC0"/><path d="M0 4C18-4 16-20 12-24 3-18 0-8 0 4z" fill="#FF9FC0"/><path d="M0 4C-11-8-7-22 0-30 7-22 11-8 0 4z" fill="#FFC1D6"/><circle cy="1" r="3.5" fill="#FFC531"/></g>`;
const star = (x, y, r, d) => `<path class="twinkle" style="animation-delay:${d}s" transform="translate(${x} ${y}) scale(${r / 10})" d="M0-10C1-3 3-1 10 0 3 1 1 3 0 10-1 3-3 1-10 0-3-1-1-3 0-10z" fill="#FFF3C4"/>`;

const SCENES = {
  en: () => `<circle cx="330" cy="46" r="24" fill="#FFD25A"/>${cloud(34, 26, .9)}${cloud(190, 12, .65, .9)}${cloud(262, 64, .5, .8)}
<g class="bob"><path d="M118 30c18 0 26 14 22 27-4 11-15 18-19 24h-6c-4-6-15-13-19-24-4-13 4-27 22-27z" fill="#F4685A"/><path d="M118 30c8 8 9 36 3 51h-6c-6-15-5-43 3-51z" fill="#FFB84D"/><path d="M114 81l-1 9m9-9 1 9" stroke="#7A4A2B" stroke-width="1.2"/><rect x="111" y="90" width="14" height="10" rx="2.5" fill="#A06A3F"/></g>
<path d="M0 146q50-16 100 0t100 0 100 0 100 0v54H0z" fill="#4FB0DD"/>
<g transform="translate(346 158)"><path d="M-34 14q6-20 34-20t34 20z" fill="#6DBE78"/><path d="M-9-4l3-52h12l3 52z" fill="#fff"/><path d="M-8-18h16l-1-13h-14zM-7-42h14l-1-10h-12z" fill="#E8584B"/><rect x="-8" y="-66" width="16" height="11" rx="2" fill="#FFE08A"/><path d="M-11-66h22L0-78z" fill="#2B2F6B"/></g>
<g class="bob" transform="translate(196 156)"><path d="M-22 0h46l-9 13h-28z" fill="#B4573E"/><path d="M0-3V-34L22-5z" fill="#fff"/><path d="M-3-3v-25l-17 25z" fill="#FFE3A6"/></g>
<path d="M0 172q50-14 100 0t100 0 100 0 100 0v28H0z" fill="#2C8FC4"/>`,
  te: () => `<circle cx="62" cy="48" r="26" fill="#FFD25A"/>${cloud(250, 22, .7, .95)}${cloud(140, 40, .45, .8)}
<path d="M0 138q70-52 150-14t140-8 110-2v86H0z" fill="#A9DB7E"/>
<path d="M0 164q100-40 210-8t190-8v52H0z" fill="#6FC067"/>
${mangoTree(52, 164, .95)}${mangoTree(338, 156, 1.15)}${mangoTree(272, 152, .62)}
<path d="M0 183q120-24 240-6t160-6v29H0z" fill="#4EA857"/>
<g class="bob" transform="translate(178 96)"><path d="M0 0c-14-16-26-4-16 4-8 6 2 17 16 2z" fill="#FF8A5B"/><path d="M0 0c14-16 26-4 16 4 8 6-2 17-16 2z" fill="#FF8A5B"/><path d="M0-6v16" stroke="#3A2A1E" stroke-width="3" stroke-linecap="round"/></g>
<g fill="#FFF3C4"><circle cx="110" cy="180" r="3"/><circle cx="150" cy="192" r="2.5"/><circle cx="232" cy="186" r="3"/><circle cx="300" cy="192" r="2.5"/></g>`,
  hi: () => `<circle cx="200" cy="98" r="46" fill="#FFE29A"/>
<path d="M0 134l62-58 44 40 40-30 52 48h42l50-52 42 36 30-22 38 34v70H0z" fill="#B9739F" opacity=".75"/>
<path d="M0 136q100-12 200 0t200-2v66H0z" fill="#6AA9C9"/>
<g stroke="#FFF2C9" stroke-width="2.5" stroke-linecap="round" opacity=".75"><path d="M168 146h64M182 156h36M150 168h22M230 166h30"/></g>
${lotus(62, 170, 1.15)}${lotus(130, 188, .75)}${lotus(330, 166, 1.35)}${lotus(266, 188, .7)}
<g class="drift" fill="none" stroke="#6B3A63" stroke-width="2.5" stroke-linecap="round"><path d="M70 46q8-8 14 0 6-8 14 0"/><path d="M112 30q6-6 11 0 5-6 11 0"/><path d="M300 54q7-7 12 0 5-7 12 0"/></g>`,
  ar: () => `${star(40, 34, 7, 0)}${star(96, 70, 5, .6)}${star(150, 24, 6, 1.1)}${star(214, 58, 4, .3)}${star(262, 22, 7, 1.6)}${star(372, 74, 5, .9)}${star(24, 98, 4, 1.3)}
<path d="M326 22a30 30 0 1 0 28 44 25 25 0 0 1-28-44z" fill="#FFE29A"/>
<path d="M0 142q90-34 190-8t210-12v78H0z" fill="#2E4A78"/>
${[[46, 1], [74, .72], [352, 1.1], [322, .7]].map(([x, s]) => `<g transform="translate(${x} 166) scale(${s})"><path d="M0-86C18-60 18-18 0 0-18-18-18-60 0-86z" fill="#1F6B63"/><path d="M0-70v76" stroke="#12423D" stroke-width="3"/></g>`).join('')}
<path d="M0 170q110-22 220-4t180-8v42H0z" fill="#1D355C"/>
<g transform="translate(200 166)"><path d="M-40 0h80l-10 18h-60z" fill="#8FC7D9"/><rect x="-5" y="-26" width="10" height="26" fill="#B7DEE8"/><ellipse cy="-26" rx="20" ry="5" fill="#8FC7D9"/><g class="bob" fill="none" stroke="#D8F3FA" stroke-width="2.5" stroke-linecap="round"><path d="M0-30q-4-24-22-4"/><path d="M0-30q4-24 22-4"/><path d="M0-30v-18"/></g></g>
${[[106, 184], [128, 192], [270, 184], [296, 192], [150, 188], [248, 192]].map(([x, y], i) => `<g class="twinkle" style="animation-delay:${i * .4}s"><circle cx="${x}" cy="${y}" r="4.5" fill="${i % 2 ? '#FF9FC0' : '#FFD25A'}"/><circle cx="${x}" cy="${y}" r="1.6" fill="#fff"/></g>`).join('')}`,
};
export const scene = code => `<svg class="scene" viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">${(SCENES[code] ?? SCENES.en)()}</svg>`;
