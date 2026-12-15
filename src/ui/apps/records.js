// 파일(2004 수사기록 사본)과 사진첩
import { h, art, svgSrc } from '../h.js';
import { FILES } from '../../data/story.js';
import { ch2Content, ch3Content, ch4Content, ch6Content, findDoc, findImage } from '../../data/registry.js';
import { checkAnswer } from '../../engine/secure.js';
import { photoSrc } from '../photos2004.js';
import { icon } from '../art.js';
import { savable, head, largeHead } from './common.js';

// ── 파일 ──
export function files(ui, state, arg) {
  if (arg === 'doc') return caseDoc(ui, state);
  const open2011 = state.flags.ch3Files && ch3Content();
  const open2018 = state.flags.ch4Files && ch4Content();
  if (arg && arg.startsWith('art:') && findDoc(arg.slice(4))) return article(ui, state, arg.slice(4));
  if (arg === 'f2011' && open2011) return folder2011(ui, state);
  if (arg === 'f2018' && open2018) return folder2018(ui, state);
  if (arg === 'f1028' && open2018 && state.flags.recVisible) return folder1028(ui, state);
  const open2004 = state.flags.ch2Files && ch2Content();
  if (arg === 'f2004' && open2004) {
    const c = ch2Content();
    return h('div', { class: 'app files-app' },
      head(ui, '2004_산장', '같은 사람'),
      h('div', { class: 'list scroll' },
        h('button', { class: 'row-item file-row', onclick: () => ui.push('files', 'doc') },
          art(icon.pdf, 'fr-ico'), h('div', { class: 'ri-main' }, h('b', { text: c.doc.file }), h('p', { text: '정보공개 사본 · 정민석 님이 보냄' }))),
        h('button', { class: 'row-item file-row', onclick: () => ui.open('photos', '2004') },
          h('span', { class: 'fr-thumb' }, h('img', { src: photoSrc(3), alt: '' })), h('div', { class: 'ri-main' }, h('b', { text: '사진 20장' }), h('p', { text: '사진첩 앨범 2004_산장에서 열기' })))));
  }
  const grid = h('div', { class: 'file-grid' });
  FILES.same.items.forEach((f) => {
    const unlocked = (f.id === '2004' && open2004) || (f.id === '2011' && open2011) || (f.id === '2018' && open2018);
    const count = { 2004: '2개 항목', 2011: `${state.flags.ch3Scrap ? 5 : 4}개 항목`, 2018: '3개 항목' }[f.id];
    grid.append(h('button', { class: 'file-item', onclick: () => (unlocked ? ui.push('files', `f${f.id}`) : ui.toast(f.locked)) },
      h('span', { class: 'folder' }, art(icon.folder), unlocked ? null : h('span', { class: 'mini-lock' }, art(icon.lock))),
      h('b', { text: f.name }), h('small', { text: unlocked ? count : '잠김' })));
  });
  if (open2018 && state.flags.recVisible) {
    grid.append(h('button', { class: 'file-item', onclick: () => ui.push('files', 'f1028') },
      h('span', { class: 'folder' }, art(icon.folder), state.flags.rec4 ? null : h('span', { class: 'mini-lock' }, art(icon.lock))),
      h('b', { text: '복구_1028' }), h('small', { text: state.flags.rec4 ? '7개 항목' : '잠김' })));
  }
  return h('div', { class: 'app files-app' },
    largeHead(ui, '파일'),
    h('div', { class: 'list scroll' },
      h('div', { class: 'path' }, h('span', { text: '내 휴대폰' }), h('i', { text: '›' }), h('b', { text: FILES.same.name })),
      grid));
}

