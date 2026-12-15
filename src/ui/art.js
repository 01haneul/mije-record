// 그림 자원: 배경 사진, 장면 일러스트, 메시지 속 사진, 아이콘 (전부 SVG 문자열)
let uid = 0;
const svg = (vb, body, defs = '', cls = '') =>
  `<svg class="${cls}" viewBox="${vb}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${defs}</defs>${body}</svg>`;

// 필름 입자 + 비네트 (사진처럼 보이게)
function filmDefs(id, amount = 0.1) {
  return `
  <filter id="g${id}" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/>
    <feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 ${amount} 0"/>
  </filter>
  <radialGradient id="v${id}" cx="50%" cy="48%" r="75%">
    <stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".62"/>
  </radialGradient>`;
}
const filmTop = (id, w, h) => `<rect width="${w}" height="${h}" filter="url(#g${id})"/><rect width="${w}" height="${h}" fill="url(#v${id})"/>`;

// 작은 의사 난수 (그림이 매번 같게)
function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

function pines(r, n, x0, x1, yBase, ySlope, hMin, hMax, color) {
  let out = '';
  for (let i = 0; i < n; i++) {
    const x = x0 + (x1 - x0) * r();
    const y = yBase + ySlope * (x - x0) + r() * 14;
    const hh = hMin + (hMax - hMin) * r();
    const w = hh * 0.34;
    out += `<path d="M${x} ${y - hh} L${x - w} ${y} L${x + w} ${y}Z" fill="${color}"/>`;
  }
  return out;
}

// ── 잠금·홈 배경: 1998년 필름 카메라로 찍은 계곡 사진 ──
export function valleyPhoto() {
  const id = ++uid;
  const r = rng(7);
  const defs = `${filmDefs(id, 0.13)}
  <linearGradient id="s${id}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#d9d4c0"/><stop offset=".35" stop-color="#b9c0ac"/><stop offset=".6" stop-color="#8e9c88"/></linearGradient>
  <radialGradient id="l${id}" cx="92%" cy="6%" r="55%">
    <stop offset="0" stop-color="#ffb15a" stop-opacity=".75"/><stop offset=".5" stop-color="#ff7a2a" stop-opacity=".18"/><stop offset="1" stop-color="#ff7a2a" stop-opacity="0"/></radialGradient>
  <linearGradient id="w${id}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#c9d6cf"/><stop offset="1" stop-color="#7f968e"/></linearGradient>`;
  const body = `
  <rect width="390" height="800" fill="url(#s${id})"/>
  <path d="M0 250 C60 200 110 230 160 190 S260 150 300 200 S370 180 390 210 V420 H0Z" fill="#8a9a8a" opacity=".8"/>
  <path d="M0 300 C70 260 120 300 190 270 S300 250 390 290 V460 H0Z" fill="#6c7f70"/>
  ${pines(r, 26, 0, 390, 330, 0.02, 30, 60, '#55695a')}
  <path d="M0 330 L0 800 L150 800 C120 690 150 600 120 520 C100 440 60 380 0 330Z" fill="#33463a"/>
  <path d="M390 310 L390 800 L250 800 C280 700 245 610 280 520 C300 450 340 380 390 310Z" fill="#2c3d32"/>
  ${pines(r, 14, 0, 110, 420, 0.9, 50, 110, '#24352a')}
  ${pines(r, 14, 290, 390, 470, -0.9, 50, 110, '#1f2f25')}
  <path d="M180 430 C170 480 205 520 185 570 C165 620 140 660 150 720 L150 800 L265 800 C250 740 270 690 240 640 C215 600 235 540 210 490 C200 460 205 440 196 430Z" fill="url(#w${id})"/>
  <path d="M190 470 c10 18 -4 30 6 50 M175 600 c14 20 -6 40 10 66 M212 690 c-10 30 18 50 4 90" stroke="#eef4ef" stroke-width="2" fill="none" opacity=".7"/>
  <ellipse cx="150" cy="640" rx="34" ry="14" fill="#6b6a5e"/><ellipse cx="146" cy="636" rx="26" ry="8" fill="#8a887a"/>
  <ellipse cx="258" cy="705" rx="42" ry="17" fill="#5d5c52"/><ellipse cx="254" cy="699" rx="30" ry="9" fill="#807d70"/>
  <ellipse cx="200" cy="560" rx="16" ry="6" fill="#727064"/>
  <rect width="390" height="800" fill="url(#l${id})"/>
  <rect width="390" height="800" fill="#c9a06a" opacity=".1" style="mix-blend-mode:multiply"/>
  ${filmTop(id, 390, 800)}`;
  return svg('0 0 390 800', body, defs, 'art');
}

