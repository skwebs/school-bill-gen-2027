(() => {
  const viewport = document.getElementById('billPreviewViewport');
  const pages = document.getElementById('pages');
  if (!viewport || !pages) return;
  const shell = viewport.parentElement;
  if (!shell) return;
  const toolbar = document.createElement('div');
  toolbar.className = 'desktop-preview-zoom-toolbar';
  toolbar.setAttribute('aria-label','Desktop preview zoom controls');
  toolbar.innerHTML = '<button type="button" data-zoom="out" aria-label="Zoom out">−</button><span class="desktop-preview-zoom-value" aria-live="polite">100%</span><button type="button" data-zoom="in" aria-label="Zoom in">+</button><button type="button" data-zoom="fit">Fit</button><button type="button" data-zoom="reset">100%</button>';
  shell.insertBefore(toolbar, viewport);
  const value = toolbar.querySelector('.desktop-preview-zoom-value');
  const spacer = document.createElement('div');
  spacer.setAttribute('aria-hidden','true');
  spacer.style.cssText = 'height:0;width:0;pointer-events:none;';
  viewport.appendChild(spacer);
  let scale = 1;
  const desktop = () => window.matchMedia('(min-width:701px)').matches;
  const baseSize = () => ({ w: Math.max(pages.scrollWidth,pages.offsetWidth), h: Math.max(pages.scrollHeight,pages.offsetHeight) });
  function syncSpace() {
    const size = baseSize();
    spacer.style.width = Math.max(0, Math.ceil(size.w * scale) - size.w) + 'px';
    spacer.style.height = Math.max(0, Math.ceil(size.h * scale) - size.h) + 'px';
  }
  function setZoom(next, anchor) {
    if (!desktop()) return;
    const old = scale; scale = Math.max(.4, Math.min(2.5, next));
    const rect = viewport.getBoundingClientRect();
    const x = anchor ? anchor.x - rect.left : 0;
    const y = anchor ? anchor.y - rect.top : 0;
    const contentX = (viewport.scrollLeft + x) / old;
    const contentY = (viewport.scrollTop + y) / old;
    pages.style.transform = `scale(${scale})`;
    syncSpace();
    viewport.scrollLeft = contentX * scale - x;
    viewport.scrollTop = contentY * scale - y;
    value.textContent = Math.round(scale * 100) + '%';
  }
  function fit() {
    const page = pages.querySelector('.page');
    if (!page) return;
    const available = Math.max(200, viewport.clientWidth - 24);
    setZoom(Math.min(1, available / page.offsetWidth), {x:viewport.getBoundingClientRect().left,y:viewport.getBoundingClientRect().top});
    viewport.scrollTop = 0; viewport.scrollLeft = 0;
  }
  toolbar.addEventListener('click', e => {
    const btn = e.target.closest('button[data-zoom]'); if (!btn) return;
    const action = btn.dataset.zoom;
    if (action === 'in') setZoom(scale + .1);
    else if (action === 'out') setZoom(scale - .1);
    else if (action === 'fit') fit();
    else setZoom(1);
  });
  viewport.addEventListener('wheel', e => {
    if (!desktop() || !(e.ctrlKey || e.metaKey)) return;
    e.preventDefault(); setZoom(scale * (e.deltaY < 0 ? 1.08 : 1/1.08), {x:e.clientX,y:e.clientY});
  }, {passive:false});
  // Touch pinch/pan is enabled independently of the responsive layout breakpoint.
  // This matters when Android Chrome requests the desktop site: layout is desktop,
  // but the input device is still a touchscreen.
  const touchPointers = new Map();
  let pinchStartDistance = 0;
  let pinchStartScale = 1;
  let pinchAnchor = null;
  let lastTouchPoint = null;
  const midPoint = (a,b) => ({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  const pointDistance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  viewport.addEventListener('pointerdown', e => {
    if (!desktop() || e.pointerType !== 'touch') return;
    e.preventDefault();
    viewport.setPointerCapture?.(e.pointerId);
    touchPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if (touchPointers.size === 2) {
      const pts = [...touchPointers.values()];
      pinchStartDistance = pointDistance(pts[0],pts[1]);
      pinchStartScale = scale;
      pinchAnchor = midPoint(pts[0],pts[1]);
      lastTouchPoint = null;
    } else if (touchPointers.size === 1) {
      lastTouchPoint = {x:e.clientX,y:e.clientY};
    }
  }, {passive:false});
  viewport.addEventListener('pointermove', e => {
    if (!desktop() || e.pointerType !== 'touch' || !touchPointers.has(e.pointerId)) return;
    e.preventDefault();
    touchPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if (touchPointers.size >= 2 && pinchStartDistance > 0 && pinchAnchor) {
      const pts = [...touchPointers.values()].slice(0,2);
      const center = midPoint(pts[0],pts[1]);
      setZoom(pinchStartScale * pointDistance(pts[0],pts[1]) / pinchStartDistance, pinchAnchor);
      viewport.scrollLeft += pinchAnchor.x-center.x;
      viewport.scrollTop += pinchAnchor.y-center.y;
      pinchAnchor = center;
    } else if (touchPointers.size === 1 && lastTouchPoint) {
      const next = {x:e.clientX,y:e.clientY};
      viewport.scrollLeft -= next.x-lastTouchPoint.x;
      viewport.scrollTop -= next.y-lastTouchPoint.y;
      lastTouchPoint = next;
    }
  }, {passive:false});
  function finishTouch(e) {
    touchPointers.delete(e.pointerId);
    if (touchPointers.size < 2) { pinchStartDistance = 0; pinchAnchor = null; }
    lastTouchPoint = touchPointers.size === 1 ? [...touchPointers.values()][0] : null;
  }
  viewport.addEventListener('pointerup',finishTouch);
  viewport.addEventListener('pointercancel',finishTouch);
  viewport.addEventListener('lostpointercapture',finishTouch);
  const observer = new MutationObserver(() => { syncSpace(); });
  observer.observe(pages,{childList:true,subtree:true});
  window.addEventListener('resize', () => { if (!desktop()) { pages.style.transform=''; scale=1; } syncSpace(); value.textContent=Math.round(scale*100)+'%'; });
  syncSpace();
})();
