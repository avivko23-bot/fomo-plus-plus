// Fomo+ terminal avatars: vinyl-toy busts built from shaped parts, rendered headless with three.js.
// window.AVATAR({ seed, size }) -> { url: PNG data URL (transparent), bg: [c0, c1] } for one character.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];

// [skin, shirt, accent, bg0, bg1]
const PALETTES = [
  ['#f6c9a8', '#d93a3a', '#ffd23f', '#6fcf8e', '#1d5a3c'], ['#8b5cf6', '#1f1b3a', '#c4b5fd', '#7c6cf0', '#241a5c'],
  ['#ffe066', '#2b6cff', '#ffffff', '#ffb347', '#7a3b12'], ['#9be7ff', '#0f3b66', '#ff6fb5', '#5fb0d8', '#123a5c'],
  ['#c7f464', '#222831', '#ff6b6b', '#93c94a', '#2f4a14'], ['#ff8fab', '#3a0ca3', '#ffd6e0', '#e8799a', '#5c1734'],
  ['#e0e0e8', '#111111', '#ff3b3b', '#6d6f80', '#16171f'], ['#ffb26b', '#2d6a4f', '#fefae0', '#e49a5a', '#6b3a17'],
  ['#7ee8c4', '#5b3df5', '#ffffff', '#4fc7a3', '#0e4a3c'], ['#5aa9ff', '#ffcf3f', '#ffffff', '#4b86d8', '#132e66'],
  ['#d4a373', '#264653', '#e9c46a', '#b98a5c', '#3d2a17'], ['#f4f1de', '#e07a5f', '#3d405b', '#d9d2b8', '#5c4f3a'],
  ['#ff6f59', '#254441', '#ffd166', '#e85d4a', '#5c1a12'], ['#b8f2e6', '#5e6472', '#ffa69e', '#8fd5c6', '#26525a'],
  ['#fcd5ce', '#6d597a', '#b56576', '#e8b4a8', '#4a2f3f'], ['#3a3a4a', '#ff4d6d', '#7cf7ff', '#4b4b66', '#111120']
];

function vinyl(color, o) {
  return new THREE.MeshPhysicalMaterial(Object.assign({ color, roughness: .38, metalness: 0, clearcoat: .55, clearcoatRoughness: .3 }, o || {}));
}

