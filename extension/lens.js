// No background process, storage or extension API. Keep the original media node:
// moving it preserves a GitHub Mermaid frame without reading its contents.
(() => {
  'use strict';
  const mermaid = 'iframe[src^="https://viewscreen.githubusercontent.com/markdown/mermaid"]';
  const content = '.markdown-body, .js-render-needs-enrichment, .render-wrapper, [data-testid="blob-viewer"]';
  const inRepo = () => /^\/[^/]+\/[^/]+/.test(location.pathname);
  const frames = new WeakMap();
  let active;
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`
    :host { all:initial!important; color-scheme:light; }
    button { font:500 14px/1.2 system-ui,sans-serif; color:#1e4267; background:#fff;
      border:1px solid #d5e0ec; border-radius:9px; padding:8px 12px; cursor:pointer }
    button:hover { color:#045db9; background:#eff7ff; border-color:#9fc6ed }
    button:focus-visible { outline:3px solid #60a5fa; outline-offset:2px }
    .expand { position:absolute; top:10px; left:10px; z-index:5; box-shadow:0 2px 6px #142b4517; }
    dialog { position:fixed; margin:auto; inset:0; width:min(96vw,2000px); height:94dvh;
      max-width:none; max-height:none; background:#fff; color:#173855; border:0; padding:0;
      border-radius:18px; font:14px system-ui,sans-serif; box-shadow:0 20px 90px #04132855 }
    dialog[open] { display:flex; flex-direction:column }
    dialog::backdrop { background:#091728b8; backdrop-filter:blur(4px) }
    header,footer { display:flex; align-items:center; gap:8px; padding:10px 16px; background:#f6f9fd }
    strong { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1; font-size:15px }
    footer { flex-wrap:wrap; justify-content:center }
    output { font:600 14px system-ui,sans-serif; font-variant-numeric:tabular-nums; min-width:58px; text-align:center }
    .viewport { position:relative; flex:1; min-height:0; overflow:hidden; cursor:grab; touch-action:none;
      user-select:none; background:radial-gradient(#dbe4ee 0.75px,transparent 1px) 0 0/18px 18px }
    .viewport:active {cursor:grabbing}
    .media { position:absolute; top:0; left:0; transform-origin:0 0; pointer-events:none; background:white }
    ::slotted(*) { display:block!important; margin:0!important; padding:0!important; max-width:none!important;
      max-height:none!important; width:100%!important; height:100%!important; pointer-events:none!important; border:0!important }
    @media(prefers-color-scheme:dark) {
      .viewport { background:#172131 }
      .media { background:#0d1117 }
    }
  `);
  function mount(parent) {
    const host = document.createElement('span');
    const shadow = host.attachShadow({mode:'closed'});
    shadow.adoptedStyleSheets = [sheet];
    parent.append(host);
    return {host, shadow};
  }
  function button(label, text, handler) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', label);
    b.title = label;
    b.textContent = text;
    b.onclick = handler;
    return b;
  }

  function show(node) {
    if (active || !node.isConnected) return;
    const rect = node.getBoundingClientRect();
    const width = node.naturalWidth || rect.width, height = node.naturalHeight || rect.height;
    if (!width || !height) return;
    const {host, shadow} = mount(document.body);
    const dialog = document.createElement('dialog');
    dialog.setAttribute('aria-label', 'Diagram Lens');
    const bar = document.createElement('header'), title = document.createElement('strong');
    title.textContent = node.alt || (node.matches(mermaid) ? 'Mermaid' : 'GitHub · 流程图');
    const area = document.createElement('div'), media = document.createElement('div');
    area.className = 'viewport';
    media.className = 'media';
    media.style.width = width+'px';
    media.style.height = height+'px';
    media.append(document.createElement('slot'));
    area.append(media);
    const controls = document.createElement('footer'), percent = document.createElement('output');
    const marker = document.createElement('span');
    marker.style.cssText = 'display:inline-block;width:'+rect.width+'px;height:'+rect.height+'px;vertical-align:middle';
    let scale, x, y, drag;
    function draw() {
      const bound = (v, size, space) => size <= space ? (space-size)/2 : Math.max(space-size, Math.min(0,v));
      x = bound(x, width*scale, area.clientWidth);
      y = bound(y, height*scale, area.clientHeight);
      media.style.transform = 'translate('+x+'px,'+y+'px) scale('+scale+')';
      percent.textContent = Math.round(scale*100)+'%';
    }
    function fit() {
      scale = Math.min(area.clientWidth/width, area.clientHeight/height);
      x = y = 0;
      draw();
    }
    function zoom(value, px=area.clientWidth/2, py=area.clientHeight/2) {
      const next = Math.max(Math.min(.05,scale),Math.min(16,value));
      x = px-(px-x)*next/scale;
      y = py-(py-y)*next/scale;
      scale = next;
      draw();
    }
    function close() {
      if (active !== close) return;
      active = null;
      observer.disconnect();
      if (marker.isConnected) marker.parentNode.moveBefore(node,marker);
      marker.remove();
      dialog.close();
      host.remove();
    }
    const observer = new ResizeObserver(fit);
    bar.append(title, button('关闭图览','关闭 ×',close));
    controls.append(button('缩小','−',()=>zoom(scale/1.25)),percent,
      button('放大','＋',()=>zoom(scale*1.25)),button('适应窗口','适应窗口',fit),
      button('原始尺寸','1:1',()=>zoom(1)));
    dialog.append(bar,area,controls);
    shadow.append(dialog);
    active = close;
    try {
      node.before(marker);
      host.moveBefore(node,null);
      dialog.showModal();
      fit();
      observer.observe(area);
    } catch (error) {
      close();
      throw error;
    }
    dialog.oncancel = e => { e.preventDefault(); close(); };
    dialog.onclick = e => { if (e.target === dialog) close(); };
    dialog.onkeydown = e => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'Escape') close();
      else if (e.key === '0') fit();
      else if (['+','=','-'].includes(e.key)) zoom(scale*(e.key==='-'?.8:1.25));
      else return;
      e.stopPropagation();
      e.preventDefault();
    };
    area.onwheel = e => {
      e.preventDefault();
      const bounds = area.getBoundingClientRect();
      zoom(scale*Math.exp(-Math.max(-200,Math.min(200,e.deltaY*(e.deltaMode ? 16 : 1)))*.002),
           e.clientX-bounds.left,e.clientY-bounds.top);
    };
    area.ondblclick = fit;
    area.onpointerdown = e => {
      if (e.button || !e.isPrimary) return;
      area.setPointerCapture(e.pointerId);
      drag = {left:e.clientX-x,top:e.clientY-y};
    };
    area.onpointermove = e => {
      if (!drag || !area.hasPointerCapture(e.pointerId)) return;
      x=e.clientX-drag.left; y=e.clientY-drag.top;
      draw();
    };
    area.onlostpointercapture = () => {drag=null;};
  }

  // Respect links to other documents, small badges and modifier clicks.
  function candidate(el) {
    if (active || !inRepo() || !(el instanceof Element)) return;
    const image = el.closest('img,svg');
    if (!image || !image.closest(content) || image.closest('button,[role="button"],.avatar,.octicon')) return;
    const box = image.getBoundingClientRect();
    if (box.width<80 || box.height<60) return;
    const a = image.closest('a[href]');
    if (a && a.href !== image.src && a.href !== image.currentSrc &&
        a.href !== image.dataset.canonicalSrc && !/\.(?:svg|png|jpe?g|gif|webp|avif)(?:[?#]|$)/i.test(a.href)) return;
    return image;
  }
  document.addEventListener('click', e => {
    if (e.button || e.altKey || e.shiftKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
    const image = candidate(e.target);
    if (!image) return;
    show(image);
    if (active) {e.preventDefault();e.stopImmediatePropagation();}
  },true);
  document.addEventListener('pointerover', e => {
    const image = candidate(e.target);
    if (!image || image.style.cursor === 'zoom-in') return;
    const previous = image.style.cursor;
    image.style.cursor = 'zoom-in';
    image.addEventListener('pointerleave',()=>{image.style.cursor=previous;},{once:true});
  },true);

  function findFrames() {
    if (!inRepo()) return;
    for (const frame of document.querySelectorAll(mermaid)) {
      const section = frame.closest('section.js-render-needs-enrichment,.render-wrapper');
      if (!section || !section.closest('.markdown-body')) continue;
      const previous = frames.get(section);
      if (previous?.frame === frame && previous.host.isConnected) continue;
      previous?.host.remove();
      const {host,shadow} = mount(section);
      const expand = button('放大 Mermaid 流程图','⤢ 放大',()=>show(frame));
      expand.className = 'expand';
      shadow.append(expand);
      frames.set(section,{host,frame});
    }
  }
  new MutationObserver(records=>{
    if (records.some(r=>r.type==='attributes' || [...r.addedNodes].some(n=>
      n.nodeType===1 && (n.matches(mermaid) || n.querySelector(mermaid))))) findFrames();
  }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['src']});
  findFrames();
  for(const name of ['turbo:before-cache','turbo:before-render','pagehide','popstate']) {
    window.addEventListener(name,()=>active?.(),true);
  }
})();
