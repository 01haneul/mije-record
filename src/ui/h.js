// 아주 작은 DOM 도우미. 사용자 입력은 항상 textContent로만 넣는다.
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k === 'style') el.style.cssText = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
  return el;
}

// art.js의 고정 SVG 문자열 전용. 게임 데이터나 사용자 입력은 절대 넣지 않는다.
export function art(markup, cls = '') {
  const el = document.createElement('span');
  el.className = `art-wrap ${cls}`;
  el.innerHTML = markup;
  return el;
}

// 장 본문 속 SVG 그림을 <img src>로 (같은 그림은 한 번만 인코딩)
const svgCache = new Map();
export function svgSrc(svg) {
  if (!svgCache.has(svg)) svgCache.set(svg, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
  return svgCache.get(svg);
}
