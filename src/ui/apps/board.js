// 추리 보드: 코르크판, 압정, 빨간 실, 결론 제출
import { h, art } from '../h.js';
import { getQuestion } from '../../data/registry.js';
import { icon } from '../art.js';
import { sfx } from '../sound.js';
import { LINKS } from '../../data/story.js';
import { findLink } from '../../data/registry.js';
import { hash } from './common.js';

// ── 추리 보드: 코르크판, 압정, 빨간 실 ──
export function board(ui, state) {
  const body = h('div', { class: 'board scroll' });
  const inner = h('div', { class: 'board-inner' });
  body.append(inner);
  const open = Object.entries(state.questions).filter(([qid, q]) => q.state === 'open' && getQuestion(qid));
  const sid = `s${state.chapter}`;
  const sub = state.submissions[sid];
  if (open.length || (sub && !sub.passed)) {
    const sec = h('section', { class: 'postits' });
    open.forEach(([qid], k) => sec.append(h('button', { class: 'q-chip', style: `--r:${k % 2 ? 1.6 : -1.4}deg`, onclick: () => ui.openQuestionNow(qid) }, h('small', { text: '?' }), h('span', { text: (getQuestion(qid) || {}).prompt || '' }))));
    if (sub && !sub.passed) sec.append(h('button', { class: 'primary block submit-stamp', text: `${state.chapter}장 결론 제출하기`, onclick: () => ui.submission(sid) }));
    inner.append(sec);
  }
  if (state.chapter === 6 && state.flags.requestOn && !state.flags.ending) {
    inner.append(h('section', { class: 'postits' }, h('button', { class: 'primary block submit-stamp', text: '재수사 요청서 쓰기', onclick: () => ui.request() })));
  }
  const sel = ui._boardSel || (ui._boardSel = new Set());
  inner.append(h('div', { class: 'board-label', text: `단서 카드 ${state.cardOrder.length}장` }));
  if (!state.cardOrder.length) inner.append(h('p', { class: 'empty', text: '아직 카드가 없어요. 메모나 메시지의 중요한 줄을 길게 눌러 저장하세요.' }));
  // 첫 연결(연습) 전에는 무엇을 이어야 하는지 보드에서 바로 알려 준다
  const tut = !state.links.some((l) => l.key === 'P-011|P-019');
  const tutIds = tut ? ['P-011', 'P-019'] : [];
  if (tut && state.cardOrder.length) {
    const hasA = !!state.cards['P-011'];
    const hasB = !!state.cards['P-019'];
    const msg = hasA && hasB
      ? '빛나는 두 카드를 차례로 누른 뒤, 아래 [두 카드 잇기]를 누르세요.'
      : `먼저 ${!hasA ? '메모 「이걸 보고 있다면」의 첫 줄' : ''}${!hasA && !hasB ? '과 ' : ''}${!hasB ? '누나의 11월 9일 문자' : ''}을 길게 눌러 카드로 저장하세요.`;
    inner.append(h('div', { class: 'board-guide' }, h('b', { text: '연습 · 첫 연결' }), h('span', { text: msg })));
  }
  const grid = h('div', { class: 'cards' });
  const pins = ['#d9342b', '#2f6fd6', '#e0a321', '#2e9a62'];
  state.cardOrder.forEach((id) => {
    const c = state.cards[id];
    const n = hash(id);
    const rot = ((n % 7) - 3) * 0.7;
    const b = h('button', {
      class: `card ${sel.has(id) ? 'on' : ''} ${c.inference ? 'inf' : ''} ${tutIds.includes(id) ? 'hint' : ''}`,
      style: `--r:${rot}deg;--pin:${pins[n % pins.length]}`,
      dataset: { id },
    }, h('i', { class: 'pin' }), c.inference ? h('em', { class: 'inf-stamp', text: '추론' }) : null, h('small', { text: c.label }), h('span', { text: c.text }));
    b.onclick = () => {
      sfx.key();
      if (sel.has(id)) sel.delete(id); else { if (sel.size >= 2) sel.clear(); sel.add(id); }
      ui.refresh();
    };
    grid.append(b);
  });
  inner.append(grid);
  const strings = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  strings.setAttribute('class', 'strings');
  inner.append(strings);
  // 이어진 카드끼리 빨간 실을 그린다 (선택 중인 두 장은 점선)
  const draw = () => {
    if (!inner.isConnected) return;
    const W = inner.offsetWidth;
    const H = inner.scrollHeight;
    strings.setAttribute('viewBox', `0 0 ${W} ${H}`);
    strings.style.height = `${H}px`;
    const pt = (id) => {
      const el = grid.querySelector(`[data-id="${CSS.escape(id)}"]`);
      return el ? [el.offsetLeft + grid.offsetLeft + el.offsetWidth / 2, el.offsetTop + grid.offsetTop + 9] : null;
    };
    const path = (a, b, cls) => {
      if (!a || !b) return '';
      const sag = Math.min(60, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.25);
      return `<path class="${cls}" d="M${a[0]} ${a[1]} Q${(a[0] + b[0]) / 2} ${Math.max(a[1], b[1]) + sag} ${b[0]} ${b[1]}"/>`;
    };
    let out = '';
    state.links.forEach((l) => {
      const [x, y] = l.key.split('|');
      out += path(pt(x), pt(l.result.id), 'str') + path(pt(y), pt(l.result.id), 'str');
    });
    if (sel.size === 2) { const [x, y] = [...sel]; out += path(pt(x), pt(y), 'str pending'); }
    strings.innerHTML = out;
  };
  requestAnimationFrame(draw);
  setTimeout(draw, 120);
  const wrap = h('div', { class: 'app board-app' },
    h('header', { class: 'app-head board-head' },
      h('button', { class: 'back', 'aria-label': '뒤로', onclick: () => ui.back() }, art(icon.back)),
      h('div', { class: 'head-title' }, h('b', { text: '추리 보드' }), h('small', { text: '카드 두 장을 골라 실로 이어 보세요' })),
      h('div', { class: 'head-tools' })),
    body);
  if (sel.size === 2) wrap.append(h('div', { class: 'link-bar' }, h('button', { class: 'primary block', text: '두 카드 잇기', onclick: () => link(ui, state, [...sel]) })));
  return wrap;
}

async function link(ui, state, pair) {
  const key = [...pair].sort().join('|');
  ui._boardSel.clear();
  const def = LINKS[key] || findLink(key);
  if (!def || state.links.some((l) => l.key === key)) {
    const tutorial = !state.links.some((l) => l.key === 'P-011|P-019');
    ui.toast(def ? '이미 이은 카드예요.'
      : tutorial ? '이 둘은 아니에요. 빛나는 두 카드(메모 첫 줄 · 누나 11/9 문자)를 이어 보세요.'
        : '두 카드 사이에서 아직 아무것도 보이지 않는다.');
    ui.refresh();
    return;
  }
  // 손글씨처럼 두 그림을 나란히 놓고 보는 연결
  if (def.compare) await ui.compare(def.compare);
  // 맞힐 때까지 자세한 피드백, 확인 횟수 차감 없음
  for (;;) {
    const pick = await ui.choice(def.prompt, def.options);
    if (pick === def.answer) {
      await ui.narration(def.feedback[pick]);
      state.links.push({ key, result: def.result });
      state.cards[def.result.id] = { id: def.result.id, label: `추론 ${def.result.id}`, text: def.result.label, inference: true };
      state.cardOrder.push(def.result.id);
      sfx.stamp();
      ui.change({ type: 'linkMade', key, correct: true });
      return;
    }
    await ui.narration(def.feedback[pick], { button: '다시 고르기' });
  }
}
