// 앱 화면들이 같이 쓰는 조각: 앱 이름표, 헤더, 아바타, 날짜 표기, 카드로 저장할 수 있는 줄
import { h, art } from '../h.js';
import { icon } from '../art.js';
import { valleySrc } from '../valley.js';

export const wallImg = (cls = 'wall-img') => h('img', { class: cls, src: valleySrc(), alt: '', draggable: 'false' });

export const APP_META = {
  sms: { name: '문자' },
  messenger: { name: '메신저' },
  memo: { name: '메모' },
  files: { name: '파일' },
  photos: { name: '사진' },
  board: { name: '추리 보드' },
  map: { name: '지도' },
  voice: { name: '녹음' },
  phone: { name: '전화' },
  browser: { name: '인터넷' },
  settings: { name: '설정' },
};

export const YEAR = 2026;

export const DAYS = ['일', '월', '화', '수', '목', '금', '토'];

export const savable = (id, label, text, extra = {}) => ({ class: `savable ${extra.class || ''}`, dataset: { cardId: id, cardLabel: label, cardText: text } });

// 이름별로 고정된 아바타 색
export const PALETTE = ['#6b8fb5', '#b5876b', '#7da57a', '#a77ab0', '#c0a04e', '#5fa3a0', '#b56b78', '#8a8fa3'];

export function avatar(name, cls = '') {
  let n = 0;
  for (const ch of name) n = (n * 31 + ch.charCodeAt(0)) >>> 0;
  return h('span', { class: `avatar ${cls}`, style: `--av:${PALETTE[n % PALETTE.length]}`, text: name === '?' ? '?' : name.replace(/\(.*\)/, '').trim()[0] });
}

export function hash(id) { let n = 7; for (const ch of id) n = (n * 33 + ch.charCodeAt(0)) >>> 0; return n; }

export function head(ui, title, sub, opts = {}) {
  return h('header', { class: `app-head ${opts.center ? 'center' : ''}` },
    h('button', { class: 'back', 'aria-label': '뒤로', onclick: () => ui.back() }, art(icon.back), opts.backLabel ? h('span', { text: opts.backLabel }) : null),
    opts.center ? opts.center : h('div', { class: 'head-title' }, h('b', { text: title }), sub ? h('small', { text: sub }) : null),
    h('div', { class: 'head-tools' }, ...(opts.tools || [])),
  );
}


export function largeHead(ui, title, tools = []) {
  return h('header', { class: 'large-head' },
    h('div', { class: 'lh-bar' }, h('button', { class: 'back', 'aria-label': '홈으로', onclick: () => ui.back() }, art(icon.back)), h('div', { class: 'head-tools' }, ...tools)),
    h('h2', { text: title }),
    h('div', { class: 'search' }, art(icon.search), h('span', { text: '검색' })));
}

export function dayLabel(day) {
  const [m, d] = day.split('/').map(Number);
  if (!m || !d) return day;
  return `${YEAR}년 ${m}월 ${d}일 ${DAYS[new Date(YEAR, m - 1, d).getDay()]}요일`;
}

export function ampm(t) {
  if (!t) return '';
  const [hh, mm] = t.split(':').map(Number);
  return `${hh < 12 ? '오전' : '오후'} ${hh % 12 || 12}:${String(mm).padStart(2, '0')}`;
}

// ── 잠금 화면 → 암호 입력 ──
export function dateLabel(state) {
  const [m, d] = state.clock.split(' ')[0].split('/').map(Number);
  const dow = new Date(YEAR, m - 1, d).getDay();
  return { m, d, dow, text: `${m}월 ${d}일 ${DAYS[dow]}요일` };
}
