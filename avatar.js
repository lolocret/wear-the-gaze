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
  scene.add(new THREE.HemisphereLight(0xfff0f5, 0xf0a0c0, 1.25));
  const key = new THREE.DirectionalLight(0xfff6f8, 2.1); key.position.set(3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff8fb5, 1.5); rim.position.set(-4, 1, -3); scene.add(rim);

  // reference: dreamy pink doll, long straight pink hair, pale horns, closed eyes with white lashes, tongue out
  const M = (c, o) => new THREE.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.4 }, o || {}));
  const skin = M(0xf8e2dc, { roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.35, emissive: 0xf5cfcb, emissiveIntensity: 0.14 });
  const hair = M(0xee6f90, { roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  const horn = M(0xf3f8fc, { roughness: 0.3, clearcoat: 1, emissive: 0xdfe8f0, emissiveIntensity: 0.35 });
  const patch = M(0xe0ebf1, { roughness: 0.5, clearcoat: 0.3 });
  const noseM = M(0xf4c6c4, { roughness: 0.4, clearcoat: 0.6 });
  const lip = M(0xf08aa6, { roughness: 0.2, clearcoat: 1 });
  const mouthIn = M(0x7a1830, { roughness: 0.5 });
  const tongueM = M(0xe94a63, { roughness: 0.2, clearcoat: 1 });
  const lineM = M(0xc25a76, { roughness: 0.5 });
  const lashM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.5, side: THREE.DoubleSide });
  const blushM = M(0xf26f93, { roughness: 0.9, transparent: true, opacity: 0.4 });
  function softTex(r, g, b, a) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const x = c.getContext('2d'); x.scale(1, 0.5);
    const gr = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, `rgba(${r},${g},${b},${a})`); gr.addColorStop(0.5, `rgba(${r},${g},${b},${a * 0.5})`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false });
  }
  const lidShade = softTex(240, 100, 140, 0.55);

  function bladeGeo(L, w, c) {
    const sh = new THREE.Shape();
    sh.moveTo(0, -w);
    sh.quadraticCurveTo(L * 0.45, -w * 0.55 + c * 0.2, L, c);
    sh.quadraticCurveTo(L * 0.5, w * 1.0 + c * 0.9, 0, w);
    sh.closePath();
    return new THREE.ExtrudeGeometry(sh, { depth: 0.015, bevelEnabled: false, curveSegments: 16 });
  }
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

  // head + pale forehead patch
  add(S(1), skin, [0, 0, 0], [1, 0.9, 0.95]);
  add(S(0.42), patch, [0, 0.5, 0.71], [1.3, 0.45, 0.12], [-0.3, 0, 0]);
  // hair: long straight pink hair with a centre parting
  add(S(1.12), hair, [0, 0.1, -0.38], [1.08, 1, 1.08]);
  add(S(1), hair, [0, -0.5, -0.55], [1.12, 1.1, 0.7]);
  for (const s of [-1, 1]) {
    add(S(0.5), hair, [s * 1.0, -0.45, -0.02], [0.5, 1.25, 0.55], [0, 0, s * 0.05]);
    add(S(0.5), hair, [s * 0.52, 0.78, 0.3], [0.9, 0.6, 0.45], [0.5, 0, -s * 0.35]);
  }
  // pale horns
  const horns = [];
  for (const s of [-1, 1]) {
    horns.push(add(new THREE.ConeGeometry(0.17, 0.66, 28), horn, [s * 0.6, 1.02, 0.12], null, [0.1, 0, -s * 0.42]));
  }
  // exaggerated hourglass body, only shown in the "Deformed avatars" section
  const bodyG = new THREE.Group(); bodyG.scale.setScalar(0.001); bodyG.visible = false; av.add(bodyG);
  const suit = M(0xee6f90, { roughness: 0.35, clearcoat: 0.8 });
  add(S(1), suit, [0, -1.8, 0.05], [0.4, 0.75, 0.3], null, bodyG);        // waist
  for (const s of [-1, 1]) {
    add(S(1), suit, [s * 0.36, -1.45, 0.3], [0.34, 0.34, 0.34], null, bodyG);   // bust
    add(S(1), skin, [s * 0.3, -3.15, 0.05], [0.3, 0.7, 0.3], null, bodyG);      // thighs
  }
  add(S(1), suit, [0, -2.5, 0.1], [0.82, 0.5, 0.48], null, bodyG);         // hips
  add(S(1), skin, [0, -1.15, 0.2], [0.17, 0.3, 0.17], null, bodyG);        // neck
  // eyes that can open (hover on the word "viewer")
  const scleraM = M(0xffffff, { roughness: 0.25, clearcoat: 1 });
  const irisM = M(0x7a3b66, { roughness: 0.3, clearcoat: 1, emissive: 0x3a1230, emissiveIntensity: 0.25 });
  const pupilM = M(0x1b0c1c, { roughness: 0.3 });
  const glintM = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyes = [];
  // face
  for (const s of [-1, 1]) {
    const eye = new THREE.Group(); eye.position.set(s * 0.38, 0.03, 0.83); eye.rotation.y = s * 0.38; av.add(eye);
    const sh = add(new THREE.PlaneGeometry(0.8, 0.42), lidShade, [0, -0.02, 0.085], null, [0, 0, s * 0.1], eye); sh.renderOrder = 2;
    const closedLine = add(new THREE.TorusGeometry(0.2, 0.014, 8, 28, Math.PI), lineM, [0, 0.05, 0.1], [1, 0.45, 1], [0, 0, Math.PI + s * 0.1], eye);
    const openG = new THREE.Group(); openG.position.set(0, 0.0, 0.1); openG.visible = false; eye.add(openG);
    add(S(1), scleraM, [0, 0, 0], [0.22, 0.15, 0.03], null, openG);
    const irisG = new THREE.Group(); openG.add(irisG);
    add(S(1), irisM, [0, 0, 0.022], [0.115, 0.115, 0.02], null, irisG);
    add(S(1), pupilM, [0, 0, 0.036], [0.06, 0.06, 0.012], null, irisG);
    add(S(1), glintM, [0.04, 0.04, 0.045], [0.022, 0.022, 0.008], null, irisG);
    eyes.push({ openG, irisG, closedLine, sh });
    // soft white feathery lashes at the outer corner: [angle deg, length, half-width, curl]
    const lashes = [[-38, 0.2, 0.011, 0.03], [-24, 0.28, 0.013, 0.03], [-10, 0.34, 0.015, 0.035], [4, 0.4, 0.016, 0.04], [18, 0.38, 0.015, 0.04], [32, 0.32, 0.013, 0.035], [46, 0.26, 0.012, 0.03], [58, 0.2, 0.01, 0.03]];
    lashes.forEach(([deg, len, w, curl]) => {
      const ang = (deg * Math.PI) / 180 + 0.1;
      const m = new THREE.Mesh(bladeGeo(len, w, curl), lashM);
      m.position.set(s * 0.19, 0.01, 0.1);
      m.rotation.z = s > 0 ? ang : Math.PI - ang;
      m.scale.y = s;
      eye.add(m);
    });
    add(S(0.27), blushM, [s * 0.5, -0.2, 0.75], [1, 0.55, 0.25], [0, s * 0.55, 0]);
  }
  add(S(0.06), noseM, [0, -0.14, 0.95], [1, 0.8, 0.8]);
  // plump closed lips
  add(S(0.14), lip, [0, -0.42, 0.83], [1.5, 0.55, 0.6]);
  add(S(0.15), lip, [0, -0.505, 0.82], [1.45, 0.72, 0.65]);
  add(new THREE.CapsuleGeometry(0.008, 0.2, 4, 8), mouthIn, [0, -0.457, 0.9], null, [0, 0, Math.PI / 2]);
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

  let sxT = 0, sx = 0;
  const avSec = document.getElementById('avatars');
  if (avSec && 'IntersectionObserver' in window) {
    new IntersectionObserver(es => { sxT = es[0].isIntersecting ? 1 : 0; }, { threshold: 0.3 }).observe(avSec);
  }
  let openT = 0, openC = 0, px = 0, py = 0, bigC = 0;
  document.querySelectorAll('.viewer').forEach(el => {
    let latched = false;
    ['pointerenter', 'focus'].forEach(ev => el.addEventListener(ev, () => { openT = 1; }));
    ['pointerleave', 'blur'].forEach(ev => el.addEventListener(ev, () => { if (!latched) openT = 0; }));
    el.addEventListener('click', () => { latched = !latched; openT = latched ? 1 : 0; });
    addEventListener('hashchange', () => { latched = false; openT = 0; });
  });
  addEventListener('pointermove', e => { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; }, { passive: true });

  /* deck mode: grab and move the avatar with the mouse */
  const DECK = window.__deckY != null;
  const off = { x: 0, y: 0 }; let slideN = -1, grab = null, tilt = 0, tiltT = 0;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const hitAv = (e) => { ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); return ray.intersectObject(av, true).length > 0; };
  if (DECK) {
    addEventListener('pointerdown', e => {
      if (e.target.closest && e.target.closest('a,button,.stage,.steps,.lightbox')) return;
      if (!hitAv(e)) return;
      e.preventDefault(); getSelection().removeAllRanges();
      grab = { x: e.clientX, y: e.clientY, ox: off.x, oy: off.y, moved: false };
      window.__dragging = true;
    });
    addEventListener('pointermove', e => {
      if (grab) {
        const dx = e.clientX - grab.x, dy = e.clientY - grab.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) grab.moved = true;
        off.x = grab.ox + dx * (FOV_H * camera.aspect) / innerWidth;
        off.y = grab.oy - dy * FOV_H / innerHeight;
        tiltT = Math.max(-0.5, Math.min(0.5, (e.movementX || 0) * 0.04));
      } else { document.body.style.cursor = hitAv(e) ? 'grab' : ''; }
    });
    const up = () => { if (grab) { const m = grab.moved; grab = null; tiltT = 0; setTimeout(() => { window.__dragging = false; }, m ? 120 : 0); } };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    addEventListener('dblclick', e => { if (hitAv(e)) { off.x = 0; off.y = 0; } });
  }

  let t0 = performance.now(), running = true;
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) loop(); });
  function loop() {
    if (!running) return;
    const t = (performance.now() - t0) / 1000;
    const wh = FOV_H, ww = FOV_H * camera.aspect;
    const SY = window.__deckY != null ? window.__deckY : scrollY;
    if (window.__deckSx != null) sxT = window.__deckSx;
    const p = ease(Math.min(1, Math.max(0, SY / (innerHeight * 0.85))));
    const baseS = Math.min(0.95, ww * 0.34) * (DECK ? 0.9 : 1), phone = W < 600, endS = baseS * (phone ? 0.13 : DECK ? 0.3 : 0.22);
    const s = baseS + (endS - baseS) * p;
    const x0 = ww * (DECK ? 0.29 : 0.24), y0 = -wh * 0.02, x1 = ww / 2 - (phone ? 0.18 : DECK ? 0.8 : 0.45), y1 = -wh / 2 + (phone ? 0.34 : DECK ? 0.85 : 0.55);
    sx += (sxT - sx) * 0.07;
    const sxe = sx < 0.01 ? 0 : sx;
    const s2 = s * (1 - 0.22 * sxe);
    bigC += ((window.__deckBig ? 1 : 0) - bigC) * 0.06;
    const s3 = s2 + (baseS * 0.8 - s2) * bigC;
    av.scale.setScalar(s3);
    const lift = sxe * Math.max(0, 3.3 * s2 - 0.7) * (1 - bigC);
    if (DECK && window.__deckN !== slideN) { slideN = window.__deckN; off.x = 0; off.y = 0; }
    av.position.set(x0 + (x1 - x0) * p + off.x, y0 + (y1 - y0) * p + lift + off.y + (reduce ? 0 : Math.sin(t * 1.2) * 0.05), 0);
    av.position.x += (ww * 0.21 + off.x - av.position.x) * bigC; av.position.y += (-wh * 0.02 + off.y - av.position.y) * bigC;
    bodyG.visible = sxe > 0; bodyG.scale.setScalar(Math.max(0.001, sxe));
    bodyG.position.y = (1 - sxe) * 0.9;
    horns.forEach((h, i) => { h.scale.y = 1 + 1.1 * sxe; h.position.y = 1.02 + 0.36 * sxe; });
    openC += (Math.max(openT, bigC > 0.5 ? 1 : 0) - openC) * 0.14;
    const spin = DECK ? (reduce ? 0 : Math.sin(t * 0.7) * 0.45) : SY * 0.004 + (reduce ? 0 : Math.sin(t * 0.7) * 0.5 * (1 - p));
    const front = Math.round(spin / (Math.PI * 2)) * Math.PI * 2;
    av.rotation.y = spin + (front - spin) * openC;
    tilt += (tiltT - tilt) * 0.15;
    av.rotation.x = 0.06;
    av.rotation.z = tilt;
    cv.style.zIndex = window.__deckY != null ? 0 : (scrollY > 12 ? 6 : 0);
    eyes.forEach(E => {
      const o = openC < 0.02 ? 0 : openC;
      E.openG.visible = o > 0;
      E.openG.scale.y = Math.max(0.001, o);
      E.irisG.position.set(px * 0.06, -py * 0.04, 0);
      E.closedLine.visible = o < 0.12;
      E.sh.visible = o < 0.5;
    });
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }
  loop();
}
