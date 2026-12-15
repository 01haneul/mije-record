// 5장에서 열리는 앱: 설정(설치된 앱), 전화(통화 기록), 인터넷(브라우저)
import { h, art, svgSrc } from '../h.js';
import { ch5Content, findImage } from '../../data/registry.js';
import { icon } from '../art.js';
import { savable, head, largeHead } from './common.js';

// ── 설정: 설치된 앱 목록. 포토릴레이가 숨어 있다 ──
export function settings(ui, state, arg) {
  const c = ch5Content();
  if (!c) return h('div', { class: 'app' });
  const apps = c.settingsApps;
  if (arg === 'relay') {
    const a = apps.find((x) => x.relay);
    if (!state.flags.relaySeen) queueMicrotask(() => { state.flags.relaySeen = true; ui.change({ type: 'relay' }); });
    return h('div', { class: 'app settings-app' }, head(ui, a.name, '앱 정보'),
      h('div', { class: 'list scroll' },
        h('div', { class: 'set-card' }, h('b', { text: a.name }), h('small', { text: state.flags.relayDeleted ? '삭제됨' : a.sub })),
        ...a.detail.map((d) => h('p', savable(d.id, '설정 · 포토릴레이 앱 정보', d.text, { class: 'set-detail' }), d.text))));
  }
  return h('div', { class: 'app settings-app' }, largeHead(ui, '설정'),
    h('div', { class: 'list scroll' },
      h('small', { class: 'set-group', text: '설치된 앱' }),
      ...apps.map((a) => h('button', { class: `row-item set-row ${a.relay && state.flags.relayDeleted ? 'gone' : ''}`, onclick: () => (a.relay ? ui.push('settings', 'relay') : ui.toast('특별한 건 없다.')) },
        h('div', { class: 'ri-main' }, h('b', { text: a.name }), h('p', { text: a.relay && state.flags.relayDeleted ? '삭제됨' : a.sub }))))));
}

// ── 전화: 최근 기록. 11/6 20:47 통화에 자동 녹음과 메모가 남아 있다 ──
export function phone(ui, state, arg) {
  const c = ch5Content();
  if (!c) return h('div', { class: 'app' });
  const call = c.call;
  if (arg === 'call') {
    return h('div', { class: 'app phone-app' }, head(ui, '010-****-****', '저장되지 않은 번호'),
      h('div', { class: 'list scroll' },
        h('div', { class: 'set-card' }, h('b', { text: '수신 · 11월 6일 (금) 20:47' }), h('small', { text: '통화 3분 12초 · 자동 녹음 있음 · 통화 메모 있음' })),
        h('button', { class: 'primary block', text: `▶ ${call.title} 재생`, onclick: () => ui.open('voice', `rec:${call.id}`) }),
        h('small', { class: 'set-group', text: '통화 메모' }),
        h('p', savable(call.memo.id, '통화 메모 · 11/6 21:05', call.memo.text, { class: 'set-detail hand' }), call.memo.text)));
  }
  const rows = [
    { who: '모르는 번호', when: '11/6 20:47', sub: '수신 · 3분 12초 · 녹음', go: () => ui.push('phone', 'call') },
    { who: '누나', when: '11/5 19:02', sub: '발신 · 1분 4초' },
    { who: '오태민', when: '11/4 15:41', sub: '수신 · 6분 30초' },
    { who: '이준호 형사님', when: '11/1 17:22', sub: '수신 · 2분 18초' },
  ];
  return h('div', { class: 'app phone-app' }, largeHead(ui, '최근 기록'),
    h('div', { class: 'list scroll' }, ...rows.map((r) => h('button', { class: 'row-item', onclick: r.go || (() => ui.toast('녹음이 없는 통화다.')) },
      art(icon.call, 'fr-ico'), h('div', { class: 'ri-main' }, h('div', { class: 'ri-top' }, h('b', { text: r.who }), h('small', { text: r.when })), h('p', { text: r.sub }))))));
}

// ── 인터넷: 동호회 게시물, 공식 계정 검색 ──
export function browser(ui, state, arg) {
  const c = ch5Content();
  if (!c) return h('div', { class: 'app' });
  const B = c.browser;
  const q = h('input', { class: 'url-in', placeholder: '검색어 또는 주소', 'aria-label': '검색' });
  const search = () => {
    const v = q.value.trim();
    if (!v) return;
    if (/사진전/.test(v) && state.flags.searchOn) { state.flags.searchedOfficial = true; ui.push('browser', 'official'); ui.change({ type: 'search' }); return; }
    ui.toast(state.flags.searchOn ? '찾는 결과가 없다. 전시 이름으로 다시 찾아보자.' : '지금은 찾을 게 없다.');
  };
  q.onkeydown = (e) => { if (e.key === 'Enter') search(); };
  const bar = h('div', { class: 'url-bar' }, q, h('button', { class: 'url-go', 'aria-label': '검색', onclick: search }, art(icon.search)));
  const page = B[arg];
  if (!page) {
    return h('div', { class: 'app browser-app' }, largeHead(ui, '인터넷'),
      h('div', { class: 'list scroll' }, bar,
        state.flags.browserPost ? h('button', { class: 'row-item', onclick: () => ui.push('browser', 'post') }, h('div', { class: 'ri-main' }, h('b', { text: B.post.title }), h('p', { text: B.post.url }))) : null,
        state.flags.searchedOfficial ? h('button', { class: 'row-item', onclick: () => ui.push('browser', 'official') }, h('div', { class: 'ri-main' }, h('b', { text: B.official.site }), h('p', { text: B.official.url }))) : null));
  }
  const im = page.img && findImage(page.img);
  return h('div', { class: 'app browser-app' },
    head(ui, page.site, page.url),
    h('div', { class: 'list scroll web' }, bar,
      h('article', { class: 'web-page' },
        h('small', { class: 'web-site', text: page.site }),
        h('h1', { text: page.title }),
        h('p', { class: 'web-meta', text: page.meta }),
        ...page.body.map((p) => h('p', savable(p.id, `${page.site} · ${page.title}`, p.text, { class: 'web-p' }), p.text)),
        im ? h('button', { class: 'web-img', 'aria-label': '사진 크게 보기', onclick: () => ui.imageViewer(page.img) }, h('img', { src: svgSrc(im.svg), alt: im.title }), h('small', { text: '사진을 누르면 크게, 원본 사진 정보도 볼 수 있어요' })) : null,
        page.author ? h('p', { class: 'web-author', text: `작성자 소개 · ${page.author}` }) : null,
        page.notice ? h('p', { class: 'web-notice', text: `공지 · ${page.notice}` }) : null)));
}
