// 메모와 정리 노트(물음·떠오른 생각·실마리)
import { h, art } from '../h.js';
import { MEMOS, THOUGHTS } from '../../data/story.js';
import { CHAPTER_QUESTIONS, getQuestion, getSubmission, ch2Content, thoughtsFor } from '../../data/registry.js';
import { icon } from '../art.js';
import { sfx } from '../sound.js';
import { YEAR, savable, ampm } from './common.js';

// 지금 열려 있는 물음들 (정리 노트에 펼쳐진 것)
export function openQuestions(state) {
  return (CHAPTER_QUESTIONS[state.chapter] || []).filter((q) => (q.startsWith('s') ? state.submissions[q] && !state.submissions[q].passed : state.questions[q] && state.questions[q].state === 'open'));
}

// 이 물음에 걸린 폰 속 단서 수
export function clueTotal(q) {
  const c = ch2Content();
  const all = { ...THOUGHTS, ...((c && c.thoughts) || {}) };
  return Object.values(all).filter((list) => list.some((x) => x.q === q)).length;
}

// ── 메모 ──
export function memo(ui, state, id) {
  if (id === 'note') return note(ui, state);
  if (!id) {
    const list = h('div', { class: 'memo-list scroll' }, h('div', { class: 'ml-group', text: '진우의 메모' }));
    const group = h('div', { class: 'ml-card' });
    state.memos.forEach((mid) => {
      const mm = MEMOS[mid];
      group.append(h('button', { class: 'row-item', onclick: () => ui.push('memo', mid) },
        h('div', { class: 'ri-main' },
          h('b', { text: mm.title }),
          h('p', {}, h('span', { class: 'ml-date', text: mm.date }), ` ${mm.lines[0].text}`)),
        state.memosRead[mid] ? null : h('i', { class: 'dot' })));
    });
    list.append(group);
    if (state.chapter >= 1) {
      list.append(h('div', { class: 'ml-group', text: '내 메모' }),
        h('div', { class: 'ml-card' }, h('button', { class: 'row-item note-item', onclick: () => ui.push('memo', 'note') },
          h('div', { class: 'ri-main' }, h('b', { text: '정리 노트' }), h('p', { text: openQuestions(state).length ? `풀리지 않은 물음 ${openQuestions(state).length}개` : '떠오른 생각과 물음을 모아 두는 곳' })),
          openQuestions(state).some((q) => !state.qSeen[q]) ? h('i', { class: 'dot' }) : null)));
    }
    return h('div', { class: 'app memo-app' },
      h('header', { class: 'large-head light' },
        h('div', { class: 'lh-bar' }, h('button', { class: 'back', 'aria-label': '홈으로', onclick: () => ui.back() }, art(icon.back), h('span', { text: '폴더' })), h('div', { class: 'head-tools' }, art(icon.more))),
        h('h2', { text: '메모' })),
      list,
      h('div', { class: 'memo-foot' }, h('small', { text: `메모 ${state.memos.length}개` }), art(icon.compose, 'mf-ico')));
  }
  const mm = MEMOS[id];
  if (!state.memosRead[id]) queueMicrotask(() => { state.memosRead[id] = true; ui.change({ type: 'readMemo', id }); });
  const body = h('div', { class: 'memo-body scroll' },
    h('small', { class: 'memo-date', text: memoDate(mm.date) }),
    h('h1', { class: 'memo-title', text: mm.title }));
  mm.lines.forEach((l) => body.append(h('p', savable(l.id, `메모 '${mm.title}'`, l.text, { class: 'memo-line' }), l.text)));
  return h('div', { class: 'app memo-app' },
    h('header', { class: 'app-head' },
      h('button', { class: 'back', 'aria-label': '뒤로', onclick: () => ui.back() }, art(icon.back), h('span', { text: '메모' })),
      h('div', { class: 'head-title' }),
      h('div', { class: 'head-tools' }, art(icon.share), art(icon.more))),
    body,
    h('div', { class: 'memo-foot' }, art(icon.check, 'mf-ico'), art(icon.camera, 'mf-ico'), art(icon.compose, 'mf-ico')));
}

