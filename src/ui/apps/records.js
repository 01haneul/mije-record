// 파일(2004 수사기록 사본)과 사진첩
import { h, art } from '../h.js';
import { FILES } from '../../data/story.js';
import { ch2Content, ch3Content } from '../../data/registry.js';
import { photoSrc } from '../photos2004.js';
import { icon } from '../art.js';
import { savable, head, largeHead } from './common.js';

// ── 파일 ──
export function files(ui, state, arg) {
  if (arg === 'doc') return caseDoc(ui, state);
  const open2011 = state.flags.ch3Files && ch3Content();
  if (arg && arg.startsWith('art:') && open2011) return article(ui, state, arg.slice(4));
  if (arg === 'f2011' && open2011) return folder2011(ui, state);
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
    const unlocked = (f.id === '2004' && open2004) || (f.id === '2011' && open2011);
    const count = f.id === '2004' ? '2개 항목' : `${state.flags.ch3Scrap ? 5 : 4}개 항목`;
    grid.append(h('button', { class: 'file-item', onclick: () => (unlocked ? ui.push('files', `f${f.id}`) : ui.toast(f.locked)) },
      h('span', { class: 'folder' }, art(icon.folder), unlocked ? null : h('span', { class: 'mini-lock' }, art(icon.lock))),
      h('b', { text: f.name }), h('small', { text: unlocked ? count : '잠김' })));
  });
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
    h('span', { class: 'fr-thumb' }, h('img', { src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(c.images[key].svg)}`, alt: '' })),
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

// 신문 기사 스크랩: 오려 붙인 신문 지면처럼. 문단마다 길게 눌러 카드로 저장
function article(ui, state, id) {
  const a = ch3Content().articles[id];
  if (!a) return files(ui, state, 'f2011');
  if (!state.flags[`art_${id}`]) queueMicrotask(() => { state.flags[`art_${id}`] = true; ui.change({ type: 'article', id }); });
  const label = `${a.paper} ${a.date}`;
  return h('div', { class: 'app doc-app' },
    head(ui, `기사_${a.date}.pdf`, `${a.paper} 스크랩`),
    h('div', { class: 'doc scroll' },
      h('article', { class: 'paper news' },
        h('div', { class: 'news-mast' }, h('b', { text: a.paper }), h('small', { text: `${a.date} · 사회` })),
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
export function photos(ui, state, arg) {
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
      h('span', { class: 'album-cover' }, h('img', { src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(c3.images.front.svg)}`, alt: '' })), h('b', { text: '2011_숫자엽서' }), h('small', { text: '2' })));
  }
  [...(c3 ? [] : ['2011_숫자엽서']), '2018_구지환', '취재 기록'].forEach((n) => albums.append(h('button', { class: 'album locked', onclick: () => ui.toast('아직 열 수 없는 앨범이다.') },
    h('span', { class: 'album-cover empty' }, h('span', { class: 'mini-lock' }, art(icon.lock))), h('b', { text: n }), h('small', { text: '잠김' }))));
  return h('div', { class: 'app photos-app' }, largeHead(ui, '앨범'), h('div', { class: 'list scroll' }, albums));
}
