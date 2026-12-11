// 2004년 산장 감식 사진 20장 (2004년 디지털카메라 + 플래시 느낌). 한 번 그려 이미지 주소로 캐시한다.
// 사진 안에는 대사나 정답 문장이 없다. 14번의 띠 자국은 끝까지 확대해야 보일 만큼 옅게 그린다.
const cache = {};
const W = 400;
const H = 300;

function frame(body, { flash = 0.5, tint = '#2a3a44', night = false } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}">
  <defs>
    <radialGradient id="fl" cx="50%" cy="46%" r="65%"><stop offset="0" stop-color="#fff" stop-opacity="${flash}"/><stop offset=".55" stop-color="#fff" stop-opacity="${flash * 0.25}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="vg" cx="50%" cy="48%" r="72%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${night ? 0.85 : 0.55}"/></radialGradient>
    <filter id="gr" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="4" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .14 0"/></filter>
    <filter id="bl"><feGaussianBlur stdDeviation="6"/></filter>
    <filter id="sb"><feGaussianBlur stdDeviation="1.2"/></filter>
  </defs>
  ${body}
  <rect width="${W}" height="${H}" fill="${tint}" opacity=".12" style="mix-blend-mode:multiply"/>
  <rect width="${W}" height="${H}" fill="url(#fl)"/>
  <rect width="${W}" height="${H}" fill="url(#vg)"/>
  <rect width="${W}" height="${H}" filter="url(#gr)"/>
