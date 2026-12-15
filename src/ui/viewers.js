// 사진 보기: 메신저 사진 확대, 2004년 앨범 사진 뷰어(확대·이동·자국 찾기)
import { h, clear, art, svgSrc } from './h.js';
import { T, ch2Content, findImage } from '../data/registry.js';
import { photo } from './art.js';
import { photoSrc, MARK14 } from './photos2004.js';
import { sfx } from './sound.js';

export function installViewers(k) {
  const { ui, state, modal, closeModal } = k;
  // ── 사진 뷰어: 탭한 곳을 확대 ──
  ui.viewer = (mid, desc, meta) => {
    const img = h('div', { class: 'viewer-img' }, art(photo(mid)));
    let zoom = false;
    img.onclick = (e) => {
      const r = img.getBoundingClientRect();
      img.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
      zoom = !zoom;
      img.classList.toggle('zoom', zoom);
      if (zoom) cap.classList.add('on');
    };
    const cap = h('p', { class: 'viewer-cap', text: desc });
    const box = h('div', { class: 'viewer' },
      h('div', { class: 'viewer-top' }, h('button', { class: 'viewer-x', 'aria-label': '닫기', text: '×', onclick: closeModal }), h('small', { text: meta })),
      h('div', { class: 'viewer-stage' }, img),
      h('p', { class: 'viewer-tip', text: '사진을 탭하면 확대됩니다' }),
      cap);
    clear(modal).append(box);
    modal.classList.add('on', 'dark');
    setTimeout(() => cap.classList.add('on'), ui.fast ? 0 : 1600);
  };

  // ── 앨범 사진 뷰어: 탭하면 그 자리를 중심으로 ×2 → ×4 → 원래대로, 확대한 채 끌어서 이동 ──
  ui.photoViewer = (n) => {
    const c = ch2Content();
    if (!c) return;
    const meta = c.photos.find((p) => p.n === n);
    const img = h('img', { class: 'pv-img', src: photoSrc(n), alt: meta.caption, draggable: 'false' });
    const stage = h('div', { class: 'pv-stage' }, img);
    const level = h('span', { class: 'pv-level', text: '×1' });
    const voice = h('p', { class: 'viewer-cap' });
    const saveBtn = h('button', { class: 'ghost small', text: '카드로 저장' });
    let stareTimer = null;
    const zm = zoomable(stage, img, level, () => check());
    // 14번: 끝까지 확대해 배기관 끝을 보면 자국이 보인다
    const check = () => {
      clearTimeout(stareTimer);
      if (n !== 14 || zm.z < 4) return;
      const { cx, cy } = zm.center();
      if (cx < MARK14.x0 || cx > MARK14.x1 || cy < MARK14.y0 || cy > MARK14.y1) return;
      if (!state.flags.mark14) { state.flags.mark14 = true; voice.textContent = T('2-016v'); voice.classList.add('on'); ui.change({ type: 'mark14' }); }
      stareTimer = setTimeout(() => { if (!state.flags.stare14) { state.flags.stare14 = true; ui.change({ type: 'stare' }); } }, ui.fast ? 200 : 10000);
    };
    saveBtn.onclick = () => {
      if (n === 14 && state.flags.mark14) ui.saveCard({ cardId: c.photoCard.id, cardLabel: c.photoCard.label, cardText: c.photoCard.text });
      else ui.saveCard({ cardId: `I-${n}`, cardLabel: `사진 ${n}번`, cardText: meta.voice || meta.caption.replace(/^\d+ /, '') });
    };
    const go = (d) => { const m = n + d; if (m >= 1 && m <= 20) { clearTimeout(stareTimer); ui.photoViewer(m); } };
    if (!state.photosSeen[n]) { state.photosSeen[n] = true; ui.change({ type: 'photo', n }); }
    if (meta.voice) { voice.textContent = meta.voice; setTimeout(() => voice.classList.add('on'), ui.fast ? 0 : 900); }
    if (n === 14 && state.flags.mark14) { voice.textContent = T('2-016v'); voice.classList.add('on'); }
    const box = h('div', { class: 'viewer pv' },
      h('div', { class: 'viewer-top' },
        h('button', { class: 'viewer-x', 'aria-label': '닫기', text: '×', onclick: () => { clearTimeout(stareTimer); closeModal(); } }),
        h('div', { class: 'pv-title' }, h('b', { text: meta.caption }), h('small', { text: `2004_산장 · ${n} / 20` })),
        level),
      h('div', { class: 'viewer-stage' }, stage),
      h('p', { class: 'viewer-tip', text: '탭하면 확대 (×2 → ×4), 확대한 채로 끌어서 이동' }),
      voice,
      h('div', { class: 'pv-bar' },
        h('button', { class: 'ghost small', text: '‹ 이전', disabled: n === 1, onclick: () => go(-1) }),
        saveBtn,
        h('button', { class: 'ghost small', text: '다음 ›', disabled: n === 20, onclick: () => go(1) })));
    clear(modal).append(box);
    modal.classList.add('on', 'dark');
    requestAnimationFrame(zm.apply);
  };

  // ── 나란히 보기: 그림 두 장을 위아래로 (추리 보드에서 카드 연결) ──
  ui.compare = (keys) => new Promise((resolve) => {
    const ims = keys.map(findImage).filter(Boolean);
    const box = h('div', { class: 'viewer pv compare' },
      h('div', { class: 'viewer-top' }, h('span'), h('div', { class: 'pv-title' }, h('b', { text: '나란히 보기' }), h('small', { text: '두 카드를 겹쳐 놓았다' })), h('span')),
      ...ims.map((im) => h('figure', { class: 'cmp-fig' }, h('img', { src: svgSrc(im.svg), alt: im.title }), h('figcaption', { text: im.title }))),
      h('div', { class: 'q-actions' }, h('button', { class: 'primary', text: '살펴봤다', onclick: () => { closeModal(); resolve(); } })));
    clear(modal).append(box);
    modal.classList.add('on', 'dark');
  });

  // ── 장 본문 속 그림(엽서, 통장 등) 뷰어: 같은 확대·이동, 카드로 저장 ──
  ui.imageViewer = (key) => {
    const im = findImage(key);
    if (!im) return;
    const img = h('img', { class: 'pv-img', src: svgSrc(im.svg), alt: im.title, draggable: 'false' });
    const stage = h('div', { class: 'pv-stage' }, img);
    const level = h('span', { class: 'pv-level', text: '×1' });
    const voice = h('p', { class: 'viewer-cap', text: im.voice || '' });
    const zm = zoomable(stage, img, level, () => {});
    const card = () => (im.cardSolved && state.flags.map3 ? im.cardSolved : im.card);
    if (!state.flags[`img_${key}`]) { state.flags[`img_${key}`] = true; ui.change({ type: 'image', key }); }
    if (im.voice) setTimeout(() => voice.classList.add('on'), ui.fast ? 0 : 700);
    // 오래 들여다보면 그 사람이 알아챈다
    let stareTimer = null;
    if (im.stare) stareTimer = setTimeout(() => { if (!state.flags[`stare_${key}`]) { state.flags[`stare_${key}`] = true; ui.change({ type: 'stare', key }); } }, ui.fast ? 200 : im.stare * 1000);
    // 사진 정보(EXIF): 언제, 어디서, 어떤 기기로
    const info = im.exif ? h('button', { class: 'ghost small', text: 'ⓘ 사진 정보', onclick: () => {
      voice.textContent = im.exif; voice.classList.add('on', 'exif');
      if (!state.flags[`exif_${key}`]) { state.flags[`exif_${key}`] = true; ui.change({ type: 'exif', key }); }
    } }) : h('span');
    const box = h('div', { class: 'viewer pv' },
      h('div', { class: 'viewer-top' },
        h('button', { class: 'viewer-x', 'aria-label': '닫기', text: '×', onclick: () => { clearTimeout(stareTimer); closeModal(); } }),
        h('div', { class: 'pv-title' }, h('b', { text: im.title }), h('small', { text: im.sub || '' })),
        level),
      h('div', { class: 'viewer-stage' }, stage),
      h('p', { class: 'viewer-tip', text: '탭하면 확대 (×2 → ×4), 확대한 채로 끌어서 이동' }),
      voice,
      h('div', { class: 'pv-bar' },
        info,
        im.card ? h('button', { class: 'ghost small', text: '카드로 저장', onclick: () => { const cd = card(); ui.saveCard({ cardId: cd.id, cardLabel: cd.label, cardText: cd.text }); } }) : h('span'),
        // 최종장: 단체사진에서 그날의 나를 찾는다
        key === 'group' && state.flags.pickOn && !state.flags.H4 ? h('button', { class: 'ghost small pick-btn', text: '이 사진에서 나 찾기', onclick: () => { clearTimeout(stareTimer); ui.pickMe(); } }) : h('span')));
    clear(modal).append(box);
    modal.classList.add('on', 'dark');
    requestAnimationFrame(zm.apply);
  };
}


