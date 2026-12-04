/**
 * lung_animation.js — Continuous 15-second looping motion-graphics simulation
 * Shows: 1) Healthy Lungs Breathing -> 2) Smoke Entering Lungs -> 3) Long-Term Damage & Risk
 */

(function () {
  const canvas = document.getElementById("lungCanvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const playPauseBtn = document.getElementById("lungPlayPause");
  const progressBar = document.getElementById("lungProgressBar");
  const stageCaption = document.getElementById("lungStageCaption");
  const stagePills = document.querySelectorAll(".stage-pill");

  const LOOP_DURATION = 15000; // 15 seconds per full loop
  let isPlaying = true;
  let elapsed = 0;
  let lastTime = performance.now();

  // Particle pools
  const particles = Array.from({ length: 46 }, (_, i) => ({
    x: 0,
    y: 0,
    progress: (i / 46) % 1,
    side: i % 2 === 0 ? -1 : 1,
    branch: i % 3,
    size: 2 + (i % 4),
    speed: 0.18 + (i % 5) * 0.04,
    wobble: i * 1.3,
  }));

  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, rect.width);
    const h = Math.max(260, Math.min(390, w * 0.52));
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  // Stage helper: 0 = Healthy (0-5s), 1 = Smoke Enters (5-10s), 2 = Damage (10-15s)
  function getStageInfo(tMs) {
    const sec = (tMs % LOOP_DURATION) / 1000;
    if (sec < 5) {
      return {
        index: 0,
        localT: sec / 5,
        title: "01 · HEALTHY LUNGS — Clean oxygen flows freely into elastic alveoli",
        smokeLevel: 0,
        damageLevel: 0,
      };
    }
    if (sec < 10) {
      const p = (sec - 5) / 5;
      return {
        index: 1,
        localT: p,
        title: "02 · SMOKE INHALATION — Tar, carbon monoxide & toxins coat the airways",
        smokeLevel: Math.min(1, p * 1.25),
        damageLevel: Math.max(0, (p - 0.4) * 0.6),
      };
    }
    const p = (sec - 10) / 5;
    return {
      index: 2,
      localT: p,
      title: "03 · LONG-TERM IMPACT — Restricted airflow, tar buildup & elevated cancer risk",
      smokeLevel: Math.max(0.25, 1 - p * 0.5),
      damageLevel: Math.min(1, 0.36 + p * 0.64),
    };
  }

  function lerpColor(c1, c2, t) {
    const r = Math.round(c1[0] + (c2[0] - c1[0]) * t);
    const g = Math.round(c1[1] + (c2[1] - c1[1]) * t);
    const b = Math.round(c1[2] + (c2[2] - c1[2]) * t);
    return `rgb(${r}, ${g}, ${b})`;
  }

  function drawLungLobe(cx, cy, side, breath, wScale, hScale, fillCol, strokeCol) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(side * (1 + breath * 0.065) * wScale, (1 + breath * 0.075) * hScale);

    ctx.beginPath();
    ctx.moveTo(14, -76);
    ctx.bezierCurveTo(68, -74, 108, -14, 102, 56);
    ctx.bezierCurveTo(96, 104, 52, 114, 18, 96);
    ctx.bezierCurveTo(4, 88, 6, 40, 10, -24);
    ctx.closePath();

    ctx.fillStyle = fillCol;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = strokeCol;
    ctx.stroke();

    // Inner bronchial branches
    ctx.beginPath();
    ctx.moveTo(10, -34);
    ctx.quadraticCurveTo(44, -22, 68, -6);
    ctx.moveTo(28, -24);
    ctx.quadraticCurveTo(54, 10, 74, 34);
    ctx.moveTo(36, 4);
    ctx.quadraticCurveTo(44, 42, 58, 72);
    ctx.strokeStyle = strokeCol;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.restore();
  }

  function draw(now) {
    const dt = now - lastTime;
    lastTime = now;

    if (isPlaying) {
      elapsed = (elapsed + dt) % LOOP_DURATION;
    }

    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const cx = w / 2;
    const cy = h * 0.54;
    const scale = Math.min(w / 560, h / 310);

    const stage = getStageInfo(elapsed);
    const breathAmp = 1 - stage.damageLevel * 0.62; // damaged lungs expand less
    const breath = Math.sin((elapsed / 1000) * 2.4) * breathAmp;

    // Background
    ctx.clearRect(0, 0, w, h);
    const bgGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, w * 0.6);
    bgGrad.addColorStop(0, stage.damageLevel > 0.4 ? "rgba(255, 106, 43, 0.12)" : "rgba(11, 90, 109, 0.22)");
    bgGrad.addColorStop(1, "rgba(1, 6, 16, 0.95)");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Colors shift from healthy aqua/teal -> smoky muted -> damaged dark orange-gray
    const healthyFill = [13, 86, 102];
    const damagedFill = [58, 36, 32];
    const healthyStroke = [133, 255, 240];
    const damagedStroke = [255, 106, 43];

    const lobeFill = lerpColor(healthyFill, damagedFill, stage.damageLevel);
    const lobeStroke = lerpColor(healthyStroke, damagedStroke, stage.damageLevel);

    // Trachea
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    ctx.beginPath();
    ctx.moveTo(-10, -135);
    ctx.lineTo(-10, -45);
    ctx.lineTo(-26, -24);
    ctx.moveTo(10, -135);
    ctx.lineTo(10, -45);
    ctx.lineTo(26, -24);
    ctx.strokeStyle = lobeStroke;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Trachea rings
    ctx.strokeStyle = "rgba(133, 255, 240, 0.25)";
    ctx.lineWidth = 1.5;
    for (let y = -125; y <= -55; y += 14) {
      ctx.beginPath();
      ctx.moveTo(-8, y);
      ctx.lineTo(8, y);
      ctx.stroke();
    }
    ctx.restore();

    // Left & Right Lobes
    drawLungLobe(cx, cy, -1, breath, scale, scale, lobeFill, lobeStroke);
    drawLungLobe(cx, cy, 1, breath, scale, scale, lobeFill, lobeStroke);

    // Damage hotspots in Stage 3
    if (stage.damageLevel > 0.15) {
      const spots = [
        { x: -58, y: 12 },
        { x: 62, y: -4 },
        { x: -42, y: 58 },
        { x: 48, y: 54 },
      ];
      spots.forEach((s, idx) => {
        const pulse = 0.65 + 0.35 * Math.sin(elapsed * 0.006 + idx);
        const r = (10 + stage.damageLevel * 12) * scale * pulse;
        const sx = cx + s.x * scale;
        const sy = cy + s.y * scale;
        const g = ctx.createRadialGradient(sx, sy, 1, sx, sy, r);
        g.addColorStop(0, `rgba(255, 106, 43, ${0.75 * stage.damageLevel})`);
        g.addColorStop(1, "rgba(255, 106, 43, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Flowing Particles (Clean O2 -> Smoke/Tar Plumes)
    particles.forEach((p) => {
      if (isPlaying) {
        p.progress = (p.progress + (dt / 1000) * p.speed) % 1;
      }
      const t = p.progress;
      let px, py;

      if (t < 0.38) {
        // Traveling down trachea
        const tt = t / 0.38;
        px = cx + Math.sin(tt * 8 + p.wobble) * 5 * scale;
        py = cy + (-135 + tt * 95) * scale;
      } else {
        // Branching into left/right lung
        const tt = (t - 0.38) / 0.62;
        const targetX = p.side * (26 + tt * (35 + p.branch * 18));
        const targetY = -30 + tt * (55 + p.branch * 24);
        px = cx + targetX * scale;
        py = cy + targetY * scale;
      }

      const isSmoke = stage.smokeLevel > 0.1 && (p.branch !== 0 || stage.index >= 1);
      ctx.beginPath();
      ctx.arc(px, py, (isSmoke ? p.size * 1.4 : p.size) * scale, 0, Math.PI * 2);
      if (isSmoke) {
        const alpha = 0.35 + stage.smokeLevel * 0.45;
        ctx.fillStyle = stage.index === 2 ? `rgba(255, 106, 43, ${alpha})` : `rgba(180, 190, 200, ${alpha})`;
      } else {
        ctx.fillStyle = "rgba(133, 255, 240, 0.85)";
      }
      ctx.fill();
    });

    // HUD Metrics on Canvas
    ctx.save();
    ctx.font = "500 11px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#94b8bd";
    const airflowPct = Math.round(100 - stage.damageLevel * 48);
    const tarPct = Math.round(stage.damageLevel * 85 + stage.smokeLevel * 15);
    ctx.fillText(`AIRFLOW CAPACITY: ${airflowPct}%`, 16, 24);
    ctx.fillStyle = tarPct > 40 ? "#ff6a2b" : "#85fff0";
    ctx.fillText(`IRRITATION / TAR: ${Math.min(100, tarPct)}%`, 16, 42);
    ctx.restore();

    // Sync UI controls
    if (progressBar) {
      progressBar.style.width = `${(elapsed / LOOP_DURATION) * 100}%`;
    }
    if (stageCaption && stageCaption.dataset.stage !== String(stage.index)) {
      stageCaption.dataset.stage = String(stage.index);
      stageCaption.textContent = stage.title;
      stagePills.forEach((pill, idx) => {
        pill.classList.toggle("active", idx === stage.index);
      });
    }

    requestAnimationFrame(draw);
  }

  if (playPauseBtn) {
    playPauseBtn.addEventListener("click", () => {
      isPlaying = !isPlaying;
      playPauseBtn.textContent = isPlaying ? "⏸ Pause" : "▶ Play";
    });
  }

  stagePills.forEach((pill, idx) => {
    pill.addEventListener("click", () => {
      elapsed = idx * 5000 + 50;
      isPlaying = true;
      if (playPauseBtn) playPauseBtn.textContent = "⏸ Pause";
    });
  });

  requestAnimationFrame(draw);
})();