// 2011_숫자엽서 폴더: 기사 스크랩 2건, 엽서 앞·뒤, (엽서를 풀면) 1998 스크랩
function folder2011(ui, state) {
  const c = ch3Content();
  const A = c.articles;
  const row = (title, sub, onclick, read, locked) => h('button', { class: `row-item file-row ${locked ? 'locked' : ''}`, onclick },
    art(locked ? icon.lock : icon.pdf, 'fr-ico'), h('div', { class: 'ri-main' }, h('b', { text: title }), h('p', { text: sub })), read ? h('small', { class: 'read-mark', text: '읽음' }) : null);
  const img = (key, title, sub) => h('button', { class: 'row-item file-row', onclick: () => ui.imageViewer(key) },
    h('span', { class: 'fr-thumb' }, h('img', { src: svgSrc(c.images[key].svg), alt: '' })),
    h('div', { class: 'ri-main' }, h('b', { text: title }), h('p', { text: sub })), state.flags[`img_${key}`] ? h('small', { class: 'read-mark', text: '봄' }) : null);
  return h('div', { class: 'app files-app' },
    head(ui, '2011_숫자엽서', '같은 사람'),
    h('div', { class: 'list scroll' },
      row(`기사_${A.a2011a.date}.pdf`, A.a2011a.title, () => ui.push('files', 'art:a2011a'), state.flags.art_a2011a),
      row(`기사_${A.a2011b.date}.pdf`, A.a2011b.title, () => ui.push('files', 'art:a2011b'), state.flags.art_a2011b),
      img('front', '엽서_앞면.jpg', '박모 씨 지갑에서 나온 엽서'),
      img('back', '엽서_뒷면.jpg', '주소면'),
      state.flags.ch3Scrap
        ? row(`1998 스크랩_${A.a1998.date}.pdf`, A.a1998.title, () => ui.push('files', 'art:a1998'), state.flags.art_a1998)
        : row('1998 스크랩', '잠김 · 진우의 노트: "엽서를 풀면 열어 볼 것"', () => ui.toast('아직 열 수 없다. 엽서의 숫자가 먼저다.'), false, true)));
}

// 2018_구지환 폴더: 실종 전단, 기사, 진우의 메모
function folder2018(ui, state) {
  const row = (id, title, sub) => h('button', { class: 'row-item file-row', onclick: () => ui.push('files', `art:${id}`) },
    art(icon.pdf, 'fr-ico'), h('div', { class: 'ri-main' }, h('b', { text: title }), h('p', { text: sub })), state.flags[`art_${id}`] ? h('small', { class: 'read-mark', text: '읽음' }) : null);
  return h('div', { class: 'app files-app' },
    head(ui, '2018_구지환', '같은 사람'),
    h('div', { class: 'list scroll' },
      row('flyer', '실종전단.jpg', '사람을 찾습니다 · 구지환 가족'),
      row('a2018', '기사_2018.08.24.pdf', findDoc('a2018').title),
      row('memo4', '메모_지환 씨 CCTV', '진우의 메모 · 9/20'),
      state.flags.album2018 ? h('button', { class: 'row-item file-row', onclick: () => ui.open('photos', 'alb:a2018') },
        h('span', { class: 'fr-thumb' }, h('img', { src: svgSrc(findImage('cctv1').svg), alt: '' })), h('div', { class: 'ri-main' }, h('b', { text: 'CCTV 캡처 2장' }), h('p', { text: '사진첩 앨범 2018_구지환에서 열기' }))) : null));
}

// 복구_1028: 진우가 잠가 둔 폴더. 힌트는 '시계 찬 아이' (이름은 해시로만 판정)
function folder1028(ui, state) {
  if (!state.flags.rec4) {
    const inp = h('input', { class: 'map-in', placeholder: '폴더 비밀번호', 'aria-label': '폴더 비밀번호' });
    const msg = h('p', { class: 'lock-msg' });
    const go = async () => {
      const v = inp.value.replace(/\s+/g, '').replace(/^윤(?=..$)/, '');
      if (v && await checkAnswer('rec4', v)) { state.flags.rec4 = true; ui.change({ type: 'rec4' }); return; }
      msg.textContent = '열리지 않는다. 진우의 힌트는 사람이었다. 시계를 찬 그 아이.';
    };
    inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    return h('div', { class: 'app files-app' },
      head(ui, '복구_1028', '잠긴 폴더'),
      h('div', { class: 'list scroll folder-lock' },
        art(icon.lock, 'fl-ico'), h('b', { text: '이 폴더는 잠겨 있습니다' }), h('p', { class: 'fl-hint', text: '진우가 남긴 힌트: 시계 찬 아이' }),
        inp, h('button', { class: 'primary', text: '열기', onclick: go }), msg));
  }
  const img = (key, sub) => {
    const im = findImage(key);
    return h('button', { class: 'row-item file-row', onclick: () => ui.imageViewer(key) },
      h('span', { class: 'fr-thumb' }, h('img', { src: svgSrc(im.svg), alt: '' })),
      h('div', { class: 'ri-main' }, h('b', { text: im.title }), h('p', { text: sub })), state.flags[`img_${key}`] ? h('small', { class: 'read-mark', text: '봄' }) : null);
  };
  return h('div', { class: 'app files-app' },
    head(ui, '복구_1028', 'USB에서 복구한 파일'),
    h('div', { class: 'list scroll' },
      h('button', { class: 'row-item file-row', onclick: () => ui.push('files', 'art:rec1') },
        art(icon.pdf, 'fr-ico'), h('div', { class: 'ri-main' }, h('b', { text: '메모_복구 기록' }), h('p', { text: '진우의 메모 · 10/28' })), state.flags.art_rec1 ? h('small', { class: 'read-mark', text: '읽음' }) : null),
      img('usb', 'USB 사진'),
      img('img12', '복구된 사진'),
      img('img13', '복구된 사진'),
      h('p', { class: 'ph-foot', text: '아래는 같은 폴더의 앞쪽 사진들 (IMG_0001~0011)' }),
      img('old1', '복구된 사진'), img('old2', '복구된 사진'), img('old3', '복구된 사진')));
}

