/**
 * earth_srilanka_loop.js — Creative 3D Sculptural Clinical Globe (D3-Geo + TopoJSON)
 * Features:
 *   - Floating 3D sphere with breathing ground shadow & split-occluded tilted orbital ring
 *   - Curved spherical graticules + 3D embossed landmasses & elevated coral-red Sri Lanka
 *   - Volumetric studio lighting, softbox specular highlight, and rim bounce light
 *   - 3D elevated geodesic research arcs, spherical surface ripples, beacon pin & alert leader lines
 *   - Interactive pointer drag-to-spin with smooth auto-loop resume
 */

(function () {
  const container = document.getElementById("earthGlobeStage");
  const overlayLayer = document.getElementById("earthAlertOverlay");
  if (!container || typeof d3 === "undefined" || typeof topojson === "undefined") return;

  const LOOP_MS = 14000;
  const ORBIT_MS = 11000;
  const IDLE_RESUME_MS = 2500;
  const BLEND_BACK_MS = 1100;
  const startTime = performance.now();

  const canvas = document.createElement("canvas");
  container.insertBefore(canvas, overlayLayer);
  const ctx = canvas.getContext("2d");

  let size = 460;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    size = Math.min(500, Math.max(320, container.parentElement.clientWidth));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    container.style.width = `${size}px`;
    container.style.height = `${size}px`;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
  }
  window.addEventListener("resize", resize);
  resize();

  // Real Sri Lanka coastal coordinates (lat, lon)
  const SL_COAST_LATLON = [
    [9.82, 80.22], // Point Pedro (Jaffna)
    [9.66, 80.42],
    [9.27, 80.80], // Mullaitivu
    [8.95, 80.98],
    [8.58, 81.23], // Trincomalee
    [8.12, 81.46],
    [7.72, 81.70], // Batticaloa
    [7.41, 81.83], // Kalmunai
    [6.87, 81.84], // Pottuvil
    [6.37, 81.52], // Yala
    [6.12, 81.12], // Hambantota
    [5.94, 80.55], // Matara / Dondra Head
    [6.03, 80.22], // Galle
    [6.58, 79.96], // Kalutara
    [6.93, 79.84], // Colombo
    [7.21, 79.83], // Negombo
    [7.58, 79.80], // Chilaw
    [8.03, 79.83], // Puttalam
    [8.45, 79.89], // Wilpattu
    [8.98, 79.90], // Mannar
    [9.28, 80.05],
    [9.62, 79.98], // Jaffna West
    [9.79, 80.06],
  ];

  // Build GeoJSON Feature for Sri Lanka with D3 spherical clockwise winding
  const slRing = SL_COAST_LATLON.map(([lat, lon]) => [lon, lat]);
  slRing.push(slRing[0]);
  const slFeature = {
    type: "Feature",
    properties: { name: "Sri Lanka" },
    geometry: {
      type: "Polygon",
      coordinates: [slRing],
    },
  };
  if (d3.geoArea(slFeature) > 2 * Math.PI) {
    slFeature.geometry.coordinates[0].reverse();
  }

  const SL_LON = 80.77;
  const SL_LAT = 7.87;
  const START_LON = -18;
  const START_LAT = -18;

  // Global research reference destinations for 3D elevated geodesic arcs
  const ARC_TARGETS = [
    [10.0, 50.0],   // Europe
    [45.0, 25.0],   // Middle East
    [138.0, 36.0],  // East Asia
    [134.0, -25.0], // Australia
  ];
  const arcInterpolators = ARC_TARGETS.map((tgt) =>
    d3.geoInterpolate([SL_LON, SL_LAT], tgt)
  );

  // ── Light-Mode Clinical Cohort Cards ───────────────────────────────────────
  const ICON_RESP = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 2v8M12 10c-3 0-7 2.5-7 7a3 3 0 0 0 3 3h1a2 2 0 0 0 2-2v-5M12 10c3 0 7 2.5 7 7a3 3 0 0 1-3 3h-1a2 2 0 0 1-2-2v-5"/></svg>';
  const ICON_HEART = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>';
  const ICON_WARN = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
  const ICON_PULSE = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>';

  const NOTIFS = [
    { icon: ICON_RESP,  tag: "RESPIRATORY", title: "Lung Cancer",      sub: "Primary oncology cohort tracked by smoking years.", dx: -128, dy: -86, delay: 0.04, cls: "ios-risk" },
    { icon: ICON_HEART, tag: "CARDIAC",     title: "Coronary Disease", sub: "Cardiovascular risk tracked across age groups.",    dx:  128, dy: -60, delay: 0.22, cls: "ios-danger" },
    { icon: ICON_WARN,  tag: "AIRWAY",      title: "COPD",             sub: "Chronic obstructive airway progression.",           dx: -124, dy:  46, delay: 0.42, cls: "ios-warn" },
    { icon: ICON_PULSE, tag: "VASCULAR",    title: "Stroke Risk",      sub: "Cerebrovascular risk rising with duration.",        dx:  124, dy:  54, delay: 0.62, cls: "ios-danger" },
  ];

  const notifEls = NOTIFS.map((n) => {
    const el = document.createElement("div");
    el.className = `ios-notif ${n.cls}`;
    el.innerHTML = `
      <div class="ios-notif-header">
        <div class="ios-notif-app-wrap">
          <span class="ios-notif-icon">${n.icon}</span>
          <span class="ios-notif-app">${n.tag}</span>
        </div>
      </div>
      <div class="ios-notif-body">
        <div class="ios-notif-title">${n.title}</div>
        <div class="ios-notif-sub">${n.sub}</div>
      </div>
    `;
    overlayLayer.appendChild(el);
    return { el, ...n };
  });

  const slTag = document.createElement("div");
  slTag.className = "earth-sl-label";
  slTag.textContent = "SRI LANKA · CLINICAL FOCUS";
  overlayLayer.appendChild(slTag);

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  // ── Interactive Drag-to-Spin State ──────────────────────────────────────────
  let isDragging = false;
  let hasManualOverride = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragStartRot = [START_LON, START_LAT];
  let manualRot = [START_LON, START_LAT];
  let currentRot = [START_LON, START_LAT];
  let lastInteraction = -Infinity;

  canvas.addEventListener("pointerdown", (e) => {
    isDragging = true;
    hasManualOverride = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragStartRot = [currentRot[0], currentRot[1]];
    manualRot = [currentRot[0], currentRot[1]];
    lastInteraction = performance.now();
    container.classList.add("dragging");
    if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    manualRot = [
      dragStartRot[0] + dx * 0.35,
      clamp(dragStartRot[1] - dy * 0.35, -75, 75),
    ];
    lastInteraction = performance.now();
  });

  function endDrag(e) {
    if (!isDragging) return;
    isDragging = false;
    lastInteraction = performance.now();
    container.classList.remove("dragging");
    if (e && canvas.releasePointerCapture && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  }
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  // ── D3 Projection & Data ────────────────────────────────────────────────────
  const projection = d3.geoOrthographic().clipAngle(90).precision(0.35);
  const pathGen = d3.geoPath(projection, ctx);
  const graticule = d3.geoGraticule10();
  const pulseCircleGen = d3.geoCircle().center([SL_LON, SL_LAT]);

  let countries = null;
  let borders = null;

  fetch("/static/data/countries-110m.json")
    .then((res) => res.json())
    .then((world) => {
      const allCountries = topojson.feature(world, world.objects.countries);
      countries = {
        type: "FeatureCollection",
        features: allCountries.features.filter(
          (f) => String(f.id) !== "144" && f.properties?.name !== "Sri Lanka"
        ),
      };
      borders = topojson.mesh(world, world.objects.countries, (a, b) => a !== b);
      requestAnimationFrame(animate);
    })
    .catch((err) => {
      console.error("Failed to load world atlas:", err);
    });

  // Draw half of the 3D tilted orbital ring (true front/back occlusion)
  function drawOrbitalHalf(cx, cy, rx, ry, tilt, isBackHalf, orbitAngle, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);

    ctx.beginPath();
    if (isBackHalf) {
      ctx.ellipse(0, 0, rx, ry, 0, Math.PI, Math.PI * 2);
    } else {
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI);
    }
    ctx.strokeStyle = `rgba(224, 90, 94, ${(0.22 * alpha).toFixed(3)})`;
    ctx.lineWidth = 1.25;
    ctx.setLineDash([4, 6]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw orbiting luminous dot on its matching front/back half
    const normAng = ((orbitAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const dotInBack = normAng >= Math.PI;
    if (dotInBack === isBackHalf) {
      const dx = Math.cos(normAng) * rx;
      const dy = Math.sin(normAng) * ry;
      const glow = ctx.createRadialGradient(dx, dy, 0, dx, dy, 9);
      glow.addColorStop(0, `rgba(224, 90, 94, ${(0.55 * alpha).toFixed(3)})`);
      glow.addColorStop(1, "rgba(224, 90, 94, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(dx, dy, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(dx, dy, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(200, 67, 74, ${(0.95 * alpha).toFixed(3)})`;
      ctx.fill();
    }

    ctx.restore();
  }

  // Draw elevated 3D geodesic arcs & moving pulses over the visible hemisphere
  function drawElevatedArcs(cx, cy, visibleCenter, now, arcAlpha) {
    if (arcAlpha <= 0.02) return;
    const steps = 36;

    arcInterpolators.forEach((interp, idx) => {
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const geoPt = interp(u);
        if (d3.geoDistance(geoPt, visibleCenter) < Math.PI / 2 - 0.03) {
          const p = projection(geoPt);
          if (p) {
            const elev = 1 + Math.sin(u * Math.PI) * 0.16;
            pts.push([
              cx + (p[0] - cx) * elev,
              cy + (p[1] - cy) * elev,
            ]);
            continue;
          }
        }
        pts.push(null);
      }

      ctx.save();
      ctx.beginPath();
      let drawing = false;
      for (let i = 0; i < pts.length; i++) {
        if (!pts[i]) {
          drawing = false;
          continue;
        }
        if (!drawing) {
          ctx.moveTo(pts[i][0], pts[i][1]);
          drawing = true;
        } else {
          ctx.lineTo(pts[i][0], pts[i][1]);
        }
      }
      ctx.strokeStyle = `rgba(224, 90, 94, ${(0.36 * arcAlpha).toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Animated pulse traveling along the elevated arc
      const uPulse = ((now * 0.00035 + idx * 0.25) % 1);
      const pulseGeo = interp(uPulse);
      if (d3.geoDistance(pulseGeo, visibleCenter) < Math.PI / 2 - 0.04) {
        const p = projection(pulseGeo);
        if (p) {
          const elev = 1 + Math.sin(uPulse * Math.PI) * 0.16;
          const px = cx + (p[0] - cx) * elev;
          const py = cy + (p[1] - cy) * elev;
          ctx.beginPath();
          ctx.arc(px, py, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(200, 67, 74, ${(0.9 * arcAlpha).toFixed(3)})`;
          ctx.fill();
        }
      }
      ctx.restore();
    });
  }

  function animate(now) {
    const elapsed = (now - startTime) % LOOP_MS;
    const t = elapsed / LOOP_MS;

    const baseCy = size * 0.47;
    const R = size * 0.385;
    const zoomScale = R * 2.42;

    // Auto-loop state
    let autoLon = -SL_LON;
    let autoLat = -SL_LAT;
    let autoScale = R;
    let showAlerts = false;
    let alertP = 0;

    if (t < 0.34) {
      const p = easeInOutCubic(t / 0.34);
      autoLon = lerp(START_LON, -SL_LON, p);
      autoLat = lerp(START_LAT, -SL_LAT, p);
      autoScale = R;
    } else if (t < 0.50) {
      const p = easeInOutCubic((t - 0.34) / 0.16);
      autoScale = lerp(R, zoomScale, p);
    } else if (t < 0.86) {
      autoScale = zoomScale;
      showAlerts = true;
      alertP = (t - 0.50) / 0.36;
    } else {
      const p = easeInOutCubic((t - 0.86) / 0.14);
      autoScale = lerp(zoomScale, R, p);
      autoLon = lerp(-SL_LON, START_LON, p);
      autoLat = lerp(-SL_LAT, START_LAT, p);
    }

    // Handle drag-to-spin override & smooth resume
    let rotLon = autoLon;
    let rotLat = autoLat;
    let scale = autoScale;

    if (hasManualOverride) {
      const idleElapsed = now - lastInteraction;
      if (isDragging || idleElapsed < IDLE_RESUME_MS) {
        rotLon = manualRot[0];
        rotLat = manualRot[1];
        scale = R;
        showAlerts = false;
      } else {
        const blend = clamp((idleElapsed - IDLE_RESUME_MS) / BLEND_BACK_MS, 0, 1);
        const eased = easeInOutCubic(blend);
        rotLon = lerp(manualRot[0], autoLon, eased);
        rotLat = lerp(manualRot[1], autoLat, eased);
        scale = lerp(R, autoScale, eased);
        if (blend < 0.75) showAlerts = false;
        if (blend >= 1) hasManualOverride = false;
      }
    }

    currentRot = [rotLon, rotLat];

    // Gentle 3D levitation bob (subsides while zoomed in or dragging)
    const zoomFactor = clamp((scale - R) / (zoomScale - R), 0, 1);
    const bobAmp = isDragging ? 0 : 4.2 * (1 - zoomFactor);
    const bobY = Math.sin(now * 0.0017) * bobAmp;
    const cx = size / 2;
    const cy = baseCy + bobY;

    projection
      .translate([cx, cy])
      .scale(scale)
      .rotate([rotLon, rotLat, 0]);

    const visibleCenter = [-rotLon, -rotLat];
    const ringAlpha = clamp(1 - zoomFactor * 2.2, 0, 1);
    const orbitTilt = -0.35;
    const orbitAngle = (now / ORBIT_MS) * Math.PI * 2;
    const rx = R * 1.22;
    const ry = R * 0.27;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    // 1. Floating 3D Ground Shadow (breathes inversely with levitation bob)
    const shadowY = baseCy + R + 22;
    const shadowScale = 1 - (bobY / 4.5) * 0.06;
    const shadowRx = R * 0.66 * shadowScale;
    const shadowRy = R * 0.11 * shadowScale;
    const shadowOpacity = 0.22 - (bobY / 4.5) * 0.03;

    ctx.save();
    ctx.translate(cx, shadowY);
    ctx.scale(shadowRx, shadowRy);
    const shGrad = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1);
    shGrad.addColorStop(0, `rgba(98, 108, 126, ${shadowOpacity.toFixed(3)})`);
    shGrad.addColorStop(0.55, `rgba(98, 108, 126, ${(shadowOpacity * 0.4).toFixed(3)})`);
    shGrad.addColorStop(1, "rgba(98, 108, 126, 0)");
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Back Half of 3D Tilted Orbital Ring (occluded behind Earth)
    drawOrbitalHalf(cx, cy, rx, ry, orbitTilt, true, orbitAngle, ringAlpha);

    // 3. Sculptural 3D Sphere Clip
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();

    // Ceramic-white base gradient
    const oceanGrad = ctx.createRadialGradient(
      cx - R * 0.32,
      cy - R * 0.34,
      R * 0.08,
      cx,
      cy,
      R * 1.05
    );
    oceanGrad.addColorStop(0.0, "#ffffff");
    oceanGrad.addColorStop(0.65, "#f4f6fa");
    oceanGrad.addColorStop(1.0, "#dde3ec");
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, size, size);

    // Curved spherical graticule lines
    ctx.beginPath();
    pathGen(graticule);
    ctx.strokeStyle = "rgba(148, 158, 174, 0.20)";
    ctx.lineWidth = 0.65;
    ctx.stroke();

    // 3D Embossed Landmasses: extruded shadow layer first
    if (countries) {
      ctx.save();
      ctx.translate(2.0, 2.6);
      ctx.beginPath();
      pathGen(countries);
      ctx.fillStyle = "rgba(98, 108, 126, 0.22)";
      ctx.fill();
      ctx.restore();

      // Main sculpted landmass fill
      const landGrad = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      landGrad.addColorStop(0, "#e6e9ef");
      landGrad.addColorStop(1, "#cbd2dc");
      ctx.beginPath();
      pathGen(countries);
      ctx.fillStyle = landGrad;
      ctx.fill();
    }

    // 3D Elevated Sri Lanka: shadow + coral-red top surface
    ctx.save();
    ctx.translate(2.2, 3.0);
    ctx.beginPath();
    pathGen(slFeature);
    ctx.fillStyle = "rgba(180, 45, 52, 0.28)";
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    pathGen(slFeature);
    ctx.fillStyle = "#e05a5e";
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Thin white country borders
    if (borders) {
      ctx.beginPath();
      pathGen(borders);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.85;
      ctx.stroke();
    }

    // True 3D spherical pulse ripples around Sri Lanka
    for (let rIdx = 0; rIdx < 2; rIdx++) {
      const rp = ((now * 0.00045 + rIdx * 0.5) % 1);
      const radiusDeg = 2.2 + rp * 11;
      const ringAlphaPulse = (1 - rp) * 0.55;
      ctx.beginPath();
      pathGen(pulseCircleGen.radius(radiusDeg)());
      ctx.strokeStyle = `rgba(224, 90, 94, ${ringAlphaPulse.toFixed(3)})`;
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }

    // Volumetric 3D studio shading crescent
    const shadeGrad = ctx.createRadialGradient(
      cx - R * 0.34,
      cy - R * 0.36,
      R * 0.14,
      cx,
      cy,
      R * 1.03
    );
    shadeGrad.addColorStop(0.0, "rgba(255, 255, 255, 0.00)");
    shadeGrad.addColorStop(0.56, "rgba(205, 212, 224, 0.08)");
    shadeGrad.addColorStop(0.84, "rgba(130, 140, 156, 0.26)");
    shadeGrad.addColorStop(1.0, "rgba(86, 96, 112, 0.44)");
    ctx.fillStyle = shadeGrad;
    ctx.fillRect(0, 0, size, size);

    // Top-left softbox specular highlight
    const specGrad = ctx.createRadialGradient(
      cx - R * 0.38,
      cy - R * 0.38,
      0,
      cx - R * 0.38,
      cy - R * 0.38,
      R * 0.44
    );
    specGrad.addColorStop(0, "rgba(255, 255, 255, 0.58)");
    specGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = specGrad;
    ctx.fillRect(0, 0, size, size);

    // Subtle edge definition
    ctx.beginPath();
    ctx.arc(cx, cy, R - 0.5, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(185, 192, 204, 0.55)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore(); // End sphere clip

    // 4. Front Half of 3D Tilted Orbital Ring (in front of Earth)
    drawOrbitalHalf(cx, cy, rx, ry, orbitTilt, false, orbitAngle, ringAlpha);

    // 5. Elevated 3D Geodesic Arcs (drawn above globe surface)
    drawElevatedArcs(cx, cy, visibleCenter, now, clamp(1 - zoomFactor * 1.6, 0, 1));

    // 6. Sri Lanka 3D Rising Beacon Pin & Alert Leader Lines
    const slDist = d3.geoDistance([SL_LON, SL_LAT], visibleCenter);
    const slPt = slDist < Math.PI / 2 ? projection([SL_LON, SL_LAT]) : null;
    const sx = slPt ? slPt[0] : cx;
    const sy = slPt ? slPt[1] : cy;

    let pinTipX = sx;
    let pinTipY = sy;

    if (slPt) {
      const dxNorm = (sx - cx) / Math.max(1, R);
      const dyNorm = (sy - cy) / Math.max(1, R);
      const dirX = dxNorm * 0.55;
      const dirY = dyNorm * 0.55 - 1;
      const len = Math.hypot(dirX, dirY) || 1;
      const pinH = 14 + zoomFactor * 4;
      pinTipX = sx + (dirX / len) * pinH;
      pinTipY = sy + (dirY / len) * pinH;

      // Delicate leader lines when zoomed alerts are active
      if (showAlerts) {
        NOTIFS.forEach((n) => {
          const local = clamp((alertP - n.delay) / 0.2, 0, 1);
          if (local <= 0.05) return;
          const curX = sx + n.dx * Math.min(1, local * 1.15);
          const curY = sy + n.dy * Math.min(1, local * 1.15);
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(pinTipX, pinTipY);
          ctx.lineTo(curX, curY);
          ctx.strokeStyle = `rgba(224, 90, 94, ${(0.32 * local).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();
        });
      }

      // Beacon pin shadow dot on surface
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(180, 45, 52, 0.45)";
      ctx.fill();

      // Stem
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(pinTipX, pinTipY);
      ctx.strokeStyle = "#c8434a";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Pin head halo + orb
      ctx.beginPath();
      ctx.arc(pinTipX, pinTipY, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(224, 90, 94, 0.22)";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(pinTipX, pinTipY, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = "#e05a5e";
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    ctx.restore();

    // Position DOM alert cards & Sri Lanka pill
    slTag.style.opacity = showAlerts ? "1" : "0";
    slTag.style.transform = `translate(${sx}px, ${sy + 95}px) translate(-50%, 0)`;

    notifEls.forEach((n) => {
      if (!showAlerts) {
        n.el.style.opacity = "0";
        n.el.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -50%) scale(0.2)`;
        return;
      }
      const local = clamp((alertP - n.delay) / 0.2, 0, 1);
      const pop = local > 0 ? easeOutBack(local) : 0;
      const curX = sx + n.dx * Math.min(1, local * 1.15);
      const curY = sy + n.dy * Math.min(1, local * 1.15);
      n.el.style.opacity = String(Math.min(1, local * 1.4));
      n.el.style.transform = `translate(${curX}px, ${curY}px) translate(-50%, -50%) scale(${pop})`;
    });

    requestAnimationFrame(animate);
  }
})();
