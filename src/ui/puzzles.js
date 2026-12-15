// 추리: 물음 알림, 물음 답하기 창, 장 끝 결론 제출
import { h, clear } from './h.js';
import { getQuestion, getSubmission } from '../data/registry.js';
import { checkAnswer, checkSubmission, unlock } from '../engine/secure.js';
import { sfx } from './sound.js';

export function installPuzzles(k) {
  const { ui, state, persist, modal, closeModal } = k;
  // ── 질문 모달 ──
  // 물음은 들이밀지 않는다: 조용한 알림만 띄우고, 플레이어가 정리 노트에서 꺼낼 때 답한다
  ui.question = (qid) => {
    const q = getQuestion(qid);
    if (!q) return;
    ui.banner('정리 노트', `물음이 하나 생겼다 · ${q.prompt}`, () => ui.openNote(), 'memo');
    ui.markClues();
  };
  ui.openNote = () => { ui.open('memo'); ui.push('memo', 'note'); };


  function showQuestion(qid) {
    const q = getQuestion(qid);
    const st = state.questions[qid];
    if (!q || !st || st.state === 'solved') return;
    let picked = new Set();
    const fb = h('p', { class: 'q-feedback', role: 'alert' });
    const opts = h('div', { class: 'q-opts' });
    let numIn = null;
    if (q.type === 'number') {
      numIn = h('input', { class: 'num-in', type: 'text', inputmode: 'numeric', maxlength: 3, placeholder: '번호', 'aria-label': '사진 번호' });
      opts.append(numIn);
    } else {
      q.options.forEach((o, idx) => {
        const b = h('button', { class: 'q-opt', text: o, 'aria-pressed': 'false' });
        b.onclick = () => {
          if (q.multi) {
            if (picked.has(idx)) picked.delete(idx); else picked.add(idx);
          } else {
            picked = new Set([idx]);
          }
          opts.querySelectorAll('.q-opt').forEach((x, k) => { x.classList.toggle('on', picked.has(k)); x.setAttribute('aria-pressed', String(picked.has(k))); });
        };
        opts.append(b);
      });
    }
    const submit = h('button', { class: 'primary', text: '답하기' });
    let busy = false;
    submit.onclick = async () => {
      if (busy) return;
      let ans;
      if (numIn) {
        const v = numIn.value.trim();
        if (!/^\d{1,3}$/.test(v)) { fb.textContent = '숫자로 적어 주세요.'; return; }
        ans = v;
      } else {
        if (q.multi && picked.size !== q.multi) { fb.textContent = `${q.multi}개를 골라 주세요.`; return; }
        if (!picked.size) { fb.textContent = '하나를 골라 주세요.'; return; }
        ans = [...picked];
      }
      busy = true;
      const ok = await checkAnswer(qid, ans);
      busy = false;
      if (ok) {
        st.state = 'solved';
        sfx.stamp();
        ui.toast('맞았어요');
        closeModal();
        ui.change({ type: 'solved', qid });
      } else {
        st.wrong++;
        state.wrongCount[state.chapter] = (state.wrongCount[state.chapter] || 0) + 1;
        fb.textContent = q.wrong;
        sfx.wrong();
        box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
        persist();
      }
    };
    const box = h('div', { class: 'qbox', role: 'dialog', 'aria-label': '질문' },
      h('div', { class: 'q-kicker', text: '추리 노트 · 질문' }),
      h('h3', { text: q.prompt }), opts, fb,
      h('div', { class: 'q-actions' },
        h('button', { class: 'ghost', text: '나중에', onclick: closeModal }),
        h('button', { class: 'ghost', text: '정리 노트', onclick: () => { closeModal(); ui.open('memo', 'note'); } }),
        submit),
    );
    clear(modal).append(box);
    modal.classList.add('on');
    if (numIn) setTimeout(() => numIn.focus(), 50);
  }
  ui.openQuestionNow = (qid) => showQuestion(qid);

  // ── 장 끝 제출 (결론 1개 + 근거 카드) ──
  ui.submission = (sid) => {
    sid = sid || `s${Math.max(1, state.chapter)}`;
    const sub = state.submissions[sid];
    const S = getSubmission(sid);
    if (!sub || !S) return;
    let concl = null;
    const cards = new Set();
    const fb = h('p', { class: 'q-feedback', role: 'alert' });
    const conclBox = h('div', { class: 'q-opts' });
    S.options.forEach((o, idx) => {
      const b = h('button', { class: 'q-opt', text: `${'①②③④'[idx]} ${o}` });
      b.onclick = () => { concl = idx; conclBox.querySelectorAll('.q-opt').forEach((x) => x.classList.remove('on')); b.classList.add('on'); };
      conclBox.append(b);
    });
    const cardBox = h('div', { class: 'sub-cards' });
    state.cardOrder.forEach((id) => {
      const c = state.cards[id];
      const b = h('button', { class: 'sub-card', dataset: { cardId: id } }, h('small', { text: c.label }), h('span', { text: c.text }));
      b.onclick = () => {
        if (cards.has(id)) cards.delete(id); else if (cards.size < S.cardsNeeded) cards.add(id);
        b.classList.toggle('on', cards.has(id));
      };
      cardBox.append(b);
    });
    const left = () => (sub.tries >= 3 ? '정리 노트가 끝까지 펼쳐졌어요. 다시 제출할 수 있어요.' : `남은 기회 ${3 - sub.tries}번`);
    const leftEl = h('p', { class: 'q-left', text: left() });
    const go = h('button', { class: 'primary', text: '제출' });
    let busy = false;
    go.onclick = async () => {
      if (busy) return;
      if (concl == null) { fb.textContent = '결론을 하나 고르세요.'; return; }
      if (cards.size !== S.cardsNeeded) { fb.textContent = `근거 카드를 ${S.cardsNeeded}장 고르세요.`; return; }
      busy = true;
      go.textContent = '확인 중…';
      const r = await checkSubmission(sid, concl, cards);
      busy = false;
      go.textContent = '제출';
      sub.tries++;
      if (r.full) {
        sub.passed = true;
        // 맞힌 결론과 카드가 곧 다음 장을 여는 열쇠
        state.keys = state.keys || {};
        state.keys[sid] = r.key;
        // 다음 장 본문은 이 제출의 정답으로만 열린다
        await unlock(`ch${Number(sid.slice(1)) + 1}`, r.key);
        sfx.stamp();
        closeModal();
        ui.toast('결론이 받아들여졌어요');
        ui.change({ type: 'submitted', sid, passed: true });
        return;
      }
      state.wrongCount[state.chapter] = (state.wrongCount[state.chapter] || 0) + 1;
      fb.textContent = r.concl ? S.wrongCards : (S.wrongByOption[concl] || '다시 생각해 보세요.');
      sfx.wrong();
      if (sub.tries >= 3) { state.hintsUsed[sid] = 3; sub.failed3 = true; }
      leftEl.textContent = left();
      persist();
    };
    const box = h('div', { class: 'qbox wide', role: 'dialog', 'aria-label': '결론 제출' },
      h('div', { class: 'q-kicker', text: `${state.chapter}장 결론 제출 · 결론 1개 + 근거 카드 ${S.cardsNeeded}장` }),
      h('h3', { text: S.prompt }), conclBox,
      h('div', { class: 'q-sub', text: '근거 카드' }), cardBox, leftEl, fb,
      h('div', { class: 'q-actions' },
        h('button', { class: 'ghost', text: '닫기', onclick: closeModal }),
        h('button', { class: 'ghost', text: '정리 노트', onclick: () => { closeModal(); ui.open('memo', 'note'); } }),
        go),
    );
    clear(modal).append(box);
    modal.classList.add('on');
  };

}
