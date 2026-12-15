// 타이틀, 잠금 화면, 비밀번호 입력, 홈 화면
import { h, art } from '../h.js';
import { CHATS, CHAT_ORDER } from '../../data/story.js';
import { icon, appIcon } from '../art.js';
import { sfx } from '../sound.js';
import { wallImg, APP_META, YEAR, DAYS, dateLabel } from './common.js';
import { openQuestions } from './notes.js';
import { checkAnswer } from '../../engine/secure.js';

// ── 부팅 (게임 타이틀) ──
export function boot(ui, state) {
  const name = h('input', { class: 'name-in', maxlength: 8, value: state.name, 'aria-label': '이름', placeholder: '한유진' });
  return h('div', { class: 'boot' },
    wallImg('wall-img boot-bg'),
    h('div', { class: 'boot-inner' },
      h('div', { class: 'boot-title' }, h('small', { text: '추리 심리 게임' }), h('h1', { text: '미제 기록' }), h('p', { class: 'boot-sub', text: '죽은 사람의 휴대폰이 당신에게 도착했다.' }), h('span', { class: 'demo-badge', text: '체험판 · 프롤로그 ~ 5장' })),
      h('div', { class: 'boot-actions' },
        ...(ui.hasSave
          ? [h('button', { class: 'primary', text: '이어하기', onclick: () => ui.onContinue() }),
            ui.twoStep('처음부터', '한 번 더 누르면 저장이 지워져요', () => ui.onReset())]
          : [h('label', { class: 'name-label', text: '당신의 이름' }), name,
            h('button', { class: 'primary', text: '시작', onclick: () => ui.onStart((name.value || '').trim() || '한유진') })])),
      h('p', { class: 'warn', text: '살인, 아동 사망, 스토킹 묘사가 있습니다. 소리와 진동은 게임 메뉴에서 끌 수 있습니다.' }),
      h('p', { class: 'fiction', text: '이 게임에 나오는 인물, 단체, 지명, 사건은 모두 지어낸 것이며 실제와 관계없습니다.' }),
      h('div', { class: 'boot-links' },
        h('button', { class: 'link', text: '설정', onclick: () => ui.gameMenu() }),
        h('i', { text: '·' }),
        h('button', { class: 'link', text: '만든 사람', onclick: () => ui.credits() })),
      h('p', { class: 'proto', text: '체험판 v0.8 · 약 2시간 · 이어폰을 권장합니다' })),
  );
}

export function lock(ui, state) {
  if (ui._pad) return passcode(ui, state);
  const openPad = () => { sfx.key(); ui._pad = true; ui.refresh(); };
  const stamp = h('button', { class: 'stamp', text: "'98 7 25", 'aria-label': '사진 속 날짜 스탬프', onclick: (e) => { e.stopPropagation(); stamp.classList.toggle('zoom'); } });
  const wall = h('div', { class: 'wall', onclick: () => {
    if (state.flags.sawWall) return;
    state.flags.sawWall = true;
    ui.narration('어디선가 본 것 같은 계곡이다. 기분 탓이겠지.');
  } }, wallImg(), stamp);
  // 위로 쓸어 올리면 암호 입력
  let y0 = null;
  const root = h('div', { class: 'lock' }, wall,
    h('div', { class: 'lock-ui' },
      h('span', { class: 'lock-ico' }, art(icon.lock)),
      h('div', { class: 'lock-date', text: dateLabel(state).text }),
      h('div', { class: 'lock-time', text: state.clock.split(' ')[1] }),
      h('div', { class: 'lock-charge' }, h('i', { class: 'bolt', text: '⚡' }), h('span', { text: '충전 중 · 12%' })),
      h('div', { class: 'lock-bottom' },
        h('span', { class: 'round' }, art(icon.torch)),
        h('button', { class: 'lock-open', onclick: openPad }, h('span', { text: '위로 밀어서 잠금 해제' }), h('i', { class: 'bar' })),
        h('span', { class: 'round' }, art(icon.camera)))));
  root.addEventListener('pointerdown', (e) => { y0 = e.clientY; });
  root.addEventListener('pointerup', (e) => { if (y0 != null && y0 - e.clientY > 70) openPad(); y0 = null; });
  return root;
}