// 신문 기사 스크랩: 오려 붙인 신문 지면처럼. 문단마다 길게 눌러 카드로 저장
function article(ui, state, id) {
  const a = findDoc(id);
  if (!a) return files(ui, state);
  if (!state.flags[`art_${id}`]) queueMicrotask(() => { state.flags[`art_${id}`] = true; ui.change({ type: 'article', id }); });
  const label = `${a.paper} ${a.date}`;
  return h('div', { class: 'app doc-app' },
    head(ui, a.kind === 'memo' ? `메모_${a.title}` : a.kind === 'flyer' ? '실종전단.jpg' : `기사_${a.date}.pdf`, a.kind === 'memo' ? '진우의 메모' : `${a.paper} 스크랩`),
    h('div', { class: 'doc scroll' },
      h('article', { class: `paper news ${a.kind || ''}` },
        h('div', { class: 'news-mast' }, h('b', { text: a.paper }), h('small', { text: a.kind ? a.date : `${a.date} · 사회` })),
        h('h1', { class: 'news-title', text: a.title }),
        ...a.paras.map((p) => h('p', savable(p.id, label, p.text, { class: 'doc-p news-p' }), p.text)),
        h('p', { class: 'paper-end', text: '— 스크랩 끝 —' }))));
}

// 2004 수사기록 사본: 종이 문서처럼. 읽은 부분은 추리에 쓰이고, 줄마다 길게 눌러 카드로 저장
export function caseDoc(ui, state) {
  const c = ch2Content();
  if (!c) return files(ui, state);
  const D = c.doc;
  const body = h('div', { class: 'doc scroll' });
  const paper = h('article', { class: 'paper' },
    h('div', { class: 'paper-head' },
      h('small', { text: '강원○○경찰서' }),
      h('h1', { text: '변사사건 수사기록' }),
      h('p', { class: 'stamp-copy', text: '사본' })),
    h('pre', { class: 'paper-cover', text: D.cover }),
    h('nav', { class: 'toc', 'aria-label': '목차' },
      h('b', { text: '목차' }),
      ...D.sections.map((sec, i) => h('button', { class: `toc-item ${state.docRead[sec.id] ? 'read' : ''}`, onclick: () => { const el = body.querySelector(`#sec-${sec.id}`); if (el) body.scrollTo({ top: el.offsetTop - 12, behavior: 'smooth' }); } },
        h('span', { text: `${i + 1}. ${sec.title}` }), h('i', { text: state.docRead[sec.id] ? '읽음' : '' })))));
  D.sections.forEach((sec, i) => {
    const el = h('section', { class: 'doc-sec', id: `sec-${sec.id}`, dataset: { sec: sec.id } }, h('h2', { text: `${i + 1}. ${sec.title}` }));
    sec.paras.forEach((p) => {
      const label = p.label || `수사기록 · ${sec.title}`;
      const props = savable(p.id, label, p.text.replace(/\n/g, ' '), { class: `doc-p ${p.hand ? 'hand' : ''} ${p.list ? 'list' : ''}` });
      props.dataset.para = p.id;
      el.append(h('p', props, p.label ? h('small', { class: 'doc-label', text: p.label }) : null, p.text));
    });
    paper.append(el);
  });
  paper.append(h('p', { class: 'paper-end', text: '— 이하 여백 —' }));
  body.append(paper);
  // 화면에 들어온 부분을 '읽음'으로 표시한다
  const io = new IntersectionObserver((entries) => {
    let changed = false;
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      // 화면보다 긴 부분은 60%가 한꺼번에 보일 수 없으니, 화면 절반 이상을 채우면 읽은 것으로 본다
      const rootH = en.rootBounds ? en.rootBounds.height : body.clientHeight;
      if (en.intersectionRatio < 0.6 && en.intersectionRect.height < rootH * 0.5) return;
      const id = en.target.dataset.sec || (en.target.dataset.para === 'C24' ? 'hand' : null);
      if (id === 'hand') { if (!state.flags.handMemoSeen) { state.flags.handMemoSeen = true; changed = true; } return; }
      if (id && !state.docRead[id]) { state.docRead[id] = true; changed = true; }
    });
    if (changed) setTimeout(() => ui.change({ type: 'docRead' }), 600);
  }, { root: body, threshold: [0, 0.25, 0.5, 0.6, 1] });
  queueMicrotask(() => {
    body.querySelectorAll('.doc-sec').forEach((x) => io.observe(x));
    const hand = body.querySelector('[data-para="C24"]');
    if (hand) io.observe(hand);
  });
  return h('div', { class: 'app doc-app' },
    head(ui, D.file, '정보공개 사본 · PDF', { tools: [art(icon.share)] }),
    body);
}

