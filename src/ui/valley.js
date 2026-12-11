// 잠금·홈 배경: 1998년 여름, 필름 카메라로 찍은 계곡 사진.
// 무거운 SVG(안개·흐림 필터)라서 한 번만 만들어 이미지 주소로 캐시해 둔다.
let cached = null;

function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

// 산 능선: 여러 파형 + 잔떨림
function ridge(r, y0, amp, freq, jag, x0 = -20, x1 = 410, step = 4) {
  const ph = [r() * 6, r() * 6, r() * 6];
  const pts = [];
  for (let x = x0; x <= x1; x += step) {
    const y = y0
      + Math.sin(x * freq + ph[0]) * amp
      + Math.sin(x * freq * 2.7 + ph[1]) * amp * 0.38
      + Math.sin(x * freq * 7.1 + ph[2]) * amp * 0.12
      + (r() - 0.5) * jag;
    pts.push([x, y]);
  }
  return pts;
}
const pathOf = (pts, bottom) => `M${pts[0][0]} ${bottom} ${pts.map(([x, y]) => `L${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')} L${pts[pts.length - 1][0]} ${bottom}Z`;
const yAt = (pts, x) => { const i = Math.max(0, Math.min(pts.length - 1, Math.round((x - pts[0][0]) / (pts[1][0] - pts[0][0])))); return pts[i][1]; };

// 전나무 한 그루: 층층이 가지, 빛 받는 쪽은 밝게
function pine(x, y, hgt, dark, light, lightAmt) {
  const w = hgt * 0.36;
  let d = '';
  const tiers = Math.max(3, Math.round(hgt / 7));
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const ty = y - hgt + hgt * t;
    const tw = w * (0.25 + t * 0.85);
    const by = ty + hgt / tiers * 1.7;
    d += `M${x} ${ty.toFixed(1)} L${(x - tw).toFixed(1)} ${by.toFixed(1)} L${(x + tw).toFixed(1)} ${by.toFixed(1)}Z`;
  }
  const lit = `M${x} ${(y - hgt).toFixed(1)} L${(x + w * 0.9).toFixed(1)} ${y.toFixed(1)} L${(x + w * 0.15).toFixed(1)} ${y.toFixed(1)}Z`;
  return `<path d="${d}" fill="${dark}"/><path d="${lit}" fill="${light}" opacity="${lightAmt}"/>`;
}

// 활엽수 덩어리: 겹친 원
function bush(r, x, y, s, base, hi) {
  let out = '';
  for (let i = 0; i < 6; i++) {
    const cx = x + (r() - 0.5) * s * 1.4;
    const cy = y - r() * s * 0.8;
    const rr = s * (0.35 + r() * 0.4);
    out += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rr.toFixed(1)}" fill="${base}"/>`;
    out += `<circle cx="${(cx + rr * 0.25).toFixed(1)}" cy="${(cy - rr * 0.3).toFixed(1)}" r="${(rr * 0.55).toFixed(1)}" fill="${hi}" opacity=".55"/>`;
  }
  return out;
}

// 바위: 그림자 면 + 윗면 빛 + 이끼
function rock(x, y, w, hh, tone = 0) {
  const c = ['#6f6a5c', '#7b7464', '#5f5b50'][tone];
  return `<g>
    <ellipse cx="${x + 3}" cy="${y + hh * 0.55}" rx="${w * 1.05}" ry="${hh * 0.35}" fill="#1c2722" opacity=".55" filter="url(#soft)"/>
    <path d="M${x - w} ${y + hh * 0.3} C${x - w} ${y - hh * 0.6} ${x - w * 0.3} ${y - hh} ${x + w * 0.2} ${y - hh * 0.9} C${x + w * 0.9} ${y - hh * 0.8} ${x + w} ${y} ${x + w * 0.95} ${y + hh * 0.35} Z" fill="${c}"/>
    <path d="M${x - w * 0.8} ${y - hh * 0.2} C${x - w * 0.6} ${y - hh * 0.8} ${x + w * 0.1} ${y - hh * 0.95} ${x + w * 0.6} ${y - hh * 0.7} C${x + w * 0.2} ${y - hh * 0.55} ${x - w * 0.3} ${y - hh * 0.45} ${x - w * 0.8} ${y - hh * 0.2}Z" fill="#c9c2a8" opacity=".55"/>
    <path d="M${x - w} ${y + hh * 0.3} C${x - w * 0.5} ${y + hh * 0.1} ${x + w * 0.4} ${y + hh * 0.2} ${x + w * 0.95} ${y + hh * 0.35} L${x + w * 0.9} ${y + hh * 0.45} L${x - w} ${y + hh * 0.42}Z" fill="#2c3029" opacity=".7"/>
    <path d="M${x - w * 0.9} ${y} q${w * 0.3} ${-hh * 0.3} ${w * 0.55} ${-hh * 0.12}" stroke="#6f8a4c" stroke-width="${Math.max(1.5, hh * 0.12)}" fill="none" opacity=".7" stroke-linecap="round"/>
    <path d="M${x - w * 0.95} ${y + hh * 0.33} Q${x} ${y + hh * 0.5} ${x + w * 0.95} ${y + hh * 0.36}" stroke="#f3f6f1" stroke-width="1.6" fill="none" opacity=".75"/>
  </g>`;
}

