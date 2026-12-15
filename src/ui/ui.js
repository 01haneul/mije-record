// 가상 폰의 뼈대: 화면 이동, 상태 표시줄, 알림, 겹치는 창(오버레이·모달) 관리.
// 기능별 화면은 clues/scenes/puzzles/chapter/menu/viewers 모듈이 붙인다.
import { h, clear, art } from './h.js';
import { renderApp, APP_META } from './apps.js';
import { icon, appIcon, deskProps } from './art.js';
import { sfx, setSound, unlockAudio } from './sound.js';
import { installClues } from './clues.js';
import { installScenes } from './scenes.js';
import { installPuzzles } from './puzzles.js';
import { installChapterScreens } from './chapter.js';
import { installRequest } from './request.js';
import { installMenu } from './menu.js';
import { installViewers } from './viewers.js';
export function createUI(root, state, persist) {
  const ui = {
    state,
    fast: /[?&]fast/.test(location.search),
    director: null,
    route: { view: 'boot' },
    stack: [],
  };
  if (state.settings.sound == null) state.settings.sound = true;
  setSound(state.settings.sound);
  document.addEventListener('pointerdown', unlockAudio, { capture: true });

  // ── 뼈대: 폰 본체 ──
  const clockEl = h('span', { class: 'sb-time' });
  const battFill = h('i', { class: 'batt-fill' });
  const battPct = h('span', { class: 'batt-pct' });
  const battEl = h('span', { class: 'batt' }, battFill);
  const statusbar = h('div', { class: 'statusbar' },
    h('div', { class: 'sb-left' }, clockEl),
    h('div', { class: 'island' }, h('i', { class: 'cam' })),
    h('div', { class: 'sb-right' }, art(icon.signal, 'sb-ico'), h('span', { class: 'sb-net', text: 'LTE' }), battPct, battEl));
  const view = h('div', { class: 'view' });
  const bannerEl = h('div', { class: 'banner', role: 'status' });
  const overlay = h('div', { class: 'overlay' });
  const callLayer = h('div', { class: 'call-layer' });
  const modal = h('div', { class: 'modal-layer' });
  const toastEl = h('div', { class: 'toast', role: 'status' });
  const thinkEl = h('div', { class: 'think-pop', role: 'status', 'aria-live': 'polite' });
  const offEl = h('div', { class: 'screen-off', 'aria-hidden': 'true' });
  const screen = h('div', { class: 'screen' },
    statusbar, view, callLayer, bannerEl, overlay, modal, thinkEl, toastEl, offEl,
    h('div', { class: 'glare' }),
    h('div', { class: 'home-indicator', onclick: () => ui.goHome(), title: '홈으로' }),
  );
  const device = h('div', { class: 'device' }, h('i', { class: 'btn-side a' }), h('i', { class: 'btn-side b' }), h('i', { class: 'btn-side c' }), screen);
  const menuBtn = h('button', { class: 'game-menu-btn', text: '게임 메뉴', onclick: () => ui.gameMenu() });
  const dust = h('div', { class: 'dust' }, ...Array.from({ length: 18 }, (_, i) => h('i', { style: `--x:${(i * 37) % 100}%;--d:${8 + (i * 7) % 11}s;--o:${-((i * 13) % 17)}s;--s:${1 + (i % 3)}px` })));
  const room = h('div', { class: 'room' }, h('i', { class: 'lamp' }), h('i', { class: 'desk' }), art(deskProps(), 'props'), h('i', { class: 'phone-shadow' }), dust);
  root.append(room, device, menuBtn);

  ui.emit = (evt) => ui.director && ui.director.emit(evt);
  // 폰을 끈 것처럼 화면을 몇 초 동안 까맣게 (3장: 답하지 않고 폰을 끈다)
  ui.screenOff = (sec) => {
    offEl.classList.add('on');
    setTimeout(() => offEl.classList.remove('on'), sec * 1000);
  };
  // 겹친 창(독백·질문·통화)이 없는 평온한 상태인가
  ui.isCalm = () => !overlayOpen && !modal.classList.contains('on') && !k.inCall();
  ui.change = (evt) => { persist(); ui.refresh(); ui.emit(evt || { type: 'change' }); };

  // ── 화면 이동 ──
  let navAnim = '';
  ui.show = (route, anim = '') => { navAnim = anim; ui.route = route; ui.refresh(); };
  ui.goHome = () => {
    if (ui.route.view === 'app' || ui.route.view === 'home') {
      const r = ui.route;
      if (r.view === 'app' && r.app === 'memo' && r.arg === 'last') { state.flags.lastMemoClosed = true; ui.change(); }
      ui.stack = [];
      ui.show({ view: 'home' }, r.view === 'app' ? 'close' : '');
      ui.emit({ type: 'home' });
    }
  };
  ui.open = (app, arg) => {
    if (!state.apps[app]) return;
    const from = ui.route.view;
    ui.stack = arg ? [{ view: 'app', app }] : [];
    ui.show({ view: 'app', app, arg }, from === 'app' && ui.route.app === app ? 'push' : 'open');
    if (app === 'messenger' && !state.flags.messengerOpened) { state.flags.messengerOpened = true; ui.change(); }
  };
  ui.push = (app, arg) => {
    ui.stack.push(ui.route);
    ui.show({ view: 'app', app, arg }, 'push');
  };
  ui.back = () => {
    const r = ui.route;
    if (r.app === 'memo' && r.arg === 'last') { state.flags.lastMemoClosed = true; ui.change(); }
    const prev = ui.stack.pop();
    ui.show(prev || { view: 'home' }, prev ? 'pop' : 'close');
    if (!prev) ui.emit({ type: 'home' });
  };

  const hourOf = () => parseInt((state.clock.split(' ')[1] || '12:00').split(':')[0], 10);
  function battery() {
    if (state.flags.phoneOn && !state.flags.unlocked) return { pct: 12, charging: true };
    if (state.chapter === 0) return { pct: hourOf() >= 20 ? 17 : 38, charging: false };
    return { pct: 74, charging: false };
  }

  ui.refresh = () => {
    clockEl.textContent = (state.clock.split(' ')[1]) || '';
    const b = battery();
    battFill.style.width = `${b.pct}%`;
    battPct.textContent = `${b.pct}`;
    battEl.classList.toggle('low', b.pct < 20);
    battEl.classList.toggle('charging', b.charging);
    const hr = hourOf();
    document.documentElement.dataset.tod = hr < 6 || hr >= 19 ? 'night' : hr < 10 ? 'morning' : 'day';
    const light = ui.route.view === 'app' && ['memo'].includes(ui.route.app);
    screen.dataset.bar = light ? 'dark' : 'light';
    screen.dataset.view = ui.route.view === 'app' ? ui.route.app : ui.route.view;
    const scrollKeep = view.querySelector('.scroll');
    const same = ui._lastRouteKey === routeKey();
    const keepTop = scrollKeep && same ? scrollKeep.scrollTop : null;
    clear(view);
    const page = renderApp(ui, state, ui.route);
    if (!same && navAnim) page.classList.add(`anim-${navAnim}`);
    navAnim = '';
    view.append(page);
    const sc = view.querySelector('.scroll');
    if (sc && keepTop != null) sc.scrollTop = keepTop;
    ui._lastRouteKey = routeKey();
    ui.markClues();
  };
  const routeKey = () => `${ui.route.view}/${ui.route.app || ''}/${ui.route.arg || ''}`;

  // ── 토스트, 알림 배너, 진동 ──
  let toastTimer;
  ui.toast = (msg) => {
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('on'), 1800);
  };
  ui.vibrate = () => {
    if (!state.settings.vibrate) return;
    device.classList.remove('buzz');
    void device.offsetWidth;
    device.classList.add('buzz');
    sfx.buzz();
    if (ui.haptic) ui.haptic('buzz'); else if (navigator.vibrate) navigator.vibrate(120);
  };
  let bannerTimer;
  ui.banner = (title, text, onTap, app = 'sms') => {
    clear(bannerEl);
    const x = h('button', { class: 'banner-x', 'aria-label': '알림 닫기', text: '×', onclick: (e) => { e.stopPropagation(); bannerEl.classList.remove('on'); } });
    bannerEl.append(
      h('span', { class: `banner-ico ico-${app}` }, art(appIcon[app] || '')),
      h('div', { class: 'banner-main' },
        h('div', { class: 'banner-top' }, h('b', { text: title }), h('small', { text: '지금' })),
        h('p', { text })),
      x);
    bannerEl.onclick = () => { bannerEl.classList.remove('on'); onTap && onTap(); };
    bannerEl.classList.remove('on');
    void bannerEl.offsetWidth;
    bannerEl.classList.add('on');
    sfx.sms();
    ui.vibrate();
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => bannerEl.classList.remove('on'), 3200);
  };

  // ── 오버레이: 한 번에 하나 ──
  let overlayChain = Promise.resolve();
  let overlayOpen = 0;
  const exclusive = (fn) => {
    const p = overlayChain.then(() => { overlayOpen++; return fn(); }).finally(() => { overlayOpen--; });
    overlayChain = p.catch(() => {});
    return p;
  };
  const closeOverlay = () => { overlay.className = 'overlay'; clear(overlay); };
  const openOverlay = (mode, ...children) => { clear(overlay).append(...children); overlay.className = `overlay on ${mode}`; };
  const closeModal = () => { modal.classList.remove('on', 'dark'); clear(modal); };

  // 기능별 모듈에 넘기는 공용 도구
  const k = { ui, state, persist, view, screen, overlay, modal, thinkEl, callLayer, exclusive, openOverlay, closeOverlay, closeModal, inCall: () => false, endCallNow: () => {} };
  installClues(k);
  installScenes(k);
  installPuzzles(k);
  installChapterScreens(k);
  installMenu(k);
  installViewers(k);
  installRequest(k);

  const fresh = new Map();
  ui.markNew = (id) => fresh.set(id, Date.now());
  ui.isNew = (id) => fresh.has(id) && Date.now() - fresh.get(id) < 1200;
  ui.sent = () => sfx.page();

  // 안드로이드 뒤로 가기: 맨 위에 열린 창을 닫으면 true
  ui.closeTopLayer = () => {
    if (modal.classList.contains('on')) { closeModal(); return true; }
    if (overlay.classList.contains('on')) {
      // 독백·대화는 뒤로 가기로 한 줄 넘기고, 선택지는 고를 때까지 둔다
      if (overlay.classList.contains('demo-mode')) return true;
      const btn = overlay.querySelector('.narr-btn');
      if (btn) btn.click();
      return true;
    }
    return false;
  };

  ui.APP_META = APP_META;
  return ui;
}