window.AVATAR = async function (o) {
  const S = o.size || 768, r = rng(o.seed * 2654435761);
  const pal = PALETTES[o.seed % PALETTES.length];
  const [skin, shirt, accent] = pal;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(S, S); renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .45;

  const cam = new THREE.PerspectiveCamera(26, 1, .1, 100);
  cam.position.set(0, 1.0, 9.6); cam.lookAt(0, .5, 0);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x303050, .6));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(3.5, 5, 6); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = key.shadow.camera.bottom = -4; key.shadow.camera.right = key.shadow.camera.top = 4; key.shadow.bias = -.0005; key.shadow.radius = 6;
  scene.add(key);
  const rim = new THREE.DirectionalLight(new THREE.Color(pal[3]).lerp(new THREE.Color('#ffffff'), .4), 2.2); rim.position.set(-5, 3, -4); scene.add(rim);
  const fill = new THREE.PointLight(0xb0b8ff, 18, 20); fill.position.set(-4, -1, 5); scene.add(fill);

  const g = new THREE.Group(); scene.add(g);
  const add = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = m.receiveShadow = true; (parent || g).add(m); return m; };

  // ---- body: shoulders / hoodie
  const shirtM = vinyl(shirt, { roughness: .55, clearcoat: .2 });
  const torso = add(new THREE.CapsuleGeometry(1.25, 1.2, 12, 32), shirtM, 0, -2.25, -.1); torso.scale.set(1.25, 1, .85);
  const neckM = vinyl(skin);
  add(new THREE.CylinderGeometry(.42, .5, .6, 32), neckM, 0, -1.15, 0);
  if (r() < .45) { const col = add(new THREE.TorusGeometry(.62, .14, 16, 48), vinyl(accent, { roughness: .5 }), 0, -1.3, 0); col.rotation.x = Math.PI / 2; col.scale.set(1, 1, .7); }

  // ---- head
  const head = new THREE.Group(); head.position.y = .35; g.add(head);
  const skinM = vinyl(skin);
  const shape = pick(r, ['round', 'round', 'egg', 'box', 'wide']);
  let hw = 1.25, hh = 1.2;
  if (shape === 'round') add(new THREE.SphereGeometry(1.3, 64, 48), skinM, 0, 0, 0, head);
  if (shape === 'egg') { add(new THREE.SphereGeometry(1.25, 64, 48), skinM, 0, 0, 0, head).scale.set(1, 1.18, .95); hh = 1.45; }
  if (shape === 'wide') { add(new THREE.SphereGeometry(1.3, 64, 48), skinM, 0, 0, 0, head).scale.set(1.2, .95, .95); hw = 1.5; }
  if (shape === 'box') { add(new RoundedBoxGeometry(2.4, 2.3, 2.2, 8, .7), skinM, 0, 0, 0, head); hw = 1.2; hh = 1.15; }
  const front = shape === 'box' ? 1.1 : 1.22;

  // ---- eyes
  const eyeType = pick(r, ['big', 'big', 'big', 'shades', 'laser', 'sleepy', 'visor', 'fomo']);
  const ex = .44 + r() * .08, ey = .12 + r() * .1;
  const white = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .15, clearcoat: 1 });
  const black = new THREE.MeshPhysicalMaterial({ color: '#0b0b12', roughness: .1, clearcoat: 1 });
  const eyes = () => {
    [-1, 1].forEach((s) => {
      const w = add(new THREE.SphereGeometry(.34, 32, 24), white, s * ex, ey, front - .12, head); w.scale.set(1, 1.15, .55);
      const p = add(new THREE.SphereGeometry(.17, 32, 24), eyeType === 'laser' ? new THREE.MeshBasicMaterial({ color: '#ff2a2a' }) : black, s * ex + s * .03, ey - .02, front + .04, head); p.scale.set(1, 1.1, .5);
      add(new THREE.SphereGeometry(.05, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffffff' }), s * ex + s * .03 + .06, ey + .07, front + .1, head);
      if (eyeType === 'sleepy') { const lid = add(new THREE.SphereGeometry(.36, 32, 24, 0, Math.PI * 2, 0, Math.PI / 2), skinM, s * ex, ey + .02, front - .1, head); lid.scale.set(1.02, 1.1, .62); lid.rotation.x = .25; }
      if (eyeType === 'laser') { const gl = add(new THREE.SphereGeometry(.3, 24, 16), new THREE.MeshBasicMaterial({ color: '#ff3030', transparent: true, opacity: .28, depthWrite: false }), s * ex, ey, front + .1, head); gl.castShadow = false; }
    });
  };
  if (eyeType === 'big' || eyeType === 'sleepy' || eyeType === 'laser') eyes();
  if (eyeType === 'shades') {
    const lensM = new THREE.MeshPhysicalMaterial({ color: '#08080d', roughness: .05, metalness: .3, clearcoat: 1 });
    [-1, 1].forEach((s) => add(new RoundedBoxGeometry(.7, .42, .14, 4, .12), lensM, s * .42, ey, front + .02, head));
    add(new THREE.BoxGeometry(.3, .07, .08), lensM, 0, ey + .1, front + .02, head);
  }
  if (eyeType === 'visor') {
    const v = add(new THREE.CylinderGeometry(front + .02, front + .02, .42, 48, 1, true, -1.1, 2.2), new THREE.MeshPhysicalMaterial({ color: '#12121f', emissive: accent === '#ffffff' ? '#7cf7ff' : accent, emissiveIntensity: .45, roughness: .05, metalness: .4, clearcoat: 1, side: THREE.DoubleSide }), 0, ey, 0, head);
    v.rotation.y = Math.PI / 2 - Math.PI / 2;
  }
  if (eyeType === 'fomo') { // fomo+ eyes glasses: two slanted lozenges
    const fm = new THREE.MeshPhysicalMaterial({ color: '#5457f5', roughness: .2, clearcoat: 1, metalness: .2 });
    [-1, 1].forEach((s) => { const l = add(new RoundedBoxGeometry(.72, .44, .16, 4, .2), fm, s * .43, ey, front + .02, head); l.rotation.z = s * -.18; const pu = add(new THREE.SphereGeometry(.12, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffffff' }), s * .43 + .08, ey + .02, front + .12, head); pu.scale.z = .4; });
  }

  // ---- mouth + cheeks
  const mouth = pick(r, ['smile', 'smile', 'grin', 'o', 'flat', 'none']);
  const mm = new THREE.MeshPhysicalMaterial({ color: '#2a1416', roughness: .3, clearcoat: .6 });
  if (mouth === 'smile') { const m = add(new THREE.TorusGeometry(.26, .045, 12, 32, Math.PI), mm, 0, -.42, front - .08, head); m.rotation.z = Math.PI; }
  if (mouth === 'grin') { const m = add(new THREE.SphereGeometry(.3, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mm, 0, -.34, front - .14, head); m.scale.set(1.1, .7, .4); }
  if (mouth === 'o') add(new THREE.SphereGeometry(.12, 24, 16), mm, 0, -.45, front - .05, head).scale.set(1, 1.2, .5);
  if (mouth === 'flat') add(new RoundedBoxGeometry(.4, .07, .06, 2, .03), mm, 0, -.45, front - .04, head);
  if (r() < .55) [-1, 1].forEach((s) => { const c = add(new THREE.SphereGeometry(.16, 24, 16), new THREE.MeshStandardMaterial({ color: '#ff7a9c', transparent: true, opacity: .55, roughness: .8 }), s * .78, -.25, front - .3, head); c.scale.set(1, .6, .3); c.castShadow = false; });

  // ---- headwear
  const hat = shape === 'box' ? pick(r, ['none', 'crown', 'halo', 'antenna', 'horns', 'party']) : pick(r, ['none', 'cap', 'beanie', 'crown', 'phones', 'party', 'halo', 'antenna', 'horns', 'cap', 'beanie']);
  const top = hh;
  if (hat === 'cap') {
    const cm = vinyl(accent === '#ffffff' ? shirt : accent, { roughness: .6, clearcoat: .1 });
    const dome = add(new THREE.SphereGeometry(hw * 1.02, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), cm, 0, top * .4, 0, head); dome.scale.y = .72;
    const brim = add(new THREE.CylinderGeometry(hw * .95, hw * .95, .08, 40, 1, false, -Math.PI / 2, Math.PI), cm, 0, top * .42, hw * .38, head); brim.scale.set(1.05, 1, 1.05); brim.rotation.x = -.32;
  }
  if (hat === 'beanie') {
    const bm = vinyl(accent, { roughness: .85, clearcoat: 0 });
    const d = add(new THREE.SphereGeometry(hw * 1.04, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), bm, 0, top * .42, 0, head); d.scale.y = .9;
    const band = add(new THREE.TorusGeometry(hw * .98, .2, 16, 48), vinyl(shirt, { roughness: .85, clearcoat: 0 }), 0, top * .44, 0, head); band.rotation.x = Math.PI / 2;
    add(new THREE.SphereGeometry(.28, 24, 16), bm, 0, top * .42 + hw * .92, 0, head);
  }
  if (hat === 'crown') {
    const gold = new THREE.MeshStandardMaterial({ color: '#ffc93c', metalness: 1, roughness: .18 });
    add(new THREE.CylinderGeometry(.85, .9, .38, 40, 1, true), gold, 0, top + .05, 0, head).material.side = THREE.DoubleSide;
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; add(new THREE.ConeGeometry(.16, .42, 16), gold, Math.sin(a) * .82, top + .42, Math.cos(a) * .82, head); add(new THREE.SphereGeometry(.07, 12, 8), new THREE.MeshPhysicalMaterial({ color: '#ff3b6b', roughness: .05, clearcoat: 1 }), Math.sin(a) * .9, top + .02, Math.cos(a) * .9, head); }
  }
  if (hat === 'phones') {
    const pmat = vinyl(accent === '#ffffff' ? '#222233' : accent, { roughness: .4 });
    const band = add(new THREE.TorusGeometry(hw * 1.08, .09, 16, 48, Math.PI), pmat, 0, .05, 0, head);
    [-1, 1].forEach((s) => { const cup = add(new THREE.CylinderGeometry(.42, .42, .32, 32), pmat, s * hw * 1.08, -.05, 0, head); cup.rotation.z = Math.PI / 2; add(new THREE.CylinderGeometry(.3, .3, .34, 32), vinyl('#141420'), s * hw * 1.08, -.05, 0, head).rotation.z = Math.PI / 2; });
    band.rotation.z = 0;
  }
  if (hat === 'party') {
    const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d');
    for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? accent : shirt; x.fillRect(0, i * 32, 64, 32); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const cone = add(new THREE.ConeGeometry(.6, 1.4, 40), new THREE.MeshPhysicalMaterial({ map: t, roughness: .4, clearcoat: .5 }), .25, top + .55, 0, head); cone.rotation.z = -.22;
    add(new THREE.SphereGeometry(.18, 16, 12), vinyl('#ffffff'), .42, top + 1.25, 0, head);
  }
  if (hat === 'halo') { const h = add(new THREE.TorusGeometry(.75, .08, 16, 64), new THREE.MeshStandardMaterial({ color: '#ffe680', emissive: '#ffd84a', emissiveIntensity: 1.2, roughness: .3 }), 0, top + .45, 0, head); h.rotation.x = Math.PI / 2.3; h.castShadow = false; }
  if (hat === 'antenna') { add(new THREE.CylinderGeometry(.04, .04, .7, 12), vinyl('#c8c8d8', { metalness: .6 }), 0, top + .3, 0, head); add(new THREE.SphereGeometry(.16, 24, 16), new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: .9 }), 0, top + .7, 0, head); }
  if (hat === 'horns') [-1, 1].forEach((s) => { const h = add(new THREE.ConeGeometry(.2, .6, 24), vinyl('#fff3d6'), s * .65, top + .05, 0, head); h.rotation.z = -s * .35; });

  // a little life: tilt
  head.rotation.z = (r() - .5) * .18; head.rotation.y = (r() - .5) * .35; g.rotation.y = (r() - .5) * .2;

  renderer.render(scene, cam);
  const url = renderer.domElement.toDataURL('image/png');
  renderer.dispose(); pm.dispose(); renderer.domElement.remove();
  return { url, bg: [pal[3], pal[4]], eyes: eyeType, hat };
};