export function passcode(ui, state) {
  let pin = '';
  const dots = h('div', { class: 'pin-dots' });
  const msg = h('p', { class: 'pin-msg' });
  const voice = h('p', { class: 'pin-voice' });
  const drawDots = () => {
    dots.replaceChildren(...[0, 1, 2, 3].map((i) => h('i', { class: i < pin.length ? 'on' : '' })));
  };
  drawDots();
  const press = (d) => {
    if (pin.length >= 4) return;
    sfx.key();
    if (ui.haptic) ui.haptic();
    pin += d;
    drawDots();
    if (pin.length === 4) {
      setTimeout(async () => {
        // 비밀번호도 정답처럼 해시로만 판정한다 (코드에 숫자가 없다)
        if (await checkAnswer('pin', pin)) {
          sfx.unlock();
          ui._pad = false;
          state.flags.unlocked = true;
          ui.show({ view: 'home' }, 'unlock');
          ui.change({ type: 'unlocked' });
        } else {
          sfx.wrong();
          state.flags.pinWrong = (state.flags.pinWrong || 0) + 1;
          const n = state.flags.pinWrong;
          msg.textContent = n >= 5 ? '배경 사진 오른쪽 아래, 주황색 숫자를 크게 확대해 보세요. 연도를 빼면 네 자리가 남아요.'
            : n >= 3 ? '암호가 틀렸습니다. 화면 어딘가에 날짜가 적혀 있지 않을까?'
              : '암호가 틀렸습니다.';
          voice.textContent = n < 5 ? "쪽지에는 '모든 게 시작된 날'이라고 적혀 있었다." : '';
          pin = '';
          drawDots();
          dots.classList.add('shake');
          setTimeout(() => dots.classList.remove('shake'), 400);
        }
      }, 140);
    }
  };
  const keys = h('div', { class: 'keypad' });
  const sub = { 2: 'ABC', 3: 'DEF', 4: 'GHI', 5: 'JKL', 6: 'MNO', 7: 'PQRS', 8: 'TUV', 9: 'WXYZ', 0: '+' };
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', ''].forEach((k) => {
    keys.append(h('button', {
      class: `key ${k ? '' : 'empty'}`, disabled: !k, 'aria-label': k,
      onclick: () => press(k),
    }, h('b', { text: k }), h('small', { text: sub[k] || '' })));
  });
  return h('div', { class: 'lock pad' },
    h('div', { class: 'wall blur' }, wallImg()),
    h('button', { class: 'stamp pad-stamp', text: "'98 7 25", 'aria-label': '사진 속 날짜 스탬프', onclick: (e) => e.currentTarget.classList.toggle('zoom') }),
    h('div', { class: 'pad-ui' },
      h('span', { class: 'lock-ico' }, art(icon.lock)),
      h('p', { class: 'lock-hint', text: '암호 입력' }), dots, msg, voice, keys,
      h('div', { class: 'pad-foot' },
        h('button', { class: 'pad-link', text: '취소', onclick: () => { ui._pad = false; ui.refresh(); } }),
        h('button', { class: 'pad-link', text: '삭제', onclick: () => { pin = pin.slice(0, -1); drawDots(); } }))));
}

// ── 홈 ──
export function calendar(state) {
  const { m, d } = dateLabel(state);
  const first = new Date(YEAR, m - 1, 1).getDay();
  const days = new Date(YEAR, m, 0).getDate();
  const cells = [];
  DAYS.forEach((x, i) => cells.push(h('i', { class: `cal-h ${i === 0 ? 'sun' : ''}`, text: x })));
  for (let i = 0; i < first; i++) cells.push(h('i'));
  for (let k = 1; k <= days; k++) cells.push(h('i', { class: `${k === d ? 'today' : ''} ${(first + k - 1) % 7 === 0 ? 'sun' : ''}`, text: k }));
  return h('div', { class: 'widget cal' }, h('b', { text: `${m}월` }), h('div', { class: 'cal-grid' }, ...cells));
}

export function home(ui, state) {
  const unread = Object.values(state.sms.unread).reduce((a, b) => a + b, 0);
  const openQ = Object.values(state.questions).some((q) => q.state === 'open') || (state.submissions.s1 && !state.submissions.s1.passed);

  const unreadChats = state.apps.messenger ? CHAT_ORDER.filter((id) => (!CHATS[id].locked || (id === 'sunhee' && state.flags.sunheeOpen)) && !state.chatsRead[id]).length : 0;
  const openQ2 = openQ || Object.values(state.submissions).some((x) => x && !x.passed);
  const newQ = openQuestions(state).filter((q) => !state.qSeen[q]).length;
  const badgeFor = { sms: unread, messenger: unreadChats, memo: newQ, board: openQ2 ? '!' : 0 };
  const appBtn = (key) => h('button', { class: 'icon', onclick: () => ui.open(key) },
    h('span', { class: `ico ico-${key}` }, art(appIcon[key]), badgeFor[key] ? h('i', { class: 'badge', text: badgeFor[key] }) : null),
    h('small', { text: APP_META[key].name }));
  const dl = dateLabel(state);
  const dockKeys = ['sms', 'messenger', 'memo', 'files'].filter((k) => state.apps[k]);
  const gridKeys = ['photos', 'map', 'voice', 'phone', 'browser', 'settings', 'board'].filter((k) => state.apps[k]);
  return h('div', { class: 'home' },
    h('div', { class: 'wall dim' }, wallImg()),
    h('div', { class: 'widgets' },
      h('div', { class: 'widget day' },
        h('small', { text: `${DAYS[dl.dow]}요일` }), h('b', { text: dl.d }),
        h('div', { class: 'wx' }, h('i', { class: 'cloud' }), h('span', { text: '흐림 6°' })),
        h('p', { text: '일정 없음' })),
      calendar(state)),
    h('div', { class: 'icons' }, ...gridKeys.map(appBtn),
      h('button', { class: 'icon menu-icon', onclick: () => ui.gameMenu() },
        h('span', { class: 'ico ico-menu' }, art(icon.gear)), h('small', { text: '게임 메뉴' }))),
    h('div', { class: 'page-dots' }, h('i', { class: 'on' }), h('i')),
    h('div', { class: 'dock' }, ...dockKeys.map(appBtn)),
    state.apps.board && state.cardOrder.length < 2 && state.chapter === 0
      ? h('p', { class: 'home-tip', text: '중요한 줄은 길게 누르면(PC는 오른쪽 클릭) 단서 카드로 저장돼요.' }) : null);
}
