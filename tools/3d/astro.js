// fomo++ astronaut: an EMU-style spacesuit built from shaped parts, rendered headless with three.js.
// window.RENDER({w, h}) -> PNG data URL with a transparent background.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ---------- procedural fabric normal map (soft folds + weave) ----------
function hash(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, o) { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); a *= .5; f *= 2.03; } return s; }
function fabricNormal(size = 512, folds = 1) {
  const hgt = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size;
    const warp = fbm(u * 4, v * 4, 3) * 1.4;
    let f = 0;
    f += Math.sin((v * 4 + warp) * Math.PI * 2) * .5;
    f += Math.sin((v * 9 + u * 2 + warp * 1.5) * Math.PI * 2) * .18;
    f += (fbm(u * 6 + 3, v * 6, 4) - .5) * .9;
    f *= folds;
    hgt[y * size + x] = f * .6 + fbm(u * 40, v * 40, 3) * .25 + (hash(x * 7, y * 13) - .5) * .05;
  }
  const data = new Uint8Array(size * size * 4), k = 2.2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const xl = hgt[y * size + ((x - 1 + size) % size)], xr = hgt[y * size + ((x + 1) % size)];
    const yu = hgt[((y - 1 + size) % size) * size + x], yd = hgt[((y + 1) % size) * size + x];
    let nx = (xl - xr) * k, ny = (yu - yd) * k, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * size + x) * 4; data[i] = (nx * .5 + .5) * 255; data[i + 1] = (ny * .5 + .5) * 255; data[i + 2] = (nz * .5 + .5) * 255; data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
function patchTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#12132A'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill();
  g.lineWidth = 8; g.strokeStyle = '#9B8CFA'; g.beginPath(); g.arc(128, 128, 116, 0, 7); g.stroke();
  g.fillStyle = '#EEEFFF'; g.beginPath(); g.arc(98, 128, 42, 0, 7); g.arc(158, 128, 42, 0, 7); g.fill();
  g.fillStyle = '#12132A'; g.beginPath(); g.moveTo(102, 112); g.lineTo(172, 112); g.lineTo(154, 146); g.lineTo(84, 146); g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

