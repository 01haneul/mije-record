// 지도: 좌표(위도·경도)로 장소를 찾는다. 정답 좌표는 코드에 없고 해시로만 판정한다.
import { h } from '../h.js';
import { T, ch5Content } from '../../data/registry.js';
import { checkAnswer } from '../../engine/secure.js';
import { sfx } from '../sound.js';
import { largeHead } from './common.js';

// 지도 화면이 보여 주는 범위 (강원·경북 동쪽)
const BOX = { lat0: 36.4, lat1: 38.7, lng0: 126.9, lng1: 129.9 };
const W = 360; const H = 420;
const X = (lng) => ((lng - BOX.lng0) / (BOX.lng1 - BOX.lng0)) * W;
const Y = (lat) => ((BOX.lat1 - lat) / (BOX.lat1 - BOX.lat0)) * H;
// 동해안선 (대략): 위도별 해안 경도
const COAST = [[38.7, 128.3], [38.3, 128.55], [38.0, 128.75], [37.6, 129.05], [37.2, 129.3], [36.8, 129.42], [36.4, 129.45]];
const coastLng = (lat) => {
  for (let i = 0; i < COAST.length - 1; i++) {
    const [a, la] = COAST[i]; const [b, lb] = COAST[i + 1];
    if (lat <= a && lat >= b) return la + ((a - lat) / (a - b)) * (lb - la);
  }
  return lat > COAST[0][0] ? COAST[0][1] : COAST.at(-1)[1];
};

function terrain(pin) {
  const coast = COAST.map(([lat, lng]) => `${X(lng).toFixed(1)},${Y(lat).toFixed(1)}`).join(' L');
  const contours = [0, 1, 2, 3, 4].map((i) => `<path d="M${40 + i * 18} ${80 + i * 30} q60 -40 120 ${10 + i * 6} t110 ${-20 + i * 4}" fill="none" stroke="#c9d6b8" stroke-width="1"/>`).join('');
  const pinSvg = pin ? `<g transform="translate(${X(pin.lng).toFixed(1)} ${Y(pin.lat).toFixed(1)})"><circle r="16" fill="${pin.ok ? '#e8505b' : '#6b7480'}" opacity=".18"><animate attributeName="r" values="6;22;6" dur="2s" repeatCount="indefinite"/></circle><path d="M0 0c-7-9-11-14-11-19a11 11 0 0 1 22 0c0 5-4 10-11 19z" fill="${pin.ok ? '#e8505b' : '#6b7480'}" stroke="#fff" stroke-width="2"/><circle cy="-19" r="4" fill="#fff"/></g>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">
<rect width="${W}" height="${H}" fill="#bcd6ea"/>
<path d="M0 0 L${coast} L0 ${H} Z" fill="#eaf0e2"/>
<path d="M0 0 L${coast} L0 ${H} Z" fill="none" stroke="#9fbfd8" stroke-width="2"/>
${contours}
<path d="M30 300 q50 -30 90 -10 t80 -60 t70 -40" fill="none" stroke="#8fb8de" stroke-width="2.2"/>
<path d="M60 40 q40 90 120 120 t90 140" fill="none" stroke="#f3d27a" stroke-width="2.4"/>
<path d="M0 220 q90 10 160 -30 t140 -40" fill="none" stroke="#fff" stroke-width="3"/>
<g fill="#7d8a72" font-size="10" font-family="sans-serif"><text x="70" y="120">○○군</text><text x="150" y="260">○○군</text><text x="210" y="170">○○시</text><text x="60" y="360">○○읍</text></g>
<text x="${W - 40}" y="210" fill="#7aa3c4" font-size="12" font-family="sans-serif" text-anchor="middle">동 해</text>
${pinSvg}
</svg>`;
}

