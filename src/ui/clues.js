// 폰 속 단서: 길게 눌러 카드로 저장, 짧게 눌러 생각 떠올리기
import { h, clear } from './h.js';
import { thoughtsFor } from '../data/registry.js';
import { sfx } from './sound.js';

export function installClues(k) {
  const { ui, state, persist, view, screen, thinkEl } = k;
  // ── 카드 저장 (길게 누르기 / 오른쪽 클릭) ──
  let pressTimer = null;
  let longFired = false;
  view.addEventListener('pointerdown', (e) => {
    const t = e.target.closest('.savable');
    if (!t) return;
    t.classList.add('pressing');
    longFired = false;
    pressTimer = setTimeout(() => { longFired = true; t.classList.remove('pressing'); ui.saveCard(t.dataset, t); }, 520);
  });
  // 짧게 누르기: 물음을 품고 본 줄이면 생각이 떠오른다
  view.addEventListener('click', (e) => {
    const t = e.target.closest('.savable');
    if (!t || longFired) { longFired = false; return; }
    ui.think(t.dataset.cardId, t);
  });
  const cancel = () => { clearTimeout(pressTimer); view.querySelectorAll('.pressing').forEach((x) => x.classList.remove('pressing')); };
  view.addEventListener('pointerup', cancel);
  view.addEventListener('pointerleave', cancel);
  view.addEventListener('scroll', cancel, true);
  view.addEventListener('contextmenu', (e) => {
    const t = e.target.closest('.savable');
    if (!t) return;
    e.preventDefault();
    ui.saveCard(t.dataset, t);
  });

  // ── 생각 (폰 속 단서) ──
  const isOpenQ = (q) => (q.startsWith('s') ? !!(state.submissions[q] && !state.submissions[q].passed) : state.questions[q]?.state === 'open');
  const newThoughts = (spot) => thoughtsFor(spot).filter((x) => isOpenQ(x.q) && !(state.thoughts[x.q] || []).includes(spot));
  function markClues() {
    view.querySelectorAll('.savable').forEach((el) => el.classList.toggle('clue', newThoughts(el.dataset.cardId).length > 0));
  }
  ui.markClues = markClues;
  let thinkTimer = null;
  ui.think = (spot, el) => {
    const found = newThoughts(spot);
    if (!found.length) return false;
    found.forEach((x) => { (state.thoughts[x.q] || (state.thoughts[x.q] = [])).push(spot); });
    clear(thinkEl).append(h('small', { text: '생각' }), ...found.map((x) => h('p', { text: x.t })), h('i', { text: '정리 노트에 적어 두었다' }));
    thinkEl.classList.remove('on'); void thinkEl.offsetWidth; thinkEl.classList.add('on');
    clearTimeout(thinkTimer);
    thinkTimer = setTimeout(() => thinkEl.classList.remove('on'), ui.fast ? 1500 : 5200);
    thinkEl.onclick = () => thinkEl.classList.remove('on');
    if (el) { el.classList.remove('clue'); el.classList.add('thought'); }
    sfx.page();
    if (state.settings.vibrate && ui.haptic) ui.haptic('light');
    persist();
    ui.emit({ type: 'thought', spot });
    return true;
  };

  ui.saveCard = ({ cardId, cardLabel, cardText }, el) => {
    if (!state.apps.board) { ui.toast('아직 카드로 저장할 수 없어요.'); return; }
    if (state.cards[cardId]) { ui.toast('이미 저장한 카드예요.'); return; }
    state.cards[cardId] = { id: cardId, label: cardLabel, text: cardText };
    state.cardOrder.push(cardId);
    if (state.settings.vibrate) { if (ui.haptic) ui.haptic('heavy'); else if (navigator.vibrate) navigator.vibrate(30); }
    sfx.pin();
    if (el) flyCard(el);
    ui.toast('단서 카드 저장 · 추리 보드');
    ui.change({ type: 'cardSaved', id: cardId });
  };
  // 저장한 줄이 종이 카드가 되어 아래로 날아가는 연출
  function flyCard(el) {
    const r = el.getBoundingClientRect();
    const sr = screen.getBoundingClientRect();
    const f = h('div', { class: 'fly-card', text: el.textContent.slice(0, 40) });
    f.style.cssText = `left:${r.left - sr.left}px;top:${r.top - sr.top}px;width:${Math.min(r.width, 260)}px`;
    screen.append(f);
    setTimeout(() => f.remove(), 900);
  }

}
