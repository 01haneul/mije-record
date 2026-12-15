// 최종장: 재수사 요청서, 단체사진에서 '나' 찾기, 엔딩 화면과 엔딩 앨범
import { h, clear, svgSrc } from './h.js';
import { ch6Content, findImage } from '../data/registry.js';
import { checkAnswer } from '../engine/secure.js';
import { ENDINGS, seenEndings, markEnding } from '../data/endings.js';
import { sfx } from './sound.js';

export const hiddenCount = (state) => ['H1', 'H2', 'H3', 'H4'].filter((k) => state.flags[k]).length;

export function installRequest(k) {
  const { ui, state, persist, modal, closeModal, overlay } = k;

  const req = () => {
    if (!state.request || !state.request.cards) state.request = { culprit: null, cards: { rq_motive: [], rq_method: [], rq_proof: [] }, tries: 0, locked: false, ready: false, hints: {} };
    return state.request;
  };

  // ── 재수사 요청서 ──
  ui.request = () => {
    const c = ch6Content();
    if (!c) return;
    const R = req();
    const D = c.request;
    if (!state.flags.requestOpened) { state.flags.requestOpened = true; queueMicrotask(() => ui.change({ type: 'requestOpened' })); }
    const fb = h('p', { class: 'q-feedback', role: 'alert' });
    // 범인: 8명 중 1명. 한 번 제출하면 바꿀 수 없다
    const who = h('div', { class: 'q-opts rq-who' });
    D.culprits.forEach((name, idx) => {
      const b = h('button', { class: `q-opt ${R.culprit === idx ? 'on' : ''}`, text: name, disabled: R.locked && R.culprit !== idx });
      b.onclick = () => {
        if (R.locked) return;
        R.culprit = idx; persist();
        who.querySelectorAll('.q-opt').forEach((x) => x.classList.remove('on')); b.classList.add('on');
      };
      who.append(b);
    });
    const secs = D.sections.map((S) => {
      const picked = new Set(R.cards[S.id]);
      const count = h('small', { class: 'rq-count', text: `${picked.size}/${S.need}` });
      const list = h('div', { class: 'sub-cards rq-cards' });
      state.cardOrder.forEach((id) => {
        const cd = state.cards[id];
        const b = h('button', { class: `sub-card ${picked.has(id) ? 'on' : ''}`, dataset: { cardId: id } }, h('small', { text: cd.label }), h('span', { text: cd.text }));
        b.onclick = () => {
          if (picked.has(id)) picked.delete(id); else if (picked.size < S.need) picked.add(id);
          b.classList.toggle('on', picked.has(id));
          R.cards[S.id] = [...picked]; count.textContent = `${picked.size}/${S.need}`; persist();
        };
        list.append(b);
      });
      // 항목마다 정리 노트처럼 3단계 힌트
      const hintBox = h('div', { class: 'rq-hints' });
      const showHints = () => { clear(hintBox); S.hints.slice(0, R.hints[S.id] || 0).forEach((t, i) => hintBox.append(h('p', { class: 'rq-hint', text: `${i + 1}. ${t}` }))); };
      showHints();
      const hintBtn = h('button', { class: 'ghost small', text: '막혔다', onclick: () => {
        const n = Math.min(3, (R.hints[S.id] || 0) + 1); R.hints[S.id] = n;
        state.hintsUsed[S.id] = n; persist(); showHints();
      } });
      const body = h('div', { class: 'rq-body' }, list, h('div', { class: 'rq-foot' }, hintBtn), hintBox);
      const sec = h('details', { class: 'rq-sec' }, h('summary', {}, h('b', { text: S.label }), h('span', { text: ` · ${S.prompt} · 카드 ${S.need}장 ` }), count), body);
      return sec;
    });
    const n = hiddenCount(state);
    const go = h('button', { class: 'primary', text: R.tries ? `다시 경찰서로 (남은 기회 ${3 - R.tries}번)` : '요청서 들고 경찰서로' });
    go.onclick = () => {
      if (R.culprit == null) { fb.textContent = '범인을 한 명 고르세요.'; return; }
      const short = D.sections.find((S) => R.cards[S.id].length !== S.need);
      if (short) { fb.textContent = `${short.label} 항목에 카드 ${short.need}장을 고르세요.`; return; }
      R.ready = true; persist(); closeModal();
      ui.change({ type: 'requestReady' });
    };
    const box = h('div', { class: 'qbox wide rq', role: 'dialog', 'aria-label': '재수사 요청서' },
      h('div', { class: 'rq-top' }, h('div', { class: 'q-kicker', text: '재수사 요청서 · 서진우 변사 사건' }), h('small', { class: 'rq-hidden', text: `숨은 진실 ${n}/4` })),
      h('h3', { text: '범인' }),
      h('p', { class: 'q-left', text: R.locked ? '범인 항목은 첫 제출 뒤 바꿀 수 없어요.' : '요청서에는 실제 이름을 써야 해요.' }),
      who, ...secs,
      R.tries ? h('p', { class: 'q-left', text: `제출 기회 ${3 - R.tries}/3` }) : null,
      fb,
      h('div', { class: 'q-actions' }, h('button', { class: 'ghost', text: '닫기', onclick: closeModal }), go));
    clear(modal).append(box);
    modal.classList.add('on');
  };

  // ── 단체사진에서 '나' 찾기: 아이를 눌러 고른다 (틀려도 횟수 제한 없음) ──
  ui.pickMe = () => {
    const c = ch6Content();
    const im = findImage('group');
    if (!c || !im) return;
    const stage = h('div', { class: 'pick-stage' }, h('img', { src: svgSrc(im.svg), alt: im.title, draggable: 'false' }));
    const voice = h('p', { class: 'viewer-cap on', text: c.texts['6-008'] });
    c.kids.forEach(([x, y, s], idx) => {
      const w = 46 * s; const hh = 112 * s;
      const b = h('button', { class: 'pick-kid', 'aria-label': `아이 ${idx + 1}`, style: `left:${((x - w / 2) / 6).toFixed(2)}%;top:${((y - 84 * s) / 4.2).toFixed(2)}%;width:${(w / 6).toFixed(2)}%;height:${(hh / 4.2).toFixed(2)}%` });
      b.onclick = async () => {
        if (await checkAnswer('me6', String(idx))) {
          b.classList.add('right'); sfx.stamp();
          state.flags.H4 = true; persist();
          setTimeout(() => { closeModal(); ui.change({ type: 'foundMe' }); }, ui.fast ? 0 : 900);
        } else {
          b.classList.add('wrong'); sfx.wrong(); voice.textContent = c.texts['6-009'];
          setTimeout(() => b.classList.remove('wrong'), 700);
        }
      };
      stage.append(b);
    });
    const box = h('div', { class: 'viewer pv pick' },
      h('div', { class: 'viewer-top' },
        h('button', { class: 'viewer-x', 'aria-label': '닫기', text: '×', onclick: closeModal }),
        h('div', { class: 'pv-title' }, h('b', { text: '그날의 나' }), h('small', { text: '1998. 7. 25 서하 캠프' })), h('span')),
      h('div', { class: 'viewer-stage' }, stage), voice);
    clear(modal).append(box);
    modal.classList.add('on', 'dark');
  };

  // ── 엔딩 화면 ──
  ui.ending = (no, line) => {
    const E = ENDINGS.find((e) => e.no === no);
    markEnding(no);
    state.flags.ending = no; persist();
    const box = h('div', { class: `demo-end ending e${no}` },
      h('div', { class: `de-stamp ${no === 3 ? 'true' : ''}`, text: `ENDING ${no}` }),
      h('h2', { class: 'de-title', text: E.title }),
      line ? h('p', { class: 'de-sub', text: line }) : null,
      h('p', { class: 'de-note', text: `엔딩 ${seenEndings().length}/5 봄` }),
      h('div', { class: 'q-actions col' },
        h('button', { class: 'primary', text: '엔딩 앨범', onclick: () => ui.endingAlbum() }),
        h('button', { class: 'ghost', text: '만든 사람', onclick: () => ui.credits(no === 3 ? () => ui.afterCredits && ui.afterCredits() : null) }),
        ui.twoStep('처음부터 다시', '저장이 지워져요. 한 번 더 누르면 시작', () => ui.onReset && ui.onReset()),
        h('button', { class: 'ghost', text: '타이틀로', onclick: () => location.reload() })));
    clear(overlay).append(box);
    overlay.className = 'overlay on full demo-mode';
    sfx.stamp();
  };

  // ── 엔딩 앨범: 본 엔딩은 제목, 못 본 엔딩은 흐린 실루엣과 힌트 한 줄 ──
  ui.endingAlbum = () => {
    const seen = new Set(seenEndings());
    const box = h('div', { class: 'qbox ending-album' },
      h('div', { class: 'q-kicker', text: `엔딩 앨범 · ${seen.size}/5` }),
      h('div', { class: 'ea-list' }, ...ENDINGS.map((e) => h('div', { class: `ea-item ${seen.has(e.no) ? 'seen' : ''}` },
        h('span', { class: 'ea-no', text: e.no }),
        h('div', {}, h('b', { text: seen.has(e.no) ? e.title : '? ? ?' }), h('small', { text: e.hint }))))),
      h('div', { class: 'q-actions' }, h('button', { class: 'primary', text: '닫기', onclick: closeModal })));
    clear(modal).append(box);
    modal.classList.add('on');
  };
}