// ── 사진 ──
// 4장 앨범들: 열리는 조건과 사진 목록
const ALBUMS = (state) => ({
  a2018: { title: '2018_구지환', sub: 'CCTV 캡처 · 2018.08.17', open: !!(state.flags.album2018 && ch4Content()), keys: ['cctv1', 'cctv2'] },
  news: { title: '취재 기록', sub: '진우가 취재하며 남긴 사진', open: !!(state.flags.albumNews && ch4Content()), keys: ['parking', ...(state.flags.storyShot ? ['story'] : [])] },
  hidden: { title: '숨김', sub: '1998. 7. 25 서하 캠프', visible: !!(state.flags.hiddenSeen && ch4Content()), open: !!state.flags.hiddenOpen, keys: ['group', 'groupBack'] },
});

function album(ui, state, id) {
  const a = ALBUMS(state)[id];
  if (!a || !(a.open || a.visible)) return photos(ui, state);
  if (id === 'hidden' && !state.flags.hiddenOpen) {
    // 숨김 앨범: 기기 비밀번호(잠금 화면과 같은 번호)
    const inp = h('input', { class: 'map-in pin-in', inputmode: 'numeric', maxlength: '4', placeholder: '● ● ● ●', 'aria-label': '기기 비밀번호' });
    const msg = h('p', { class: 'lock-msg' });
    const go = async () => {
      if (await checkAnswer('pin', inp.value.trim())) { state.flags.hiddenOpen = true; ui.change({ type: 'hidden' }); return; }
      msg.textContent = '비밀번호가 틀렸습니다.';
      inp.value = '';
    };
    inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    return h('div', { class: 'app photos-app' }, head(ui, '숨김', '기타'),
      h('div', { class: 'list scroll folder-lock' }, art(icon.lock, 'fl-ico'), h('b', { text: '기기 비밀번호를 입력하세요' }), inp, h('button', { class: 'primary', text: '확인', onclick: go }), msg));
  }
  const grid = h('div', { class: 'ph-grid wide' });
  a.keys.forEach((k) => {
    const im = findImage(k);
    grid.append(h('button', { class: `ph-cell ${state.flags[`img_${k}`] ? 'seen' : ''}`, 'aria-label': im.title, onclick: () => ui.imageViewer(k) },
      h('img', { src: svgSrc(im.svg), alt: '', loading: 'lazy' })));
  });
  return h('div', { class: 'app photos-app' }, head(ui, a.title, a.sub), h('div', { class: 'list scroll' }, grid, h('p', { class: 'ph-foot', text: '사진을 누르면 크게 볼 수 있어요.' })));
}

