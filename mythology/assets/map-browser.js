"use strict";

(() => {
  const gap = 4;
  const edge = 7;
  const dragThreshold = 5;
  const zoomLimit = 16;
  const africanMainland = ["north-africa", "west-africa", "central-africa", "east-africa", "southern-africa"];

  function overlaps(first, second) {
    return first.left < second.right + gap && first.right + gap > second.left &&
      first.top < second.bottom + gap && first.bottom + gap > second.top;
  }

  function boxAt(left, top, width, height) {
    return { left, top, right: left + width, bottom: top + height };
  }

  function enclosingBox(first, second) {
    return {
      left: Math.min(first.left, second.left), top: Math.min(first.top, second.top),
      right: Math.max(first.right, second.right), bottom: Math.max(first.bottom, second.bottom),
    };
  }

  function visibleControls(stage) {
    const stageBox = stage.getBoundingClientRect();
    return [...stage.querySelectorAll(".map-control, .map-browse-link, .compass, .egyptian-emblem")]
      .filter(control => control.getClientRects().length && !control.hidden)
      .map(control => {
        const rect = control.getBoundingClientRect();
        return boxAt(rect.left - stageBox.left, rect.top - stageBox.top, rect.width, rect.height);
      });
  }

  function labelBox(point, labelWidth, labelHeight, width, height, occupied, allowCallout) {
    const { x, y } = point;
    const clearance = 7;
    const xOffset = Math.min(23, width / 19);
    const positions = [
      [x + clearance, y - labelHeight / 2],
      [x - clearance - labelWidth, y - labelHeight / 2],
      [x - labelWidth / 2, y - clearance - labelHeight],
      [x - labelWidth / 2, y + clearance],
      [x + clearance, y - clearance - labelHeight],
      [x - clearance - labelWidth, y - clearance - labelHeight],
      [x + clearance, y + clearance],
      [x - clearance - labelWidth, y + clearance],
      [x + xOffset, y - labelHeight / 2],
      [x - xOffset - labelWidth, y - labelHeight / 2],
    ];
    if (allowCallout) {
      const rise = labelHeight * 1.9;
      const drop = labelHeight * 1.25;
      positions.push(
        [x + clearance, y - rise],
        [x - clearance - labelWidth, y - rise],
        [x + clearance, y + drop],
        [x - clearance - labelWidth, y + drop],
        [x - labelWidth / 2, y - rise - labelHeight / 2],
        [x - labelWidth / 2, y + drop + labelHeight / 2],
        [x + xOffset * 1.6, y - labelHeight / 2],
        [x - xOffset * 1.6 - labelWidth, y - labelHeight / 2],
      );
      for (const offset of [30, 46, 60]) {
        positions.push(
          [x - labelWidth / 2, y - labelHeight - offset],
          [x - labelWidth / 2, y + offset],
          [x + offset, y - labelHeight / 2],
          [x - labelWidth - offset, y - labelHeight / 2],
          [x + offset, y - labelHeight - offset / 2],
          [x - labelWidth - offset, y - labelHeight - offset / 2],
          [x + offset, y + offset / 2],
          [x - labelWidth - offset, y + offset / 2],
        );
      }
    }
    for (const [left, top] of positions) {
      const box = boxAt(left, top, labelWidth, labelHeight);
      if (box.left >= edge && box.top >= edge && box.right <= width - edge &&
        box.bottom <= height - edge && !occupied.some(item => overlaps(box, item))) return box;
    }
    return null;
  }

  function leader(point, box) {
    const clampedX = Math.min(Math.max(point.x, box.left), box.right);
    const clampedY = Math.min(Math.max(point.y, box.top), box.bottom);
    const deltaX = clampedX - point.x;
    const deltaY = clampedY - point.y;
    const rule = document.createElement("span");
    rule.className = "map-label-leader";
    rule.style.left = point.x + "px";
    rule.style.top = point.y + "px";
    rule.style.width = Math.hypot(deltaX, deltaY) + "px";
    rule.style.transform = "rotate(" + Math.atan2(deltaY, deltaX) + "rad)";
    return rule;
  }

  function marker(point) {
    const dot = document.createElement("span");
    dot.className = "map-label-dot";
    dot.style.left = point.x + "px";
    dot.style.top = point.y + "px";
    return dot;
  }

  function frameBounds(api, id, selectedPoint) {
    const focus = api.bounds(id);
    if (!focus) return null;
    const all = api.bounds(id, { all: true });
    const compact = all.right - all.left <= (focus.right - focus.left) * 1.5 + 20 &&
      all.bottom - all.top <= (focus.bottom - focus.top) * 1.5 + 20;
    let frame = compact ? all : focus;
    if (id === "north-africa") {
      for (const region of africanMainland) {
        const mainland = api.bounds(region, { mainland: true });
        if (mainland) frame = enclosingBox(frame, mainland);
      }
    }
    if (!selectedPoint) return frame;

    const anchor = api.project(selectedPoint.lon, selectedPoint.lat);
    const distant = anchor.x < frame.left - 70 || anchor.x > frame.right + 70 ||
      anchor.y < frame.top - 70 || anchor.y > frame.bottom + 70;
    if (distant) {
      return api.bounds(id, { near: anchor }) ?? boxAt(anchor.x - 8, anchor.y - 8, 16, 16);
    }
    return enclosingBox(frame, boxAt(anchor.x, anchor.y, 0, 0));
  }

  function viewOrigin(center, span, total) {
    if (span >= total) return (total - span) / 2;
    return Math.max(0, Math.min(center - span / 2, total - span));
  }

  function makeView(api, id, size, selectedPoint) {
    if (!api) return undefined;
    const rect = frameBounds(api, id, selectedPoint);
    if (!rect) {
      const scale = Math.min(size.width / api.width, size.height / api.height);
      return { x: (api.width - size.width / scale) / 2, y: (api.height - size.height / scale) / 2, scale };
    }

    const regionWidth = Math.max(rect.right - rect.left, 1);
    const regionHeight = Math.max(rect.bottom - rect.top, 1);
    const frameWidth = Math.min(api.width, Math.max(regionWidth * 1.34 + 32, api.width * .24));
    const frameHeight = Math.min(api.height, Math.max(regionHeight * 1.32 + 38, api.height * .53));
    const scale = Math.min(size.width / frameWidth, size.height / frameHeight);
    const visibleWidth = size.width / scale;
    const visibleHeight = size.height / scale;
    const centerX = (rect.left + rect.right) / 2;
    const centerY = (rect.top + rect.bottom) / 2;
    const contextShift = (api.height / 2 - centerY) * .28;
    const shiftLimit = Math.max(0, (visibleHeight - regionHeight) / 2 - 20 / scale);
    const northSouthShift = Math.max(-shiftLimit, Math.min(contextShift, shiftLimit));
    return {
      x: viewOrigin(centerX, visibleWidth, api.width),
      y: viewOrigin(centerY + northSouthShift, visibleHeight, api.height),
      scale,
    };
  }

  window.createAtlasMapBrowser = function ({ stages, regions, traditions, makeLink, selectRegion, reset }) {
    const { stage, canvas, labels, message, compass, worldControl } = stages;
    const api = window.ATLAS_MAP;
    const records = (window.ATLAS_TRADITION_MAP?.points ?? []).filter(point =>
      regions.has(point.regionId) && traditions.get(point.id)?.regionIds.includes(point.regionId) &&
      Number.isFinite(point.lon) && Number.isFinite(point.lat));

    let currentRegion = null;
    let currentTradition = null;
    let hoverRegion = null;
    let mapView;
    let fittedView;
    let renderedView;
    let mapSize;
    let available = false;
    let customView = false;
    let frame = null;
    let pointer;
    let drag;
    let gesture;
    let suppressClick = false;

    function redraw() {
      try {
        available = api?.draw(canvas, { regionId: currentRegion, hoverRegion, view: mapView, size: mapSize }) === true;
      } catch {
        available = false;
      }
      labels.hidden = !available;
      compass.hidden = !available;
      message.hidden = available;
      worldControl.hidden = !available || (!currentRegion && !customView);
      const controlLabel = currentRegion ? "世界视图" : "重置地图";
      if (worldControl.textContent !== controlLabel) worldControl.textContent = controlLabel;
      stage.classList.toggle("can-pan", canPan());
      if (available) renderedView = mapView;
    }

    function drawLabels() {
      if (!available || !mapSize) return;
      const { width, height } = mapSize;
      const selectedLink = labels.contains(document.activeElement) ? document.activeElement : null;
      const selectedId = selectedLink?.dataset.mapTradition;
      const prioritized = records.filter(point => currentRegion ? point.regionId === currentRegion : point.overview > 0)
        .sort((first, second) => {
          const chosenFirst = first.id === currentTradition;
          const chosenSecond = second.id === currentTradition;
          return Number(chosenSecond) - Number(chosenFirst) ||
            (second.overview ?? 0) - (first.overview ?? 0);
        });

      const primary = [];
      const additional = [];
      const encounteredRegions = new Set();
      for (const entry of prioritized) {
        if (encounteredRegions.has(entry.regionId)) additional.push(entry);
        else {
          encounteredRegions.add(entry.regionId);
          primary.push(entry);
        }
      }

      const decoration = document.createElement("div");
      decoration.className = "map-label-decoration";
      decoration.setAttribute("aria-hidden", "true");
      const links = new Map();
      for (const entry of [...primary, ...additional]) {
        const point = api.project(entry.lon, entry.lat, mapView);
        if (point.x < edge || point.y < edge || point.x > width - edge || point.y > height - edge) continue;

        const tradition = traditions.get(entry.id);
        const link = makeLink(entry.label || tradition.name, { region: entry.regionId, tradition: entry.id }, "map-pin");
        link.dataset.mapTradition = entry.id;
        link.dataset.mapRegion = entry.regionId;
        link.title = tradition.name;
        if (link.textContent !== tradition.name) link.setAttribute("aria-label", tradition.name);
        if (currentTradition === entry.id) link.setAttribute("aria-current", "true");
        links.set(link, point);
      }
      labels.replaceChildren(decoration, ...links.keys());

      const occupied = visibleControls(stage);
      const displayed = new Set();
      const displayedRegions = new Set();
      const sizes = [...links].map(([link, point]) => [link, point, link.offsetWidth, link.offsetHeight]);
      for (const [link, point, labelWidth, labelHeight] of sizes) {
        const id = link.dataset.mapTradition;
        const regionId = link.dataset.mapRegion;
        const allowCallout = Boolean(currentRegion) || (width >= 560 && !displayedRegions.has(regionId));
        const box = !displayed.has(id) && labelBox(point, labelWidth, labelHeight, width, height, occupied, allowCallout);
        if (!box) {
          link.remove();
          continue;
        }
        occupied.push(box, boxAt(point.x - 2, point.y - 2, 4, 4));
        displayed.add(id);
        displayedRegions.add(regionId);
        link.style.left = box.left + "px";
        link.style.top = box.top + "px";
        decoration.append(leader(point, box), marker(point));
        if (id === selectedId) link.focus({ preventScroll: true });
      }
    }

    function renderFrame() {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      redraw();
      drawLabels();
    }

    function queueFrame() {
      if (frame !== null) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        renderFrame();
      });
    }

    function clampScale(scale) {
      const min = Math.min(mapSize.width / api.width, mapSize.height / api.height);
      return Math.max(min, Math.min(scale, min * zoomLimit));
    }

    function clampView({ x, y, scale }) {
      const width = mapSize.width / scale;
      const height = mapSize.height / scale;
      return {
        x: viewOrigin(x + width / 2, width, api.width),
        y: viewOrigin(y + height / 2, height, api.height),
        scale,
      };
    }

    function movedView(next) {
      mapView = clampView(next);
      customView = Math.abs(mapView.scale - fittedView.scale) > 0.00001 ||
        Math.abs(mapView.x - fittedView.x) > 0.1 || Math.abs(mapView.y - fittedView.y) > 0.1;
      hoverRegion = null;
      stage.classList.remove("has-region-pointer");
      queueFrame();
    }

    function canPan() {
      return Boolean(available && mapView && (
        mapSize.width / mapView.scale < api.width - 0.5 ||
        mapSize.height / mapView.scale < api.height - 0.5
      ));
    }

    function zoomAt(factor, anchor) {
      if (!available || !mapView || !anchor) return false;
      const scale = clampScale(mapView.scale * factor);
      if (Math.abs(scale - mapView.scale) < 0.00001) return false;
      movedView({
        x: mapView.x + anchor.x / mapView.scale - anchor.x / scale,
        y: mapView.y + anchor.y / mapView.scale - anchor.y / scale,
        scale,
      });
      return true;
    }

    function syncFrame(force = false, resetView = false) {
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      if (!width || !height) return;
      if (!force && mapSize?.width === width && mapSize?.height === height) return;
      const previousSize = mapSize;
      const previousFit = fittedView;
      mapSize = { width, height };
      const selectedPoint = records.find(point => point.regionId === currentRegion && point.id === currentTradition);
      fittedView = makeView(api, currentRegion, mapSize, selectedPoint);

      if (!resetView && customView && previousSize && previousFit && fittedView) {
        const scale = clampScale(mapView.scale / previousFit.scale * fittedView.scale);
        mapView = clampView({
          x: mapView.x + previousSize.width / (2 * mapView.scale) - width / (2 * scale),
          y: mapView.y + previousSize.height / (2 * mapView.scale) - height / (2 * scale),
          scale,
        });
      } else {
        customView = false;
        mapView = fittedView;
      }
      renderFrame();
    }

    function update(nextRegion, nextTradition) {
      const regionId = nextRegion && api?.bounds?.(nextRegion) ? nextRegion : null;
      if (mapSize && regionId === currentRegion && nextTradition === currentTradition) {
        syncFrame();
        return;
      }
      currentRegion = regionId;
      currentTradition = nextTradition;
      hoverRegion = null;
      stage.classList.remove("has-region-pointer");
      stage.classList.toggle("is-region-view", Boolean(currentRegion));
      syncFrame(true, true);
    }

    function mapPosition(event) {
      if (!mapSize) return null;
      const box = stage.getBoundingClientRect();
      if (!box.width || !box.height || !Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return null;
      return {
        x: (event.clientX - box.left) / box.width * mapSize.width,
        y: (event.clientY - box.top) / box.height * mapSize.height,
      };
    }

    function mapCenter() {
      return { x: mapSize.width / 2, y: mapSize.height / 2 };
    }

    function insideMap(point) {
      return point && point.x >= 0 && point.y >= 0 &&
        point.x <= mapSize.width && point.y <= mapSize.height;
    }

    function pickRegion(event) {
      const point = mapPosition(event);
      return available && point ? api.regionAt?.(point.x, point.y, renderedView) : null;
    }

    stage.addEventListener("wheel", event => {
      if (!available || !event.cancelable || event.defaultPrevented || event.target.closest("button") || drag?.active) return;
      if (gesture) {
        if (event.ctrlKey) event.preventDefault();
        return;
      }
      if (!event.ctrlKey && Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? mapSize.height : 1;
      const delta = Math.max(-180, Math.min(180, event.deltaY * unit));
      if (!delta) return;
      const factor = Math.exp(-delta * (event.ctrlKey ? 0.009 : 0.0025));
      if (zoomAt(factor, mapPosition(event)) || event.ctrlKey) event.preventDefault();
    }, { passive: false });

    stage.addEventListener("gesturestart", event => {
      if (!available || event.target.closest("button")) return;
      const point = mapPosition(event);
      gesture = {
        anchor: insideMap(point) ? point : insideMap(pointer) ? pointer : mapCenter(),
        scale: 1,
      };
      event.preventDefault();
    }, { passive: false });

    stage.addEventListener("gesturechange", event => {
      if (!gesture || !Number.isFinite(event.scale) || event.scale <= 0) return;
      event.preventDefault();
      zoomAt(event.scale / gesture.scale, gesture.anchor);
      gesture.scale = event.scale;
    }, { passive: false });

    stage.addEventListener("gestureend", event => {
      if (!gesture) return;
      event.preventDefault();
      gesture = null;
    }, { passive: false });

    stage.addEventListener("pointerdown", event => {
      suppressClick = false;
      if (!event.isPrimary || event.button !== 0 || event.pointerType === "touch" ||
          event.target.closest("button, a") || !canPan()) return;
      const point = mapPosition(event);
      if (point) drag = { pointerId: event.pointerId, point, view: mapView, active: false };
    });

    function stopDrag(event) {
      if (drag?.pointerId !== event.pointerId) return;
      suppressClick = drag.active;
      drag = null;
      stage.classList.remove("is-dragging");
    }

    stage.addEventListener("pointerup", stopDrag);
    stage.addEventListener("pointercancel", stopDrag);
    stage.addEventListener("lostpointercapture", stopDrag);
    stage.addEventListener("click", event => {
      if (!suppressClick || event.detail === 0) return;
      suppressClick = false;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);

    stage.addEventListener("keydown", event => {
      if (event.target !== stage || event.altKey || event.metaKey || event.ctrlKey || !available) return;
      if (event.key === "0") {
        event.preventDefault();
        syncFrame(true, true);
      } else if (event.key === "+" || event.key === "=" || event.key === "-" || event.key === "−") {
        event.preventDefault();
        zoomAt(event.key === "+" || event.key === "=" ? 1.3 : 1 / 1.3, mapCenter());
      }
    });

    stage.addEventListener("click", event => {
      if (event.target.closest("button, a") || event.defaultPrevented) return;
      const id = pickRegion(event);
      if (id && regions.has(id)) selectRegion(id);
    });
    stage.addEventListener("pointermove", event => {
      if (event.pointerType === "touch") return;
      pointer = mapPosition(event);
      if (drag?.pointerId === event.pointerId && pointer) {
        const dx = pointer.x - drag.point.x;
        const dy = pointer.y - drag.point.y;
        if (!drag.active && Math.hypot(dx, dy) >= dragThreshold) {
          drag.active = true;
          stage.setPointerCapture(event.pointerId);
          stage.classList.add("is-dragging");
        }
        if (drag.active) {
          event.preventDefault();
          movedView({
            x: drag.view.x - dx / drag.view.scale,
            y: drag.view.y - dy / drag.view.scale,
            scale: drag.view.scale,
          });
          return;
        }
      }
      if (frame !== null || gesture) return;
      const link = event.target.closest("[data-map-region]");
      const nextHover = link?.dataset.mapRegion ?? (event.target.closest("a, button") ? null : pickRegion(event));
      if (hoverRegion === nextHover) return;
      hoverRegion = nextHover;
      stage.classList.toggle("has-region-pointer", Boolean(nextHover && !link));
      redraw();
    });
    stage.addEventListener("pointerleave", () => {
      if (drag && !drag.active) drag = null;
      if (!hoverRegion || frame !== null) return;
      hoverRegion = null;
      stage.classList.remove("has-region-pointer");
      redraw();
    });
    worldControl.addEventListener("click", () => {
      if (currentRegion) reset();
      else syncFrame(true, true);
      stage.focus({ preventScroll: true });
    });
    document.addEventListener("atlas:appearance", () => syncFrame(true));

    if (typeof ResizeObserver === "function") {
      const resize = new ResizeObserver(() => syncFrame());
      resize.observe(stage);
    } else {
      window.addEventListener("resize", () => syncFrame());
    }

    return { update };
  };
})();