</svg>`;
}

// 노란 감식 번호표
const tag = (x, y, n, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-11 10 L0 -12 L11 10Z" fill="#f2c522" stroke="#8a6d00" stroke-width="1"/><text x="0" y="7" font-size="11" font-weight="700" text-anchor="middle" fill="#111" font-family="Arial, sans-serif">${n}</text></g>`;
const snow = (y, h = 60, c = '#e8edf0') => `<path d="M0 ${y} C80 ${y - 6} 160 ${y + 5} 240 ${y - 3} S360 ${y + 4} 400 ${y - 2} V${y + h} H0Z" fill="${c}"/>`;
const wallTex = (x, y, w, h, c = '#b9b1a3') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>${Array.from({ length: Math.floor(h / 14) }, (_, i) => `<path d="M${x} ${y + 14 * (i + 1)} h${w}" stroke="#00000014" stroke-width="1"/>`).join('')}`;
const pipe = (x, y, len, r = 9) => `<rect x="${x}" y="${y - r}" width="${len}" height="${r * 2}" fill="#7d7f80"/><rect x="${x}" y="${y - r}" width="${len}" height="${r * 0.6}" fill="#a9abab"/><ellipse cx="${x + len}" cy="${y}" rx="${r * 0.45}" ry="${r}" fill="#2b2b2b" stroke="#5c5e5f" stroke-width="2"/>`;

const PHOTOS = {
  1: () => frame(`
    <rect width="400" height="300" fill="#cfc8b6"/>${wallTex(0, 0, 400, 300, '#d6cfbd')}
    <circle cx="200" cy="140" r="78" fill="#5b4632"/><circle cx="200" cy="140" r="68" fill="#f4efe2"/>
    ${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return `<rect x="${(198 + Math.sin(a) * 58).toFixed(1)}" y="${(136 - Math.cos(a) * 58).toFixed(1)}" width="4" height="8" fill="#333" transform="rotate(${i * 30} ${(200 + Math.sin(a) * 58).toFixed(1)} ${(140 - Math.cos(a) * 58).toFixed(1)})"/>`; }).join('')}
    <path d="M200 140 L200 96" stroke="#111" stroke-width="3" stroke-linecap="round"/><path d="M200 140 L242 140" stroke="#111" stroke-width="5" stroke-linecap="round" transform="rotate(-70 200 140)"/>
    <path d="M200 140 L200 92" stroke="#111" stroke-width="3" stroke-linecap="round" transform="rotate(240 200 140)"/>
    <ellipse cx="236" cy="104" rx="26" ry="16" fill="#fff" opacity=".85" filter="url(#sb)"/>`, { flash: 0.55 }),
  2: () => frame(`
    <rect width="400" height="300" fill="#9aa3a8"/><path d="M0 120 L400 110 V0 H0Z" fill="#c8cfd3"/>
    ${Array.from({ length: 14 }, (_, i) => `<path d="M${i * 30} 120 l8 -46 l8 46Z" fill="#3c4a42"/>`).join('')}
    ${snow(118, 190, '#e9eef0')}
    <path d="M150 300 L188 120 L212 120 L250 300Z" fill="#cdd3d4"/>
    <path d="M168 300 C175 230 190 170 196 120 M232 300 C225 230 208 170 204 120" stroke="#7c8183" stroke-width="5" fill="none"/>
    <path d="M182 300 C186 240 196 170 199 120 M218 300 C214 240 203 170 201 120" stroke="#8e9395" stroke-width="3" fill="none" stroke-dasharray="6 4"/>`, { flash: 0.15 }),
  3: () => frame(`
    <rect width="400" height="300" fill="#b7bec2"/>
    ${Array.from({ length: 18 }, (_, i) => `<path d="M${i * 24 - 10} 150 l12 -60 l12 60Z" fill="#33433a"/>`).join('')}
    ${snow(170, 140)}
    <path d="M50 190 L130 130 L210 190Z" fill="#f1f3f4"/><rect x="62" y="188" width="136" height="70" fill="#8c7a63"/><rect x="80" y="205" width="28" height="22" fill="#2e3538"/><rect x="140" y="210" width="24" height="48" fill="#4a3a2b"/>
    <path d="M250 200 L295 170 L340 200Z" fill="#f1f3f4"/><rect x="258" y="198" width="74" height="44" fill="#86755f"/><rect x="290" y="210" width="16" height="32" fill="#4a3a2b"/>
    <path d="M190 160 l6 -8 v12" stroke="#666" stroke-width="3"/>`, { flash: 0.1 }),
  4: () => frame(`
    ${wallTex(0, 0, 400, 300, '#9c8a72')}
    <rect x="120" y="30" width="150" height="250" fill="#5a4330"/><rect x="132" y="42" width="126" height="230" fill="#2a2420"/>
    <path d="M258 42 L330 20 L330 290 L258 272Z" fill="#6b5039"/><circle cx="318" cy="160" r="7" fill="#c9b37a"/>
    <rect x="0" y="270" width="400" height="30" fill="#77756f"/>${tag(200, 262, 1, 1.3)}`, { flash: 0.5 }),
  5: () => frame(`
    ${wallTex(0, 0, 400, 300, '#cbbfa8')}<rect y="210" width="400" height="90" fill="#8c7356"/>
    <rect x="20" y="130" width="150" height="80" rx="8" fill="#5c5a63"/><rect x="20" y="110" width="150" height="40" rx="10" fill="#6d6b75"/>
    <rect x="270" y="70" width="110" height="90" fill="#2a2a2c"/><rect x="282" y="80" width="86" height="64" fill="#3d4448"/><rect x="290" y="160" width="70" height="40" fill="#4a3a2b"/>
    <rect x="150" y="205" width="130" height="16" fill="#6b5236"/><rect x="160" y="221" width="10" height="40" fill="#4a3a2b"/><rect x="262" y="221" width="10" height="40" fill="#4a3a2b"/>
    <rect x="196" y="170" width="13" height="36" rx="3" fill="#3f8a52" opacity=".85"/><rect x="199" y="162" width="7" height="10" fill="#3f8a52"/>
    <rect x="224" y="194" width="12" height="12" fill="#e9eef0" opacity=".8"/><rect x="242" y="194" width="12" height="12" fill="#e9eef0" opacity=".8"/>`, { flash: 0.55 }),
  6: () => frame(`
    ${wallTex(0, 0, 400, 300, '#c7bca6')}
    <rect x="80" y="40" width="240" height="200" fill="#6b5039"/><rect x="92" y="52" width="104" height="176" fill="#a7b6be"/><rect x="204" y="52" width="104" height="176" fill="#a7b6be"/>
    <rect x="92" y="52" width="104" height="176" fill="#fff" opacity=".35" filter="url(#bl)"/><rect x="204" y="52" width="104" height="176" fill="#fff" opacity=".35" filter="url(#bl)"/>
    <path d="M92 200 C120 190 150 205 196 196 V228 H92Z M204 205 C240 195 270 210 308 200 V228 H204Z" fill="#fff" opacity=".6"/>`, { flash: 0.4 }),
  7: () => frame(`
    ${wallTex(0, 0, 400, 300, '#d1c6b0')}<rect y="200" width="400" height="100" fill="#b08d5f"/>
    <rect x="20" y="40" width="110" height="170" fill="#6e5235"/><path d="M75 40 V210" stroke="#3d2b1b" stroke-width="2"/>
    <rect x="220" y="50" width="140" height="100" fill="#6b5039"/><rect x="230" y="60" width="120" height="80" fill="#9fb0b8"/>
    <path d="M140 230 L380 222 L392 270 L130 280Z" fill="#c7b6d6"/><path d="M150 252 L382 246" stroke="#a593b7" stroke-width="3"/>`, { flash: 0.5 }),
  8: () => frame(`
    ${wallTex(0, 0, 400, 300, '#d1c6b0')}<rect y="150" width="400" height="150" fill="#b08d5f"/>
    <path d="M40 190 L360 180 L380 280 L20 290Z" fill="#c7b6d6"/><path d="M60 220 L355 212 M50 250 L365 243" stroke="#a593b7" stroke-width="3"/>
    <rect x="40" y="160" width="340" height="140" fill="#b9a8c4" opacity=".6" filter="url(#bl)"/>
    ${tag(150, 175, 2, 1.2)}${tag(260, 170, 3, 1.2)}`, { flash: 0.45 }),
  9: () => frame(`
    ${wallTex(0, 0, 400, 300, '#8f8778')}<rect y="250" width="400" height="50" fill="#5f5a52"/>
    <rect x="60" y="80" width="140" height="180" rx="6" fill="#d9d4c8"/><rect x="74" y="100" width="112" height="40" fill="#b7b1a3"/><circle cx="100" cy="190" r="9" fill="#b6332a"/>
    <rect x="114" y="20" width="26" height="62" fill="#8a8c8c"/>
    <rect x="250" y="130" width="120" height="130" rx="10" fill="#c9a43b"/><rect x="250" y="150" width="120" height="8" fill="#a6862b"/>`, { flash: 0.5 }),
  10: () => frame(`
    <rect width="400" height="300" fill="#4a4741"/>
    <circle cx="200" cy="150" r="96" fill="#8b8a85"/><circle cx="200" cy="150" r="70" fill="#5c5b57"/><circle cx="200" cy="150" r="40" fill="#2c2b29"/>
    ${Array.from({ length: 16 }, (_, i) => `<circle cx="${(200 + Math.cos((i / 16) * 6.28) * 55).toFixed(1)}" cy="${(150 + Math.sin((i / 16) * 6.28) * 55).toFixed(1)}" r="3" fill="#1d1c1a"/>`).join('')}
    <ellipse cx="175" cy="120" rx="10" ry="5" fill="#222" opacity=".3"/>`, { flash: 0.6 }),
  11: () => frame(`
    ${wallTex(0, 0, 400, 300, '#8f8778')}
    <rect x="40" y="110" width="180" height="70" fill="#8d8f90"/><rect x="40" y="110" width="180" height="16" fill="#b1b3b3"/>
    <rect x="210" y="100" width="40" height="90" rx="4" fill="#7b7d7e"/><rect x="246" y="118" width="154" height="54" fill="#8d8f90"/>
    <circle cx="228" cy="170" r="5" fill="#8a5a2b" opacity=".7"/><circle cx="236" cy="125" r="4" fill="#8a5a2b" opacity=".6"/>`, { flash: 0.55 }),
  12: () => frame(`
    <rect width="400" height="300" fill="#a8afb3"/>${wallTex(0, 30, 400, 230, '#b7ab97')}
    <path d="M0 30 L400 24 V0 H0Z" fill="#d9dfe2"/>${snow(240, 70)}
    ${pipe(200, 150, 36, 5)}
    <path d="M0 238 C60 220 140 232 200 226" stroke="#fff" stroke-width="6" opacity=".7"/>`, { flash: 0.2 }),
  13: () => frame(`
    ${wallTex(0, 0, 400, 300, '#b3a793')}${snow(250, 60)}
    ${pipe(0, 150, 220, 11)}
    <rect x="0" y="0" width="400" height="300" fill="#000" opacity=".08"/>`, { flash: 0.35 }),
  // 14: 배기관 끝 근접. 관 끝 둘레에 아주 옅은 네모난 띠 모양 먼지 자국 (확대해야만 보임)
  14: () => frame(`
    ${wallTex(0, 0, 400, 300, '#b3a793')}
    <rect x="0" y="110" width="250" height="80" fill="#7d7f80"/><rect x="0" y="110" width="250" height="20" fill="#a3a5a5"/>
    <g opacity=".42">
      <rect x="196" y="106" width="34" height="88" fill="#6a6355"/>
      <path d="M196 106 h34 M196 194 h34" stroke="#4f4a3f" stroke-width="2"/>
      ${Array.from({ length: 22 }, (_, i) => `<circle cx="${(198 + (i * 7) % 30).toFixed(1)}" cy="${(110 + (i * 13) % 80).toFixed(1)}" r="1.2" fill="#3e3a31"/>`).join('')}
    </g>
    <ellipse cx="250" cy="150" rx="18" ry="40" fill="#2a2a2a" stroke="#5c5e5f" stroke-width="3"/>
    <ellipse cx="250" cy="150" rx="12" ry="30" fill="#141414"/>`, { flash: 0.5 }),
  15: () => frame(`
    <rect width="400" height="300" fill="#6b5039"/><rect x="0" y="0" width="200" height="300" fill="#9fb0b8"/><rect x="200" y="0" width="200" height="300" fill="#9fb0b8"/>
    <rect x="186" y="0" width="28" height="300" fill="#5a4330"/>
    <rect x="160" y="120" width="80" height="40" rx="6" fill="#c9b37a"/><rect x="200" y="128" width="46" height="24" rx="4" fill="#a8925d"/><circle cx="176" cy="140" r="8" fill="#8f7a47"/>`, { flash: 0.6 }),
  16: () => frame(`
    <rect width="400" height="300" fill="#aeb6ba"/>
    ${Array.from({ length: 16 }, (_, i) => `<path d="M${i * 26 - 10} 120 l13 -64 l13 64Z" fill="#33433a"/>`).join('')}
    ${snow(200, 110, '#eef2f3')}
    <path d="M110 150 L200 95 L290 150Z" fill="#f2f4f5"/><rect x="122" y="148" width="156" height="90" fill="#86755f"/><rect x="186" y="170" width="30" height="68" fill="#4a3a2b"/>
    <path d="M150 238 C200 232 250 240 300 236 L320 300 H110Z" fill="#d8dee0"/>`, { flash: 0.1 }),
  17: () => frame(`
    ${wallTex(0, 0, 400, 300, '#c9bea8')}<rect y="190" width="400" height="110" fill="#a07f54"/>
    <rect x="40" y="200" width="150" height="30" rx="6" fill="#4d6a8a"/><rect x="44" y="184" width="142" height="22" rx="6" fill="#5c7a9a"/><rect x="48" y="170" width="134" height="18" rx="6" fill="#d8d2c4"/>
    <rect x="250" y="130" width="90" height="110" rx="8" fill="#e2ddd2"/><rect x="262" y="146" width="66" height="54" fill="#7a3a2a"/>
    ${Array.from({ length: 5 }, (_, i) => `<path d="M266 ${152 + i * 10} h58" stroke="#3a1f18" stroke-width="2"/>`).join('')}`, { flash: 0.5 }),
  18: () => frame(`
    <rect width="400" height="300" fill="#e2ddd2"/><rect x="60" y="60" width="280" height="150" fill="#7a3a2a"/>
    ${Array.from({ length: 6 }, (_, i) => `<path d="M70 ${76 + i * 22} h260" stroke="#3a1f18" stroke-width="4"/>`).join('')}
    <rect x="150" y="226" width="100" height="40" rx="6" fill="#c9c3b5"/><rect x="164" y="234" width="34" height="24" rx="3" fill="#1f1f1f"/><text x="181" y="251" font-size="12" fill="#ddd" text-anchor="middle" font-family="Arial">OFF</text>
    <path d="M330 266 C360 280 380 270 400 290" stroke="#222" stroke-width="5" fill="none"/>`, { flash: 0.55 }),
  19: () => frame(`
    <rect width="400" height="300" fill="#b0b7bb"/>${snow(150, 160, '#e9eef0')}
    <circle cx="120" cy="220" r="40" fill="#1e1e1e"/><circle cx="120" cy="220" r="18" fill="#888"/><circle cx="290" cy="220" r="40" fill="#1e1e1e"/><circle cx="290" cy="220" r="18" fill="#888"/>
    <path d="M120 220 L180 160 L260 160 L290 220" stroke="#8a1f1f" stroke-width="12" fill="none" stroke-linejoin="round"/>
    <path d="M170 150 L260 148 L262 162 L172 164Z" fill="#202020"/><path d="M262 150 L300 118" stroke="#333" stroke-width="6"/><path d="M290 112 h34" stroke="#222" stroke-width="7" stroke-linecap="round"/>
    <path d="M60 262 C120 255 300 262 360 256 L380 300 H40Z" fill="#f3f6f7"/>`, { flash: 0.25 }),
  20: () => frame(`
    <rect width="400" height="300" fill="#a9b1b5"/>
    ${Array.from({ length: 26 }, (_, i) => `<path d="M${(i * 17) % 400} ${120 + (i % 5) * 12} l${10 + (i % 4) * 3} -${60 + (i % 3) * 20} l${10 + (i % 4) * 3} ${60 + (i % 3) * 20}Z" fill="#2f3e35"/>`).join('')}
    ${snow(200, 110)}<path d="M180 300 C200 260 190 230 205 200 L220 200 C210 230 230 260 240 300Z" fill="#d2d8da"/>`, { flash: 0.1 }),
};

export function photoSrc(n) {
  if (!cache[n]) cache[n] = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(PHOTOS[n] ? PHOTOS[n]() : frame(''))}`;
  return cache[n];
}

// 14번에서 자국이 있는 자리 (사진 안의 비율 좌표)
export const MARK14 = { x0: 0.44, x1: 0.62, y0: 0.3, y1: 0.7 };