function build() {
  const r = rng(1998);
  const W = 390;
  const H = 800;
  let s = '';

  // 하늘: 한여름 오후의 뿌연 빛
  s += `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
  s += `<circle cx="330" cy="40" r="150" fill="url(#sun)"/>`;
  for (let i = 0; i < 7; i++) {
    s += `<ellipse cx="${(r() * 420 - 20).toFixed(0)}" cy="${(40 + r() * 110).toFixed(0)}" rx="${(60 + r() * 90).toFixed(0)}" ry="${(10 + r() * 16).toFixed(0)}" fill="#fbf4e2" opacity="${(0.25 + r() * 0.3).toFixed(2)}" filter="url(#cloud)"/>`;
  }

  // 먼 산 4겹, 산 사이마다 안개
  const layers = [
    { y: 200, amp: 26, f: 0.012, c: '#a9b2a1', trees: 0 },
    { y: 236, amp: 30, f: 0.016, c: '#8d9c8a', trees: 70 },
    { y: 272, amp: 22, f: 0.02, c: '#6f8270', trees: 90 },
    { y: 304, amp: 16, f: 0.026, c: '#566a58', trees: 110 },
  ];
  layers.forEach((L, li) => {
    const pts = ridge(r, L.y, L.amp, L.f, 3 + li);
    s += `<path d="${pathOf(pts, 520)}" fill="${L.c}"/>`;
    for (let k = 0; k < L.trees; k++) {
      const x = r() * 420 - 10;
      const y = yAt(pts, x) + 2 + r() * 3;
      const hh = 5 + li * 2.4 + r() * (3 + li * 1.5);
      s += pine(x, y, hh, L.c === '#8d9c8a' ? '#7b8c79' : li === 2 ? '#5c705e' : '#455a49', '#c7cfae', 0.25 + li * 0.05);
    }
    s += `<rect x="-20" y="${L.y + 10}" width="430" height="${46 + li * 6}" fill="url(#mist)" opacity="${0.75 - li * 0.12}" filter="url(#haze)"/>`;
  });

  // 계곡 양쪽 비탈: 빽빽한 숲
  const leftEdge = (y) => 40 + Math.pow((y - 300) / 500, 0.8) * 120 + Math.sin(y * 0.03) * 6;
  const rightEdge = (y) => 350 - Math.pow((y - 300) / 500, 0.8) * 110 + Math.sin(y * 0.025 + 1) * 6;
  let lw = `M-10 300 L${leftEdge(300) - 60} 300`;
  let rw = `M400 300 L${rightEdge(300) + 60} 300`;
  for (let y = 300; y <= 800; y += 10) {
    lw += ` L${leftEdge(y).toFixed(1)} ${y}`;
    rw += ` L${rightEdge(y).toFixed(1)} ${y}`;
  }
  // 계곡 바닥: 풀밭과 강가 덤불 (물보다 먼저)
  const midX0 = (y) => 196 + Math.sin(y * 0.012 + 0.6) * 26 + Math.sin(y * 0.031) * 8;
  const halfW0 = (y) => 3 + Math.pow((y - 330) / 470, 1.6) * 92;
  s += `<path d="M-10 300 L400 300 L400 800 L-10 800Z" fill="url(#floor)"/>`;
  for (let i = 0; i < 260; i++) {
    const y = 318 + Math.pow(r(), 0.85) * 470;
    const t = (y - 318) / 470;
    const side = r() > 0.5 ? 1 : -1;
    const gap = halfW0(y) + 3 + r() * (40 + t * 90);
    const x = midX0(y) + side * gap;
    if (x < leftEdge(y) - 4 || x > rightEdge(y) + 4) continue;
    const sz = 2.5 + t * 16 + r() * (2 + t * 8);
    if (r() > 0.45) s += pine(x, y, sz * 2.2, t < 0.4 ? '#4b6150' : '#2f4434', '#e3dcae', 0.18);
    else s += bush(r, x, y, sz, t < 0.4 ? '#5a6f4c' : '#3b5233', '#a9ba78');
  }
  for (let i = 0; i < 120; i++) {
    const y = 330 + r() * 460;
    const x = leftEdge(y) + r() * (rightEdge(y) - leftEdge(y));
    s += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} l${(r() * 2 - 1).toFixed(1)} -${(2 + (y - 330) / 460 * 6).toFixed(1)}" stroke="${r() > 0.5 ? '#9cae7c' : '#4f6440'}" stroke-width="1" opacity=".6"/>`;
  }

  s += `<path d="${lw} L-10 800Z" fill="url(#slopeL)"/>`;
  s += `<path d="${rw} L400 800Z" fill="url(#slopeR)"/>`;
  // 비탈의 나무들 (멀리서 가까이로, 점점 크고 어둡게)
  for (let y = 300; y < 760; y += 6) {
    const t = (y - 300) / 460;
    const n = 2 + Math.round(t * 2);
    for (let k = 0; k < n; k++) {
      const hh = 12 + t * 70 + r() * (10 + t * 30);
      const dark = t < 0.35 ? '#3c5242' : t < 0.7 ? '#2b3f32' : '#1d2c23';
      const lx = -10 + r() * (leftEdge(y) + 14);
      s += r() > 0.22 ? pine(lx, y + r() * 8, hh, dark, '#d9d4a6', 0.12 + (1 - t) * 0.12) : bush(r, lx, y + 4, 8 + t * 26, '#33492f', '#8fa863');
      const rx = rightEdge(y) - 14 + r() * (410 - rightEdge(y));
      s += r() > 0.22 ? pine(rx, y + r() * 8, hh, dark === '#3c5242' ? '#344a3b' : dark, '#d9d4a6', 0.08) : bush(r, rx, y + 4, 8 + t * 26, '#2b3f2a', '#7a9455');
    }
  }

  // 시냇물: 멀리 가늘게, 가까이 넓게
  const midX = (y) => 196 + Math.sin(y * 0.012 + 0.6) * 26 + Math.sin(y * 0.031) * 8;
  const halfW = (y) => 3 + Math.pow((y - 330) / 470, 1.6) * 92;
  let wl = '';
  let wr = '';
  for (let y = 330; y <= 800; y += 6) {
    wl += `${wl ? 'L' : 'M'}${(midX(y) - halfW(y)).toFixed(1)} ${y} `;
    wr = `L${(midX(y) + halfW(y)).toFixed(1)} ${y} ${wr}`;
  }
  s += `<path d="${wl}${wr}Z" fill="url(#water)"/>`;
  // 강가 자갈 띠
  s += `<path d="${wl}" stroke="#a49c84" stroke-width="5" fill="none" opacity=".55"/>`;
  // 물결: 하늘빛 반사와 흰 물살
  for (let i = 0; i < 90; i++) {
    const y = 340 + Math.pow(r(), 0.7) * 455;
    const hw = halfW(y);
    const x = midX(y) + (r() - 0.5) * hw * 1.6;
    const len = 3 + (y - 330) / 470 * 26 * r();
    s += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} q${(len / 2).toFixed(1)} -1.5 ${len.toFixed(1)} 0" stroke="${r() > 0.5 ? '#f6faf6' : '#d6e6e6'}" stroke-width="${(0.6 + (y - 330) / 470 * 1.6).toFixed(2)}" fill="none" opacity="${(0.35 + r() * 0.5).toFixed(2)}"/>`;
  }
  // 작은 낙차 (흰 물보라)
  s += `<path d="M${midX(560) - halfW(560) * 0.9} 560 Q${midX(560)} 552 ${midX(560) + halfW(560) * 0.9} 560 L${midX(568) + halfW(568) * 0.9} 572 Q${midX(568)} 566 ${midX(568) - halfW(568) * 0.9} 572Z" fill="#f4f7f2" opacity=".8" filter="url(#soft)"/>`;

  // 바위들
  s += rock(midX(470) - 22, 470, 11, 7, 1);
  s += rock(midX(520) + 18, 522, 15, 9, 0);
  s += rock(midX(600) - halfW(600) * 0.55, 606, 30, 17, 0);
  s += rock(midX(640) + halfW(640) * 0.6, 640, 24, 14, 2);
  s += rock(midX(700) + 6, 700, 40, 20, 1);
  s += rock(midX(760) - halfW(760) * 0.75, 768, 52, 26, 0);
  s += rock(midX(770) + halfW(770) * 0.7, 772, 46, 24, 2);

  // 빛 내림
  s += `<g opacity=".22" filter="url(#haze)">
    <path d="M300 0 L380 0 L180 800 L60 800Z" fill="#fff2cf"/>
    <path d="M250 0 L280 0 L40 800 L-10 800Z" fill="#fff2cf" opacity=".6"/></g>`;

  // 앞쪽 가지 (초점 밖, 흐릿하게)
  s += `<g filter="url(#dof)" opacity=".92">
    <path d="M-20 -10 C40 30 90 40 150 30 C110 60 60 70 -20 90Z" fill="#1a2418"/>
    ${Array.from({ length: 14 }, (_, i) => `<ellipse cx="${(i * 12 + r() * 6).toFixed(0)}" cy="${(30 + Math.sin(i) * 14 + r() * 20).toFixed(0)}" rx="${(10 + r() * 8).toFixed(0)}" ry="4" transform="rotate(${(r() * 60 - 30).toFixed(0)} ${i * 12} 40)" fill="${r() > 0.5 ? '#26341f' : '#3d4d2a'}"/>`).join('')}
  </g>`;
  s += `<g filter="url(#dof)"><path d="M-20 700 C30 680 60 720 70 800 L-20 800Z" fill="#141c14"/>
    ${Array.from({ length: 22 }, () => { const x = r() * 90 - 10; return `<path d="M${x.toFixed(0)} 800 q${(r() * 30 - 5).toFixed(0)} -${(60 + r() * 80).toFixed(0)} ${(r() * 40).toFixed(0)} -${(90 + r() * 70).toFixed(0)}" stroke="#1d2a1a" stroke-width="${(2 + r() * 3).toFixed(1)}" fill="none"/>`; }).join('')}</g>`;

  // 필름 색감, 빛샘, 먼지, 입자, 비네트
  s += `<rect width="${W}" height="${H}" fill="#e7b46a" opacity=".12" style="mix-blend-mode:soft-light"/>`;
  s += `<rect width="${W}" height="${H}" fill="#2d4a52" opacity=".08" style="mix-blend-mode:multiply"/>`;
  s += `<rect width="${W}" height="${H}" fill="url(#leak)"/>`;
  s += `<rect width="${W}" height="${H}" fill="url(#leak2)"/>`;
  for (let i = 0; i < 26; i++) s += `<circle cx="${(r() * W).toFixed(0)}" cy="${(r() * H).toFixed(0)}" r="${(0.4 + r() * 1.1).toFixed(1)}" fill="${r() > 0.5 ? '#fff' : '#111'}" opacity="${(0.25 + r() * 0.4).toFixed(2)}"/>`;
  s += `<rect width="${W}" height="${H}" filter="url(#grain)" opacity=".9"/>`;
  s += `<rect width="${W}" height="${H}" fill="url(#vig)"/>`;

  const defs = `
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#e9dcc0"/><stop offset=".18" stop-color="#d8d6c2"/><stop offset=".34" stop-color="#b9c2b0"/><stop offset=".5" stop-color="#9eab98"/></linearGradient>
  <radialGradient id="sun"><stop offset="0" stop-color="#fff3d2" stop-opacity=".95"/><stop offset=".35" stop-color="#ffe0a6" stop-opacity=".45"/><stop offset="1" stop-color="#ffe0a6" stop-opacity="0"/></radialGradient>
  <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8eadb" stop-opacity="0"/><stop offset=".5" stop-color="#e8eadb" stop-opacity=".85"/><stop offset="1" stop-color="#e8eadb" stop-opacity="0"/></linearGradient>
  <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d8d72"/><stop offset=".3" stop-color="#5f7259"/><stop offset=".7" stop-color="#3e5140"/><stop offset="1" stop-color="#26352a"/></linearGradient>
  <linearGradient id="slopeL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4b6150"/><stop offset=".6" stop-color="#2a3b2f"/><stop offset="1" stop-color="#16201a"/></linearGradient>
  <linearGradient id="slopeR" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#40574a"/><stop offset=".6" stop-color="#233329"/><stop offset="1" stop-color="#121a15"/></linearGradient>
  <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3eadf"/><stop offset=".35" stop-color="#a9c0b8"/><stop offset=".7" stop-color="#6f8f86"/><stop offset="1" stop-color="#4c6b63"/></linearGradient>
  <radialGradient id="leak" cx="100%" cy="0%" r="70%"><stop offset="0" stop-color="#ff9a3c" stop-opacity=".55"/><stop offset=".45" stop-color="#ff6a2a" stop-opacity=".12"/><stop offset="1" stop-color="#ff6a2a" stop-opacity="0"/></radialGradient>
  <linearGradient id="leak2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff5a2a" stop-opacity=".16"/><stop offset=".12" stop-color="#ff5a2a" stop-opacity="0"/></linearGradient>
  <radialGradient id="vig" cx="50%" cy="46%" r="78%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#0b0702" stop-opacity=".7"/></radialGradient>
  <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".95" numOctaves="2" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .55  0 0 0 0 .5  0 0 0 0 .42  0 0 0 .16 0"/></filter>
  <filter id="haze" x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>
  <filter id="cloud" x="-30%" y="-100%" width="160%" height="300%"><feGaussianBlur stdDeviation="9"/></filter>
  <filter id="soft" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="2"/></filter>
  <filter id="dof" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs>${s}</svg>`;
}

export function valleySrc() {
  if (!cached) cached = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(build())}`;
  return cached;
}