// ── 장면 일러스트 ──
const SCENES = {
  // 택배: 위에서 내려다본 책상 위 열린 상자
  parcel(id) {
    const defs = `${filmDefs(id, 0.08)}
    <linearGradient id="d${id}" x1="0" x2="1"><stop offset="0" stop-color="#4a3626"/><stop offset="1" stop-color="#5c4330"/></linearGradient>
    <linearGradient id="win${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe2b0" stop-opacity=".38"/><stop offset="1" stop-color="#ffe2b0" stop-opacity="0"/></linearGradient>
    <linearGradient id="ph${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a2d33"/><stop offset=".5" stop-color="#0c0d10"/><stop offset="1" stop-color="#1b1d22"/></linearGradient>`;
    let planks = '';
    for (let y = 0; y < 800; y += 64) planks += `<rect y="${y}" width="390" height="63" fill="url(#d${id})" opacity="${0.85 + (y % 128 ? 0.15 : 0)}"/><path d="M0 ${y + 20} C120 ${y + 14} 260 ${y + 30} 390 ${y + 22}" stroke="#3a2a1c" stroke-width="1.2" fill="none" opacity=".5"/>`;
    return [defs, `
    ${planks}
    <path d="M-40 0 L260 0 L80 800 L-220 800Z" fill="url(#win${id})"/>
    <g transform="translate(46 170) rotate(-6)">
      <path d="M0 0 L-38 -60 L262 -60 L300 0Z" fill="#a77b4d"/>
      <path d="M0 0 L-46 120 L-30 300 L0 330Z" fill="#9a6f43"/>
      <path d="M300 0 L346 110 L330 300 L300 330Z" fill="#94693f"/>
      <rect width="300" height="330" fill="#c4935e"/>
      <rect x="14" y="14" width="272" height="302" fill="#6e5034"/>
      <rect x="14" y="14" width="272" height="22" fill="#5a3f28"/>
      <rect x="125" y="-60" width="50" height="60" fill="#d6c7a4" opacity=".75"/>
      <g transform="translate(44 64) rotate(4)">
        <rect width="118" height="232" rx="18" fill="url(#ph${id})" stroke="#3b3f47" stroke-width="2"/>
        <rect x="44" y="10" width="30" height="8" rx="4" fill="#000"/>
        <path d="M10 30 L60 30 L20 140Z" fill="#fff" opacity=".07"/>
      </g>
      <path d="M190 220 c40 -30 70 10 40 30 c-30 20 -60 -10 -20 -26 c30 -12 50 16 30 34" stroke="#e9e9e4" stroke-width="5" fill="none" stroke-linecap="round"/>
      <rect x="212" y="248" width="34" height="22" rx="4" fill="#efefea"/>
      <g transform="translate(176 70) rotate(-9)">
        <rect width="98" height="130" fill="#efe6cf"/><path d="M0 0 L49 46 L98 0" stroke="#cdbf9c" stroke-width="2" fill="none"/>
      </g>
    </g>
    <g transform="translate(70 560) rotate(-6)">
      <rect width="220" height="96" fill="#f4f1ea"/>
      <rect x="10" y="10" width="60" height="10" fill="#222"/>
      <text x="10" y="44" font-size="13" fill="#333" font-family="sans-serif">보내는 분  오태민</text>
      <text x="10" y="66" font-size="11" fill="#666" font-family="sans-serif">받는 분  (본인)</text>
      <g fill="#222">${Array.from({ length: 22 }, (_, i) => `<rect x="${120 + i * 4}" y="${74 + (i % 3)}" width="${i % 4 ? 2 : 1}" height="16"/>`).join('')}</g>
    </g>
    ${filmTop(id, 390, 800)}`];
  },
  // 경찰서 민원실
  police(id) {
    const defs = `${filmDefs(id, 0.08)}
    <linearGradient id="fl${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9f1ec" stop-opacity=".5"/><stop offset="1" stop-color="#e9f1ec" stop-opacity="0"/></linearGradient>`;
    let blinds = '';
    for (let y = 120; y < 380; y += 12) blinds += `<rect x="236" y="${y}" width="130" height="7" fill="#d9dcd2"/>`;
    return [defs, `
    <rect width="390" height="800" fill="#9aa59b"/>
    <rect width="390" height="460" fill="#b5bdb1"/>
    <rect x="40" y="40" width="130" height="10" rx="3" fill="#fbfff8"/><rect x="220" y="40" width="130" height="10" rx="3" fill="#fbfff8"/>
    <path d="M20 50 L190 50 L260 460 L-50 460Z" fill="url(#fl${id})"/>
    <rect x="230" y="110" width="142" height="278" fill="#5c6a72"/>${blinds}
    <rect x="30" y="150" width="120" height="44" fill="#2f4f6f"/><text x="90" y="178" text-anchor="middle" font-size="16" fill="#e8eef3" font-family="sans-serif">민원실</text>
    <rect x="40" y="230" width="90" height="120" fill="#e9e6da"/>
    ${Array.from({ length: 7 }, (_, i) => `<rect x="50" y="${244 + i * 14}" width="${i % 3 ? 70 : 48}" height="4" fill="#9b998e"/>`).join('')}
    <path d="M135 470 C150 380 250 380 262 470Z" fill="#2b3036"/><circle cx="198" cy="360" r="34" fill="#2b3036"/>
    <rect x="248" y="400" width="96" height="66" rx="4" fill="#1d2227"/><rect x="254" y="406" width="84" height="50" fill="#3f6f86" opacity=".6"/>
    <rect y="460" width="390" height="40" fill="#6f6658"/><rect y="500" width="390" height="300" fill="#58504a"/>
    <rect x="70" y="476" width="110" height="10" fill="#eee" transform="rotate(-3 120 480)"/>
    <rect x="200" y="478" width="70" height="26" fill="#d9d1bd"/><text x="235" y="496" text-anchor="middle" font-size="10" fill="#333" font-family="sans-serif">형사과</text>
    ${filmTop(id, 390, 800)}`];
  },
  // 밤: 불 꺼진 방, 창밖 불빛, 머리맡 폰
  night(id) {
    const r = rng(11);
    let lights = '';
    for (let i = 0; i < 60; i++) lights += `<circle cx="${60 + r() * 280}" cy="${100 + r() * 220}" r="${0.8 + r() * 2.4}" fill="${r() > 0.7 ? '#ffcf7a' : '#cfe2ff'}" opacity="${0.3 + r() * 0.6}"/>`;
    const defs = `${filmDefs(id, 0.1)}
    <radialGradient id="pg${id}" cx="60%" cy="76%" r="40%"><stop offset="0" stop-color="#9cc6ff" stop-opacity=".35"/><stop offset="1" stop-color="#9cc6ff" stop-opacity="0"/></radialGradient>`;
    return [defs, `
    <rect width="390" height="800" fill="#0b0e14"/>
    <rect x="50" y="80" width="290" height="260" fill="#121a2a"/>${lights}
    <rect x="50" y="80" width="290" height="260" fill="none" stroke="#1d2433" stroke-width="10"/><rect x="190" y="80" width="10" height="260" fill="#1d2433"/>
    <path d="M30 70 C60 200 40 300 64 360 L30 360Z" fill="#161b24"/><path d="M360 70 C330 200 350 300 326 360 L360 360Z" fill="#161b24"/>
    <rect y="520" width="390" height="280" fill="#151820"/><path d="M0 520 C120 500 260 540 390 515 V560 H0Z" fill="#1c2029"/>
    <rect x="250" y="560" width="120" height="70" fill="#1a1d24"/>
    <rect x="276" y="580" width="40" height="70" rx="6" fill="#0a0c10" transform="rotate(-70 296 600)"/>
    <rect x="281" y="583" width="30" height="62" rx="4" fill="#7fb1f0" opacity=".85" transform="rotate(-70 296 600)"/>
    <rect width="390" height="800" fill="url(#pg${id})"/>
    ${filmTop(id, 390, 800)}`];
  },
  // 아침: 커튼 사이로 들어오는 빛
  morning(id) {
    const defs = `${filmDefs(id, 0.07)}
    <linearGradient id="sun${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2cf" stop-opacity=".7"/><stop offset="1" stop-color="#fff2cf" stop-opacity="0"/></linearGradient>`;
    return [defs, `
    <rect width="390" height="800" fill="#c9c3b5"/>
    <rect x="70" y="60" width="250" height="300" fill="#eef1ee"/>
    <path d="M40 40 C80 180 60 300 100 380 L40 380Z" fill="#a9a497"/><path d="M350 40 C300 180 330 300 280 380 L350 380Z" fill="#a9a497"/>
    <path d="M140 60 L250 60 L390 800 L-60 800Z" fill="url(#sun${id})"/>
    <rect y="540" width="390" height="260" fill="#8f877a"/><path d="M0 540 C140 520 250 560 390 530 V580 H0Z" fill="#a39b8d"/>
    <rect x="230" y="600" width="44" height="82" rx="7" fill="#15171b" transform="rotate(12 252 640)"/>
    <rect x="40" y="590" width="90" height="56" rx="4" fill="#efe6cf" transform="rotate(-8 85 618)"/>
    ${filmTop(id, 390, 800)}`];
  },
  // 꿈: 밤의 계곡, 멀리 다리
  dream(id) {
    const defs = `${filmDefs(id, 0.14)}
    <linearGradient id="wa${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b5566"/><stop offset="1" stop-color="#0d151b"/></linearGradient>`;
    let shimmer = '';
    for (let i = 0; i < 14; i++) shimmer += `<path d="M${150 + (i % 3) * 20} ${420 + i * 26} q20 -6 40 0" stroke="#c9dcea" stroke-width="1.5" fill="none" opacity="${0.15 + (i % 4) * 0.1}"/>`;
    return [defs, `
    <rect width="390" height="800" fill="#06090d"/>
    <circle cx="300" cy="110" r="22" fill="#d8e2e6" opacity=".55"/>
    <path d="M0 330 C80 280 140 310 200 280 S320 270 390 300 V800 H0Z" fill="#0c1218"/>
    <path d="M60 320 L330 312" stroke="#2a3640" stroke-width="5"/>
    ${Array.from({ length: 8 }, (_, i) => `<path d="M${80 + i * 34} 322 v-16" stroke="#2a3640" stroke-width="2"/>`).join('')}
    <path d="M70 322 L60 400 M320 314 L330 400" stroke="#1c262e" stroke-width="7"/>
    <path d="M150 380 C130 480 200 540 170 640 C150 700 160 760 150 800 L260 800 C250 720 270 660 240 590 C215 520 250 460 220 380Z" fill="url(#wa${id})"/>
    ${shimmer}
    <path d="M0 400 L0 800 L140 800 C110 680 140 560 90 470Z" fill="#05080b"/><path d="M390 380 L390 800 L270 800 C300 660 260 540 320 450Z" fill="#05080b"/>
    ${filmTop(id, 390, 800)}`];
  },
};

