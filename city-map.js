/* BUILD 0.5.485 — high-resolution map sizing, reliable image lifecycle and resilient pointer gestures. */
(() => {
  'use strict';

  const cityStage = document.getElementById('cityMapStage');
  const cityImage = document.getElementById('cityMapImage');
  if (!cityStage || !cityImage) return;

  const target = document.getElementById('cityMapTarget');
  const flash = document.getElementById('cityMapFlash');
  const readout = document.getElementById('cityMapReadout');
  const zoomInButton = document.getElementById('cityMapZoomIn');
  const zoomOutButton = document.getElementById('cityMapZoomOut');
  const resetButton = document.getElementById('cityMapReset');
  const status = document.getElementById('cityMapStatus');
  const retryButton = document.getElementById('cityMapRetry');

  const MIN_ZOOM = 1.6;
  const MAX_ZOOM = 10;
  const IMAGE_SOURCE = cityImage.dataset.src || '';
  const activePointers = new Map();

  let scale = MIN_ZOOM;
  let x = 0;
  let y = 0;
  let imageReady = false;
  let imageLoading = false;
  let retryCount = 0;
  let retryTimer = 0;
  let transitionTimer = 0;
  let transitionBusy = false;
  let down = null;
  let moved = false;
  let multiPointerGesture = false;
  let pinchStartDistance = 0;
  let pinchStartScale = 1;
  let pinchStartX = 0;
  let pinchStartY = 0;
  let pinchCenterX = 0;
  let pinchCenterY = 0;

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const mapIsActive = () => document.getElementById('view-player-city-map')?.classList.contains('active');

  function setStatus(message, canRetry = false) {
    if (status) {
      status.textContent = message;
      status.hidden = !message;
    }
    if (retryButton) retryButton.hidden = !canRetry;
  }

  function geometry() {
    const rect = cityStage.getBoundingClientRect();
    const imageWidth = cityImage.naturalWidth;
    const imageHeight = cityImage.naturalHeight;
    if (!rect.width || !rect.height || !imageWidth || !imageHeight) return null;

    const fit = Math.min(rect.width / imageWidth, rect.height / imageHeight);
    return {
      rect,
      width: imageWidth * fit,
      height: imageHeight * fit
    };
  }

  function limits(dimensions = geometry()) {
    if (!dimensions) return { x: 0, y: 0 };
    return {
      x: Math.max(0, (dimensions.width * scale - dimensions.rect.width) / 2),
      y: Math.max(0, (dimensions.height * scale - dimensions.rect.height) / 2)
    };
  }

  function constrain() {
    const bounds = limits();
    x = clamp(x, -bounds.x, bounds.x);
    y = clamp(y, -bounds.y, bounds.y);
  }

  function paint() {
    if (!imageReady) return;
    const dimensions = geometry();
    if (!dimensions) return;

    constrain();

    // Resize the actual image element at each zoom level. Scaling a translated GPU
    // layer can blur fine map labels on mobile; sizing it directly keeps the
    // browser sampling the full-resolution source instead.
    cityImage.style.width = (dimensions.width * scale) + 'px';
    cityImage.style.height = (dimensions.height * scale) + 'px';
    cityImage.style.transform =
      'translate3d(calc(-50% + ' + x + 'px),calc(-50% + ' + y + 'px),0)';

    if (readout) readout.textContent = 'ZOOM ' + scale.toFixed(1) + '×';
    if (zoomInButton) zoomInButton.hidden = scale >= MAX_ZOOM - 0.001;
    if (zoomOutButton) zoomOutButton.hidden = scale <= MIN_ZOOM + 0.001;
  }

  function clearPointerState() {
    activePointers.clear();
    down = null;
    moved = false;
    multiPointerGesture = false;
    pinchStartDistance = 0;
  }

  function cancelTransition() {
    if (transitionTimer) {
      clearTimeout(transitionTimer);
      transitionTimer = 0;
    }
    transitionBusy = false;
    target?.classList.remove('active');
    if (target) target.style.transform = 'translate(-50%,-50%)';
    flash?.classList.remove('flicker');
  }

  function finishImageLoad() {
    imageLoading = false;
    imageReady = cityImage.complete && cityImage.naturalWidth > 0;
    if (!imageReady) {
      handleImageError();
      return;
    }

    retryCount = 0;
    setStatus('');
    if (mapIsActive()) {
      requestAnimationFrame(() => {
        paint();
        if (typeof cityImage.decode === 'function') cityImage.decode().then(paint).catch(paint);
      });
    }
  }

  function assignImageSource(source) {
    if (!source) {
      setStatus('MAP IMAGE SOURCE NOT CONFIGURED', true);
      return;
    }
    imageLoading = true;
    imageReady = false;
    setStatus('LOADING CITY MAP DATA…');
    cityImage.loading = 'eager';
    cityImage.decoding = 'async';
    cityImage.fetchPriority = 'high';
    cityImage.src = source;
  }

  function retrySource() {
    const separator = IMAGE_SOURCE.includes('?') ? '&' : '?';
    return IMAGE_SOURCE + separator + 'retry=' + retryCount + '-' + Date.now();
  }

  function handleImageError() {
    imageLoading = false;
    imageReady = false;
    if (retryTimer) return;

    if (retryCount < 2) {
      retryCount += 1;
      setStatus('MAP DATA INTERRUPTED · RETRYING ' + retryCount + '/2');
      retryTimer = setTimeout(() => {
        retryTimer = 0;
        assignImageSource(retrySource());
      }, 550 * retryCount);
    } else {
      setStatus('MAP DATA UNAVAILABLE · RETRY THE CONNECTION', true);
    }
  }

  function requestImage() {
    if (!IMAGE_SOURCE) {
      setStatus('MAP IMAGE SOURCE NOT CONFIGURED', true);
      return;
    }

    cityImage.loading = 'eager';
    cityImage.decoding = 'async';
    cityImage.fetchPriority = 'high';

    if (cityImage.complete && cityImage.naturalWidth > 0) {
      finishImageLoad();
      return;
    }
    if (retryTimer) return;
    if (imageLoading && !cityImage.complete) {
      setStatus('LOADING CITY MAP DATA…');
      return;
    }
    if (!cityImage.getAttribute('src')) {
      assignImageSource(IMAGE_SOURCE);
      return;
    }
    if (cityImage.complete && cityImage.naturalWidth === 0) {
      handleImageError();
      return;
    }

    imageLoading = true;
    setStatus('LOADING CITY MAP DATA…');
  }

  cityImage.addEventListener('load', finishImageLoad);
  cityImage.addEventListener('error', handleImageError);

  function activateMap() {
    clearPointerState();
    cancelTransition();
    requestImage();
    if (imageReady) requestAnimationFrame(paint);
  }

  window.addEventListener('citymap:activate', activateMap);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelTransition();
      clearPointerState();
    } else if (mapIsActive()) {
      activateMap();
    }
  });
  window.addEventListener('pagehide', () => {
    cancelTransition();
    clearPointerState();
  });
  window.addEventListener('pageshow', () => {
    if (mapIsActive()) activateMap();
  });
  window.addEventListener('resize', paint);

  if (typeof ResizeObserver !== 'undefined') {
    const mapResizeObserver = new ResizeObserver(() => {
      if (imageReady) paint();
    });
    mapResizeObserver.observe(cityStage);
  }

  function transition(nextScale, nextX, nextY, focusX, focusY) {
    if (!imageReady) return;
    cancelTransition();

    const startScale = scale;
    const startX = x;
    const startY = y;
    const targetScale = clamp(nextScale, MIN_ZOOM, MAX_ZOOM);
    const ratio = Math.max(targetScale, startScale) / Math.max(0.001, Math.min(targetScale, startScale));
    const stages = clamp(Math.ceil(Math.log(ratio) / Math.log(1.35)), 2, 5);
    let stage = 0;
    transitionBusy = true;

    if (targetScale > startScale + 0.001 && target) {
      target.style.left = clamp(focusX, 0, cityStage.clientWidth) + 'px';
      target.style.top = clamp(focusY, 0, cityStage.clientHeight) + 'px';
      target.style.width = '78%';
      target.style.height = '68%';
      target.style.transform = 'translate(-50%,-50%) scale(1)';
      target.classList.add('active');
    }

    if (flash) {
      flash.classList.remove('flicker');
      void flash.offsetWidth;
      flash.classList.add('flicker');
    }

    const step = () => {
      stage += 1;
      const progress = stage / stages;
      scale = startScale + (targetScale - startScale) * progress;
      x = startX + (nextX - startX) * progress;
      y = startY + (nextY - startY) * progress;
      if (target && targetScale > startScale + 0.001) {
        const targetScaleFactor = 1 - 0.72 * progress;
        target.style.transform = 'translate(-50%,-50%) scale(' + targetScaleFactor + ')';
      }
      paint();

      if (stage < stages) {
        transitionTimer = setTimeout(step, 160);
        return;
      }

      scale = targetScale;
      x = nextX;
      y = nextY;
      paint();
      target?.classList.remove('active');
      if (target) target.style.transform = 'translate(-50%,-50%)';
      flash?.classList.remove('flicker');
      transitionBusy = false;
      transitionTimer = 0;
    };

    transitionTimer = setTimeout(step, 160);
  }

  function zoomAt(clientX, clientY, factor) {
    if (!imageReady) return;
    const dimensions = geometry();
    if (!dimensions) return;
    const rect = dimensions.rect;
    const px = clientX - rect.left - rect.width / 2;
    const py = clientY - rect.top - rect.height / 2;
    const nextScale = clamp(scale * factor, MIN_ZOOM, MAX_ZOOM);
    if (Math.abs(nextScale - scale) < 0.001) return;

    const ratio = nextScale / scale;
    const nextX = px - (px - x) * ratio;
    const nextY = py - (py - y) * ratio;
    transition(nextScale, nextX, nextY, clientX - rect.left, clientY - rect.top);
  }

  cityStage.addEventListener('pointerdown', event => {
    if (!imageReady || event.target.closest?.('button')) return;

    cancelTransition();
    try {
      cityStage.setPointerCapture(event.pointerId);
    } catch (_) {}

    activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (activePointers.size === 1) {
      moved = false;
      multiPointerGesture = false;
      down = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        mapX: x,
        mapY: y
      };
    } else if (activePointers.size === 2) {
      multiPointerGesture = true;
      const points = [...activePointers.values()];
      pinchStartDistance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
      pinchStartScale = scale;
      pinchStartX = x;
      pinchStartY = y;
      pinchCenterX = (points[0].x + points[1].x) / 2;
      pinchCenterY = (points[0].y + points[1].y) / 2;
      down = null;
    }
  });

  cityStage.addEventListener('pointermove', event => {
    if (!activePointers.has(event.pointerId) || !imageReady) return;
    activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (activePointers.size === 2) {
      const points = [...activePointers.values()];
      const distance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
      if (pinchStartDistance > 0) {
        const nextScale = clamp(pinchStartScale * distance / pinchStartDistance, MIN_ZOOM, MAX_ZOOM);
        const rect = cityStage.getBoundingClientRect();
        const px = pinchCenterX - rect.left - rect.width / 2;
        const py = pinchCenterY - rect.top - rect.height / 2;
        const ratio = nextScale / pinchStartScale;
        scale = nextScale;
        x = px - (px - pinchStartX) * ratio;
        y = py - (py - pinchStartY) * ratio;
        moved = true;
        paint();
      }
      return;
    }

    if (down && down.id === event.pointerId) {
      const dx = event.clientX - down.x;
      const dy = event.clientY - down.y;
      if (Math.abs(dx) + Math.abs(dy) > 7) moved = true;
      if (moved) {
        x = down.mapX + dx;
        y = down.mapY + dy;
        paint();
      }
    }
  });

  function endPointer(event, allowTap) {
    if (!activePointers.has(event.pointerId)) return;
    activePointers.delete(event.pointerId);

    if (activePointers.size === 0) {
      const shouldZoom = allowTap && imageReady && down && down.id === event.pointerId &&
        !moved && !multiPointerGesture;
      clearPointerState();
      if (shouldZoom) zoomAt(event.clientX, event.clientY, 2.15);
      return;
    }

    if (activePointers.size === 1) {
      const [remainingId, point] = activePointers.entries().next().value;
      down = {
        id: remainingId,
        x: point.x,
        y: point.y,
        mapX: x,
        mapY: y
      };
    }
  }

  cityStage.addEventListener('pointerup', event => endPointer(event, true));
  cityStage.addEventListener('pointercancel', event => endPointer(event, false));
  cityStage.addEventListener('lostpointercapture', event => endPointer(event, false));

  cityStage.addEventListener('wheel', event => {
    if (!imageReady) return;
    event.preventDefault();
    zoomAt(event.clientX, event.clientY, event.deltaY < 0 ? 1.2 : 0.84);
  }, { passive: false });

  function stageCenter() {
    const rect = cityStage.getBoundingClientRect();
    return [rect.left + rect.width / 2, rect.top + rect.height / 2];
  }

  zoomInButton?.addEventListener('click', event => {
    event.preventDefault();
    event.stopPropagation();
    const [centerX, centerY] = stageCenter();
    zoomAt(centerX, centerY, 1.5);
  });

  zoomOutButton?.addEventListener('click', event => {
    event.preventDefault();
    event.stopPropagation();
    const [centerX, centerY] = stageCenter();
    zoomAt(centerX, centerY, 0.67);
  });

  resetButton?.addEventListener('click', event => {
    event.preventDefault();
    event.stopPropagation();
    const rect = cityStage.getBoundingClientRect();
    transition(MIN_ZOOM, 0, 0, rect.width / 2, rect.height / 2);
  });

  retryButton?.addEventListener('click', event => {
    event.preventDefault();
    event.stopPropagation();
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = 0;
    }
    retryCount = 0;
    assignImageSource(retrySource());
  });

  if (mapIsActive()) activateMap();
})();
