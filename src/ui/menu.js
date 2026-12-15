// 폰 바깥 게임 메뉴(설정·게임 방법)와 진행 코드 복사
import { h, clear } from './h.js';
import { toCode } from '../engine/state.js';
import { setSound } from './sound.js';

export function installMenu(k) {
  const { ui, state, persist, modal, closeModal } = k;
  // ── 게임 메뉴 (폰 바깥): 설정 + 게임 방법 ──
  ui.gameMenu = () => {
    const sw = (label, desc, on, set) => {
      const input = h('input', { type: 'checkbox', class: 'sw-in' });
      input.checked = on;
      input.onchange = () => set(input.checked);
      return h('label', { class: 'gm-row' },
        h('span', { class: 'gm-txt' }, h('b', { text: label }), h('small', { text: desc })),
        input, h('span', { class: 'sw', 'aria-hidden': 'true' }));
    };
    const step = (n, title, body) => h('li', { class: 'gm-step' },
      h('span', { class: 'gm-n', text: n }),
      h('div', {}, h('b', { text: title }), h('p', { text: body })));

    const box = h('div', { class: 'qbox gm' },
      h('div', { class: 'q-kicker', text: '게임 메뉴' }),
      h('h3', { class: 'gm-h', text: '설정' }),
      h('div', { class: 'gm-set' },
        sw('진동 알림', '문자가 오면 폰이 떨려요', state.settings.vibrate, (v) => { state.settings.vibrate = v; persist(); }),
        sw('효과음', '알림음과 화면 소리', state.settings.sound, (v) => { state.settings.sound = v; setSound(v); persist(); })),
      h('h3', { class: 'gm-h', text: '게임 방법' }),
      h('ol', { class: 'gm-guide' },
        step('1', '이 폰이 곧 게임이에요', '문자, 메신저, 메모, 파일, 사진을 직접 열어 보며 무슨 일이 있었는지 알아내요.'),
        step('2', '수상한 줄은 카드로', '중요해 보이는 문장은 길게 누르면(PC는 오른쪽 클릭) 단서 카드로 저장돼요. 사진은 확대해서 자세히 볼 수 있어요.'),
        step('3', '질문에 답하기', '충분히 읽으면 질문이 와요. 틀려도 괜찮아요. 막히면 힌트를 하나씩 열 수 있어요.'),
        step('4', '추리 보드에 제출', '결론을 고르고, 그 근거가 되는 카드를 골라 제출해요. 근거까지 맞아야 다음 장이 열려요.')),
      h('p', { class: 'gm-foot', text: '진행 상황은 자동으로 저장돼요.' }),
      h('button', { class: 'ghost block', text: '엔딩 앨범', onclick: () => ui.endingAlbum() }),
      h('div', { class: 'q-actions col' },
        h('button', { class: 'primary', text: '닫기', onclick: closeModal })),
    );
    clear(modal).append(box);
    modal.classList.add('on');
  };

  // 브라우저 기본 대화상자(confirm/prompt)는 미리보기 환경에서 막히므로 화면 안에서 처리한다
  ui.twoStep = (label, warn, action) => {
    const b = h('button', { class: 'danger', text: label });
    b.onclick = () => {
      if (b.dataset.armed) { action(); return; }
      b.dataset.armed = '1';
      b.textContent = warn;
      setTimeout(() => { delete b.dataset.armed; b.textContent = label; }, 4000);
    };
    return b;
  };
  ui.copyCode = async (target) => {
    const code = toCode(state);
    try {
      await navigator.clipboard.writeText(code);
      ui.toast('진행 코드를 복사했어요');
    } catch {
      const ta = target || h('textarea', { class: 'code-in', readonly: true });
      ta.value = code;
      if (!target) {
        const box = h('div', { class: 'qbox' }, h('div', { class: 'q-kicker', text: '진행 코드' }),
          h('p', { class: 'q-left', text: '아래 코드를 길게 눌러 복사해 두세요.' }), ta,
          h('div', { class: 'q-actions' }, h('button', { class: 'ghost', text: '닫기', onclick: closeModal })));
        clear(modal).append(box);
        modal.classList.add('on');
      }
      ta.focus();
      ta.select();
    }
  };

  // 방금 도착한 메시지는 튀어나오는 애니메이션
}