window.RENDER = async function (o) {
  const W = o.w || 1500, H = o.h || 1800;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = o.exposure || 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  document.body.appendChild(renderer.domElement);
  const scene = new THREE.Scene();

  // studio environment for reflections: dark room, a big white softbox right, a blue-violet strip left
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: 0x07070F, side: THREE.BackSide })));
  const box = (w, h, col, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  box(8, 9, new THREE.Color(4.5, 4.5, 4.7), 10, 3, 3);
  box(10, 4, new THREE.Color(1.3, 1.2, 1.05), 0, 2, 14);
  box(3, 10, new THREE.Color(1.1, 1.3, 3.4), -11, 3, -6);
  box(14, 2, new THREE.Color(.6, .6, .75), 0, 12, 0);
  box(20, 3, new THREE.Color(.05, .05, .09), 0, -9, 4);
  const pm = new THREE.PMREMGenerator(renderer);
  const envTex = pm.fromScene(env, .02).texture;

  const folds = fabricNormal(512, 1), smooth = fabricNormal(256, .35);
  const fabric = (col, nScale, rep) => {
    const n = folds.clone(); n.needsUpdate = true; n.repeat.set(rep[0], rep[1]);
    return new THREE.MeshPhysicalMaterial({ color: col, roughness: .92, metalness: 0, sheen: .08, sheenColor: new THREE.Color(0xffffff), sheenRoughness: .9,
      normalMap: n, normalScale: new THREE.Vector2(nScale, nScale), envMapIntensity: .07 });
  };
  const suitLimb = fabric(0xE9EAEE, .5, [2, 2]);
  const suitBody = fabric(0xECEDF1, .24, [1.5, 1.2]);
  const suitShade = fabric(0xD3D5DD, .5, [3, 1]);
  const pack = new THREE.MeshPhysicalMaterial({ color: 0xEDEEF2, roughness: .9, sheen: .05, sheenColor: 0xffffff, normalMap: smooth, normalScale: new THREE.Vector2(.25, .25), envMapIntensity: .07 });
  const hard = new THREE.MeshPhysicalMaterial({ color: 0xF4F5F8, roughness: .34, clearcoat: .5, clearcoatRoughness: .2, envMapIntensity: .22 });
  const metal = new THREE.MeshPhysicalMaterial({ color: 0xBFC3CE, metalness: 1, roughness: .26, envMapIntensity: 1.2 });
  const dark = new THREE.MeshPhysicalMaterial({ color: 0x1B1D27, roughness: .5, envMapIntensity: .6 });
  const grip = new THREE.MeshPhysicalMaterial({ color: 0x8A8E9C, roughness: .9, envMapIntensity: .3 });
  const visor = new THREE.MeshPhysicalMaterial({ color: 0xD2A84E, metalness: 1, roughness: .045, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 2.0 });
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xE9C26C, metalness: 1, roughness: .17, clearcoat: .6, clearcoatRoughness: .08, envMapIntensity: 2.6 });
  const lamp = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xDDE3FF, emissiveIntensity: 1.6 });
  const patchMat = new THREE.MeshPhysicalMaterial({ map: patchTexture(), roughness: .7, sheen: .3 });

  const M = (geo, mat, x = 0, y = 0, z = 0, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; (parent || root).add(m); return m; };
  const root = new THREE.Group(); scene.add(root);

  // ---- torso ----
  M(new RoundedBoxGeometry(.6, .4, .36, 8, .15), suitBody, 0, 1.33, 0);
  const chest = M(new THREE.SphereGeometry(1, 64, 40), suitBody, 0, 1.36, .05); chest.scale.set(.29, .23, .19);
  const abd = M(new THREE.CylinderGeometry(.215, .235, .3, 48, 1), suitShade, 0, 1.02, 0); abd.scale.z = .84;
  const waist = M(new THREE.TorusGeometry(.234, .013, 16, 64), metal, 0, .88, 0); waist.rotation.x = Math.PI / 2; waist.scale.y = .84;
  const brief = M(new THREE.SphereGeometry(1, 48, 32), suitBody, 0, .8, 0); brief.scale.set(.26, .16, .2);
  // display and control module on the chest, with hoses
  M(new RoundedBoxGeometry(.28, .13, .1, 4, .025), hard, 0, 1.2, .24);
  M(new RoundedBoxGeometry(.2, .06, .02, 2, .008), dark, 0, 1.215, .292);
  for (const [x, c] of [[-.08, 0xD94A4A], [0, 0x4A7BD9], [.08, 0xBFC3CE]]) {
    M(new THREE.CylinderGeometry(.016, .016, .02, 20), new THREE.MeshPhysicalMaterial({ color: c, roughness: .35, metalness: .2 }), x, 1.165, .29).rotation.x = Math.PI / 2;
  }
  for (const s of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(s * .13, 1.2, .24), new THREE.Vector3(s * .25, 1.12, .2), new THREE.Vector3(s * .3, 1.0, .05), new THREE.Vector3(s * .28, 1.05, -.12)]);
    M(new THREE.TubeGeometry(curve, 40, .016, 12), suitShade);
  }

  // ---- life-support backpack ----
  M(new RoundedBoxGeometry(.62, .78, .28, 6, .07), pack, 0, 1.3, -.3);
  M(new RoundedBoxGeometry(.5, .13, .22, 4, .05), pack, 0, 1.74, -.3);

  // ---- helmet ----
  const neck = M(new THREE.TorusGeometry(.14, .022, 16, 64), metal, 0, 1.56, .01); neck.rotation.x = Math.PI / 2;
  const helmet = new THREE.Group(); helmet.position.set(0, 1.75, .02); helmet.rotation.set(-.08, .32, .03); root.add(helmet);
  M(new THREE.SphereGeometry(.2, 96, 64), hard, 0, 0, 0, helmet);
  const pS = Math.PI / 2 - .98, pL = 1.96, tS = .52, tL = 1.2;
  M(new THREE.SphereGeometry(.2035, 96, 64, pS, pL, tS, tL), visor, 0, 0, 0, helmet);
  const rimPts = [];
  const sp = (phi, th) => new THREE.Vector3(-.207 * Math.cos(phi) * Math.sin(th), .207 * Math.cos(th), .207 * Math.sin(phi) * Math.sin(th));
  for (let i = 0; i <= 24; i++) rimPts.push(sp(pS + pL * i / 24, tS));
  for (let i = 1; i <= 12; i++) rimPts.push(sp(pS + pL, tS + tL * i / 12));
  for (let i = 1; i <= 24; i++) rimPts.push(sp(pS + pL - pL * i / 24, tS + tL));
  for (let i = 1; i < 12; i++) rimPts.push(sp(pS, tS + tL - tL * i / 12));
  M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts, true), 200, .009, 10, true), hard, 0, 0, 0, helmet);
  for (const s of [-1, 1]) {
    const l = M(new THREE.CylinderGeometry(.03, .034, .085, 28), hard, s * .195, .06, .05, helmet); l.rotation.x = Math.PI / 2;
    M(new THREE.CircleGeometry(.024, 28), lamp, s * .195, .06, .094, helmet);
    M(new THREE.BoxGeometry(.03, .05, .1), hard, s * .2, .02, -.02, helmet);
  }
  M(new RoundedBoxGeometry(.06, .04, .07, 2, .01), dark, .1, .19, .02, helmet);

  // ---- limbs ----
  function arm(side, pose) {
    const sh = new THREE.Group(); sh.position.set(side * .34, 1.44, 0); root.add(sh);
    sh.rotation.set(pose.sx, pose.sy || 0, pose.sz);
    const b = M(new THREE.TorusGeometry(.1, .012, 16, 48), suitShade, 0, -.02, 0, sh); b.rotation.x = Math.PI / 2;
    const ua = M(new THREE.CapsuleGeometry(.098, .2, 12, 32), suitLimb, 0, -.17, 0, sh);
    if (side > 0) { const p = M(new THREE.CircleGeometry(.05, 40), patchMat, .099, -.13, .0, sh); p.rotation.y = Math.PI / 2; }
    const el = new THREE.Group(); el.position.y = -.33; sh.add(el); el.rotation.set(pose.ex, 0, pose.ez || 0);
    for (let i = 0; i < 5; i++) { const r = M(new THREE.TorusGeometry(.089, .0085, 12, 40), suitShade, 0, .05 - i * .025, 0, el); r.rotation.x = Math.PI / 2; }
    M(new THREE.CapsuleGeometry(.086, .17, 12, 32), suitLimb, 0, -.16, 0, el);
    M(new THREE.CylinderGeometry(.078, .078, .04, 40), metal, 0, -.29, 0, el);
    const hand = new THREE.Group(); hand.position.y = -.33; el.add(hand); hand.rotation.set(pose.hx || 0, pose.hy || 0, pose.hz || 0);
    M(new THREE.CylinderGeometry(.074, .07, .06, 32), suitShade, 0, .02, 0, hand);
    M(new RoundedBoxGeometry(.1, .1, .055, 4, .022), suitLimb, 0, -.05, 0, hand);
    M(new RoundedBoxGeometry(.085, .06, .02, 2, .008), grip, 0, -.05, .03, hand);
    const curl = pose.curl || .9;
    for (let f = 0; f < 4; f++) {
      const fg = new THREE.Group(); fg.position.set(-.036 + f * .024, -.1, .01); hand.add(fg); fg.rotation.x = curl;
      M(new THREE.CapsuleGeometry(.012, .035, 6, 14), suitLimb, 0, -.025, 0, fg);
      const f2 = new THREE.Group(); f2.position.y = -.05; fg.add(f2); f2.rotation.x = curl * 1.1;
      M(new THREE.CapsuleGeometry(.011, .025, 6, 14), suitLimb, 0, -.02, 0, f2);
    }
    const th = new THREE.Group(); th.position.set(side * -.05, -.04, .03); hand.add(th); th.rotation.set(.6, 0, side * -.9);
    M(new THREE.CapsuleGeometry(.014, .04, 6, 14), suitLimb, 0, -.03, 0, th);
    return hand;
  }
  function leg(side, pose) {
    const hp = new THREE.Group(); hp.position.set(side * .13, .8, 0); root.add(hp); hp.rotation.set(pose.hx, 0, pose.hz);
    M(new THREE.CapsuleGeometry(.12, .28, 12, 32), suitLimb, 0, -.24, 0, hp);
    const kn = new THREE.Group(); kn.position.y = -.47; hp.add(kn); kn.rotation.x = pose.kx;
    for (let i = 0; i < 5; i++) { const r = M(new THREE.TorusGeometry(.108, .009, 12, 40), suitShade, 0, .06 - i * .028, 0, kn); r.rotation.x = Math.PI / 2; }
    M(new THREE.CapsuleGeometry(.105, .28, 12, 32), suitLimb, 0, -.21, 0, kn);
    const ft = new THREE.Group(); ft.position.y = -.43; kn.add(ft); ft.rotation.x = pose.fx || 0;
    M(new THREE.CylinderGeometry(.11, .1, .1, 32), suitShade, 0, 0, 0, ft);
    M(new RoundedBoxGeometry(.16, .14, .3, 5, .05), pack, 0, -.08, .05, ft);
    M(new RoundedBoxGeometry(.165, .03, .31, 3, .012), dark, 0, -.16, .05, ft);
  }
  const trophyHand = arm(1, { sx: -1.05, sz: .35, sy: -.25, ex: -1.6, hx: .25, hz: .1, curl: 1.15 });
  arm(-1, { sx: .25, sz: -.32, ex: -.55, hx: .2, curl: .7 });
  leg(1, { hx: -.35, hz: .08, kx: .75, fx: .2 });
  leg(-1, { hx: .12, hz: -.06, kx: .35, fx: .1 });

  // safety tether drifting away
  const tether = new THREE.CatmullRomCurve3([new THREE.Vector3(-.22, .9, .05), new THREE.Vector3(-.5, .6, .15), new THREE.Vector3(-.75, .5, .1), new THREE.Vector3(-1.0, .2, -.1), new THREE.Vector3(-1.25, -.1, -.3)]);

  // ---- trophy, upright in the raised hand ----
  const trophy = new THREE.Group();
  const prof = [[0, 0], [.07, 0], [.07, .03], [.05, .035], [.05, .045], [.018, .06], [.014, .13], [.022, .15], [.02, .16],
    [.04, .17], [.075, .22], [.085, .28], [.09, .3], [.083, .3], [.075, .26], [.0, .245]].map(p => new THREE.Vector2(p[0], p[1]));
  M(new THREE.LatheGeometry(prof, 96), gold, 0, 0, 0, trophy);
  M(new THREE.CylinderGeometry(.075, .08, .05, 48), dark, 0, -.02, 0, trophy);
  for (const s of [-1, 1]) { const hd = M(new THREE.TorusGeometry(.04, .008, 12, 32, Math.PI * 1.15), gold, s * .085, .245, 0, trophy); hd.rotation.z = s > 0 ? -1.6 : 1.6 + Math.PI; }
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .016 : .036, a = i / 10 * Math.PI * 2 + Math.PI / 2; i ? star.lineTo(Math.cos(a) * r, Math.sin(a) * r) : star.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  M(new THREE.ExtrudeGeometry(star, { depth: .012, bevelEnabled: true, bevelThickness: .004, bevelSize: .003, bevelSegments: 2 }), gold, 0, .35, -.006, trophy);
  M(new THREE.CylinderGeometry(.006, .006, .05, 12), gold, 0, .31, 0, trophy);
  trophy.scale.setScalar(1.15);
  scene.add(trophy);
  // pose the whole figure, then place the trophy in the grip
  root.rotation.set(.04, .5, -.06);
  scene.updateMatrixWorld(true);
  const gp = new THREE.Vector3(0, -.07, .045); trophyHand.localToWorld(gp);
  trophy.position.copy(gp).add(new THREE.Vector3(0, -.12, 0));
  trophy.rotation.set(.04, -.35, -.1);

  // ---- light ----
  scene.add(new THREE.HemisphereLight(0x9AA6FF, 0x050510, .04));
  const key = new THREE.DirectionalLight(0xFFFFFF, 4.4); key.position.set(4.2, 4.2, -.9); key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096); const sc = key.shadow.camera; sc.left = sc.bottom = -1.4; sc.right = sc.top = 1.4; sc.near = .5; sc.far = 15;
  key.target.position.set(0, 1.3, 0); scene.add(key.target);
  key.shadow.bias = -.0006; key.shadow.normalBias = .035; key.shadow.radius = 4; scene.add(key);
  const rim = new THREE.DirectionalLight(0xAEB8FF, 3.2); rim.position.set(-1.8, 2.2, -6); scene.add(rim);
  const rim2 = new THREE.DirectionalLight(0x9B8CFA, 1.2); rim2.position.set(-1.5, -2, -3); scene.add(rim2);
  const top = new THREE.DirectionalLight(0xFFFFFF, 1.1); top.position.set(2.5, 4.5, -3); scene.add(top);
  const glint = new THREE.PointLight(0xFFF1D6, 2.2, 1.6, 2); scene.add(glint);
  const fill = new THREE.DirectionalLight(0xC9CEFF, .12); fill.position.set(-1.5, .6, 4); scene.add(fill);

  // ---- camera, framed on the figure ----
  const cam = new THREE.PerspectiveCamera(22, W / H, .1, 50);
  glint.position.copy(trophy.position).add(new THREE.Vector3(.25, .45, .45));
  const bb = new THREE.Box3().setFromObject(root).union(new THREE.Box3().setFromObject(trophy));
  const waistY = new THREE.Vector3(); waist.getWorldPosition(waistY);
  bb.min.y = waistY.y - .12;
  const ctr = bb.getCenter(new THREE.Vector3()), size = bb.getSize(new THREE.Vector3());
  const tanV = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const dist = Math.max(size.y / 2 / tanV, size.x / 2 / (tanV * cam.aspect)) * 1.04 + size.z / 2;
  cam.position.set(ctr.x + dist * .08, ctr.y + dist * .02, ctr.z + dist); cam.lookAt(ctr);
  scene.traverse(o => { if (o.isMesh && o.material && 'envMapIntensity' in o.material && !o.material.envMap) { o.material.envMap = envTex; o.material.needsUpdate = true; } });
  renderer.render(scene, cam);
  return renderer.domElement.toDataURL('image/png');
};