// 탭하면 그 자리를 중심으로 ×2 → ×4 → 원래대로, 확대한 채 끌어서 이동
function zoomable(stage, img, level, onApply) {
  const zm = { z: 1, tx: 0, ty: 0 };
  zm.apply = () => {
    const W = stage.clientWidth; const H = stage.clientHeight;
    zm.tx = Math.min(0, Math.max(W - W * zm.z, zm.tx));
    zm.ty = Math.min(0, Math.max(H - H * zm.z, zm.ty));
    img.style.transform = `translate(${zm.tx}px, ${zm.ty}px) scale(${zm.z})`;
    level.textContent = `×${zm.z}`;
    onApply();
  };
  // 지금 화면 가운데가 그림의 어디(0~1)인가
  zm.center = () => {
    const W = stage.clientWidth; const H = stage.clientHeight;
    return { cx: (W / 2 - zm.tx) / (W * zm.z), cy: (H / 2 - zm.ty) / (H * zm.z) };
  };
  let down = null;
  stage.onpointerdown = (e) => { down = { x: e.clientX, y: e.clientY, tx: zm.tx, ty: zm.ty, moved: false }; stage.setPointerCapture(e.pointerId); };
  stage.onpointermove = (e) => {
    if (!down) return;
    const dx = e.clientX - down.x; const dy = e.clientY - down.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) down.moved = true;
    if (down.moved && zm.z > 1) { zm.tx = down.tx + dx; zm.ty = down.ty + dy; img.style.transition = 'none'; zm.apply(); }
  };
  stage.onpointerup = (e) => {
    const d = down; down = null;
    img.style.transition = '';
    if (!d || d.moved) return;
    const r = stage.getBoundingClientRect();
    const px = e.clientX - r.left; const py = e.clientY - r.top;
    const z2 = zm.z === 1 ? 2 : zm.z === 2 ? 4 : 1;
    if (z2 === 1) { zm.tx = 0; zm.ty = 0; } else { zm.tx = px - (px - zm.tx) * (z2 / zm.z) + (r.width / 2 - px); zm.ty = py - (py - zm.ty) * (z2 / zm.z) + (r.height / 2 - py); }
    zm.z = z2;
    sfx.key();
    zm.apply();
  };
  return zm;
}
