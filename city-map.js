/* BUILD 0.5.514 — report real city-map image download progress. */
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
  const statusLabel = document.getElementById('cityMapStatusLabel');
  const loadingTrack = document.getElementById('cityMapLoadingTrack');
  const loadingFill = document.getElementById('cityMapLoadingFill');
  const retryButton = document.getElementById('cityMapRetry');
  const markerLayer = document.getElementById('cityMapMarkerLayer');
  const vectorUnderlay = document.getElementById('cityMapVectorUnderlay');
  const locationButton = document.getElementById('cityMapLocationButton');
  const routeButton = document.getElementById('cityMapRouteButton');
  const locationPanel = document.getElementById('cityMapLocationPanel');
  const locationPanelTitle = document.getElementById('cityMapLocationTitle');
  const locationPanelBack = document.getElementById('cityMapLocationBack');
  const locationPanelClose = document.getElementById('cityMapLocationClose');
  const locationPanelList = document.getElementById('cityMapLocationList');
  const SVG_NS = 'http://www.w3.org/2000/svg';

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
  let mapRequest = null;
  let mapObjectUrl = '';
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
      status.hidden = !message;
      if (statusLabel) statusLabel.textContent = message;
      else status.textContent = message;
    }
    if (retryButton) retryButton.hidden = !canRetry;
    if (loadingTrack) loadingTrack.hidden = !imageLoading || canRetry;
    if (!imageLoading && loadingFill) loadingFill.style.width = '0%';
  }

  function updateDownloadProgress(loaded, total) {
    if (!loadingTrack || !loadingFill || !total) {
      if (loadingTrack) loadingTrack.removeAttribute('aria-valuenow');
      return;
    }
    const percent = Math.max(0, Math.min(100, Math.round((loaded / total) * 100)));
    loadingFill.style.width = percent + '%';
    loadingTrack.setAttribute('aria-valuenow', String(percent));
    if (statusLabel) statusLabel.textContent = 'LOADING CITY MAP DATA… ' + percent + '%';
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

    if (vectorUnderlay) {
      vectorUnderlay.style.width = (dimensions.width * scale * 1.65) + 'px';
      vectorUnderlay.style.height = (dimensions.height * scale * 1.65) + 'px';
      vectorUnderlay.style.transform = cityImage.style.transform;
    }

    if (markerLayer) {
      markerLayer.style.width = (dimensions.width * scale) + 'px';
      markerLayer.style.height = (dimensions.height * scale) + 'px';
      markerLayer.style.transform = cityImage.style.transform;
      const routeLine = markerLayer.querySelector('.city-map-route-line');
      if (routeLine) {
        const dash = Math.max(1.6, scale * 3.2);
        routeLine.setAttribute('stroke-dasharray', dash + ' ' + (dash * 0.72));
      }
    }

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
        if (pendingMapLocation) {
          const pending = pendingMapLocation;
          pendingMapLocation = null;
          focusMapLocation(pending);
        }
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
    if (mapRequest) mapRequest.abort();
    const request = new XMLHttpRequest();
    mapRequest = request;
    request.open('GET', source, true);
    request.responseType = 'blob';
    request.onprogress = event => {
      if (mapRequest !== request) return;
      updateDownloadProgress(event.loaded, event.lengthComputable ? event.total : 0);
    };
    request.onload = () => {
      if (mapRequest !== request) return;
      mapRequest = null;
      if (request.status < 200 || request.status >= 300 || !request.response || !request.response.size) {
        handleImageError();
        return;
      }
      if (mapObjectUrl) URL.revokeObjectURL(mapObjectUrl);
      mapObjectUrl = URL.createObjectURL(request.response);
      cityImage.loading = 'eager';
      cityImage.decoding = 'async';
      cityImage.src = mapObjectUrl;
    };
    request.onerror = () => {
      if (mapRequest !== request) return;
      mapRequest = null;
      handleImageError();
    };
    request.onabort = () => {
      if (mapRequest === request) mapRequest = null;
    };
    request.send();
  }

  function retrySource() {
    const separator = IMAGE_SOURCE.includes('?') ? '&' : '?';
    return IMAGE_SOURCE + separator + 'retry=' + retryCount + '-' + Date.now();
  }

  function handleImageError() {
    if (mapRequest) {
      const request = mapRequest;
      mapRequest = null;
      request.abort();
    }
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
    closeLocationPanel();
    requestImage();
    loadMapLocationData().catch(() => {});
    if (imageReady) requestAnimationFrame(() => {
      paint();
      if (pendingMapLocation) {
        const pending = pendingMapLocation;
        pendingMapLocation = null;
        focusMapLocation(pending);
      }
    });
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

  // Sector-based location finder. Coordinates are normalised against the source
  // image and the SVG marker layer shares the image's exact size and transform.
  let mapLocationData = null;
  let mapLocationRequest = null;
  let activeLocationSector = null;
  let selectedMapLocation = null;
  let routeToHeadquarters = false;
  let pendingMapLocation = null;

  function svgNode(name, attributes = {}) {
    const node = document.createElementNS(SVG_NS, name);
    Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, String(value)));
    return node;
  }

  function drawSelectedLocation(location) {
    if (!markerLayer || !imageReady || !location) return;
    const width = cityImage.naturalWidth;
    const height = cityImage.naturalHeight;
    const cx = clamp(Number(location.x) || 0.5, 0.01, 0.99) * width;
    const cy = clamp(Number(location.y) || 0.5, 0.01, 0.99) * height;
    const dotRadius = Math.max(width * 0.0022 + 4, 34 / Math.max(scale, 0.01));
    const haloRadius = width * 0.0046;
    markerLayer.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    markerLayer.setAttribute('preserveAspectRatio', 'none');
    markerLayer.replaceChildren();

    if (routeToHeadquarters && mapLocationData && Array.isArray(mapLocationData.groups)) {
      const headquarters = mapLocationData.groups.find(group => group.name === 'LAPD Headquarters');
      if (headquarters) {
        // Keep LAPD Headquarters independent of sector calibration: move its
        // marker exactly 4px right and 50px up on the source map image.
        const hqX = clamp(Number(headquarters.x) || 0.5, 0.01, 0.99) * width + 4;
        const hqY = clamp(Number(headquarters.y) || 0.5, 0.01, 0.99) * height - 50;
        const hqHoleMask = svgNode('mask', {
          id: 'city-map-hq-hole-mask',
          maskUnits: 'userSpaceOnUse',
          x: 0, y: 0, width, height
        });
        hqHoleMask.append(
          svgNode('rect', { x: 0, y: 0, width, height, fill: '#fff' }),
          svgNode('circle', { cx: hqX, cy: hqY, r: 24 / Math.max(scale, 0.01), fill: '#000' })
        );
        const hqDefs = svgNode('defs');
        hqDefs.append(hqHoleMask);
        const routeOverlay = svgNode('g', { class: 'city-map-route-overlay' });
        const routeDx = hqX - cx;
        const routeDy = hqY - cy;
        const routeLength = Math.hypot(routeDx, routeDy);
        const normalX = routeLength ? -routeDy / routeLength : 0;
        const normalY = routeLength ? routeDx / routeLength : 0;
        // One or two shallow, deliberate bends keep the route from looking like
        // a ruler-straight connector. SVG miter joins keep each corner crisp.
        const bendCount = routeLength > width * 0.24 ? 2 : 1;
        const bendOffset = Math.min(routeLength * 0.035, width * 0.012);
        const routePoints = [{ x: cx, y: cy }];
        for (let i = 1; i <= bendCount; i += 1) {
          const fraction = i / (bendCount + 1);
          routePoints.push({
            x: cx + routeDx * fraction + normalX * bendOffset,
            y: cy + routeDy * fraction + normalY * bendOffset
          });
        }
        routePoints.push({ x: hqX, y: hqY });
        const routePath = routePoints.map((point, index) =>
          (index ? 'L ' : 'M ') + point.x.toFixed(1) + ' ' + point.y.toFixed(1)
        ).join(' ');
        const maximumRouteLength = (mapLocationData.locations || []).reduce((maximum, candidate) => {
          const candidateX = (Number(candidate.x) || 0.5) * width;
          const candidateY = (Number(candidate.y) || 0.5) * height;
          return Math.max(maximum, Math.hypot(hqX - candidateX, hqY - candidateY));
        }, routeLength);
        const etaMinutes = clamp(Math.ceil((routeLength / Math.max(maximumRouteLength, 1)) * 10), 1, 10);
        const labelPoint = routePoints[Math.floor(routePoints.length / 2)];
        const etaTextValue = 'ETA ' + etaMinutes + ' MIN';
        const etaFontSize = width * 0.0125;
        const labelHeight = etaFontSize * 1.42;
        const labelWidth = etaTextValue.length * etaFontSize * 0.66 + etaFontSize * 0.7;
        const labelX = clamp(labelPoint.x - labelWidth / 2, width * 0.01, width - labelWidth - width * 0.01);
        const labelY = clamp(labelPoint.y - labelHeight * 1.1, labelHeight, height - labelHeight);
        const etaLabel = svgNode('g', { class: 'city-map-route-eta' });
        const etaText = svgNode('text', {
          x: labelX + labelWidth / 2,
          y: labelY + labelHeight / 2,
          'font-size': etaFontSize,
          'dominant-baseline': 'central',
          'text-anchor': 'middle'
        });
        etaText.textContent = etaTextValue;
        etaLabel.append(
          svgNode('rect', { x: labelX, y: labelY, width: labelWidth, height: labelHeight, rx: 0 }),
          etaText
        );
        routeOverlay.append(
          svgNode('path', {
            d: routePath,
            class: 'city-map-route-line',
            'stroke-dasharray': (Math.max(1.6, scale * 3.2)) + ' ' + (Math.max(1.6, scale * 3.2) * 0.72),
            'stroke-linejoin': 'miter',
            'stroke-linecap': 'butt'
          }),
          etaLabel,
          svgNode('circle', { cx: hqX, cy: hqY, r: dotRadius, class: 'city-map-route-destination', mask: 'url(#city-map-hq-hole-mask)' })
        );
        markerLayer.append(hqDefs, routeOverlay);
      }
    }

    const marker = svgNode('g', { class: 'city-map-selected-marker' });
    const holeRadius = 24 / Math.max(scale, 0.01);
    const markerDefs = svgNode('defs');
    const holeMask = svgNode('mask', {
      id: 'city-map-marker-hole-mask',
      maskUnits: 'userSpaceOnUse',
      x: 0,
      y: 0,
      width,
      height
    });
    holeMask.append(
      svgNode('rect', { x: 0, y: 0, width, height, fill: '#fff' }),
      svgNode('circle', { cx, cy, r: holeRadius, fill: '#000' })
    );
    markerDefs.append(holeMask);
    marker.append(
      markerDefs,
      svgNode('circle', { cx, cy, r: dotRadius, class: 'city-map-marker-dot', mask: 'url(#city-map-marker-hole-mask)' }),
    );

    if (!location.mapLabelPresent) {
      const labelFont = width * 0.0092;
      const labelHeight = labelFont * 1.7;
      const labelWidth = Math.max(width * 0.105, String(location.name).length * labelFont * 0.68 + labelFont * 1.6);
      const putRight = cx < width * 0.66;
      const labelX = clamp(
        putRight ? cx + haloRadius * 1.45 : cx - haloRadius * 1.45 - labelWidth,
        width * 0.008,
        width - labelWidth - width * 0.008
      );
      const labelY = clamp(cy - labelHeight * 0.5, labelHeight * 0.55, height - labelHeight * 0.55);
      const label = svgNode('g', { class: 'city-map-marker-label' });
      label.append(
        svgNode('rect', {
          x: labelX, y: labelY - labelHeight * 0.55,
          width: labelWidth, height: labelHeight, rx: 0
        })
      );
      const textNode = svgNode('text', {
        x: labelX + labelFont * 0.75,
        y: labelY + labelFont * 0.29,
        'font-size': labelFont
      });
      textNode.textContent = String(location.name).toUpperCase();
      label.append(textNode);
      marker.append(label);
    }

    markerLayer.append(marker);
  }


  function closeLocationPanel() {
    if (locationPanel) locationPanel.hidden = true;
    locationButton?.setAttribute('aria-expanded', 'false');
    activeLocationSector = null;
  }

  function showLocationPanelMessage(message) {
    if (!locationPanelList) return;
    locationPanelList.replaceChildren();
    const note = document.createElement('p');
    note.className = 'city-map-location-message';
    note.textContent = message;
    locationPanelList.append(note);
  }

  function loadMapLocationData() {
    if (mapLocationData) return Promise.resolve(mapLocationData);
    if (mapLocationRequest) return mapLocationRequest;
    mapLocationRequest = fetch('./data/map-locations.json?build=05505')
      .then(response => {
        if (!response.ok) throw new Error('Location index unavailable');
        return response.json();
      })
      .then(data => {
        if (!data || !Array.isArray(data.sectors) || !Array.isArray(data.locations)) {
          throw new Error('Location index has an invalid structure');
        }
        mapLocationData = data;
        return data;
      })
      .catch(error => {
        mapLocationRequest = null;
        throw error;
      });
    return mapLocationRequest;
  }

  function renderMapSectors() {
    if (!locationPanelList || !mapLocationData) return;
    activeLocationSector = null;
    locationPanelTitle.textContent = 'SELECT SECTOR';
    locationPanelBack.hidden = true;
    locationPanelList.replaceChildren();
    mapLocationData.sectors.forEach(sector => {
      const option = document.createElement('button');
      option.type = 'button';
      option.className = 'city-map-location-option city-map-sector-option';
      option.textContent = sector.name;
      option.addEventListener('click', () => renderMapSectorLocations(sector.id));
      locationPanelList.append(option);
    });
  }

  function renderMapSectorLocations(sectorId) {
    if (!locationPanelList || !mapLocationData) return;
    const sector = mapLocationData.sectors.find(item => item.id === sectorId);
    if (!sector) return;
    activeLocationSector = sectorId;
    locationPanelTitle.textContent = sector.name.toUpperCase();
    locationPanelBack.hidden = false;
    locationPanelList.replaceChildren();
    mapLocationData.locations
      .filter(location => location.sectorId === sectorId)
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
      .forEach(location => {
        const option = document.createElement('button');
        option.type = 'button';
        option.className = 'city-map-location-option';
        option.textContent = location.name;
        option.addEventListener('click', () => focusMapLocation(location));
        locationPanelList.append(option);
      });
    if (!locationPanelList.childElementCount) showLocationPanelMessage('NO LOCATIONS RECORDED');
  }

  async function openLocationPanel() {
    if (!locationPanel) return;
    locationPanel.hidden = false;
    locationButton?.setAttribute('aria-expanded', 'true');
    showLocationPanelMessage('LOADING LOCATION INDEX…');
    try {
      await loadMapLocationData();
      if (locationPanel.hidden) return;
      renderMapSectors();
    } catch (_) {
      showLocationPanelMessage('LOCATION INDEX UNAVAILABLE · TRY AGAIN');
    }
  }

  function focusMapLocation(location) {
    if (!imageReady) {
      pendingMapLocation = location;
      closeLocationPanel();
      setStatus('LOADING CITY MAP DATA…');
      requestImage();
      return;
    }
    pendingMapLocation = null;
    selectedMapLocation = location;
    routeToHeadquarters = false;
    if (routeButton) {
      routeButton.hidden = false;
      routeButton.textContent = 'PLAN ROUTE';
      routeButton.setAttribute('aria-pressed', 'false');
    }
    drawSelectedLocation(location);
    closeLocationPanel();

    const dimensions = geometry();
    if (!dimensions) return;
    const targetScale = Math.max(scale, 4.0);
    const nextX = -(location.x - 0.5) * dimensions.width * targetScale;
    const nextY = -(location.y - 0.5) * dimensions.height * targetScale;
    transition(targetScale, nextX, nextY, dimensions.rect.width / 2, dimensions.rect.height / 2);
  }

  locationButton?.addEventListener('click', event => {
    event.preventDefault();
    event.stopPropagation();
    if (locationPanel && !locationPanel.hidden) {
      closeLocationPanel();
      return;
    }
    openLocationPanel();
  });
  routeButton?.addEventListener('click', () => {
    if (!selectedMapLocation || !imageReady) return;
    routeToHeadquarters = !routeToHeadquarters;
    // Explicitly discard all route-only SVG effects before rebuilding the marker
    // layer. This prevents a destination glow/filter from lingering after CLEAR ROUTE.
    if (!routeToHeadquarters) {
      markerLayer?.querySelectorAll('.city-map-route-overlay').forEach(node => node.remove());
    }
    drawSelectedLocation(selectedMapLocation);
    routeButton.textContent = routeToHeadquarters ? 'CLEAR ROUTE' : 'PLAN ROUTE';
    routeButton.setAttribute('aria-pressed', routeToHeadquarters ? 'true' : 'false');
    if (routeToHeadquarters && mapLocationData && Array.isArray(mapLocationData.groups)) {
      const headquarters = mapLocationData.groups.find(group => group.name === 'LAPD Headquarters');
      const dimensions = geometry();
      if (headquarters && dimensions) {
        const dx = Math.abs(Number(headquarters.x) - Number(selectedMapLocation.x)) * dimensions.width;
        const dy = Math.abs(Number(headquarters.y) - Number(selectedMapLocation.y)) * dimensions.height;
        const targetScale = clamp(Math.min(
          (dimensions.rect.width * 0.72) / Math.max(dx, 1),
          (dimensions.rect.height * 0.72) / Math.max(dy, 1)
        ), MIN_ZOOM, MAX_ZOOM);
        const midpointX = (Number(headquarters.x) + Number(selectedMapLocation.x)) / 2;
        const midpointY = (Number(headquarters.y) + Number(selectedMapLocation.y)) / 2;
        const nextX = -(midpointX - 0.5) * dimensions.width * targetScale;
        const nextY = -(midpointY - 0.5) * dimensions.height * targetScale;
        transition(targetScale, nextX, nextY, dimensions.rect.width / 2, dimensions.rect.height / 2);
      }
    }
  });
  locationPanelBack?.addEventListener('click', renderMapSectors);
  locationPanelClose?.addEventListener('click', closeLocationPanel);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && locationPanel && !locationPanel.hidden) closeLocationPanel();
  });

  if (markerLayer) {
    markerLayer.style.width = '0px';
    markerLayer.style.height = '0px';
  }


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

    const hasZoomChange = Math.abs(targetScale - startScale) > 0.001;
    const zoomingIn = targetScale > startScale;
    if (hasZoomChange && target) {
      target.style.left = clamp(focusX, 0, cityStage.clientWidth) + 'px';
      target.style.top = clamp(focusY, 0, cityStage.clientHeight) + 'px';
      target.style.width = '78%';
      target.style.height = '68%';
      target.style.transform = 'translate(-50%,-50%) scale(' + (zoomingIn ? 1 : 0.28) + ')';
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
      if (target && hasZoomChange) {
        const targetScaleFactor = zoomingIn ? 1 - 0.72 * progress : 0.28 + 0.72 * progress;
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
    if (!imageReady || event.target.closest?.('button') || event.target.closest?.('.city-map-editor-location')) return;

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
