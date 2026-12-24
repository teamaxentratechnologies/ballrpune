/**
 * BALLR Pune — Experimental 3D Architectural Kinetic Sculpture (js/scene3d.js)
 * Dynamically imports Three.js (r170) + RoomEnvironment on demand after first paint
 * so zero heavy 3D bytes block LCP or require a bundler.
 *
 * Features:
 * - Multi-part composite architectural gyro-monolith (obsidian core, brushed champagne-gold
 *   gimbal rings, acoustic wireframe icosahedron cage, angled monolith fins, floating micro-field)
 * - Software-WebGL detection (isSoftwareGl) from WEBGL_debug_renderer_info: caps DPR to 1,
 *   skips shadows, and paces frames via afterDraw(tick) so software GL never starves the UI
 * - Pre-allocated math helpers inside the render loop (zero GC churn)
 * - Pointer-damped parallax & scroll-linked elevation/camera depth
 * - IntersectionObserver + Visibility API pausing when off-screen or tab hidden
 * - Clean toggle & full GPU resource disposal
 * - Lightweight Canvas 2D kinetic orbital fallback when WebGL / CDN / reduced-motion prevents 3D
 */

const THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
const ROOM_ENV_CDN =
  'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/environments/RoomEnvironment.js';

function detectSoftwareWebGL() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return { supported: false, isSoftwareGl: true };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return {
      supported: true,
      isSoftwareGl: /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu)
    };
  } catch {
    return { supported: false, isSoftwareGl: true };
  }
}

/**
 * Lightweight 2D procedural orbital sculpture fallback (zero external deps).
 * Renders crisp champagne-gold isometric rings and acoustic dust on a subtle 2D canvas.
 */
