/**
 * hero_lungs_3d.js — Interactive 3D Cardiopulmonary & Smoking-Duration Experience (Three.js)
 * Features:
 *   - Beating 3D translucent anatomical heart (72 BPM lub-dub) + aortic & pulmonary vessels
 *   - Real-time Years Smoked (0–30 yrs) live biological morphing (tissue color, tar relief, airway constriction, lesions, smoke)
 *   - Delicate sweeping 3D clinical X-Ray scan ring + Airways X-Ray / Surface Tissue mode toggle
 *   - Multi-generation 3D bronchial trees, expanding alveoli, and live airway particle streams
 *   - 3D-tracked floating editorial telemetry pills + pointer parallax & drag-to-orbit
 */

(function () {
  const container = document.getElementById("heroLungsStage");
  const annotationsEl = document.getElementById("heroLungAnnotations");
  if (!container || typeof THREE === "undefined") return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (e) {
    return;
  }

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  container.appendChild(renderer.domElement);
  container.classList.add("ready");

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 4 / 3.4, 0.1, 50);
  camera.position.set(0, 0.08, 7.6);
  camera.lookAt(0, -0.06, 0);

  let stageW = 560;
  let stageH = 476;

  function resize() {
    stageW = Math.max(280, container.clientWidth);
    stageH = Math.max(240, container.clientHeight || Math.round(stageW * 0.85));
    renderer.setSize(stageW, stageH, false);
    camera.aspect = stageW / stageH;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  resize();

  // ── 1. Pure-White Editorial Studio Lighting ─────────────────────────────────
  scene.add(new THREE.HemisphereLight(0xffffff, 0xf4e3e5, 1.44));

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
  keyLight.position.set(-4.5, 6, 7.5);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffd6db, 0.98);
  rimLight.position.set(5, 3, -5);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0xf8fafc, 0.62);
  fillLight.position.set(3.5, -2.5, 4.5);
  scene.add(fillLight);

  const rootGroup = new THREE.Group();
  rootGroup.position.set(0, 0.04, 0);
  scene.add(rootGroup);

  // ── 2. Procedural Anatomical Tissue & Cigarette Textures ────────────────────
  function createHealthyTissueTextures() {
    const size = 512;
    const colorC = document.createElement("canvas");
    colorC.width = size;
    colorC.height = size;
    const cctx = colorC.getContext("2d");

    const bumpC = document.createElement("canvas");
    bumpC.width = size;
    bumpC.height = size;
    const bctx = bumpC.getContext("2d");

    cctx.fillStyle = "#f78a9f";
    cctx.fillRect(0, 0, size, size);
    bctx.fillStyle = "#888888";
    bctx.fillRect(0, 0, size, size);

    const cells = [];
    for (let i = 0; i < 95; i++) {
      const angle = i * 2.39996;
      const rad = Math.sqrt(i / 95) * size * 0.48;
      const x = (size * 0.5 + Math.cos(angle) * rad + (i * 37) % 41) % size;
      const y = (size * 0.5 + Math.sin(angle) * rad + (i * 53) % 43) % size;
      cells.push([x, y]);
    }

    cells.forEach(([x, y], idx) => {
      const r = 22 + (idx % 15);
      const cg = cctx.createRadialGradient(x, y, 2, x, y, r);
      cg.addColorStop(0, "rgba(255, 192, 206, 0.35)");
      cg.addColorStop(0.75, "rgba(247, 138, 159, 0.12)");
      cg.addColorStop(1, "rgba(218, 102, 126, 0.28)");
      cctx.fillStyle = cg;
      cctx.beginPath();
      cctx.arc(x, y, r, 0, Math.PI * 2);
      cctx.fill();

      const bg = bctx.createRadialGradient(x, y, 1, x, y, r);
      bg.addColorStop(0, "rgba(255, 255, 255, 0.45)");
      bg.addColorStop(0.8, "rgba(180, 180, 180, 0.2)");
      bg.addColorStop(1, "rgba(60, 60, 60, 0.45)");
      bctx.fillStyle = bg;
      bctx.beginPath();
      bctx.arc(x, y, r, 0, Math.PI * 2);
      bctx.fill();
    });

    cctx.strokeStyle = "rgba(255, 212, 222, 0.42)";
    cctx.lineWidth = 1.2;
    for (let i = 0; i < 40; i++) {
      const x0 = (i * 97) % size;
      const y0 = (i * 131) % size;
      cctx.beginPath();
      cctx.moveTo(x0, y0);
      cctx.quadraticCurveTo(x0 + 18, y0 - 14, x0 + 36, y0 + 10);
      cctx.stroke();
    }

    const map = new THREE.CanvasTexture(colorC);
    map.colorSpace = THREE.SRGBColorSpace;
    const bumpMap = new THREE.CanvasTexture(bumpC);
    return { map, bumpMap };
  }

  // Neutral high-detail lobular + marbling map so material.color morphs cleanly 0..30 yrs
  function createMorphableTissueTextures() {
    const size = 512;
    const colorC = document.createElement("canvas");
    colorC.width = size;
    colorC.height = size;
    const cctx = colorC.getContext("2d");

    const bumpC = document.createElement("canvas");
    bumpC.width = size;
    bumpC.height = size;
    const bctx = bumpC.getContext("2d");

    cctx.fillStyle = "#f2f2f4";
    cctx.fillRect(0, 0, size, size);
    bctx.fillStyle = "#7a7a7a";
    bctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 130; i++) {
      const x = (i * 137.5) % size;
      const y = (i * 89.3 + (i % 7) * 23) % size;
      const r = 16 + (i % 26);

      const cg = cctx.createRadialGradient(x, y, 2, x, y, r);
      cg.addColorStop(0, i % 4 === 0 ? "rgba(255, 255, 255, 0.55)" : "rgba(182, 174, 178, 0.42)");
      cg.addColorStop(1, "rgba(242, 242, 244, 0)");
      cctx.fillStyle = cg;
      cctx.beginPath();
      cctx.arc(x, y, r, 0, Math.PI * 2);
      cctx.fill();

      const bg = bctx.createRadialGradient(x, y, 1, x, y, r);
      if (i % 3 === 0) {
        bg.addColorStop(0, "rgba(245, 245, 245, 0.7)");
        bg.addColorStop(1, "rgba(120, 120, 120, 0)");
      } else {
        bg.addColorStop(0, "rgba(25, 25, 25, 0.72)");
        bg.addColorStop(1, "rgba(120, 120, 120, 0)");
      }
      bctx.fillStyle = bg;
      bctx.beginPath();
      bctx.arc(x, y, r, 0, Math.PI * 2);
      bctx.fill();
    }

    cctx.strokeStyle = "rgba(145, 138, 142, 0.35)";
    cctx.lineWidth = 1.6;
    for (let i = 0; i < 50; i++) {
      const x0 = (i * 73) % size;
      const y0 = (i * 113) % size;
      cctx.beginPath();
      cctx.moveTo(x0, y0);
      cctx.bezierCurveTo(x0 + 20, y0 - 14, x0 + 32, y0 + 20, x0 + 48, y0 + 6);
      cctx.stroke();
    }

    const map = new THREE.CanvasTexture(colorC);
    map.colorSpace = THREE.SRGBColorSpace;
    const bumpMap = new THREE.CanvasTexture(bumpC);
    return { map, bumpMap };
  }

  function createCorkFilterTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#f29c3f";
    ctx.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 240; i++) {
      const x = (i * 53) % 256;
      const y = (i * 37) % 128;
      ctx.fillStyle = i % 2 === 0 ? "rgba(255, 224, 178, 0.42)" : "rgba(194, 102, 22, 0.34)";
      ctx.fillRect(x, y, 3 + (i % 4), 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createPaperTexture() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fcfcfc";
    ctx.fillRect(0, 0, 128, 256);
    ctx.fillStyle = "rgba(218, 218, 224, 0.45)";
    for (let y = 0; y < 256; y += 6) {
      ctx.fillRect(0, y, 128, 1);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createGlowTexture(innerRgba, outerRgba) {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, innerRgba);
    g.addColorStop(0.5, outerRgba);
    g.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // ── 3. Floating Ground Shadow Plane ─────────────────────────────────────────
  function createShadowTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(128, 32, 8, 128, 32, 124);
    g.addColorStop(0, "rgba(105, 112, 124, 0.24)");
    g.addColorStop(0.55, "rgba(105, 112, 124, 0.09)");
    g.addColorStop(1, "rgba(105, 112, 124, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 0.54),
    new THREE.MeshBasicMaterial({ map: createShadowTexture(), transparent: true, depthWrite: false })
  );
  shadowMesh.position.set(0, -1.64, -0.1);
  shadowMesh.rotation.x = -Math.PI / 2 + 0.14;
  scene.add(shadowMesh);

  // ── 4. Multi-Lobe Anatomical Sculpted Lung Shells ───────────────────────────
  function createLungGeometry(side, isRightLobe) {
    const geo = new THREE.SphereGeometry(1, 72, 56);
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      const t = Math.max(0, Math.min(1, (y + 1) * 0.5));
      const widthProfile = 0.44 + 0.45 * Math.sin(Math.pow(1 - t, 0.76) * Math.PI * 0.72);
      x *= widthProfile;

      const medial = -x * side;
      if (medial > 0) {
        x += side * medial * 0.44;
      }
      if (side === -1 && y < -0.1 && y > -0.75 && medial > 0) {
        x -= 0.08 * Math.sin(((y + 0.75) / 0.65) * Math.PI);
      }
      x += side * 0.17 * (1 - t);

      y *= 1.25;

      if (t < 0.2) {
        const arch = Math.exp(-Math.pow((x - side * 0.12) * 2.2, 2)) * (1 - t / 0.2);
        y += 0.15 * arch;
      }

      const zScale = 0.63 * (0.72 + 0.28 * Math.sin(t * Math.PI));
      z *= zScale;

      if (z > -0.05) {
        const obliqueDist = Math.abs(y - (0.04 - x * side * 0.42));
        const oblique = Math.exp(-Math.pow(obliqueDist * 13, 2)) * 0.048;
        z -= oblique;
      }

      if (isRightLobe && z > 0.02 && y > 0.04) {
        const horizDist = Math.abs(y - (0.28 + x * 0.08));
        const horiz = Math.exp(-Math.pow(horizDist * 15, 2)) * 0.036;
        z -= horiz;
      }

      pos.setXYZ(i, x, y, z);
    }

    geo.computeVertexNormals();
    return geo;
  }

  // ── 5. Multi-Generation 3D Bronchial Tree + Alveoli / Lesion Hotspots ───────
  function buildBronchialTree(parent, side, hasHotspots) {
    const scaleRadius = hasHotspots ? 0.78 : 1.0;
    const primaryMat = new THREE.MeshPhysicalMaterial({
      color: 0xffced8,
      roughness: 0.36,
      clearcoat: 0.22,
    });
    const fineMat = new THREE.MeshPhysicalMaterial({
      color: 0xffe6eb,
      roughness: 0.34,
      clearcoat: 0.20,
    });
    const alveolarMat = new THREE.MeshPhysicalMaterial({
      color: 0xff9fb4,
      emissive: new THREE.Color(0xf4607e),
      emissiveIntensity: 0.20,
      roughness: 0.28,
      clearcoat: 0.35,
    });
    const surfaceVesselMat = new THREE.MeshPhysicalMaterial({
      color: 0xfeb8c6,
      roughness: 0.45,
      transparent: true,
      opacity: 0.72,
    });

    const alveoliGroups = [];
    const hotspotRings = [];
    const airwayCurves = [];

    const hilum = new THREE.Vector3(-side * 0.20, 0.34, 0.02);

    const lobarSpecs = [
      {
        pts: [hilum, new THREE.Vector3(-side * 0.02, 0.46, 0.05), new THREE.Vector3(side * 0.06, 0.68, 0.02)],
        subs: [
          [new THREE.Vector3(side * 0.02, 0.88, 0.04), new THREE.Vector3(-side * 0.02, 1.02, 0.02)],
          [new THREE.Vector3(side * 0.16, 0.78, 0.10), new THREE.Vector3(side * 0.22, 0.90, 0.05)],
          [new THREE.Vector3(side * 0.18, 0.58, -0.06), new THREE.Vector3(side * 0.26, 0.64, -0.10)],
        ],
      },
      {
        pts: [hilum, new THREE.Vector3(side * 0.04, 0.24, 0.06), new THREE.Vector3(side * 0.18, 0.12, 0.08)],
        subs: [
          [new THREE.Vector3(side * 0.28, 0.22, 0.12), new THREE.Vector3(side * 0.36, 0.26, 0.06)],
          [new THREE.Vector3(side * 0.26, 0.02, 0.14), new THREE.Vector3(side * 0.35, -0.08, 0.08)],
          [new THREE.Vector3(side * 0.14, 0.04, -0.08), new THREE.Vector3(side * 0.24, -0.06, -0.14)],
        ],
      },
      {
        pts: [hilum, new THREE.Vector3(side * 0.02, -0.04, 0.04), new THREE.Vector3(side * 0.14, -0.36, 0.04)],
        subs: [
          [new THREE.Vector3(side * 0.24, -0.46, 0.12), new THREE.Vector3(side * 0.34, -0.62, 0.08)],
          [new THREE.Vector3(side * 0.18, -0.64, 0.06), new THREE.Vector3(side * 0.26, -0.82, 0.02)],
          [new THREE.Vector3(side * 0.02, -0.52, -0.04), new THREE.Vector3(-side * 0.04, -0.78, -0.06)],
        ],
      },
    ];

    lobarSpecs.forEach((lobar) => {
      const lobarCurve = new THREE.CatmullRomCurve3(lobar.pts);
      const lobarMesh = new THREE.Mesh(
        new THREE.TubeGeometry(lobarCurve, 18, 0.046 * scaleRadius, 12, false),
        primaryMat
      );
      lobarMesh.renderOrder = 1;
      parent.add(lobarMesh);

      const lobarEnd = lobar.pts[lobar.pts.length - 1];

      lobar.subs.forEach((subPts) => {
        const segCurve = new THREE.CatmullRomCurve3([lobarEnd, subPts[0], subPts[1]]);
        const segMesh = new THREE.Mesh(
          new THREE.TubeGeometry(segCurve, 14, 0.027 * scaleRadius, 10, false),
          fineMat
        );
        segMesh.renderOrder = 1;
        parent.add(segMesh);

        airwayCurves.push(new THREE.CatmullRomCurve3([...lobar.pts, subPts[0], subPts[1]]));

        const tip = subPts[1];
        const forks = [
          new THREE.Vector3(tip.x + side * 0.06, tip.y + 0.06, tip.z + 0.05),
          new THREE.Vector3(tip.x + side * 0.05, tip.y - 0.07, tip.z - 0.04),
        ];

        forks.forEach((forkEnd, fIdx) => {
          const forkMesh = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3([tip, forkEnd]), 8, 0.014 * scaleRadius, 8, false),
            fineMat
          );
          forkMesh.renderOrder = 1;
          parent.add(forkMesh);

          const cluster = new THREE.Group();
          cluster.position.copy(forkEnd);
          const sacCount = 4;
          const sacRadius = 0.030;
          for (let k = 0; k < sacCount; k++) {
            const ang = (k / sacCount) * Math.PI * 2 + fIdx;
            const sac = new THREE.Mesh(new THREE.SphereGeometry(sacRadius, 10, 8), alveolarMat);
            sac.position.set(
              Math.cos(ang) * sacRadius * 0.9,
              Math.sin(ang) * sacRadius * 0.9,
              ((k % 2 === 0 ? 1 : -1) * sacRadius) * 0.6
            );
            sac.renderOrder = 1;
            cluster.add(sac);
          }
          parent.add(cluster);
          alveoliGroups.push(cluster);
        });
      });
    });

    const surfCurves = [
      [new THREE.Vector3(-side * 0.16, 0.34, 0.34), new THREE.Vector3(side * 0.10, 0.16, 0.50), new THREE.Vector3(side * 0.28, -0.02, 0.43)],
      [new THREE.Vector3(side * 0.08, 0.16, 0.50), new THREE.Vector3(side * 0.16, -0.24, 0.52), new THREE.Vector3(side * 0.26, -0.60, 0.40)],
    ];
    surfCurves.forEach((pts) => {
      const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.013, 8, false), surfaceVesselMat);
      m.renderOrder = 3;
      parent.add(m);
    });

    if (hasHotspots) {
      const spots = [
        new THREE.Vector3(0.18, 0.58, 0.14),
        new THREE.Vector3(0.24, 0.06, 0.22),
        new THREE.Vector3(0.16, -0.44, 0.18),
        new THREE.Vector3(-0.02, -0.68, 0.14),
      ];
      spots.forEach((pos, idx) => {
        const coreMat = new THREE.MeshBasicMaterial({ color: 0xff4c4c, transparent: true, opacity: 0 });
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), coreMat);
        core.position.copy(pos);
        core.renderOrder = 1;
        parent.add(core);

        const ringMat = new THREE.MeshBasicMaterial({
          color: 0xff6b4a,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.075, 0.105, 24), ringMat);
        ring.position.copy(pos);
        ring.renderOrder = 1;
        parent.add(ring);

        hotspotRings.push({ ring, ringMat, coreMat, phase: idx * 1.3 });
      });
    }

    return {
      alveoliGroups,
      primaryMat,
      fineMat,
      alveolarMat,
      surfaceVesselMat,
      hotspotRings,
      airwayCurves,
    };
  }

  // Build Healthy Left Lung & Morphable Exposed Right Lung
  const healthyTex = createHealthyTissueTextures();
  const morphTex = createMorphableTissueTextures();

  const healthyPivot = new THREE.Group();
  healthyPivot.position.set(-0.78, -0.08, 0);
  healthyPivot.rotation.z = -0.10;
  rootGroup.add(healthyPivot);

  const healthyShellMat = new THREE.MeshPhysicalMaterial({
    map: healthyTex.map,
    bumpMap: healthyTex.bumpMap,
    bumpScale: 0.028,
    roughness: 0.28,
    metalness: 0.0,
    clearcoat: 0.42,
    clearcoatRoughness: 0.25,
    sheen: 0.55,
    sheenColor: new THREE.Color(0xffdde4),
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const healthyShell = new THREE.Mesh(createLungGeometry(-1, false), healthyShellMat);
  healthyShell.renderOrder = 2;
  healthyPivot.add(healthyShell);
  const healthyTree = buildBronchialTree(healthyPivot, -1, false);

  const smokerPivot = new THREE.Group();
  smokerPivot.position.set(0.78, -0.08, 0);
  smokerPivot.rotation.z = 0.10;
  rootGroup.add(smokerPivot);

  const smokerShellMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x8b484b),
    map: morphTex.map,
    bumpMap: morphTex.bumpMap,
    bumpScale: 0.052,
    roughness: 0.48,
    metalness: 0.02,
    clearcoat: 0.24,
    transparent: true,
    opacity: 0.50,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const smokerShell = new THREE.Mesh(createLungGeometry(1, true), smokerShellMat);
  smokerShell.renderOrder = 2;
  smokerPivot.add(smokerShell);
  const smokerTree = buildBronchialTree(smokerPivot, 1, true);

  // ── 6. Detailed 3D Trachea, Larynx Rim & Carina ─────────────────────────────
  const tracheaGroup = new THREE.Group();
  rootGroup.add(tracheaGroup);

  const tracheaMat = new THREE.MeshPhysicalMaterial({ color: 0xf27b91, roughness: 0.36, clearcoat: 0.22 });
  const cartilageMat = new THREE.MeshPhysicalMaterial({ color: 0xffc6d1, roughness: 0.30, clearcoat: 0.30 });

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.112, 0.88, 32), tracheaMat);
  stem.position.set(0, 1.00, 0);
  tracheaGroup.add(stem);

  const larynxCollar = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.024, 14, 32), cartilageMat);
  larynxCollar.rotation.x = Math.PI / 2;
  larynxCollar.position.set(0, 1.41, 0);
  tracheaGroup.add(larynxCollar);

  const topInner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.072, 0.04, 24),
    new THREE.MeshBasicMaterial({ color: 0xa6384e })
  );
  topInner.position.set(0, 1.43, 0);
  tracheaGroup.add(topInner);

  for (let i = 0; i < 8; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.110, 0.014, 12, 28), cartilageMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.68 + i * 0.095, 0);
    tracheaGroup.add(ring);
  }

  [-1, 1].forEach((side) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.62, 0),
      new THREE.Vector3(side * 0.24, 0.46, 0.02),
      new THREE.Vector3(side * 0.60, 0.26, 0.02),
    ]);
    tracheaGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.080, 16, false), tracheaMat));
  });

  // ── 7. Beating 3D Translucent Heart & Pulmonary Vascular Arches ─────────────
  const heartGroup = new THREE.Group();
  heartGroup.position.set(-0.08, -0.36, 0.16);
  heartGroup.rotation.z = -0.22;
  rootGroup.add(heartGroup);

  function createHeartGeometry() {
    const geo = new THREE.SphereGeometry(0.28, 42, 32);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      const t = Math.max(0, Math.min(1, (y + 0.28) / 0.56)); // 0 = bottom apex, 1 = upper base
      const taper = 0.28 + 0.85 * Math.pow(t, 0.65);
      x *= taper * 1.05;
      z *= taper * 0.86;
      y *= 1.18;

      // Subtle upper atrial cleft
      if (t > 0.72) {
        y -= 0.04 * Math.exp(-Math.pow(x * 8, 2));
      }
      // Point apex slightly left/down
      if (t < 0.4) {
        x -= (0.4 - t) * 0.12;
      }

      pos.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  const heartMat = new THREE.MeshPhysicalMaterial({
    color: 0xe85a71,
    emissive: new THREE.Color(0xc8374f),
    emissiveIntensity: 0.18,
    roughness: 0.26,
    clearcoat: 0.48,
    transparent: true,
    opacity: 0.82,
  });
  const heartMesh = new THREE.Mesh(createHeartGeometry(), heartMat);
  heartMesh.renderOrder = 2;
  heartGroup.add(heartMesh);

  // Aortic arch & left/right pulmonary vessel arches connecting to hila
  const vesselMat = new THREE.MeshPhysicalMaterial({
    color: 0xf17b90,
    roughness: 0.32,
    clearcoat: 0.30,
    transparent: true,
    opacity: 0.78,
  });
  const aorticCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, 0.18, 0.02),
    new THREE.Vector3(0.00, 0.38, 0.04),
    new THREE.Vector3(0.12, 0.34, -0.04),
    new THREE.Vector3(0.14, 0.16, -0.08),
  ]);
  heartGroup.add(new THREE.Mesh(new THREE.TubeGeometry(aorticCurve, 18, 0.042, 12, false), vesselMat));

  [
    [new THREE.Vector3(-0.04, 0.14, 0.02), new THREE.Vector3(-0.22, 0.24, 0.00), new THREE.Vector3(-0.42, 0.28, -0.06)],
    [new THREE.Vector3(0.04, 0.14, 0.02), new THREE.Vector3(0.24, 0.24, 0.00), new THREE.Vector3(0.46, 0.28, -0.06)],
  ].forEach((pts) => {
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.032, 10, false), vesselMat);
    heartGroup.add(m);
  });

  // ── 8. Delicate Sweeping 3D Clinical Scan Plane (Airways X-Ray Mode) ────────
  const scanGroup = new THREE.Group();
  rootGroup.add(scanGroup);

  const scanRingMat = new THREE.MeshBasicMaterial({
    color: 0xe56b6f,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const scanRing = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.008, 8, 72), scanRingMat);
  scanRing.rotation.x = Math.PI / 2;
  scanGroup.add(scanRing);

  const scanDiscMat = new THREE.MeshBasicMaterial({
    color: 0xe56b6f,
    transparent: true,
    opacity: 0.032,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const scanDisc = new THREE.Mesh(new THREE.CircleGeometry(1.74, 48), scanDiscMat);
  scanDisc.rotation.x = Math.PI / 2;
  scanGroup.add(scanDisc);

  // ── 9. Live 3D Oxygen & Smoke-Tar Airflow Particle Streams ──────────────────
  const oxyTex = createGlowTexture("rgba(255, 255, 255, 0.98)", "rgba(255, 190, 206, 0.65)");
  const tarTex = createGlowTexture("rgba(45, 20, 22, 0.92)", "rgba(218, 92, 58, 0.45)");

  const oxyParticles = Array.from({ length: 24 }, (_, i) => {
    const mat = new THREE.SpriteMaterial({ map: oxyTex, transparent: true, opacity: 0.85, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(0.08, 0.08, 1);
    sp.renderOrder = 1;
    healthyPivot.add(sp);
    return {
      sprite: sp,
      mat,
      curveIdx: i % healthyTree.airwayCurves.length,
      progress: (i / 24) % 1,
      speed: 0.28 + (i % 4) * 0.04,
    };
  });

  const tarParticles = Array.from({ length: 22 }, (_, i) => {
    const mat = new THREE.SpriteMaterial({ map: tarTex, transparent: true, opacity: 0.82, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(0.085, 0.085, 1);
    sp.renderOrder = 1;
    smokerPivot.add(sp);
    return {
      sprite: sp,
      mat,
      curveIdx: i % smokerTree.airwayCurves.length,
      progress: (i / 22) % 1,
      speed: 0.16 + (i % 4) * 0.03,
    };
  });

  // ── 10. Textured 3D Cigarette, Ember PointLight, Sparks & Volumetric Smoke ──
  const cigGroup = new THREE.Group();
  cigGroup.position.set(0.96, -1.02, 0.74);
  cigGroup.rotation.set(0.06, -0.22, 0.36);
  rootGroup.add(cigGroup);

  const cigMaterials = [];
  const addCigPart = (mesh) => {
    mesh.material.transparent = true;
    cigMaterials.push(mesh.material);
    cigGroup.add(mesh);
    return mesh;
  };

  const filterMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.086, 0.086, 0.44, 32),
    new THREE.MeshPhysicalMaterial({ map: createCorkFilterTexture(), roughness: 0.52 })
  );
  filterMesh.rotation.z = Math.PI / 2;
  filterMesh.position.x = -0.50;
  addCigPart(filterMesh);

  const goldBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0875, 0.0875, 0.025, 32),
    new THREE.MeshPhysicalMaterial({ color: 0xeab308, roughness: 0.28, metalness: 0.45 })
  );
  goldBand.rotation.z = Math.PI / 2;
  goldBand.position.x = -0.27;
  addCigPart(goldBand);

  const paperMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 0.98, 32),
    new THREE.MeshPhysicalMaterial({ map: createPaperTexture(), roughness: 0.48 })
  );
  paperMesh.rotation.z = Math.PI / 2;
  paperMesh.position.x = 0.23;
  addCigPart(paperMesh);

  const ashMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.076, 0.085, 0.07, 28),
    new THREE.MeshPhysicalMaterial({ color: 0x6f6d75, roughness: 0.92 })
  );
  ashMesh.rotation.z = Math.PI / 2;
  ashMesh.position.x = 0.735;
  addCigPart(ashMesh);

  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xff5a32,
    emissive: new THREE.Color(0xff3818),
    emissiveIntensity: 1.0,
    roughness: 0.55,
  });
  const emberMesh = new THREE.Mesh(new THREE.SphereGeometry(0.078, 24, 16), emberMat);
  emberMesh.scale.set(0.45, 1, 1);
  emberMesh.position.x = 0.77;
  addCigPart(emberMesh);

  const emberLight = new THREE.PointLight(0xff5a36, 0.85, 2.3);
  emberLight.position.set(0.84, 0.06, 0.14);
  cigGroup.add(emberLight);

  const tipAnchor = new THREE.Object3D();
  tipAnchor.position.set(0.81, 0.04, 0);
  cigGroup.add(tipAnchor);

  const smokeTex = createGlowTexture("rgba(168, 154, 160, 0.62)", "rgba(186, 174, 180, 0.24)");
  const smokeGroup = new THREE.Group();
  rootGroup.add(smokeGroup);

  const smokeParticles = Array.from({ length: 24 }, (_, i) => {
    const mat = new THREE.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0, depthWrite: false });
    const sprite = new THREE.Sprite(mat);
    sprite.renderOrder = 3;
    smokeGroup.add(sprite);
    return {
      sprite,
      mat,
      life: i / 24,
      wobbleOffset: i * 0.8,
      driftX: (i % 2 === 0 ? 1 : -1) * 0.10 - 0.12,
    };
  });

  const sparkTex = createGlowTexture("rgba(255, 140, 48, 0.98)", "rgba(255, 72, 24, 0.4)");
  const sparkParticles = Array.from({ length: 6 }, (_, i) => {
    const mat = new THREE.SpriteMaterial({ map: sparkTex, transparent: true, opacity: 0, depthWrite: false });
    const sprite = new THREE.Sprite(mat);
    sprite.renderOrder = 4;
    smokeGroup.add(sprite);
    return { sprite, mat, life: (i / 6) % 1, seed: i * 1.9 };
  });

  // ── 11. 3D-Tracked Editorial Callout Pills ──────────────────────────────────
  const healthyAnchor = new THREE.Object3D();
  healthyAnchor.position.set(-1.02, 0.94, 0.24);
  rootGroup.add(healthyAnchor);

  const smokerAnchor = new THREE.Object3D();
  smokerAnchor.position.set(1.04, 0.78, 0.24);
  rootGroup.add(smokerAnchor);

  // Subtle 3D anchor marker dots on the lungs
  const markerMatHealthy = new THREE.MeshBasicMaterial({ color: 0xf4859d });
  const markerMatSmoker = new THREE.MeshBasicMaterial({ color: 0xc8434a });
  const dotL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), markerMatHealthy);
  dotL.position.copy(healthyAnchor.position);
  rootGroup.add(dotL);

  const dotR = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), markerMatSmoker);
  dotR.position.copy(smokerAnchor.position);
  rootGroup.add(dotR);

  let healthyCallout = null;
  let smokerCalloutTitle = null;
  let smokerCalloutSub = null;
  let smokerCallout = null;

  if (annotationsEl) {
    healthyCallout = document.createElement("div");
    healthyCallout.className = "lung-callout";
    healthyCallout.innerHTML = `
      <div class="lung-callout-head"><span class="lung-callout-dot"></span>Healthy Lung</div>
      <div class="lung-callout-sub">100% capacity &middot; Open alveoli</div>
    `;
    annotationsEl.appendChild(healthyCallout);

    smokerCallout = document.createElement("div");
    smokerCallout.className = "lung-callout";
    smokerCallout.innerHTML = `
      <div class="lung-callout-head"><span class="lung-callout-dot exposed"></span><span class="js-yrs">18 yrs smoked</span></div>
      <div class="lung-callout-sub js-sub">65% capacity &middot; Tar &amp; constriction</div>
    `;
    annotationsEl.appendChild(smokerCallout);
    smokerCalloutTitle = smokerCallout.querySelector(".js-yrs");
    smokerCalloutSub = smokerCallout.querySelector(".js-sub");
  }

  // ── 12. View Mode Toggle & Years Smoked Live Scrubber ───────────────────────
  let isXrayMode = true;
  let targetHealthyOpacity = 0.38;
  let targetSmokerOpacity = 0.50;

  const modeBtns = document.querySelectorAll(".hero-3d-mode-btn[data-lung-mode]");
  modeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.getAttribute("data-lung-mode");
      isXrayMode = mode !== "surface";
      modeBtns.forEach((b) => b.classList.toggle("active", b === btn));
      if (!isXrayMode) {
        targetHealthyOpacity = 0.94;
        targetSmokerOpacity = 0.97;
        healthyShellMat.depthWrite = true;
        smokerShellMat.depthWrite = true;
      } else {
        targetHealthyOpacity = 0.38;
        targetSmokerOpacity = 0.50;
        healthyShellMat.depthWrite = false;
        smokerShellMat.depthWrite = false;
      }
    });
  });

  const slider = document.getElementById("smokingYearsSlider");
  const sliderValEl = document.getElementById("smokingYearsVal");
  let yearsSmoked = slider ? parseInt(slider.value, 10) || 0 : 18;
  let targetDmg = yearsSmoked / 30;
  let dmg = targetDmg;

  function updateExposureTelemetry(yrs) {
    if (sliderValEl) sliderValEl.textContent = `${yrs} yrs`;
    if (smokerCalloutTitle) {
      smokerCalloutTitle.textContent = yrs === 0 ? "0 yrs (Clean)" : `${yrs} yrs smoked`;
    }
    if (smokerCalloutSub) {
      const d = yrs / 30;
      const cap = Math.round(100 - d * 58);
      let status = "Clean airways";
      if (yrs >= 20) status = "Severe tar & lesions";
      else if (yrs >= 10) status = "Tar & constriction";
      else if (yrs >= 1) status = "Early airway irritation";
      smokerCalloutSub.textContent = `${cap}% capacity · ${status}`;
    }
  }
  updateExposureTelemetry(yearsSmoked);

  if (slider) {
    slider.addEventListener("input", () => {
      yearsSmoked = parseInt(slider.value, 10) || 0;
      targetDmg = yearsSmoked / 30;
      updateExposureTelemetry(yearsSmoked);
    });
  }

  // Color endpoints for 0..30 yrs biological morphing
  const cShellHealthy = new THREE.Color(0xf78a9f);
  const cShellTar = new THREE.Color(0x452023);
  const cPrimHealthy = new THREE.Color(0xffced8);
  const cPrimTar = new THREE.Color(0x66262c);
  const cFineHealthy = new THREE.Color(0xffe6eb);
  const cFineTar = new THREE.Color(0x4a1d21);
  const cAlvHealthy = new THREE.Color(0xff9fb4);
  const cAlvTar = new THREE.Color(0x472024);
  const cAlvEmissiveHealthy = new THREE.Color(0xf4607e);
  const cAlvEmissiveTar = new THREE.Color(0x2a0c0f);
  const cVesselHealthy = new THREE.Color(0xfeb8c6);
  const cVesselTar = new THREE.Color(0x261012);

  // ── 13. Interactive Pointer Parallax & Drag-to-Orbit ────────────────────────
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragBaseYaw = 0;
  let dragBasePitch = 0;
  let targetYaw = 0;
  let targetPitch = 0;
  let currentYaw = 0;
  let currentPitch = 0;

  const canvas = renderer.domElement;

  canvas.addEventListener("pointerdown", (e) => {
    isDragging = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragBaseYaw = targetYaw;
    dragBasePitch = targetPitch;
    container.classList.add("dragging");
    if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (isDragging) {
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      targetYaw = Math.max(-1.15, Math.min(1.15, dragBaseYaw + dx * 0.008));
      targetPitch = Math.max(-0.42, Math.min(0.42, dragBasePitch + dy * 0.006));
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    targetYaw = nx * 0.16;
    targetPitch = ny * 0.09;
  });

  function resetPointer(e) {
    if (isDragging) {
      isDragging = false;
      container.classList.remove("dragging");
      if (e && canvas.releasePointerCapture && canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    }
    targetYaw = 0;
    targetPitch = 0;
  }

  canvas.addEventListener("pointerup", resetPointer);
  canvas.addEventListener("pointercancel", resetPointer);
  canvas.addEventListener("pointerleave", () => {
    if (!isDragging) {
      targetYaw = 0;
      targetPitch = 0;
    }
  });

  // ── 14. Animation Loop ──────────────────────────────────────────────────────
  let lastTime = performance.now();
  const tipWorld = new THREE.Vector3();
  const tipLocal = new THREE.Vector3();
  const tmpPt = new THREE.Vector3();
  const projVec = new THREE.Vector3();

  function positionCallout(el, anchorObj, alignRight) {
    if (!el) return;
    anchorObj.getWorldPosition(projVec).project(camera);
    const px = (projVec.x * 0.5 + 0.5) * stageW;
    const py = (-projVec.y * 0.5 + 0.5) * stageH;
    const w = el.offsetWidth || 165;
    const h = el.offsetHeight || 42;
    const rawLeft = alignRight ? px - 14 : px - w + 14;
    const left = Math.max(6, Math.min(stageW - w - 6, rawLeft));
    const top = Math.max(6, Math.min(stageH - h - 6, py - h - 10));
    el.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
  }

  function animate(now) {
    const dt = Math.max(0, Math.min(0.05, (now - lastTime) * 0.001));
    lastTime = now;
    const tSec = now * 0.001;

    // Smoothly interpolate biological damage state (0..1) from slider
    dmg += (targetDmg - dmg) * 0.1;

    // Morph right lung shell & internal bronchial tree colors
    smokerShellMat.color.lerpColors(cShellHealthy, cShellTar, dmg);
    smokerShellMat.roughness = 0.28 + dmg * 0.34;
    smokerShellMat.bumpScale = 0.025 + dmg * 0.042;
    smokerShellMat.clearcoat = 0.42 - dmg * 0.28;

    smokerTree.primaryMat.color.lerpColors(cPrimHealthy, cPrimTar, dmg);
    smokerTree.fineMat.color.lerpColors(cFineHealthy, cFineTar, dmg);
    smokerTree.alveolarMat.color.lerpColors(cAlvHealthy, cAlvTar, dmg);
    smokerTree.alveolarMat.emissive.lerpColors(cAlvEmissiveHealthy, cAlvEmissiveTar, dmg);
    smokerTree.surfaceVesselMat.color.lerpColors(cVesselHealthy, cVesselTar, dmg);

    // Smooth opacity interpolation for X-Ray / Surface toggle
    const targetSmokerModeOpacity = isXrayMode ? (0.38 + dmg * 0.18) : 0.96;
    targetSmokerOpacity = targetSmokerModeOpacity;
    healthyShellMat.opacity += (targetHealthyOpacity - healthyShellMat.opacity) * 0.12;
    smokerShellMat.opacity += (targetSmokerOpacity - smokerShellMat.opacity) * 0.12;

    // Breathing cycle (0..1)
    const cycle = prefersReducedMotion ? 0 : (Math.sin(tSec * 1.55) * 0.5 + 0.5);
    const smokerPhase = prefersReducedMotion ? 0 : (Math.sin(tSec * 1.55 - 0.35 * dmg) * 0.5 + 0.5);

    const healthyExpand = 1 + cycle * 0.072;
    const smokerExpandAmp = 0.072 - dmg * 0.050;
    const smokerExpand = 1 + smokerPhase * smokerExpandAmp;

    healthyPivot.scale.set(healthyExpand, 1 + cycle * 0.048, healthyExpand);
    smokerPivot.scale.set(smokerExpand, 1 + smokerPhase * (smokerExpandAmp * 0.68), smokerExpand);

    // Alveoli expansion & glow on inhale
    const healthyAlvScale = 1 + cycle * 0.24;
    healthyTree.alveoliGroups.forEach((grp) => grp.scale.setScalar(healthyAlvScale));
    healthyTree.alveolarMat.emissiveIntensity = 0.18 + cycle * 0.24;

    const smokerAlvScale = (1 - dmg * 0.28) * (1 + smokerPhase * (0.24 * (1 - dmg * 0.72)));
    smokerTree.alveoliGroups.forEach((grp) => grp.scale.setScalar(smokerAlvScale));
    smokerTree.alveolarMat.emissiveIntensity = (1 - dmg) * (0.18 + smokerPhase * 0.24);

    // Realistic 72 BPM lub-dub heartbeat
    const hb = prefersReducedMotion
      ? 0
      : Math.pow(Math.max(0, Math.sin(tSec * 7.54)), 14) * 0.085 +
        Math.pow(Math.max(0, Math.sin(tSec * 7.54 - 0.65)), 16) * 0.045;
    heartMesh.scale.setScalar(1 + hb);
    heartMat.emissiveIntensity = 0.16 + hb * 2.2;

    // Sweeping clinical scan ring in X-Ray mode
    const scanTargetOpacity = isXrayMode && !prefersReducedMotion ? 1 : 0;
    scanRingMat.opacity += (0.32 * scanTargetOpacity - scanRingMat.opacity) * 0.1;
    scanDiscMat.opacity += (0.032 * scanTargetOpacity - scanDiscMat.opacity) * 0.1;
    scanGroup.position.y = Math.sin(tSec * 0.9) * 1.15;

    // Lesion hotspots emerge progressively above 5 yrs smoked
    const lesionFactor = Math.max(0, Math.min(1, (dmg - 0.15) / 0.85));
    smokerTree.hotspotRings.forEach((hs) => {
      const p = prefersReducedMotion ? 0.3 : ((tSec * 0.75 + hs.phase) % 1);
      hs.ring.scale.setScalar(0.8 + p * 1.5);
      hs.ringMat.opacity = (1 - p) * 0.65 * lesionFactor;
      hs.coreMat.opacity = 0.85 * lesionFactor;
    });

    // Live oxygen & smoke-tar particles along 3D airway curves
    oxyParticles.forEach((p) => {
      p.progress = (p.progress + dt * (prefersReducedMotion ? 0 : p.speed * (0.75 + cycle * 0.6))) % 1;
      if (p.progress < 0) p.progress += 1;
      healthyTree.airwayCurves[p.curveIdx].getPointAt(p.progress, tmpPt);
      p.sprite.position.copy(tmpPt);
      p.mat.opacity = Math.sin(p.progress * Math.PI) * 0.9;
    });

    tarParticles.forEach((p) => {
      p.progress = (p.progress + dt * (prefersReducedMotion ? 0 : p.speed * (0.7 + smokerPhase * 0.4))) % 1;
      if (p.progress < 0) p.progress += 1;
      smokerTree.airwayCurves[p.curveIdx].getPointAt(p.progress, tmpPt);
      p.sprite.position.copy(tmpPt);
      p.mat.opacity = Math.sin(p.progress * Math.PI) * 0.88 * dmg;
    });

    // Levitation & ground shadow
    const floatY = prefersReducedMotion ? 0 : Math.sin(tSec * 1.2) * 0.042;
    rootGroup.position.y = 0.04 + floatY;
    const shScale = 1 - floatY * 0.8;
    shadowMesh.scale.set(shScale, shScale, 1);

    // Smooth orbit rotation
    currentYaw += (targetYaw - currentYaw) * 0.09;
    currentPitch += (targetPitch - currentPitch) * 0.09;
    const idleSway = prefersReducedMotion || isDragging ? 0 : Math.sin(tSec * 0.65) * 0.07;
    rootGroup.rotation.y = currentYaw + idleSway;
    rootGroup.rotation.x = currentPitch;

    // Cigarette presence, ember light, sparks & smoke scaled by exposure
    const cigVis = Math.min(1, dmg * 3.5);
    cigGroup.visible = cigVis > 0.02;
    cigMaterials.forEach((m) => { m.opacity = cigVis; });
    emberMat.emissiveIntensity = (0.75 + cycle * 1.05) * dmg;
    emberLight.intensity = (0.55 + cycle * 0.75) * dmg;

    rootGroup.updateMatrixWorld();
    tipAnchor.getWorldPosition(tipWorld);
    tipLocal.copy(tipWorld);
    rootGroup.worldToLocal(tipLocal);

    smokeParticles.forEach((p) => {
      p.life += dt * (prefersReducedMotion ? 0 : 0.32);
      if (p.life >= 1) p.life -= 1;
      const u = p.life;
      const rise = u * 1.65;
      const curlX = Math.sin(u * 5.6 + tSec * 1.7 + p.wobbleOffset) * (0.04 + u * 0.13) + u * p.driftX;
      const curlZ = Math.cos(u * 4.4 + p.wobbleOffset) * 0.06;
      p.sprite.position.set(tipLocal.x + curlX, tipLocal.y + rise, tipLocal.z + curlZ);
      const s = 0.18 + u * 0.62;
      p.sprite.scale.set(s, s, 1);
      const alpha = u < 0.15 ? (u / 0.15) * 0.58 : (1 - (u - 0.15) / 0.85) * 0.58;
      p.mat.opacity = (prefersReducedMotion ? 0.30 : Math.max(0, alpha)) * dmg;
    });

    sparkParticles.forEach((sp) => {
      sp.life += dt * (prefersReducedMotion ? 0 : 0.85);
      if (sp.life >= 1) sp.life -= 1;
      const u = sp.life;
      sp.sprite.position.set(
        tipLocal.x + Math.sin(u * 8 + sp.seed) * 0.05,
        tipLocal.y + u * 0.38,
        tipLocal.z + Math.cos(u * 7 + sp.seed) * 0.05
      );
      const s = 0.045 * (1 - u * 0.6);
      sp.sprite.scale.set(s, s, 1);
      sp.mat.opacity = prefersReducedMotion ? 0 : Math.sin(u * Math.PI) * 0.9 * dmg;
    });

    // Update 3D-tracked floating editorial telemetry pills
    positionCallout(healthyCallout, healthyAnchor, false);
    positionCallout(smokerCallout, smokerAnchor, true);

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }

  requestAnimationFrame(animate);
})();
