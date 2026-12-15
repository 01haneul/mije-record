// 게임 상태, 자동 저장, 진행 코드
const KEY = 'mije-record-save-v1';

export function newState() {
  return {
    v: 1,
    name: '한유진',
    chapter: 0,
    clock: '11/14 14:10',
    flags: {},
    fired: {},
    apps: { sms: false, memo: false, board: false, messenger: false, files: false },
    memos: [],
    sms: { threads: {}, order: [], unread: {} },
    smsRead: {},
    chatsRead: {},
    chatsOpened: {},
    memosRead: {},
    cards: {},
    cardOrder: [],
    links: [],
    questions: {},
    hintsUsed: {},
    submissions: {},
    stats: { dong: 0, kyung: 0 },
    wrongCount: { 0: 0, 1: 0 },
    settings: { vibrate: true, motion: true, sound: true },
    keys: {},
    grades: {},
    chatExtra: {},
    docRead: {},
    photosSeen: {},
    thoughts: {},
    qSeen: {},
    request: {},
  };
}

// 예전 저장에 남은 메모 id를 새 이름으로 바꾼다 (김도현 → 구지환 개명)
const SKIP = new Set(['__proto__', 'constructor', 'prototype']);

// 저장·진행 코드에서 읽은 값을 기본 상태 위에 안전하게 덮어쓴다.
// 모양이 다른 값은 버리고, 빠진 칸은 기본값으로 채운다 (조작되거나 오래된 코드로 게임이 멈추지 않게).
function sanitize(input) {
  const base = newState();
  if (!input || typeof input !== 'object') return base;
  for (const [k, def] of Object.entries(base)) {
    if (SKIP.has(k) || !(k in input)) continue;
    const v = input[k];
    if (Array.isArray(def)) { if (Array.isArray(v)) base[k] = v.filter((x) => typeof x === 'string' || (x && typeof x === 'object')); }
    else if (def && typeof def === 'object') { if (v && typeof v === 'object' && !Array.isArray(v)) base[k] = clean(v); }
    else if (typeof v === typeof def) base[k] = v;
  }
  base.chapter = Math.max(0, Math.min(6, base.chapter | 0));
  base.name = String(base.name).slice(0, 8) || '한유진';
  return base;
}
function clean(o, depth = 0) {
  if (depth > 6 || !o || typeof o !== 'object') return o;
  const out = Array.isArray(o) ? [] : {};
  for (const [k, v] of Object.entries(o)) {
    if (SKIP.has(k)) continue;
    out[k] = v && typeof v === 'object' ? clean(v, depth + 1) : v;
  }
  return out;
}

function migrate(s) {
  s = sanitize(s);
  if (Array.isArray(s.memos)) s.memos = s.memos.map((m) => (m === 'dohyun' ? 'jihwan' : m));
  if (s.memosRead && s.memosRead.dohyun) { s.memosRead.jihwan = s.memosRead.dohyun; delete s.memosRead.dohyun; }
  return s;
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    return s && s.v === 1 ? migrate(s) : null;
  } catch {
    return null;
  }
}

export function save(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // 저장소를 쓸 수 없는 환경(일부 미리보기 등)에서는 진행 코드로만 저장된다.
  }
}

export function clearSave() {
  try { localStorage.removeItem(KEY); } catch { /* 무시 */ }
}

function checksum(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

export function toCode(state) {
  const json = JSON.stringify(state);
  const b64 = btoa(unescape(encodeURIComponent(json)));
  return `MJ1.${checksum(json)}.${b64}`;
}

export function fromCode(code) {
  const raw = (code || '').replace(/\s+/g, '');
  if (raw.length > 400000) throw new Error('진행 코드가 너무 길어요.');
  const parts = raw.split('.');
  if (parts.length !== 3 || parts[0] !== 'MJ1') throw new Error('형식이 맞지 않는 진행 코드예요.');
  let json;
  try { json = decodeURIComponent(escape(atob(parts[2]))); } catch { throw new Error('진행 코드를 읽을 수 없어요.'); }
  if (checksum(json) !== parts[1]) throw new Error('진행 코드가 손상되었어요.');
  let s;
  try { s = JSON.parse(json); } catch { throw new Error('진행 코드를 읽을 수 없어요.'); }
  if (!s || s.v !== 1) throw new Error('이 버전에서 읽을 수 없는 진행 코드예요.');
  return migrate(s);
}