export function photos(ui, state, arg) {
  if (arg && arg.startsWith('alb:')) return album(ui, state, arg.slice(4));
  const c = ch2Content();
  const has2004 = state.apps.photos && c;
  if (arg === '2004' && has2004) {
    if (!state.flags.albumOpened) queueMicrotask(() => { state.flags.albumOpened = true; ui.change({ type: 'album' }); });
    const grid = h('div', { class: 'ph-grid' });
    c.photos.forEach((p) => grid.append(h('button', { class: `ph-cell ${state.photosSeen[p.n] ? 'seen' : ''}`, 'aria-label': p.caption, onclick: () => ui.photoViewer(p.n) },
      h('img', { src: photoSrc(p.n), alt: '', loading: 'lazy' }), h('i', { text: p.n }))));
    return h('div', { class: 'app photos-app' },
      head(ui, '2004_산장', '사진 20장 · 2004.02.13'),
      h('div', { class: 'list scroll' }, grid, h('p', { class: 'ph-foot', text: '사진을 누르면 크게 볼 수 있어요.' })));
  }
  const albums = h('div', { class: 'albums' });
  albums.append(h('button', { class: 'album', onclick: () => ui.toast('최근 항목은 비어 있다. 진우는 사진을 앨범마다 나눠 두었다.') },
    h('span', { class: 'album-cover empty' }), h('b', { text: '최근 항목' }), h('small', { text: '0' })));
  if (has2004) {
    albums.append(h('button', { class: 'album', onclick: () => ui.push('photos', '2004') },
      h('span', { class: 'album-cover' }, h('img', { src: photoSrc(3), alt: '' })), h('b', { text: '2004_산장' }), h('small', { text: '20' })));
  }
  const c3 = state.flags.ch3Files && ch3Content();
  if (c3) {
    albums.append(h('button', { class: 'album', onclick: () => ui.imageViewer('front') },
      h('span', { class: 'album-cover' }, h('img', { src: svgSrc(c3.images.front.svg), alt: '' })), h('b', { text: '2011_숫자엽서' }), h('small', { text: '2' })));
  }
  const al = ALBUMS(state);
  ['a2018', 'news'].forEach((id) => {
    const a = al[id];
    if (a.open) albums.append(h('button', { class: 'album', onclick: () => ui.push('photos', `alb:${id}`) },
      h('span', { class: 'album-cover' }, h('img', { src: svgSrc(findImage(a.keys[0]).svg), alt: '' })), h('b', { text: a.title }), h('small', { text: a.keys.length })));
  });
  [...(c3 ? [] : ['2011_숫자엽서']), ...(al.a2018.open ? [] : ['2018_구지환']), ...(al.news.open ? [] : ['취재 기록'])].forEach((n) => albums.append(h('button', { class: 'album locked', onclick: () => ui.toast('아직 열 수 없는 앨범이다.') },
    h('span', { class: 'album-cover empty' }, h('span', { class: 'mini-lock' }, art(icon.lock))), h('b', { text: n }), h('small', { text: '잠김' }))));
  const c6 = state.chapter === 6 && ch6Content();
  const extraRows = [
    al.hidden.visible ? h('button', { class: 'row-item', onclick: () => ui.push('photos', 'alb:hidden') }, art(icon.lock, 'fr-ico'), h('div', { class: 'ri-main' }, h('b', { text: '숨김' }), h('p', { text: state.flags.hiddenOpen ? '2장' : '잠김 · 기기 비밀번호 필요' }))) : null,
    // 최종장: 진우가 저장해 둔 사진 한 장 (민석이 보냈다가 지운 것)
    c6 ? h('button', { class: 'row-item saved-row', onclick: () => ui.imageViewer('statement') }, art(icon.folder, 'fr-ico'), h('div', { class: 'ri-main' }, h('b', { text: '저장됨' }), h('p', { text: '1장 · 2026.10.25' }))) : null,
    c6 && state.flags.boxOn ? h('button', { class: 'row-item box-row', onclick: () => ui.imageViewer('me1998') }, art(icon.folder, 'fr-ico'), h('div', { class: 'ri-main' }, h('b', { text: '엄마가 보낸 상자' }), h('p', { text: '1998년 여름' }))) : null,
  ].filter(Boolean);
  const extra = extraRows.length ? h('div', { class: 'album-extra' }, h('small', { text: '기타' }), ...extraRows) : null;
  return h('div', { class: 'app photos-app' }, largeHead(ui, '앨범'), h('div', { class: 'list scroll' }, albums, extra));
}
