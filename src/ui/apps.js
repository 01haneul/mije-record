// 앱 화면 라우터: 지금 경로(route)에 맞는 화면을 그린다. 각 앱은 apps/ 폴더에 있다.
import { h } from './h.js';
import { APP_META } from './apps/common.js';
import { boot, lock, home } from './apps/start.js';
import { sms, messenger } from './apps/messages.js';
import { memo } from './apps/notes.js';
import { files, photos } from './apps/records.js';
import { board } from './apps/board.js';
import { map } from './apps/map.js';
import { voice } from './apps/voice.js';
import { settings, phone, browser } from './apps/extra5.js';

export { APP_META };

export function renderApp(ui, state, route) {
  switch (route.view) {
    case 'boot': return boot(ui, state);
    case 'blank': return h('div', { class: 'blank' }, h('i', { class: 'reflect' }));
    case 'poweron': return h('div', { class: 'poweron' }, h('div', { class: 'po-ring' }), h('div', { class: 'po-batt' }, h('i'), h('small', { text: '12%' })));
    case 'lock': return lock(ui, state);
    case 'home': return home(ui, state);
    case 'app': {
      const fn = { sms, messenger, memo, files, board, photos, map, voice, settings, phone, browser }[route.app];
      return fn ? fn(ui, state, route.arg) : home(ui, state);
    }
    default: return home(ui, state);
  }
}
