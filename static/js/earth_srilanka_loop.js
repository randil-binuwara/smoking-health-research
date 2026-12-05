/**
 * earth_srilanka_loop.js — Realistic 3D WebGL Earth (Three.js)
 * Loop: 1) Rotating 3D Earth in space -> 2) Deep zoom into Sri Lanka's real coastline
 *       3) iPhone-style notification alerts popping from Sri Lanka -> 4) Zoom out & loop
 */

(function () {
  const container = document.getElementById("earthGlobeStage");
  const overlayLayer = document.getElementById("earthAlertOverlay");
  if (!container || typeof THREE === "undefined") return;

  const LOOP_MS = 14000;
  const startTime = performance.now();

  // Scene, Camera, Renderer
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 100);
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
  const starMat = new THREE.PointsMaterial({ color: 0xcffafe, size: 0.08, transparent: true, opacity: 0.75 });
  scene.add(new THREE.Points(starGeo, starMat));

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

  // ── 2. Procedural Fallback Earth Texture (high-detail if offline) ───────────
  function createFallbackEarthTexture() {
    const c = document.createElement("canvas");
    c.width = 2048;
    c.height = 1024;
    const ctx = c.getContext("2d");

    const ocean = ctx.createLinearGradient(0, 0, 0, 1024);
    ocean.addColorStop(0, "#0b2e4a");
    ocean.addColorStop(0.5, "#061d33");
    ocean.addColorStop(1, "#0b2e4a");
    ctx.fillStyle = ocean;
    ctx.fillRect(0, 0, 2048, 1024);

    const toXY = (lon, lat) => [((lon + 180) / 360) * 2048, ((90 - lat) / 180) * 1024];
    const drawLand = (pts, color = "#1f6f58", stroke = "#4ade80") => {
      ctx.beginPath();
      pts.forEach(([lo, la], i) => {
        const [x, y] = toXY(lo, la);
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    };

    // Major continents
    drawLand([[-165, 65], [-130, 70], [-60, 52], [-78, 25], [-98, 18], [-115, 30], [-145, 55]]);
    drawLand([[-80, 10], [-52, 5], [-35, -8], [-55, -35], [-70, -52], [-78, -20]]);
    drawLand([[-10, 36], [5, 52], [35, 62], [55, 58], [45, 40], [22, 36]]);
    drawLand([[-16, 15], [10, 35], [38, 30], [50, 12], [36, -24], [18, -34], [8, 2]]);
    drawLand([[45, 38], [80, 72], [140, 68], [135, 38], [118, 22], [102, 12], [88, 22], [78, 8], [68, 24], [52, 26]]);
    drawLand([[114, -22], [142, -12], [153, -28], [138, -38], [115, -34]]);
    // Real Sri Lanka coastal shape
    drawLand(SL_COAST_LATLON.map(([la, lo]) => [lo, la]), "#2dd4bf", "#85fff0");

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
    shininess: 24,
  });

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
    opacity: 0.32,
    depthWrite: false,
  });
  loader.load(
    "https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/earth_clouds_1024.png",
    (cloudTex) => {
      cloudMat.map = cloudTex;
      cloudMat.needsUpdate = true;
    }
  );
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(1.014, 48, 48), cloudMat);
  earthGroup.add(clouds);

  // Outer Atmospheric Rim Halo
  const atmosMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.06, 48, 48),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.14,
      side: THREE.BackSide,
    })
  );
  earthGroup.add(atmosMesh);

  // Lighting
  scene.add(new THREE.AmbientLight(0x99ccee, 0.95));
  const sunLight = new THREE.DirectionalLight(0xffffff, 1.85);
  sunLight.position.set(4, 2.5, 5);
  scene.add(sunLight);

  // ── 4. Exact 3D Coordinate & Real Coastline Outline for Sri Lanka ───────────
  function latLonToVec3(latDeg, lonDeg, radius) {
    const phi = (90 - latDeg) * (Math.PI / 180);
    const theta = (lonDeg + 180) * (Math.PI / 180);
    const x = -radius * Math.sin(phi) * Math.cos(theta);
    const z = radius * Math.sin(phi) * Math.sin(theta);
    const y = radius * Math.cos(phi);
    return new THREE.Vector3(x, y, z);
  }

  // Real Sri Lanka 3D coastline ribbon on the sphere surface
  const slPts = SL_COAST_LATLON.map(([la, lo]) => latLonToVec3(la, lo, 1.003));
  slPts.push(slPts[0].clone());
  const slLineGeo = new THREE.BufferGeometry().setFromPoints(slPts);
  const slLineMat = new THREE.LineBasicMaterial({
    color: 0x85fff0,
    transparent: true,
    opacity: 0.95,
  });
  const slOutline = new THREE.Line(slLineGeo, slLineMat);
  earthMesh.add(slOutline);

  // Center of Sri Lanka (7.87°N, 80.77°E)
  const SL_DIR = latLonToVec3(7.87, 80.77, 1).normalize();
  const slAnchor = new THREE.Object3D();
  slAnchor.position.copy(SL_DIR.clone().multiplyScalar(1.005));
  earthMesh.add(slAnchor);

  // ── 5. Classic iPhone-Style Notification Pop-Ups from Sri Lanka Area ────────
  const NOTIFS = [
    { icon: "🫁", title: "Lung Cancer",  sub: "High risk linked to smoking years.", time: "now",    dx: -78, dy: -66, delay: 0.04, cls: "ios-risk" },
    { icon: "❤️", title: "Heart Attack", sub: "Cardiovascular alert in Sri Lanka.", time: "1m ago", dx:  74, dy: -28, delay: 0.22, cls: "ios-danger" },
    { icon: "⚠️", title: "COPD Alert",   sub: "Chronic airway damage detected.",    time: "2m ago", dx: -72, dy:  48, delay: 0.42, cls: "ios-warn" },
    { icon: "🧠", title: "Stroke Risk",  sub: "Vascular risk rises with duration.", time: "3m ago", dx:  70, dy:  62, delay: 0.62, cls: "ios-danger" },
  ];

  const notifEls = NOTIFS.map((n) => {
    const el = document.createElement("div");
    el.className = `ios-notif ${n.cls}`;
    el.innerHTML = `
      <div class="ios-notif-header">
        <div class="ios-notif-app-wrap">
          <span class="ios-notif-icon">${n.icon}</span>
          <span class="ios-notif-app">HEALTH ALERT</span>
        </div>
        <span class="ios-notif-time">${n.time}</span>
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
  slTag.textContent = "SRI LANKA · SATELLITE VIEW";
  overlayLayer.appendChild(slTag);

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  // Deep zoom distance so Sri Lanka's real satellite shape is prominent
  const farDist = 3.65;
  const nearDist = 1.19;

  // ── 6. Main Render Loop ─────────────────────────────────────────────────────
  function animate(now) {
    const elapsed = (now - startTime) % LOOP_MS;
    const t = elapsed / LOOP_MS;

    clouds.rotation.y += 0.0004;

    let camPos;
    let showAlerts = false;
    let alertP = 0;

    if (t < 0.30) {
      const p = t / 0.30;
      const angle = -1.7 + easeInOutCubic(p) * 1.7;
      const dir = SL_DIR.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
      dir.y = THREE.MathUtils.lerp(0.32, SL_DIR.y, easeInOutCubic(p));
      dir.normalize();
      camPos = dir.multiplyScalar(farDist);
      clouds.material.opacity = 0.32;
    } else if (t < 0.48) {
      const p = easeInOutCubic((t - 0.30) / 0.18);
      const dist = THREE.MathUtils.lerp(farDist, nearDist, p);
      camPos = SL_DIR.clone().multiplyScalar(dist);
      // Fade clouds slightly as we zoom in so Sri Lanka satellite coast is crystal clear
      clouds.material.opacity = THREE.MathUtils.lerp(0.32, 0.12, p);
    } else if (t < 0.86) {
      camPos = SL_DIR.clone().multiplyScalar(nearDist);
      clouds.material.opacity = 0.12;
      showAlerts = true;
      alertP = (t - 0.48) / 0.38;
    } else {
      const p = easeInOutCubic((t - 0.86) / 0.14);
      const dist = THREE.MathUtils.lerp(nearDist, farDist, p);
      const angle = p * -1.7;
      const dir = SL_DIR.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
      dir.y = THREE.MathUtils.lerp(SL_DIR.y, 0.32, p);
      dir.normalize();
      camPos = dir.multiplyScalar(dist);
      clouds.material.opacity = THREE.MathUtils.lerp(0.12, 0.32, p);
    }

    camera.position.copy(camPos);
    camera.lookAt(0, 0, 0);

    // Project Sri Lanka center to 2D screen coordinates
    const proj = slAnchor.getWorldPosition(new THREE.Vector3()).project(camera);
    const w = container.clientWidth;
    const h = container.clientHeight;
    const sx = (proj.x * 0.5 + 0.5) * w;
    const sy = (-proj.y * 0.5 + 0.5) * h;

    slTag.style.opacity = showAlerts ? "1" : "0";
    slTag.style.transform = `translate(${sx}px, ${sy + 115}px) translate(-50%, 0)`;

    notifEls.forEach((n) => {
      if (!showAlerts) {
        n.el.style.opacity = "0";
        n.el.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -50%) scale(0.2)`;
        return;
      }
      const local = Math.max(0, Math.min(1, (alertP - n.delay) / 0.2));
      const pop = local > 0 ? easeOutBack(local) : 0;
      const curX = sx + n.dx * Math.min(1, local * 1.15);
      const curY = sy + n.dy * Math.min(1, local * 1.15);
      n.el.style.opacity = String(Math.min(1, local * 1.4));
      n.el.style.transform = `translate(${curX}px, ${curY}px) translate(-50%, -50%) scale(${pop})`;
    });

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }

  requestAnimationFrame(animate);
})();