export function memoDate(t) {
  const [d, time] = t.split(' ');
  const [m, dd] = d.split('/');
  return `${YEAR}년 ${m}월 ${dd}일 ${time ? ampm(time) : ''}`;
}

export function note(ui, state) {
  const qs = openQuestions(state);
  const body = h('div', { class: 'memo-body notebook scroll' },
    h('h1', { class: 'nb-title', text: '정리 노트' }),
    h('p', { class: 'nb-line dim', text: '물음을 품고 폰을 다시 보면, 연필 밑줄이 그어진 줄이 눈에 걸린다. 짧게 눌러 보면 생각이 떠오른다.' }));
  if (!qs.length) body.append(h('p', { class: 'nb-line dim', text: '지금은 풀리지 않은 물음이 없다.' }));
  let firstNew = false;
  qs.forEach((qid) => {
    const isSub = qid.startsWith('s');
    const q = isSub ? getSubmission(qid) : getQuestion(qid);
    if (!q) return;
    if (!state.qSeen[qid]) { state.qSeen[qid] = 1; firstNew = true; }
    const got = state.thoughts[qid] || [];
    const total = clueTotal(qid);
    const sec = h('div', { class: `note-q ${isSub ? 'sub' : ''}`, dataset: { qid } },
      h('small', { class: 'nq-kind', text: isSub ? '이 장의 결론' : '물음' }),
      h('b', { text: q.prompt }));
    const th = h('div', { class: 'nq-thoughts' },
      h('small', { text: `떠오른 생각 ${got.length}/${total}` }));
    got.forEach((spot) => {
      const x = thoughtsFor(spot).find((t) => t.q === qid);
      if (x) th.append(h('p', { class: 'nq-thought', text: x.t }));
    });
    if (!got.length) th.append(h('p', { class: 'nq-thought none', text: '아직 없다. 관련 있어 보이는 대화, 메모, 기록을 다시 열어 보자.' }));
    sec.append(th);
    const used = state.hintsUsed[qid] || 0;
    if (used) {
      const hb = h('div', { class: 'nq-hints' }, h('small', { text: '실마리' }));
      q.hints.slice(0, used).forEach((t) => hb.append(h('p', { class: 'note-hint', text: t })));
      sec.append(hb);
    }
    const acts = h('div', { class: 'nb-acts' });
    if (isSub) acts.append(h('button', { class: 'nb-main', text: '추리 보드에서 제출', onclick: () => ui.open('board') }));
    else acts.append(h('button', { class: 'nb-main', text: '답 적기', onclick: () => ui.openQuestionNow(qid) }));
    if (used < 3) {
      acts.append(h('button', { class: 'ghost small', text: `막혔다 · 실마리 ${used + 1}/3`, title: '장 등급에 반영돼요', onclick: () => { sfx.page(); state.hintsUsed[qid] = used + 1; ui.change({ type: 'hint', qid }); } }));
    }
    sec.append(acts);
    body.append(sec);
  });
  if (qs.length) body.append(h('p', { class: 'nb-line dim small', text: '실마리를 보면 장 등급에 반영된다. 떠오른 생각은 반영되지 않는다.' }));
  if (firstNew) queueMicrotask(() => ui.change({ type: 'qSeen' }));
  if (qs.length && !state.flags.thoughtTut) {
    state.flags.thoughtTut = true;
    setTimeout(() => ui.narration([
      '물음이 생겼다. 서두를 필요는 없다.',
      '이 물음을 품고 대화나 메모를 다시 보면, 연필로 밑줄이 그어진 줄이 보일 것이다. 짧게 누르면 생각이 떠오른다.',
      '답이 보이면 여기로 돌아와 적으면 된다.',
    ], { button: '알겠다' }), 350);
  }
  return h('div', { class: 'app memo-app' },
    h('header', { class: 'app-head' }, h('button', { class: 'back', 'aria-label': '뒤로', onclick: () => ui.back() }, art(icon.back), h('span', { text: '메모' })), h('div', { class: 'head-title' }), h('div', { class: 'head-tools' })),
    body);
}
