/* Wear the Gaze: a stylised 3D avatar that spins with the scroll,
   big in the hero, then small in the corner. Optional: if WebGL or the CDN
   is unavailable, nothing is drawn and the page is unaffected. */
let THREE = null;
try { THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js'); } catch (e) { THREE = null; }

if (THREE) {
  try { init(); } catch (e) { console.warn('avatar disabled', e); }
}

function init() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const cv = renderer.domElement;
  cv.className = 'avatar3d';
  cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
  camera.position.z = 7;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xf4c3dc, 1.15));
  const key = new THREE.DirectionalLight(0xffffff, 2.3); key.position.set(3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xbcd9f3, 1.4); rim.position.set(-4, 1, -3); scene.add(rim);

  const M = (c, o) => new THREE.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.4 }, o || {}));
  const skin = M(0xf2cdbd, { roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.3 });
  const hair = M(0xd6e6fa, { roughness: 0.5, clearcoat: 0.3 });
  const bow = M(0x7fb4ee, { roughness: 0.25, clearcoat: 1 });
  const dark = M(0x0b0a0e, { roughness: 0.25, clearcoat: 1 });
  const sc = document.createElement('canvas'); sc.width = 256; sc.height = 128;
  const sx = sc.getContext('2d'); sx.scale(1, 0.5);
  const sg = sx.createRadialGradient(128, 128, 0, 128, 128, 128);
  sg.addColorStop(0, 'rgba(10,8,14,.95)'); sg.addColorStop(0.45, 'rgba(10,8,14,.55)'); sg.addColorStop(1, 'rgba(10,8,14,0)');
  sx.fillStyle = sg; sx.fillRect(0, 0, 256, 256);
  const smudgeTex = new THREE.CanvasTexture(sc); smudgeTex.colorSpace = THREE.SRGBColorSpace;
  const smudgeMat = new THREE.MeshBasicMaterial({ map: smudgeTex, transparent: true, depthWrite: false });
  const blush = M(0xf6a6c6, { roughness: 0.8, transparent: true, opacity: 0.75 });
  const lip = M(0xe48aa8, { roughness: 0.25, clearcoat: 1 });
  const white = M(0xffffff, { roughness: 0.15, clearcoat: 1 });
  const iris = M(0x3f78c8, { roughness: 0.2, clearcoat: 1 });
  const iris2 = M(0x9fd0ff, { roughness: 0.2, clearcoat: 1 });
  const irises = [];
  let px = 0, py = 0;
  addEventListener('pointermove', (e) => { px = (e.clientX / innerWidth) * 2 - 1; py = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });

  function bladeGeo(L, w, c) {
    const sh = new THREE.Shape();
    sh.moveTo(0, -w);
    sh.quadraticCurveTo(L * 0.45, -w * 0.55 + c * 0.2, L, c);
    sh.quadraticCurveTo(L * 0.5, w * 1.0 + c * 0.9, 0, w);
    sh.closePath();
    return new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: false, curveSegments: 20 });
  }
  const darkBlade = new THREE.MeshPhysicalMaterial({ color: 0x0b0a0e, roughness: 0.2, clearcoat: 1, side: THREE.DoubleSide });
  const av = new THREE.Group();
  const add = (geo, mat, pos, scl, rot, parent) => {
    const m = new THREE.Mesh(geo, mat);
    if (pos) m.position.set(...pos);
    if (scl) m.scale.set(...scl);
    if (rot) m.rotation.set(...rot);
    (parent || av).add(m);
    return m;
  };
  const S = (r) => new THREE.SphereGeometry(r, 48, 32);

  // head
  add(S(1), skin, [0, 0, 0], [1, 0.9, 0.95]);
  // hair: back mass, long fall, side flaps, bangs
  add(S(1.12), hair, [0, 0.1, -0.38], [1.08, 1, 1.08]);
  add(S(1), hair, [0, -0.75, -0.6], [1.05, 1.5, 0.7]);
  for (const s of [-1, 1]) {
    add(S(0.55), hair, [s * 1.05, -0.35, -0.05], [0.55, 1.1, 0.5], [0, 0, s * 0.15]);
  }
  for (let i = -2; i <= 2; i++) {
    add(S(0.3), hair, [i * 0.27, 0.64 - Math.abs(i) * 0.04, 0.62 - Math.abs(i) * 0.1], [1, 1.1, 0.5], [0.4, 0, -i * 0.08]);
  }
  // face
  for (const s of [-1, 1]) {
    // closed eye, like the reference: long slanted smudge + wide blade lashes grouped on the outer side
    const eye = new THREE.Group(); eye.position.set(s * 0.38, 0.03, 0.83); eye.rotation.y = s * 0.38; av.add(eye);
    const halo = add(new THREE.PlaneGeometry(0.8, 0.44), smudgeMat, [s * 0.04, 0, 0.09], null, [0, 0, s * 0.35], eye);
    halo.renderOrder = 2;
    add(S(0.3), dark, [s * 0.04, 0, 0.05], [1.0, 0.4, 0.3], [0, 0, s * 0.35], eye);
    add(new THREE.CapsuleGeometry(0.01, 0.22, 4, 8), white, [-s * 0.01, -0.03, 0.11], null, [0, 0, Math.PI / 2 + s * 0.35], eye);
    // curved, glossy blade lashes, irregular and different on each eye (like the reference)
    // [angle deg from outward, length, half-width, curl, start offset along the smudge]
    const blades = s < 0
      ? [[78, 0.28, 0.02, 0.04, -0.02], [58, 0.52, 0.03, 0.05, 0], [38, 0.84, 0.095, 0.1, 0.02], [18, 0.5, 0.035, 0.04, 0.01], [-2, 0.7, 0.045, 0.06, 0.03], [-22, 0.46, 0.03, 0.05, 0.02], [-42, 0.3, 0.02, 0.04, 0.04]]
      : [[48, 0.26, 0.02, 0.04, -0.03], [30, 0.42, 0.03, 0.05, -0.01], [10, 0.74, 0.05, 0.06, 0.01], [-4, 0.92, 0.07, 0.04, 0.03], [-16, 0.6, 0.04, 0.05, 0.02], [-30, 0.5, 0.035, 0.06, 0.04], [-54, 0.34, 0.025, 0.05, 0.05]];
    blades.forEach(([deg, len, w, curl, off]) => {
      const ang = (deg * Math.PI) / 180 + 0.17;
      const m = new THREE.Mesh(bladeGeo(len, w, curl), darkBlade);
      m.position.set(s * (0.24 - off), 0.06 - off * 0.5, 0.1);
      m.rotation.z = s > 0 ? ang : Math.PI - ang;
      m.scale.y = s;
      eye.add(m);
    });
    add(S(0.17), blush, [s * 0.56, -0.2, 0.74], [1, 0.6, 0.3], [0, s * 0.55, 0]);
  }
  add(S(0.1), skin, [0, -0.14, 0.95], [1, 0.8, 0.8]);
  add(S(0.13), lip, [0, -0.41, 0.84], [1.5, 0.6, 0.6]);
  add(S(0.13), lip, [0, -0.48, 0.83], [1.3, 0.6, 0.6]);
  // small horns
  for (const s of [-1, 1]) {
    add(new THREE.ConeGeometry(0.1, 0.5, 20), skin, [s * 0.42, 0.9, 0.32], null, [0.35, 0, -s * 0.4]);
  }
  // bows
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    g.position.set(s * 0.72, 1.02, 0.05); g.rotation.z = -s * 0.35; av.add(g);
    add(S(0.3), bow, [-0.3, 0, 0], [1.1, 0.8, 0.4], [0, 0, 0.5], g);
    add(S(0.3), bow, [0.3, 0, 0], [1.1, 0.8, 0.4], [0, 0, -0.5], g);
    add(S(0.12), bow, [0, 0, 0.03], null, null, g);
  }
  scene.add(av);

  const ease = (t) => t * t * (3 - 2 * t);
  const FOV_H = 2 * Math.tan((35 * Math.PI) / 360) * 7;
  let W = 1, H = 1;
  function resize() {
    W = innerWidth; H = innerHeight;
    renderer.setSize(W, H, false);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    camera.aspect = W / H; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  let t0 = performance.now(), running = true;
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) loop(); });
  function loop() {
    if (!running) return;
    const t = (performance.now() - t0) / 1000;
    const wh = FOV_H, ww = FOV_H * camera.aspect;
    const p = ease(Math.min(1, Math.max(0, scrollY / (innerHeight * 0.85))));
    const baseS = Math.min(0.95, ww * 0.34), endS = baseS * 0.3;
    const s = baseS + (endS - baseS) * p;
    const x0 = ww * 0.24, y0 = -wh * 0.02, x1 = ww / 2 - 0.8, y1 = -wh / 2 + 0.85;
    av.scale.setScalar(s);
    av.position.set(x0 + (x1 - x0) * p, y0 + (y1 - y0) * p + (reduce ? 0 : Math.sin(t * 1.2) * 0.05), 0);
    av.rotation.y = scrollY * 0.004 + (reduce ? 0 : Math.sin(t * 0.7) * 0.5 * (1 - p));
    av.rotation.x = 0.06;
    irises.forEach((g) => { g.position.x += (px * 0.05 - g.position.x) * 0.15; g.position.y += (-py * 0.05 - g.position.y) * 0.15; });
    cv.style.zIndex = p > 0.35 ? 6 : 0;
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }
  loop();
}