// 5장: 길찾기 (출발·도착을 글자로 넣는다)
function routeView(ui, state) {
  const R = ch5Content().route;
  const from = h('input', { class: 'map-in', placeholder: '출발', 'aria-label': '출발' });
  const to = h('input', { class: 'map-in', placeholder: '도착', 'aria-label': '도착' });
  const result = h('div', { class: 'map-result' });
  if (state.flags.route5) {
    result.append(h('b', { text: R.result }), h('small', { text: R.detail }),
      h('button', { class: 'ghost small', text: '카드로 저장', onclick: () => ui.saveCard({ cardId: R.card.id, cardLabel: R.card.label, cardText: R.card.text }) }));
  }
  const go = () => {
    const f = from.value; const t = to.value;
    if (R.from.some((k) => f.includes(k)) && R.to.some((k) => t.includes(k))) { state.flags.route5 = true; ui.change({ type: 'route' }); return; }
    result.replaceChildren(h('p', { text: '경로를 찾을 수 없어요. 출발은 전시장, 도착은 그 다리.' }));
  };
  return [h('div', { class: 'map-search' }, h('div', { class: 'map-fields col' }, from, to), h('button', { class: 'primary', text: '길찾기', onclick: go })), result];
}

export function map(ui, state, arg) {
  const tabs = state.flags.routeOn && ch5Content() ? h('div', { class: 'seg' },
    h('button', { class: arg === 'route' ? '' : 'on', text: '좌표', onclick: () => ui.open('map') }),
    h('button', { class: arg === 'route' ? 'on' : '', text: '길찾기', onclick: () => ui.open('map', 'route') })) : null;
  if (arg === 'route' && tabs) return h('div', { class: 'app map-app' }, largeHead(ui, '지도'), h('div', { class: 'list scroll' }, tabs, ...routeView(ui, state)));
  const lat = h('input', { class: 'map-in', inputmode: 'decimal', placeholder: '위도 예) 37.5665', 'aria-label': '위도' });
  const lng = h('input', { class: 'map-in', inputmode: 'decimal', placeholder: '경도 예) 126.9780', 'aria-label': '경도' });
  const solved = !!state.flags.map3;
  const pin = state.flags.mapPin || null;
  const view = h('div', { class: `map-view ${solved ? 'solved' : ''}` });
  view.innerHTML = terrain(pin);
  const result = h('div', { class: 'map-result' });
  if (solved) result.append(h('b', { text: T('3-014') }), h('small', { text: `${state.flags.mapPin.lat}, ${state.flags.mapPin.lng}` }));
  else if (state.flags.mapMsg) result.append(h('p', { text: state.flags.mapMsg }));
  if (!solved && (state.flags.mapWrong || 0) >= 3) result.append(h('p', { class: 'map-hint', text: T('3-013b') }));
  const go = async () => {
    const a = parseFloat(lat.value); const b = parseFloat(lng.value);
    if (!Number.isFinite(a) || !Number.isFinite(b)) { ui.toast('위도와 경도를 숫자로 넣어 주세요.'); return; }
    sfx.pin();
    // 판정은 소수점 넷째 자리까지 맞춘 문자열의 해시로
    const ok = await checkAnswer('map3', `${a.toFixed(4)},${b.toFixed(4)}`);
    if (ok) {
      state.flags.map3 = true;
      state.flags.mapPin = { lat: a.toFixed(4), lng: b.toFixed(4), ok: true };
      delete state.flags.mapMsg;
      ui.change({ type: 'map', ok: true });
      return;
    }
    state.flags.mapWrong = (state.flags.mapWrong || 0) + 1;
    const inMap = a >= BOX.lat0 && a <= BOX.lat1 && b >= BOX.lng0 && b <= BOX.lng1;
    let msg;
    if (a < 33 || a > 43 || b < 124 || b > 132) msg = '지도에 없는 숫자다. 이런 좌표는 이 땅 위에 없다. 숫자를 나누는 자리가 틀린 것 같다.';
    else if (a > 38.3 && b < coastLng(a)) msg = T('3-013n');
    else if (b > coastLng(a)) msg = T('3-013a');
    else msg = T('3-013w');
    state.flags.mapMsg = msg;
    state.flags.mapPin = inMap ? { lat: a.toFixed(4), lng: b.toFixed(4), ok: false } : null;
    ui.change({ type: 'map', ok: false });
  };
  const form = solved ? null : h('div', { class: 'map-search' },
    h('div', { class: 'map-fields' }, lat, lng),
    h('button', { class: 'primary', text: '좌표로 찾기', onclick: go }));
  return h('div', { class: 'app map-app' },
    largeHead(ui, '지도'),
    h('div', { class: 'list scroll' }, tabs, form, view, result,
      h('p', { class: 'map-foot', text: '© 지도 데이터 · 좌표는 소수점 넷째 자리까지 찾을 수 있어요' })));
}
