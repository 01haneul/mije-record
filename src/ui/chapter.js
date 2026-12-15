/* global __APP__ */
// 장 단위 화면: 장 끝, 장 시작 타이틀, 체험판 끝, 만든 사람
import { h, clear } from './h.js';
import { CHAPTER_QUESTIONS, LAST_CHAPTER } from '../data/registry.js';
import { sfx } from './sound.js';
import { save, fromCode } from '../engine/state.js';
import { markEnding } from '../data/endings.js';

export function installChapterScreens(k) {
  const { ui, state, persist, overlay, modal, exclusive, openOverlay, closeOverlay, closeModal } = k;
  // ── 장 끝 화면 ──
  ui.chapterEnd = (info) => exclusive(() => new Promise((resolve) => {
    const qs = CHAPTER_QUESTIONS[info.chapter] || [];
    const hints = qs.reduce((n, q) => n + (state.hintsUsed[q] || 0), 0);
    const wrong = state.wrongCount[info.chapter] || 0;
    const pen = hints + wrong;
    const sid = `s${info.chapter}`;
    const grade = state.submissions[sid]?.failed3 ? 'C' : pen <= 1 ? 'S' : pen <= 3 ? 'A' : pen <= 6 ? 'B' : 'C';
    state.grades = state.grades || {};
    if (info.chapter) state.grades[info.chapter] = grade;
    const codeBtn = h('button', { class: 'ghost', text: '진행 코드 복사' });
    codeBtn.onclick = () => ui.copyCode();
    const last = info.chapter >= LAST_CHAPTER;
    const next = h('button', { class: 'primary', text: last ? '계속' : info.chapter + 1 === LAST_CHAPTER ? '최종장으로' : `${info.chapter + 1}장으로` });
    const box = h('div', { class: 'chapter-end' },
      h('div', { class: 'case-file' },
        h('div', { class: 'cf-cover' }, h('b', { text: '미제 기록' }), h('small', { text: info.title }), h('i', { class: 'cf-seal', text: '대외비' })),
        h('div', { class: 'cf-tab', text: `사건 기록 · ${info.chapter === 0 ? 'PROLOGUE' : `CHAPTER ${info.chapter}`}` }),
        h('div', { class: 'cf-kicker', text: `${info.title}` }),
        h('div', { class: 'cf-title', text: '기록 완료' }),
        h('div', { class: 'cf-row' },
          h('div', { class: 'cf-stats' },
            h('p', {}, h('small', { text: '힌트' }), h('b', { text: info.chapter ? `${hints}줄` : '-' })),
            h('p', {}, h('small', { text: '틀린 답' }), h('b', { text: info.chapter ? `${wrong}번` : '-' }))),
          h('div', { class: `cf-grade g-${grade}`, text: info.chapter ? grade : '✓' })),
        h('div', { class: 'ce-card' }, h('small', { text: '새로 생긴 질문' }), h('b', { text: info.question })),
        __APP__ ? null : h('p', { class: 'ce-note', text: '아이폰 브라우저라면 7일 동안 접속하지 않으면 기록이 지워질 수 있어요. 진행 코드를 따로 적어 두세요.' }),
        h('div', { class: 'q-actions' }, codeBtn, next)),
    );
    setTimeout(() => sfx.stamp(), ui.fast ? 0 : 650);
    next.onclick = () => {
      overlay.classList.remove('on', 'full');
      clear(overlay);
      if (last) {
        state.flags.demoDone = true;
        persist();
        resolve();
        ui.demoEnd();
        return;
      }
      state.chapter = info.chapter + 1;
      persist();
      ui.show({ view: 'home' });
      resolve();
      setTimeout(() => ui.emit({ type: 'nextChapter' }), 0);
    };
    clear(overlay).append(box);
    overlay.classList.add('on', 'full');
  }));

  // ── 장 시작 타이틀 카드 ──
  ui.chapterTitle = ({ kicker, title, sub }) => exclusive(() => new Promise((resolve) => {
    k.endCallNow();
    const btn = h('button', { class: 'narr-btn', text: '시작' });
    const done = () => { if (!overlay.classList.contains('title-mode')) return; closeOverlay(); resolve(); };
    btn.onclick = (e) => { e.stopPropagation(); done(); };
    openOverlay('title-mode',
      h('div', { class: 'ct' },
        h('small', { class: 'ct-kicker', text: kicker }),
        h('i', { class: 'ct-rule' }),
        h('h2', { class: 'ct-title', text: title }),
        sub ? h('p', { class: 'ct-sub', text: sub }) : null),
      h('div', { class: 'narr-actions' }, btn));
    overlay.onclick = done;
    sfx.stamp();
    setTimeout(done, ui.fast ? 40 : 3600);
  }).finally(() => { overlay.onclick = null; }));

  // ── 배드 엔딩: 되돌아갈 지점(스냅숏)이 있으면 그 직전으로 ──
  ui.badEnd = ({ title, text, snapshot }) => {
    markEnding(1);
    const box = h('div', { class: 'demo-end bad-end' },
      h('div', { class: 'de-stamp bad', text: 'BAD END' }),
      h('h2', { class: 'de-title', text: title }),
      h('p', { class: 'de-sub', text }),
      h('div', { class: 'q-actions col' },
        snapshot ? h('button', { class: 'primary', text: '그 선택 직전으로 돌아가기', onclick: () => { try { save(fromCode(snapshot)); } catch { /* 되돌릴 수 없으면 타이틀로 */ } location.reload(); } }) : null,
        h('button', { class: 'ghost', text: '타이틀로', onclick: () => location.reload() })));
    clear(overlay).append(box);
    overlay.className = 'overlay on full demo-mode';
    sfx.stamp();
  };

  // ── 체험판 끝 ──
  ui.demoEnd = (teaser) => {
    const t = teaser || ui.teaser || { chapter: '다음 장', lines: [] };
    const box = h('div', { class: 'demo-end' },
      h('div', { class: 'de-stamp', text: 'DEMO' }),
      h('h2', { class: 'de-title', text: '여기까지가 체험판입니다' }),
      h('p', { class: 'de-sub', text: '이 기록은 아직 끝나지 않았다.' }),
      h('div', { class: 'de-next' },
        h('small', { text: `NEXT · ${t.chapter}` }),
        ...t.lines.map((l) => h('p', { text: l }))),
      h('div', { class: 'de-grades' },
        ...Array.from({ length: LAST_CHAPTER }, (_, i) => i + 1).map((n) => h('p', {}, h('small', { text: `${n}장` }), h('b', { text: (state.grades && state.grades[n]) || '-' })))),
      h('p', { class: 'de-note', text: `진행 코드를 보관해 두면 다음 업데이트에서 ${LAST_CHAPTER + 1}장부터 이어 할 수 있어요.` }),
      h('div', { class: 'q-actions col' },
        h('button', { class: 'primary', text: '진행 코드 복사', onclick: () => ui.copyCode() }),
        h('button', { class: 'ghost', text: '만든 사람', onclick: () => ui.credits() }),
        h('button', { class: 'ghost', text: '폰으로 돌아가기', onclick: () => { closeOverlay(); ui.show({ view: 'home' }); } }),
        h('button', { class: 'ghost', text: '타이틀로', onclick: () => location.reload() })));
    clear(overlay).append(box);
    overlay.className = 'overlay on full demo-mode';
    sfx.stamp();
  };

  ui.credits = (onClose) => {
    const box = h('div', { class: 'qbox credits' },
      h('div', { class: 'q-kicker', text: '만든 사람' }),
      h('h3', { text: '미제 기록' }),
      h('dl', {},
        h('dt', { text: '기획 · 시나리오 · 개발' }), h('dd', { text: '임하늘' }),
        h('dt', { text: '그림 · 효과음' }), h('dd', { text: '코드로 직접 그리고 합성' }),
        h('dt', { text: '글꼴' }), h('dd', { text: 'Pretendard, 고운바탕, 나눔손글씨 펜 (SIL OFL 1.1)' }),
        h('dt', { text: '앱' }), h('dd', { text: 'Capacitor, Vite' })),
      h('p', { class: 'q-left', text: '이 게임에 나오는 인물, 단체, 지명, 사건은 모두 지어낸 것이며 실제와 관계없습니다.' }),
      h('div', { class: 'q-actions' }, h('button', { class: 'ghost', text: '닫기', onclick: () => { closeModal(); if (onClose) onClose(); } })));
    clear(modal).append(box);
    modal.classList.add('on');
  };

}
