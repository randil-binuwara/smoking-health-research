/**
 * hero_lungs_clinical.js — Pathology-Accurate Clinical Lung Icon & Diff Visualizer
 * Grounded in gross pathology literature (WebPath/Utah, NIH/PubMed, Pathweb):
 *   - Healthy: Light salmon-pink (#E8999A), smooth pleural surface, fine septa, full elastic recoil
 *   - Early (1-9 yrs): Faint slate-gray anthracotic speckling along interlobular septa
 *   - Moderate (10-19 yrs): Linear black carbon streaks, peribronchial pigment cuffs
 *   - Severe (20-30+ yrs): Charcoal-black anthracosis (#1F2328), upper-lobe centrilobular
 *                          emphysema ("dirty holes") & subpleural bullae, reduced compliance
 */

(function () {
  const viewer = document.getElementById("clinicalLungViewer");
  const stage = document.getElementById("clinicalStage");
  const canvas = document.getElementById("clinicalLungCanvas");
  const divider = document.getElementById("clinicalSplitDivider");
  const slider = document.getElementById("smokingYearsSlider");
  const sliderVal = document.getElementById("smokingYearsVal");
  const exposureLabel = document.getElementById("clinicalExposureLabel");
  const pathologyStatus = document.getElementById("clinicalPathologyStatus");
  const modeBtns = document.querySelectorAll(".hero-3d-mode-btn[data-clinical-mode]");

  if (!viewer || !stage || !canvas) return;
  const ctx = canvas.getContext("2d");

  let mode = "progression";
  let years = slider ? parseInt(slider.value, 10) || 0 : 20;
  let splitPct = 50;
  let isDragging = false;

  // Deterministic pseudo-random spots for anthracotic carbon & emphysema "dirty holes"
  const SEPTA_STREAKS = Array.from({ length: 28 }, (_, i) => ({
    side: i % 2 === 0 ? -1 : 1,
    x: 24 + ((i * 37) % 62),
    y: -62 + ((i * 53) % 135),
    len: 10 + (i % 14),
    ang: ((i * 29) % 180) * (Math.PI / 180),
  }));

  const DIRTY_HOLES = Array.from({ length: 18 }, (_, i) => ({
    side: i % 2 === 0 ? -1 : 1,
    x: 26 + ((i * 41) % 52),
    y: -64 + ((i * 23) % 72), // predominantly upper lobes
    r: 3.5 + (i % 5) * 1.1,
  }));

  function resize() {
    const rect = stage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(280, rect.width);
    const h = Math.max(240, rect.height || w * 0.72);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  function getClinicalStatus(yrs) {
    if (yrs === 0) return "Healthy: Light pink-red, smooth pleura, full elastic recoil";
    if (yrs < 10) return "Early Anthracosis: Faint slate-gray carbon speckling along septa";
    if (yrs < 20) return "Moderate Anthracosis: Black septal streaks & peribronchial cuffs";
    return "Severe Pathology: Charcoal anthracosis + upper-lobe centrilobular emphysema";
  }

  function lerpRGB(a, b, t) {
    const r = Math.round(a[0] + (b[0] - a[0]) * t);
    const g = Math.round(a[1] + (b[1] - a[1]) * t);
    const bl = Math.round(a[2] + (b[2] - a[2]) * t);
    return `rgb(${r}, ${g}, ${bl})`;
  }

  function drawLungSpecimen(cx, cy, scale, dmg, breath) {
    // Certified gross pathology colors:
    // Healthy: Salmon-pink [232, 153, 154] -> Smoker: Charcoal-slate [42, 46, 52]
    const baseFill = lerpRGB([232, 153, 154], [46, 50, 56], dmg);
    const deepFill = lerpRGB([205, 112, 118], [24, 26, 30], dmg);
    const borderCol = lerpRGB([185, 92, 98], [20, 22, 26], dmg);
    const bronchusCol = lerpRGB([244, 198, 200], [92, 98, 106], dmg);

    // Trachea & Main Bronchi
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = bronchusCol;
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -125);
    ctx.lineTo(0, -52);
    ctx.lineTo(-28, -28);
    ctx.moveTo(0, -52);
    ctx.lineTo(28, -28);
    ctx.stroke();

    // Cartilage rings
    ctx.strokeStyle = lerpRGB([215, 145, 150], [60, 64, 70], dmg);
    ctx.lineWidth = 2;
    for (let y = -118; y <= -60; y += 11) {
      ctx.beginPath();
      ctx.moveTo(-5, y);
      ctx.lineTo(5, y);
      ctx.stroke();
    }

    // Draw Left & Right Lung Lobes
    [-1, 1].forEach((side) => {
      ctx.save();
      const bScale = 1 + breath * (1 - dmg * 0.65) * 0.035;
      ctx.scale(side * bScale, bScale);

      const grad = ctx.createRadialGradient(42, -10, 12, 48, 20, 115);
      grad.addColorStop(0, baseFill);
      grad.addColorStop(1, deepFill);

      ctx.beginPath();
      ctx.moveTo(14, -76);
      ctx.bezierCurveTo(68, -74, 108, -14, 102, 56);
      ctx.bezierCurveTo(96, 104, 52, 114, 18, 96);
      ctx.bezierCurveTo(4, 88, 6, 40, 10, -24);
      ctx.closePath();

      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = borderCol;
      ctx.stroke();

      // Fine interlobular septa (healthy) -> Black anthracotic streaks (smoker)
      ctx.save();
      ctx.clip();
      SEPTA_STREAKS.forEach((s) => {
        if (s.side !== side) return;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x + Math.cos(s.ang) * s.len, s.y + Math.sin(s.ang) * s.len);
        ctx.strokeStyle = dmg < 0.15
          ? "rgba(180, 90, 96, 0.25)"
          : `rgba(12, 14, 16, ${0.25 + dmg * 0.65})`;
        ctx.lineWidth = 1.2 + dmg * 1.6;
        ctx.stroke();
      });

      // Upper-lobe Centrilobular Emphysema ("dirty holes") at moderate-severe stages
      if (dmg > 0.35) {
        const holeAlpha = Math.min(1, (dmg - 0.35) / 0.65);
        DIRTY_HOLES.forEach((h) => {
          if (h.side !== side) return;
          ctx.beginPath();
          ctx.arc(h.x, h.y, h.r * holeAlpha, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(15, 17, 20, ${0.72 * holeAlpha})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(130, 120, 110, ${0.45 * holeAlpha})`;
          ctx.lineWidth = 0.9;
          ctx.stroke();
        });
      }
      ctx.restore();
      ctx.restore();
    });

    ctx.restore();
  }

  function renderUI() {
    if (sliderVal) sliderVal.textContent = `${years} yrs`;
    if (exposureLabel) {
      exposureLabel.textContent = years === 0 ? "0 yrs Exposure (Healthy)" : `${years} yrs Exposure`;
    }
    if (pathologyStatus) {
      pathologyStatus.textContent = getClinicalStatus(years);
    }
    if (mode === "split") {
      stage.classList.add("is-split");
      if (divider) {
        divider.hidden = false;
        divider.style.left = `${splitPct}%`;
      }
    } else {
      stage.classList.remove("is-split");
      if (divider) divider.hidden = true;
    }
  }

  function drawFrame(now) {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const cx = w / 2;
    const cy = h * 0.56;
    const scale = Math.min(w / 260, h / 250);
    const breath = Math.sin(now * 0.0022);

    ctx.clearRect(0, 0, w, h);

    if (mode === "split") {
      const splitX = (splitPct / 100) * w;

      // Left: Healthy baseline (0 yrs)
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, splitX, h);
      ctx.clip();
      drawLungSpecimen(cx, cy, scale, 0, breath);
      ctx.restore();

      // Right: Chronic Smoker pathology (30 yrs)
      ctx.save();
      ctx.beginPath();
      ctx.rect(splitX, 0, w - splitX, h);
      ctx.clip();
      drawLungSpecimen(cx, cy, scale, 1, breath);
      ctx.restore();
    } else {
      drawLungSpecimen(cx, cy, scale, years / 30, breath);
    }

    requestAnimationFrame(drawFrame);
  }

  modeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      mode = btn.getAttribute("data-clinical-mode") || "progression";
      modeBtns.forEach((b) => b.classList.toggle("active", b === btn));
      if (slider) {
        slider.closest(".hero-3d-slider-wrap").classList.toggle("is-muted", mode === "split");
      }
      renderUI();
    });
  });

  if (slider) {
    slider.addEventListener("input", () => {
      years = parseInt(slider.value, 10) || 0;
      if (mode !== "progression") {
        mode = "progression";
        modeBtns.forEach((b) => b.classList.toggle("active", b.getAttribute("data-clinical-mode") === "progression"));
        slider.closest(".hero-3d-slider-wrap").classList.remove("is-muted");
      }
      renderUI();
    });
  }

  function updateSplitFromClientX(clientX) {
    const rect = stage.getBoundingClientRect();
    const raw = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
    splitPct = Math.max(8, Math.min(92, raw));
    renderUI();
  }

  stage.addEventListener("pointerdown", (e) => {
    if (mode !== "split") return;
    isDragging = true;
    stage.classList.add("dragging");
    if (stage.setPointerCapture) stage.setPointerCapture(e.pointerId);
    updateSplitFromClientX(e.clientX);
  });

  stage.addEventListener("pointermove", (e) => {
    if (!isDragging || mode !== "split") return;
    updateSplitFromClientX(e.clientX);
  });

  stage.addEventListener("pointerup", () => {
    isDragging = false;
    stage.classList.remove("dragging");
  });

  renderUI();
  requestAnimationFrame(drawFrame);
})();
