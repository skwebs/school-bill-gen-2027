(() => {
  const viewport = document.getElementById("billPreviewViewport");
  const pages = document.getElementById("pages");
  if (!viewport || !pages) return;

  let scale = 1;
  let startDistance = 0;
  let startScale = 1;
  let pinchCenter = null;
  let lastTapAt = 0;
  let lastTapX = 0;
  let lastTapY = 0;
  let lastPanPoint = null;
  const pointers = new Map();
  const spacer = document.createElement("div");
  spacer.id = "billPreviewZoomSpacer";
  spacer.setAttribute("aria-hidden", "true");
  viewport.appendChild(spacer);

  const isMobile = () => window.matchMedia("(max-width:700px)").matches;
  const point = event => ({ x:event.clientX, y:event.clientY });
  const midpoint = (a,b) => ({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  const distance = (a,b) => Math.hypot(b.x-a.x,b.y-a.y);
  const currentSize = () => ({
    width: Math.max(pages.scrollWidth, pages.offsetWidth),
    height: Math.max(pages.scrollHeight, pages.offsetHeight)
  });

  function updateScrollSpace() {
    const size = currentSize();
    spacer.style.display = (isMobile() && scale > 1.001) ? "block" : "none";
    spacer.style.width = `${Math.ceil(size.width * scale)}px`;
    spacer.style.height = `${Math.max(0, Math.ceil(size.height * scale) - size.height)}px`;
  }

  function applyScale(nextScale, anchor) {
    const oldScale = scale;
    scale = Math.min(2.75, Math.max(0.55, nextScale));
    if (Math.abs(scale-oldScale) < 0.001) return;
    const rect = viewport.getBoundingClientRect();
    const localX = anchor.x - rect.left;
    const localY = anchor.y - rect.top;
    const contentX = (viewport.scrollLeft + localX) / oldScale;
    const contentY = (viewport.scrollTop + localY) / oldScale;
    pages.style.transform = `scale(${scale})`;
    updateScrollSpace();
    viewport.scrollLeft = contentX * scale - localX;
    viewport.scrollTop = contentY * scale - localY;
  }

  function fitScale() {
    const page = pages.querySelector(".page");
    if (!page) return 1;
    return Math.min(1, Math.max(0.5, (viewport.clientWidth - 8) / page.offsetWidth));
  }

  function resetZoom() {
    scale = 1;
    pages.style.transform = "";
    updateScrollSpace();
    viewport.scrollLeft = 0;
    viewport.scrollTop = 0;
  }

  viewport.addEventListener("pointerdown", event => {
    if (!isMobile() || event.pointerType !== "touch") return;
    event.preventDefault();
    viewport.setPointerCapture?.(event.pointerId);
    pointers.set(event.pointerId, point(event));
    if (pointers.size === 2) {
      const pts = [...pointers.values()];
      startDistance = distance(pts[0],pts[1]);
      startScale = scale;
      pinchCenter = midpoint(pts[0],pts[1]);
      lastPanPoint = null;
    } else if (pointers.size === 1) {
      lastPanPoint = point(event);
      const now = Date.now();
      if (now-lastTapAt < 320 && Math.hypot(event.clientX-lastTapX,event.clientY-lastTapY) < 28) {
        const target = Math.abs(scale-1) < 0.04 ? fitScale() : 1;
        applyScale(target, point(event));
        lastTapAt = 0;
        lastPanPoint = null;
      } else {
        lastTapAt = now;
        lastTapX = event.clientX;
        lastTapY = event.clientY;
      }
    }
  }, {passive:false});

  viewport.addEventListener("pointermove", event => {
    if (!isMobile() || !pointers.has(event.pointerId) || event.pointerType !== "touch") return;
    event.preventDefault();
    pointers.set(event.pointerId, point(event));
    if (pointers.size >= 2 && startDistance > 0 && pinchCenter) {
      const pts = [...pointers.values()].slice(0,2);
      const center = midpoint(pts[0],pts[1]);
      applyScale(startScale * distance(pts[0],pts[1]) / startDistance, pinchCenter);
      viewport.scrollLeft += pinchCenter.x-center.x;
      viewport.scrollTop += pinchCenter.y-center.y;
      pinchCenter = center;
    } else if (pointers.size === 1 && lastPanPoint) {
      const next = point(event);
      viewport.scrollLeft -= next.x-lastPanPoint.x;
      viewport.scrollTop -= next.y-lastPanPoint.y;
      lastPanPoint = next;
    }
  }, {passive:false});

  function finishPointer(event) {
    pointers.delete(event.pointerId);
    if (pointers.size < 2) { startDistance = 0; pinchCenter = null; }
    if (pointers.size === 1) lastPanPoint = [...pointers.values()][0];
    else lastPanPoint = null;
  }
  viewport.addEventListener("pointerup", finishPointer);
  viewport.addEventListener("pointercancel", finishPointer);
  viewport.addEventListener("lostpointercapture", finishPointer);

  const observer = new MutationObserver(() => resetZoom());
  observer.observe(pages, {childList:true});
  window.addEventListener("resize", () => { if (!isMobile()) resetZoom(); });
  updateScrollSpace();
})();