export function scene(name) {
  const f = SCENES[name];
  if (!f) return '';
  const id = ++uid;
  const [defs, body] = f(id);
  return svg('0 0 390 800', body, defs, 'art');
}

// ── 메시지 속 사진 ──
const PHOTOS = {
  // 1-040 제보자 K의 스크랩 사진: 왼쪽 아래 손목과 낡은 금색 시계
  '1-040'(id) {
    const defs = `${filmDefs(id, 0.12)}
    <radialGradient id="fl${id}" cx="58%" cy="34%" r="45%"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="gw${id}" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#f3d98a"/><stop offset=".6" stop-color="#b8903a"/><stop offset="1" stop-color="#6e5420"/></radialGradient>`;
    const lines = (x, y, n, w, step = 9) => Array.from({ length: n }, (_, i) => `<rect x="${x}" y="${y + i * step}" width="${w - ((i * 37) % 40)}" height="3.2" fill="#55524a" opacity=".75"/>`).join('');
    return [defs, `
    <rect width="400" height="300" fill="#5a4636"/>
    <g transform="rotate(-4 200 150)">
      <rect x="40" y="18" width="190" height="250" fill="#f1eee6"/>
      <rect x="58" y="36" width="120" height="7" fill="#2f2d29"/>
      ${lines(58, 56, 19, 150, 10.5)}
    </g>
    <g transform="rotate(7 300 140)">
      <rect x="210" y="40" width="160" height="200" fill="#d9d1bb"/>
      <rect x="222" y="52" width="136" height="20" fill="#3a3732"/>
      <rect x="222" y="80" width="62" height="56" fill="#8a8578"/>
      ${lines(290, 82, 6, 66, 9)}
      ${lines(222, 146, 8, 136, 9)}
    </g>
    <path d="M-20 300 L-20 220 C20 214 60 226 92 250 L120 300Z" fill="#c69a7c"/>
    <path d="M-20 300 L-20 206 C10 200 36 206 52 216 L44 300Z" fill="#3c4656"/>
    <rect x="58" y="232" width="34" height="46" rx="6" fill="#4a3a26" transform="rotate(28 75 255)"/>
    <circle cx="76" cy="254" r="19" fill="url(#gw${id})"/>
    <circle cx="76" cy="254" r="13.5" fill="#efe7cf"/>
    <path d="M76 254 L76 244 M76 254 L83 258" stroke="#2a2a2a" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="96" cy="250" r="2.6" fill="#b8903a"/>
    <rect width="400" height="300" fill="url(#fl${id})"/>
    ${filmTop(id, 400, 300)}`];
  },
};