function createCanvas2DFallback(container, { isReducedMotion }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'hero-3d__canvas hero-3d__canvas--fallback';
  canvas.setAttribute('aria-hidden', 'true');
  container.replaceChildren(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) return { setScroll() {}, setPaused() {}, destroy() {} };

  let width = 1;
  let height = 1;
  let rafId = 0;
  let paused = false;
  let inView = true;
  let scrollProgress = 0;
  let pointerX = 0;
  let pointerY = 0;
  let targetX = 0;
  let targetY = 0;
  let phase = 0;
  let lastTime = performance.now();

  const stars = Array.from({ length: 42 }, (_, i) => ({
    angle: (i / 42) * Math.PI * 2,
    radius: 0.2 + ((i * 37) % 100) / 145,
    speed: 0.08 + ((i * 19) % 10) * 0.014,
    size: 0.8 + (i % 3) * 0.45,
    alpha: 0.16 + (i % 4) * 0.08
  }));

  const resize = () => {
    const rect = container.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = Math.max(1, Math.round(rect.width || window.innerWidth));
    height = Math.max(1, Math.round(rect.height || window.innerHeight));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  };

  const draw = () => {
    ctx.clearRect(0, 0, width, height);
    const cx = width * (width >= 960 ? 0.72 : 0.5) + pointerX * 22;
    const cy = height * (0.48 - scrollProgress * 0.14) + pointerY * 14;
    const baseR = Math.min(width, height) * (width >= 960 ? 0.28 : 0.34);

    // Subtle ambient gold radial halo
    const grad = ctx.createRadialGradient(cx, cy, baseR * 0.08, cx, cy, baseR * 1.45);
    grad.addColorStop(0, 'rgba(201, 169, 97, 0.14)');
    grad.addColorStop(0.5, 'rgba(201, 169, 97, 0.04)');
    grad.addColorStop(1, 'rgba(5, 5, 5, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, baseR * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Tilted concentric orbital rings
    for (let r = 0; r < 3; r++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(phase * (r === 1 ? -0.35 : 0.22) + r * 0.62 + pointerX * 0.12);
      ctx.scale(1, 0.34 + r * 0.18);
      ctx.strokeStyle =
        r === 0
          ? 'rgba(231, 204, 137, 0.42)'
          : r === 1
            ? 'rgba(201, 169, 97, 0.28)'
            : 'rgba(245, 245, 245, 0.14)';
      ctx.lineWidth = r === 0 ? 1.4 : 1;
      ctx.beginPath();
      ctx.arc(0, 0, baseR * (0.72 + r * 0.18), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Faceted central diamond silhouette
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(phase * 0.4) * 0.06);
    const core = baseR * 0.28;
    ctx.fillStyle = 'rgba(11, 11, 11, 0.72)';
    ctx.strokeStyle = 'rgba(201, 169, 97, 0.52)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(0, -core * 1.35);
    ctx.lineTo(core, 0);
    ctx.lineTo(0, core * 1.35);
    ctx.lineTo(-core, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Orbiting micro particles
    for (const s of stars) {
      const a = s.angle + phase * s.speed;
      const sx = cx + Math.cos(a) * baseR * (0.95 + s.radius);
      const sy = cy + Math.sin(a * 1.2) * baseR * (0.55 + s.radius * 0.4);
      ctx.fillStyle = `rgba(231, 204, 137, ${s.alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const onPointerMove = (e) => {
    targetX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    targetY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  };

  const tick = (now) => {
    rafId = 0;
    if (paused || !inView || isReducedMotion()) return;
    const dt = Math.min(0.05, (now - lastTime) * 0.001);
    lastTime = now;
    phase += dt * 0.75;
    pointerX += (targetX - pointerX) * Math.min(1, dt * 4);
    pointerY += (targetY - pointerY) * Math.min(1, dt * 4);
    draw();
    rafId = window.requestAnimationFrame(tick);
  };

  const startLoop = () => {
    if (!paused && inView && !isReducedMotion() && !rafId) {
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    }
  };

  const observer =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            inView = entries[0]?.isIntersecting ?? true;
            if (inView) startLoop();
            else if (rafId) {
              window.cancelAnimationFrame(rafId);
              rafId = 0;
            }
          },
          { threshold: 0.02 }
        )
      : null;
  observer?.observe(container);

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  resize();
  startLoop();

  return {
    mode: 'canvas2d',
    setScroll(p) {
      scrollProgress = Math.max(0, Math.min(1, p));
      if (isReducedMotion()) draw();
    },
    setPaused(nextPaused) {
      paused = Boolean(nextPaused);
      if (paused && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      } else {
        startLoop();
      }
    },
    destroy() {
      if (rafId) window.cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      container.replaceChildren();
    }
  };
}

/**
 * Generates subtle procedural brushed-metal roughness CanvasTexture so gold gimbal rings
 * catch authentic anisotropic specular streaks under RoomEnvironment.
 */
function createBrushedMetalTexture(THREE, renderer) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#383838';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 1) {
    const shade = 44 + Math.round(Math.sin(y * 1.7) * 14 + ((y * 53) % 23));
    ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
    ctx.fillRect(0, y, size, 1);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

/**
 * Mounts the hero architectural 3D sculpture inside `container`.
 * Returns a controller `{ setScroll, setPaused, destroy, mode }`.
 */
export async function mountHeroSculpture(
  container,
  { isReducedMotion = () => false, isLowPower = () => false } = {}
) {
  if (!container) return { mode: 'none', setScroll() {}, setPaused() {}, destroy() {} };

  if (isLowPower() || window.innerWidth < 768) {
    return createCanvas2DFallback(container, { isReducedMotion });
  }

  const probe = detectSoftwareWebGL();
  if (!probe.supported) {
    return createCanvas2DFallback(container, { isReducedMotion });
  }

  let THREE;
  let RoomEnvironment;
  try {
    [THREE, { RoomEnvironment }] = await Promise.all([import(THREE_CDN), import(ROOM_ENV_CDN)]);
  } catch {
    return createCanvas2DFallback(container, { isReducedMotion });
  }

  const isSoftwareGl = probe.isSoftwareGl;
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = false;
  renderer.domElement.className = 'hero-3d__canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.replaceChildren(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x050505, 0.045);

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;
  pmremGenerator.dispose();

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
  camera.position.set(0, 0.25, 10.6);

  // Studio 3-point warm/cool lighting rig
  const hemiLight = new THREE.HemisphereLight(0xdce2f0, 0x16120c, 0.72);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xf3dc9f, 2.35);
  keyLight.position.set(6, 5.5, 7);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xe5e7eb, 1.35);
  rimLight.position.set(-7, 2.5, -5);
  scene.add(rimLight);

  const warmCoreLight = new THREE.PointLight(0xc9a961, 1.8, 12, 2);
  warmCoreLight.position.set(0, 0, 1.8);
  scene.add(warmCoreLight);

  // Shared materials (varied roughness/metalness >= 0.25 delta for realism)
  const brushedRoughnessMap = createBrushedMetalTexture(THREE, renderer);
  const disposables = [];
  if (brushedRoughnessMap) disposables.push(brushedRoughnessMap);

  const matGoldBrushed = new THREE.MeshPhysicalMaterial({
    color: 0xc9a961,
    metalness: 0.96,
    roughness: 0.22,
    roughnessMap: brushedRoughnessMap || null,
    anisotropy: 0.8,
    anisotropyRotation: Math.PI * 0.25
  });
  const matGoldBright = new THREE.MeshStandardMaterial({
    color: 0xe7cc89,
    metalness: 0.94,
    roughness: 0.14
  });
  const matObsidian = new THREE.MeshPhysicalMaterial({
    color: 0x0b0b0c,
    metalness: 0.35,
    roughness: 0.42,
    clearcoat: 0.85,
    clearcoatRoughness: 0.18
  });
  const matSteelWire = new THREE.MeshStandardMaterial({
    color: 0xf5f5f5,
    metalness: 0.8,
    roughness: 0.28,
    wireframe: true,
    transparent: true,
    opacity: 0.14
  });
  const matGoldWire = new THREE.MeshBasicMaterial({
    color: 0xc9a961,
    wireframe: true,
    transparent: true,
    opacity: 0.18
  });
  disposables.push(matGoldBrushed, matGoldBright, matObsidian, matSteelWire, matGoldWire);

  // Composite architectural gyro-monolith sculpture (9 distinct hierarchical parts)
  const root = new THREE.Group();
  root.position.set(2.55, 0.15, 0);
  scene.add(root);

  // 1. Central beveled obsidian octahedron core
  const coreGeo = new THREE.OctahedronGeometry(1.18, 0);
  const coreMesh = new THREE.Mesh(coreGeo, matObsidian);
  coreMesh.scale.set(0.86, 1.38, 0.86);
  root.add(coreMesh);
  disposables.push(coreGeo);

  // 2. Inner precision gold wireframe lattice
  const innerCageGeo = new THREE.OctahedronGeometry(1.36, 0);
  const innerCage = new THREE.Mesh(innerCageGeo, matGoldWire);
  innerCage.scale.set(0.92, 1.46, 0.92);
  root.add(innerCage);
  disposables.push(innerCageGeo);

  // 3. Outer geodesic acoustic shell
  const outerCageGeo = new THREE.IcosahedronGeometry(2.15, 1);
  const outerCage = new THREE.Mesh(outerCageGeo, matSteelWire);
  root.add(outerCage);
  disposables.push(outerCageGeo);

  // 4. Primary gimbal ring (champagne brushed gold)
  const ring1Geo = new THREE.TorusGeometry(2.45, 0.045, 20, 128);
  const ring1Group = new THREE.Group();
  const ring1 = new THREE.Mesh(ring1Geo, matGoldBrushed);
  ring1.rotation.x = Math.PI * 0.36;
  ring1Group.add(ring1);
  root.add(ring1Group);
  disposables.push(ring1Geo);

  // 5. Secondary counter-rotating orbital band
  const ring2Geo = new THREE.TorusGeometry(2.92, 0.028, 16, 128);
  const ring2Group = new THREE.Group();
  const ring2 = new THREE.Mesh(ring2Geo, matGoldBright);
  ring2.rotation.y = Math.PI * 0.25;
  ring2.rotation.x = -Math.PI * 0.28;
  ring2Group.add(ring2);
  root.add(ring2Group);
  disposables.push(ring2Geo);

  // 6. Architectural vertical meridian frame
  const meridianGeo = new THREE.TorusGeometry(1.88, 0.022, 16, 96);
  const meridian = new THREE.Mesh(meridianGeo, matGoldBrushed);
  meridian.rotation.y = Math.PI * 0.5;
  root.add(meridian);
  disposables.push(meridianGeo);

  // 7. Instanced orbital acoustic marker ticks (36 elements -> single draw call)
  const tickGeo = new THREE.BoxGeometry(0.035, 0.22, 0.035);
  const tickCount = 36;
  const ticks = new THREE.InstancedMesh(tickGeo, matGoldBright, tickCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < tickCount; i++) {
    const angle = (i / tickCount) * Math.PI * 2;
    const radius = 2.68;
    dummy.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    dummy.lookAt(0, 0, 0);
    dummy.scale.set(1, i % 3 === 0 ? 1.45 : 0.72, 1);
    dummy.updateMatrix();
    ticks.setMatrixAt(i, dummy.matrix);
  }
  ticks.instanceMatrix.needsUpdate = true;
  ticks.computeBoundingSphere();
  ring1Group.add(ticks);
  disposables.push(tickGeo);

  // 8. Angled architectural fin accents (4 beveled fins)
  const finGeo = new THREE.BoxGeometry(0.06, 2.6, 0.26);
  const finGroup = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(finGeo, i % 2 === 0 ? matGoldBrushed : matObsidian);
    const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
    fin.position.set(Math.cos(angle) * 1.55, 0, Math.sin(angle) * 1.55);
    fin.rotation.y = -angle;
    fin.rotation.z = 0.2;
    finGroup.add(fin);
  }
  root.add(finGroup);
  disposables.push(finGeo);

  // 9. Vertical precision axis spire anchoring the obsidian core
  const spireGeo = new THREE.CylinderGeometry(0.014, 0.014, 5.2, 8);
  const spire = new THREE.Mesh(spireGeo, matGoldBrushed);
  root.add(spire);
  disposables.push(spireGeo);

  // 10. Instanced orbital satellite beacons (6 faceted nodes -> single draw call)
  const beaconGeo = new THREE.OctahedronGeometry(0.085, 0);
  const beaconCount = 6;
  const beacons = new THREE.InstancedMesh(beaconGeo, matGoldBright, beaconCount);
  const beaconDummy = new THREE.Object3D();
  beacons.frustumCulled = false;
  root.add(beacons);
  disposables.push(beaconGeo);

  // 11. Translucent acoustic resonance halo ring breathing with scroll velocity
  const haloGeo = new THREE.TorusGeometry(3.25, 0.014, 12, 128);
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xc9a961,
    transparent: true,
    opacity: 0.24,
    depthWrite: false
  });
  const haloRing = new THREE.Mesh(haloGeo, haloMat);
  haloRing.rotation.x = Math.PI * 0.44;
  root.add(haloRing);
  disposables.push(haloGeo, haloMat);

  // 12. Restrained floating champagne dust particle field
  const particleCount = 180;
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    const r = 3.0 + Math.random() * 4.6;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi) * 0.72;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) * 0.85;
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particleMat = new THREE.PointsMaterial({
    color: 0xe7cc89,
    size: 0.044,
    transparent: true,
    opacity: 0.58,
    depthWrite: false
  });
  const particles = new THREE.Points(particleGeo, particleMat);
  root.add(particles);
  disposables.push(particleGeo, particleMat);

  if (!isSoftwareGl && typeof renderer.compile === 'function') {
    renderer.compile(scene, camera);
  }

  let width = 1;
  let height = 1;
  let frameId = 0;
  let destroyed = false;
  let paused = false;
  let inView = true;
  let scrollProgress = 0;
  let lastScrollTarget = 0;
  let scrollVelocity = 0;
  let pointerTargetX = 0;
  let pointerTargetY = 0;
  let pointerX = 0;
  let pointerY = 0;
  let smoothScroll = 0;
  let elapsed = 0;
  let lastTime = performance.now();
  let lastFov = 38;

  const updateLayout = () => {
    const rect = container.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width || window.innerWidth));
    height = Math.max(1, Math.round(rect.height || window.innerHeight));
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    const isWide = width >= 1024;
    root.position.x = isWide ? 2.65 : 0.4;
    root.scale.setScalar(isWide ? 1.0 : 0.78);
    if (isReducedMotion()) {
      renderer.render(scene, camera);
    }
  };

  const renderFrame = (dt) => {
    const dampFactor = 1 - Math.exp(-5.2 * dt);
    pointerX += (pointerTargetX - pointerX) * dampFactor;
    pointerY += (pointerTargetY - pointerY) * dampFactor;
    smoothScroll += (scrollProgress - smoothScroll) * dampFactor;
    scrollVelocity *= Math.exp(-4.0 * dt);
    elapsed += dt * (1 + Math.min(2.2, Math.abs(scrollVelocity) * 1.4));

    coreMesh.rotation.y = elapsed * 0.24 + pointerX * 0.38;
    coreMesh.rotation.x = Math.sin(elapsed * 0.35) * 0.14 + pointerY * 0.22;
    innerCage.rotation.y = -elapsed * 0.18 + pointerX * 0.28;
    innerCage.rotation.z = Math.cos(elapsed * 0.25) * 0.12;
    outerCage.rotation.y = elapsed * 0.065 + smoothScroll * 0.45;
    outerCage.rotation.x = elapsed * 0.04;
    ring1Group.rotation.y = elapsed * 0.19 + smoothScroll * 1.55;
    ring1Group.rotation.z = Math.sin(elapsed * 0.22) * 0.18 + pointerX * 0.24;
    ring2Group.rotation.x = -elapsed * 0.16 + smoothScroll * 1.05;
    ring2Group.rotation.z = elapsed * 0.095;
    finGroup.rotation.y = -elapsed * 0.12 + smoothScroll * 0.9;
    spire.rotation.y = elapsed * 0.08;
    particles.rotation.y = elapsed * 0.038 + smoothScroll * 0.35;

    // Update orbital satellite beacons (pre-allocated dummy, zero GC)
    for (let i = 0; i < beaconCount; i++) {
      const a = elapsed * (0.28 + (i % 3) * 0.06) + (i / beaconCount) * Math.PI * 2;
      const r = 2.95 + Math.sin(elapsed * 0.9 + i) * 0.22;
      beaconDummy.position.set(
        Math.cos(a) * r,
        Math.sin(a * 1.6 + i * 1.1) * 1.25,
        Math.sin(a) * r * 0.85
      );
      beaconDummy.rotation.set(a, a * 0.7, 0);
      beaconDummy.scale.setScalar(0.85 + Math.sin(elapsed * 2.1 + i) * 0.2);
      beaconDummy.updateMatrix();
      beacons.setMatrixAt(i, beaconDummy.matrix);
    }
    beacons.instanceMatrix.needsUpdate = true;

    // Breathing resonance halo + subtle core light modulation
    const pulse = 1 + Math.sin(elapsed * 1.15) * 0.035 + Math.min(0.18, Math.abs(scrollVelocity) * 0.2);
    haloRing.scale.setScalar(pulse);
    haloRing.rotation.z = elapsed * 0.06;
    haloMat.opacity = Math.min(0.46, 0.22 + Math.abs(scrollVelocity) * 0.22 + Math.sin(elapsed * 1.15) * 0.04);
    warmCoreLight.intensity = 1.85 + Math.sin(elapsed * 1.6) * 0.35 + Math.min(1.4, Math.abs(scrollVelocity) * 1.2);

    // Cinematic camera sweep & subtle FOV shift with scroll depth
    const nextFov = 38 + smoothScroll * 4.2 + Math.min(2.5, Math.abs(scrollVelocity) * 1.6);
    if (Math.abs(nextFov - lastFov) > 0.05) {
      lastFov = nextFov;
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
    }

    root.position.y = 0.15 + smoothScroll * 1.22 - pointerY * 0.18;
    camera.position.z = 10.6 - smoothScroll * 1.95;
    camera.position.x = pointerX * 0.36 + Math.sin(smoothScroll * 1.1) * 0.55;
    camera.position.y = 0.25 - pointerY * 0.24;
    camera.lookAt(root.position.x * 0.28, root.position.y * 0.35, 0);

    renderer.render(scene, camera);
  };

  // Software-WebGL frame pacing via WebGL fence sync (prevents starving main thread)
  function afterDraw(cb) {
    const gl = renderer.getContext();
    if (!gl || typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(cb, 90);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (destroyed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 8);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 8);
  }

  const stopLoop = () => {
    window.cancelAnimationFrame(frameId);
    window.clearTimeout(frameId);
    frameId = 0;
  };

  const tick = () => {
    if (destroyed || paused || !inView || document.hidden || isReducedMotion()) {
      frameId = 0;
      return;
    }
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
    lastTime = now;
    renderFrame(dt);
    if (isSoftwareGl) afterDraw(tick);
    else frameId = window.requestAnimationFrame(tick);
  };

  const startLoop = () => {
    if (destroyed || paused || !inView || document.hidden || frameId) return;
    if (isReducedMotion()) {
      renderFrame(0.016);
      return;
    }
    lastTime = performance.now();
    frameId = window.requestAnimationFrame(tick);
  };

  const onPointerMove = (e) => {
    pointerTargetX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    pointerTargetY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  };

  const onVisibility = () => {
    if (document.hidden) stopLoop();
    else startLoop();
  };

  const observer =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            inView = entries[0]?.isIntersecting ?? true;
            if (inView) startLoop();
            else stopLoop();
          },
          { threshold: 0.01 }
        )
      : null;
  observer?.observe(container);

  window.addEventListener('resize', updateLayout, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);

  updateLayout();
  renderFrame(0.016);
  startLoop();

  return {
    mode: isSoftwareGl ? 'webgl-software' : 'webgl',
    setScroll(p) {
      const clamped = Math.max(0, Math.min(1, p));
      const delta = clamped - lastScrollTarget;
      lastScrollTarget = clamped;
      scrollVelocity = Math.max(-2.5, Math.min(2.5, scrollVelocity + delta * 18));
      scrollProgress = clamped;
      if (isReducedMotion() && !destroyed) renderFrame(0.016);
    },
    setPaused(nextPaused) {
      paused = Boolean(nextPaused);
      if (paused) stopLoop();
      else startLoop();
    },
    destroy() {
      destroyed = true;
      stopLoop();
      observer?.disconnect();
      window.removeEventListener('resize', updateLayout);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibility);
      for (const d of disposables) {
        if (d && typeof d.dispose === 'function') d.dispose();
      }
      envTarget.dispose();
      renderer.dispose();
      container.replaceChildren();
    }
  };
}
