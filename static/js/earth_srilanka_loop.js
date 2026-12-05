/**
 * earth_srilanka_loop.js — Realistic 3D WebGL Earth (Three.js)
 * Loop: 1) Rotating 3D Earth in space -> 2) Smooth camera zoom into Sri Lanka
 *       3) Pop-up health risk alerts over Sri Lanka -> 4) Zoom out & loop
 */

(function () {
  const container = document.getElementById("earthGlobeStage");
  const overlayLayer = document.getElementById("earthAlertOverlay");
  if (!container || typeof THREE === "undefined") return;

  const LOOP_MS = 14000;
  const startTime = performance.now();

  // Scene, Camera, Renderer
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  container.appendChild(renderer.domElement);

  function resize() {
    const size = Math.min(440, Math.max(280, container.parentElement.clientWidth));
    container.style.width = `${size}px`;
    container.style.height = `${size}px`;
    renderer.setSize(size, size);
    camera.aspect = 1;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  resize();

  // ── 1. Starfield ────────────────────────────────────────────────────────────
  const starGeo = new THREE.BufferGeometry();
  const starCount = 750;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount * 3; i += 3) {
    const r = 14 + Math.random() * 20;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPos[i] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i + 1] = r * Math.sin(phi) * Math.sin(theta);
    starPos[i + 2] = r * Math.cos(phi);
  }
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xcffafe, size: 0.09, transparent: true, opacity: 0.75 });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // ── 2. Procedural Fallback Earth Texture (used immediately & if CDN offline) ─
  function createFallbackEarthTexture() {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext("2d");

    // Deep ocean gradient
    const ocean = ctx.createLinearGradient(0, 0, 0, 512);
    ocean.addColorStop(0, "#0b2e4a");
    ocean.addColorStop(0.5, "#072038");
    ocean.addColorStop(1, "#0b2e4a");
    ctx.fillStyle = ocean;
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle ocean bathymetry ripples
    ctx.fillStyle = "rgba(56, 189, 248, 0.08)";
    for (let i = 0; i < 60; i++) {
      ctx.beginPath();
      ctx.arc(Math.random() * 1024, Math.random() * 512, 12 + Math.random() * 35, 0, Math.PI * 2);
      ctx.fill();
    }

    // Helper: lon/lat to equirectangular x/y
    const toXY = (lon, lat) => [((lon + 180) / 360) * 1024, ((90 - lat) / 180) * 512];
    const drawLand = (pts, color = "#1f6f58") => {
      ctx.beginPath();
      pts.forEach(([lo, la], i) => {
        const [x, y] = toXY(lo, la);
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 1;
      ctx.stroke();
    };

    // North & South America
    drawLand([[-165, 65], [-130, 70], [-60, 52], [-78, 25], [-98, 18], [-115, 30], [-145, 55]]);
    drawLand([[-80, 10], [-52, 5], [-35, -8], [-55, -35], [-70, -52], [-78, -20]]);
    // Europe & Africa
    drawLand([[-10, 36], [5, 52], [35, 62], [55, 58], [45, 40], [22, 36]]);
    drawLand([[-16, 15], [10, 35], [38, 30], [50, 12], [36, -24], [18, -34], [8, 2]]);
    // Asia & India
    drawLand([[45, 38], [80, 72], [140, 68], [135, 38], [118, 22], [102, 12], [88, 22], [78, 8], [68, 24], [52, 26]]);
    // Sri Lanka (highlighted!)
    drawLand([[79.7, 9.8], [81.8, 7.6], [81.2, 6.0], [80.0, 6.1], [79.6, 8.2]], "#34d399");
    // Australia
    drawLand([[114, -22], [142, -12], [153, -28], [138, -38], [115, -34]]);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // ── 3. Earth Group & Meshes ─────────────────────────────────────────────────
  const earthGroup = new THREE.Group();
  scene.add(earthGroup);

  const earthMat = new THREE.MeshPhongMaterial({
    map: createFallbackEarthTexture(),
    specular: new THREE.Color(0x226688),
    shininess: 22,
  });

  // Load high-resolution NASA/Three.js satellite Earth texture
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin("anonymous");
  loader.load(
    "https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/earth_atmos_2048.jpg",
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      earthMat.map = tex;
      earthMat.needsUpdate = true;
    }
  );
  loader.load(
    "https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/earth_specular_2048.jpg",
    (specTex) => {
      earthMat.specularMap = specTex;
      earthMat.needsUpdate = true;
    }
  );

  const earthMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 64), earthMat);
  earthGroup.add(earthMesh);

  // Drifting Cloud Layer
  const cloudMat = new THREE.MeshPhongMaterial({
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });
  loader.load(
    "https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/earth_clouds_1024.png",
    (cloudTex) => {
      cloudMat.map = cloudTex;
      cloudMat.needsUpdate = true;
    }
  );
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(1.016, 48, 48), cloudMat);
  earthGroup.add(clouds);

  // Outer Atmospheric Rim Halo
  const atmosGeo = new THREE.SphereGeometry(1.07, 48, 48);
  const atmosMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.14,
    side: THREE.BackSide,
  });
  earthGroup.add(new THREE.Mesh(atmosGeo, atmosMat));

  // Lighting (Sun + soft ambient space fill)
  scene.add(new THREE.AmbientLight(0x88bbee, 0.85));
  const sunLight = new THREE.DirectionalLight(0xffffff, 1.85);
  sunLight.position.set(4, 2.5, 5);
  scene.add(sunLight);

  // ── 4. Exact 3D Coordinate for Sri Lanka (7.87°N, 80.77°E) ──────────────────
  function latLonToVec3(latDeg, lonDeg, radius) {
    const phi = (90 - latDeg) * (Math.PI / 180);
    const theta = (lonDeg + 180) * (Math.PI / 180);
    const x = -radius * Math.sin(phi) * Math.cos(theta);
    const z = radius * Math.sin(phi) * Math.sin(theta);
    const y = radius * Math.cos(phi);
    return new THREE.Vector3(x, y, z);
  }

  const SL_DIR = latLonToVec3(7.87, 80.77, 1).normalize();

  // Glowing beacon pin on Sri Lanka
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff6a2b });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.018, 16, 16), beaconMat);
  beacon.position.copy(SL_DIR.clone().multiplyScalar(1.018));
  earthMesh.add(beacon);

  // ── 5. Pop-Up Health Alert Elements (projected over Sri Lanka) ──────────────
  const ALERTS = [
    { text: "Lung Cancer",   dx: -54, dy: -46, delay: 0.04, cls: "alert-risk" },
    { text: "Heart Attack",  dx:  52, dy: -26, delay: 0.18, cls: "alert-danger" },
    { text: "COPD",          dx: -58, dy:  24, delay: 0.34, cls: "alert-risk" },
    { text: "Stroke Risk",   dx:  48, dy:  38, delay: 0.48, cls: "alert-warn" },
    { text: "Oral Cancer",   dx:   0, dy: -76, delay: 0.62, cls: "alert-danger" },
  ];

  const alertEls = ALERTS.map((a) => {
    const el = document.createElement("div");
    el.className = `earth-popup-alert ${a.cls}`;
    el.innerHTML = `<span class="popup-dot"></span><span>${a.text}</span>`;
    overlayLayer.appendChild(el);
    return { el, ...a };
  });

  const slTag = document.createElement("div");
  slTag.className = "earth-sl-label";
  slTag.textContent = "SRI LANKA · HEALTH RISK ALERTS";
  overlayLayer.appendChild(slTag);

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  // Camera target vectors
  const farDist = 3.15;
  const nearDist = 1.48;
  const startAxis = new THREE.Vector3(0.25, 0.25, 1).normalize();

  // ── 6. Main Render Loop ─────────────────────────────────────────────────────
  function animate(now) {
    const elapsed = (now - startTime) % LOOP_MS;
    const t = elapsed / LOOP_MS; // 0..1

    // Slowly drift clouds & stars
    clouds.rotation.y += 0.0005;
    stars.rotation.y += 0.00015;

    // Timeline:
    // 0.00 - 0.32 : Rotating Earth in space
    // 0.32 - 0.50 : Smooth camera zoom into Sri Lanka
    // 0.50 - 0.85 : Hover zoomed on Sri Lanka + Pop-up alerts
    // 0.85 - 1.00 : Smooth zoom back out to space
    let camPos;
    let showAlerts = false;
    let alertP = 0;

    if (t < 0.32) {
      const p = t / 0.32;
      const angle = -1.6 + easeInOutCubic(p) * 1.6;
      const dir = SL_DIR.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
      dir.y = THREE.MathUtils.lerp(0.32, SL_DIR.y, easeInOutCubic(p));
      dir.normalize();
      camPos = dir.multiplyScalar(farDist);
    } else if (t < 0.50) {
      const p = easeInOutCubic((t - 0.32) / 0.18);
      const dist = THREE.MathUtils.lerp(farDist, nearDist, p);
      camPos = SL_DIR.clone().multiplyScalar(dist);
    } else if (t < 0.85) {
      camPos = SL_DIR.clone().multiplyScalar(nearDist);
      showAlerts = true;
      alertP = (t - 0.50) / 0.35;
    } else {
      const p = easeInOutCubic((t - 0.85) / 0.15);
      const dist = THREE.MathUtils.lerp(nearDist, farDist, p);
      const angle = p * -1.6;
      const dir = SL_DIR.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
      dir.y = THREE.MathUtils.lerp(SL_DIR.y, 0.32, p);
      dir.normalize();
      camPos = dir.multiplyScalar(dist);
    }

    camera.position.copy(camPos);
    camera.lookAt(0, 0, 0);

    // Project Sri Lanka 3D position to 2D overlay coordinates
    const proj = beacon.getWorldPosition(new THREE.Vector3()).project(camera);
    const w = container.clientWidth;
    const h = container.clientHeight;
    const sx = (proj.x * 0.5 + 0.5) * w;
    const sy = (-proj.y * 0.5 + 0.5) * h;

    slTag.style.opacity = showAlerts ? "1" : "0";
    slTag.style.transform = `translate(${sx}px, ${sy + 58}px) translate(-50%, 0)`;

    alertEls.forEach((a) => {
      if (!showAlerts) {
        a.el.style.opacity = "0";
        a.el.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -50%) scale(0.5)`;
        return;
      }
      const local = Math.max(0, Math.min(1, (alertP - a.delay) / 0.2));
      const scale = local > 0 ? 0.6 + 0.4 * local : 0;
      a.el.style.opacity = String(local);
      a.el.style.transform = `translate(${sx + a.dx}px, ${sy + a.dy}px) translate(-50%, -50%) scale(${scale})`;
    });

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }

  requestAnimationFrame(animate);
})();