export function photo(mid) {
  const f = PHOTOS[mid];
  const id = ++uid;
  if (!f) {
    return svg('0 0 400 300', `<rect width="400" height="300" fill="#3a3f46"/>${filmTop(id, 400, 300)}`, filmDefs(id, 0.15), 'art');
  }
  const [defs, body] = f(id);
  return svg('0 0 400 300', body, defs, 'art');
}

// ── 아이콘 ──
const I = (body, vb = '0 0 24 24') => `<svg viewBox="${vb}" aria-hidden="true">${body}</svg>`;
export const icon = {
  signal: I('<rect x="1" y="15" width="3.4" height="6" rx="1" fill="currentColor"/><rect x="6.4" y="11" width="3.4" height="10" rx="1" fill="currentColor"/><rect x="11.8" y="7" width="3.4" height="14" rx="1" fill="currentColor"/><rect x="17.2" y="3" width="3.4" height="18" rx="1" fill="currentColor" opacity=".35"/>'),
  wifi: I('<path d="M12 19.5l3-3.4a4.4 4.4 0 0 0-6 0z" fill="currentColor"/><path d="M4.6 12.1a10.6 10.6 0 0 1 14.8 0l-2 2.2a7.7 7.7 0 0 0-10.8 0z" fill="currentColor"/><path d="M1.2 8.4a15.6 15.6 0 0 1 21.6 0l-2 2.2a12.6 12.6 0 0 0-17.6 0z" fill="currentColor" opacity=".95"/>'),
  back: I('<path d="M15 4l-8 8 8 8" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  lock: I('<rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" stroke="currentColor" stroke-width="2" fill="none"/>'),
  torch: I('<path d="M8 2h8v4l-2 4v11a2 2 0 0 1-4 0V10L8 6z" fill="currentColor"/>'),
  camera: I('<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" fill="currentColor"/><circle cx="12" cy="13.5" r="4" fill="#000" opacity=".55"/>'),
  more: I('<circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/>'),
  call: I('<path d="M7 4.5c.5-.5 1.3-.5 1.7.1l1.4 2.1c.4.6.3 1.3-.2 1.8l-.9.8c.8 1.7 2.1 3 3.8 3.8l.8-.9c.5-.5 1.2-.6 1.8-.2l2.1 1.4c.6.4.6 1.2.1 1.7l-1.2 1.2c-.8.8-2 1-3 .5-3.4-1.6-6.1-4.3-7.7-7.7-.5-1-.3-2.2.5-3z" fill="currentColor"/>'),
  search: I('<circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" stroke-width="2.2" fill="none"/><path d="M15.5 15.5L21 21" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'),
  plus: I('<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'),
  play: I('<path d="M8 5l11 7-11 7z" fill="currentColor"/>'),
  send: I('<path d="M4 12l16-8-6 16-2.5-6.5z" fill="currentColor"/>'),
  mic: I('<rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>'),
  mute: I('<rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M4 4l16 16" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>'),
  keypad: I(Array.from({ length: 9 }, (_, i) => `<circle cx="${6 + (i % 3) * 6}" cy="${5 + Math.floor(i / 3) * 6}" r="1.9" fill="currentColor"/>`).join('') + '<circle cx="12" cy="23" r="1.9" fill="currentColor"/>', '0 0 24 26'),
  speaker: I('<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>'),
  hangup: I('<path d="M2.5 14.5c5.5-5 13.5-5 19 0l-2.6 3-4-1.6v-2.6a10 10 0 0 0-5.8 0v2.6l-4 1.6z" fill="currentColor"/>'),
  share: I('<path d="M12 3v12M7.5 7.5L12 3l4.5 4.5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 11H5v9h14v-9h-1" stroke="currentColor" stroke-width="2" fill="none"/>'),
  compose: I('<path d="M4 20h4L19 9l-4-4L4 16z" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/>'),
  check: I('<path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  pdf: I('<path d="M6 2h9l5 5v15H6z" fill="#e9e4da"/><path d="M15 2v5h5" fill="#c9c1b1"/><rect x="4" y="12" width="12" height="6" rx="1" fill="#c8453a"/><text x="10" y="16.8" font-size="4.6" text-anchor="middle" fill="#fff" font-family="sans-serif" font-weight="700">PDF</text>'),
  gear: I('<path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z" fill="none" stroke="#fff" stroke-width="2"/><path d="M12 2.5l1.6 2.3 2.7-.7.6 2.7 2.6 1-1 2.6 1.9 2-1.9 2 1 2.6-2.6 1-.6 2.7-2.7-.7L12 21.5l-1.6-2.3-2.7.7-.6-2.7-2.6-1 1-2.6-1.9-2 1.9-2-1-2.6 2.6-1 .6-2.7 2.7.7z" fill="none" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>'),
  folder: I('<path d="M2 6a2 2 0 0 1 2-2h5l2 2h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z" fill="currentColor"/>'),
};

// 앱 아이콘 (그라데이션 배경 + 흰 그림)
export const appIcon = {
  phone: I('<rect x="3" y="3" width="18" height="18" rx="5" fill="#34c759"/><path d="M8.6 6.8c.4-.4 1-.4 1.3.1l1 1.6c.3.5.2 1-.2 1.4l-.7.6c.6 1.3 1.6 2.3 2.9 2.9l.6-.7c.4-.4.9-.5 1.4-.2l1.6 1c.5.3.5.9.1 1.3l-.9.9c-.6.6-1.5.8-2.3.4-2.6-1.2-4.7-3.3-5.9-5.9-.4-.8-.2-1.7.4-2.3z" fill="#fff"/>'),
  browser: I('<rect x="3" y="3" width="18" height="18" rx="5" fill="#fff"/><circle cx="12" cy="12" r="6.5" fill="none" stroke="#2f80ed" stroke-width="1.6"/><path d="M5.5 12h13M12 5.5c2 2.2 2 10.8 0 13M12 5.5c-2 2.2-2 10.8 0 13" stroke="#2f80ed" stroke-width="1.2" fill="none"/>'),
  settings: I('<rect x="3" y="3" width="18" height="18" rx="5" fill="#8e8e93"/><circle cx="12" cy="12" r="5.2" fill="none" stroke="#fff" stroke-width="2.2" stroke-dasharray="2.2 1.6"/><circle cx="12" cy="12" r="2.2" fill="#fff"/>'),
  voice: I('<rect x="3" y="3" width="18" height="18" rx="5" fill="#1e1e22"/><g fill="#ff4b4b"><rect x="6" y="10" width="1.8" height="4" rx=".9"/><rect x="9" y="7.5" width="1.8" height="9" rx=".9"/><rect x="12" y="5.5" width="1.8" height="13" rx=".9"/><rect x="15" y="8.5" width="1.8" height="7" rx=".9"/><rect x="18" y="10.5" width="1.6" height="3" rx=".8"/></g>'),
  map: I('<path d="M4 6.5l5-2 6 2 5-2v13l-5 2-6-2-5 2z" fill="#eef3e6"/><path d="M9 4.5v13M15 6.5v13" stroke="#b9c7ad" stroke-width="1"/><path d="M4 12c3-1 5 1 8 0s5-2 8-1" stroke="#6fa3d8" stroke-width="1.4" fill="none"/><path d="M15.5 6.2c-1.7 0-3 1.3-3 3 0 2.2 3 5.3 3 5.3s3-3.1 3-5.3c0-1.7-1.3-3-3-3z" fill="#e8505b"/><circle cx="15.5" cy="9.2" r="1.1" fill="#fff"/>'),
  sms: I('<path d="M12 5C7 5 3.5 8 3.5 11.6c0 2 1.1 3.8 2.9 5L5.6 20l3.6-2c.9.2 1.8.3 2.8.3 5 0 8.5-3 8.5-6.7S17 5 12 5z" fill="#fff"/>'),
  messenger: I('<path d="M12 4.5c-4.9 0-8.5 3-8.5 6.8 0 2.4 1.5 4.5 3.9 5.7l-.8 3 3.4-2.2c.6.1 1.3.2 2 .2 4.9 0 8.5-3 8.5-6.7S16.9 4.5 12 4.5z" fill="#2a2210"/><circle cx="8.3" cy="11.3" r="1.2" fill="#f2c84b"/><circle cx="12" cy="11.3" r="1.2" fill="#f2c84b"/><circle cx="15.7" cy="11.3" r="1.2" fill="#f2c84b"/>'),
  memo: I('<rect x="5" y="3.5" width="14" height="17" rx="2" fill="#fffdf4"/><rect x="5" y="3.5" width="14" height="4" rx="2" fill="#f2b632"/><path d="M8 11h8M8 14h8M8 17h5" stroke="#c9bfa4" stroke-width="1.3"/>'),
  files: I('<path d="M3 7a2 2 0 0 1 2-2h4.5l2 2H19a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill="#fff"/><path d="M3 9.5h18" stroke="#5b8ed6" stroke-width="1.2"/>'),
  photos: I(`<g transform="translate(12 12)">${[0, 45, 90, 135, 180, 225, 270, 315].map((a, i) => `<ellipse cx="0" cy="-5.2" rx="2.6" ry="5" fill="${['#f5b33b', '#f08a3c', '#e8505b', '#c855c8', '#7a6cf0', '#3fa9f5', '#3cc9a0', '#9ad94f'][i]}" opacity=".9" transform="rotate(${a})"/>`).join('')}</g>`),
  board: I('<rect x="3" y="4" width="18" height="16" rx="1.5" fill="#b98a55"/><rect x="5.5" y="6.5" width="5.5" height="5" fill="#f7efd8" transform="rotate(-6 8 9)"/><rect x="13" y="12" width="5.5" height="5" fill="#f7efd8" transform="rotate(5 16 14.5)"/><path d="M8.3 7.5 L15.7 13" stroke="#d9342b" stroke-width="1.1"/><circle cx="8.3" cy="7.3" r="1.1" fill="#d9342b"/><circle cx="15.7" cy="12.9" r="1.1" fill="#d9342b"/>'),
};

// ── 책상 위 소품: 열린 택배 상자, 봉투, 폰까지 이어진 충전 케이블 ──
export function deskProps() {
  return `<svg viewBox="0 0 420 520" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <filter id="dsh" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="10"/></filter>
    <linearGradient id="bx" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c79a63"/><stop offset="1" stop-color="#9c7243"/></linearGradient>
  </defs>
  <ellipse cx="190" cy="330" rx="190" ry="80" fill="#000" opacity=".55" filter="url(#dsh)"/>
  <g transform="translate(30 150) rotate(-14)">
    <path d="M0 40 L-40 -30 L250 -40 L290 30Z" fill="#a9804f"/>
    <path d="M0 40 L-30 150 L0 260 Z" fill="#8a6237"/>
    <rect y="40" width="290" height="220" fill="url(#bx)"/>
    <rect x="12" y="52" width="266" height="196" fill="#5d4129"/>
    <rect x="12" y="52" width="266" height="26" fill="#4a321f"/>
    <rect x="118" y="-36" width="54" height="76" fill="#e2d6b8" opacity=".55"/>
    <rect x="30" y="200" width="120" height="44" fill="#efece4" transform="rotate(-2 90 222)"/>
    <rect x="38" y="208" width="40" height="7" fill="#333"/>
    <g fill="#333">${Array.from({ length: 14 }, (_, i) => `<rect x="${92 + i * 3.6}" y="${222 + (i % 2)}" width="${i % 3 ? 1.6 : 1}" height="14"/>`).join('')}</g>
    <path d="M170 110 c40 -20 80 10 50 34 c-30 22 -70 -6 -34 -24" stroke="#eceae4" stroke-width="7" fill="none" stroke-linecap="round"/>
  </g>
  <g transform="translate(250 330) rotate(10)">
    <rect x="4" y="8" width="140" height="96" fill="#000" opacity=".35" filter="url(#dsh)"/>
    <rect width="140" height="96" fill="#efe6cf"/>
    <path d="M0 0 L70 50 L140 0" stroke="#d2c39f" stroke-width="2" fill="#e8dcc0"/>
  </g>
  <path d="M245 230 C320 260 300 420 380 470 S420 520 430 520" stroke="#e8e6e0" stroke-width="6" fill="none" stroke-linecap="round"/>
  <path d="M245 230 C320 260 300 420 380 470 S420 520 430 520" stroke="#000" stroke-width="6" fill="none" opacity=".25" transform="translate(4 8)" filter="url(#dsh)"/>
</svg>`;
}
