// Mundo 3D del Portero de fiesta: la calle con la fila, la puerta de la discoteca y la pista de baile.
// Muñecos de bloques (estilo propio) que caminan, hacen fila, bailan y reciben castigos distintos.
import * as THREE from './lib/three.module.js';

const LIGERO = document.documentElement.classList.contains('ligero');
const lienzo = document.getElementById('lienzo');

// ---------- Si no hay WebGL, el juego sigue sin 3D ----------
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: !LIGERO, powerPreference: 'high-performance' }); }
catch (e) { console.error('Sin WebGL', e); }
const nada = () => Promise.resolve();
if (!renderer) {
  window.E3D = { listo: false, cam() { }, fila() { }, salta() { }, alFrente: nada, portero() { }, sello: nada, habla() { }, aprobar: nada,
    castigo: () => Promise.resolve(''), sinRespuesta: nada, bailaTodos() { }, letrero() { }, verPista() { }, verCalle() { }, accion() { },
    globo() { }, emoji() { }, ritmo() { } };
  throw new Error('Sin WebGL');
}
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.documentElement.classList.add('con3d');

function ajustar() {
  const s = Math.min(innerWidth / 1080, innerHeight / 1920);
  const pr = Math.min(devicePixelRatio || 1, LIGERO ? 1.25 : 2);
  renderer.setPixelRatio(1);
  renderer.setSize(Math.round(1080 * s * pr), Math.round(1920 * s * pr), false);
}
addEventListener('resize', ajustar); ajustar();

// ---------- Azar con semilla ----------
function hash(s) { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
function azar(seed) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- Escena ----------
const scene = new THREE.Scene();
scene.background = new THREE.Color('#150828');
scene.fog = new THREE.Fog('#150828', 16, 40);
const camara = new THREE.PerspectiveCamera(62, 1080 / 1920, 0.1, 140);
scene.add(new THREE.HemisphereLight('#a89bff', '#2a1238', 1.9));
const sol = new THREE.DirectionalLight('#ffe8ff', 1.5); sol.position.set(4, 9, 10); scene.add(sol);

const calle = new THREE.Group(); scene.add(calle);
const pista = new THREE.Group(); pista.position.x = 100; pista.visible = false; scene.add(pista);

// ---------- Ayudas: geometrías, materiales y texturas en caché ----------
const geos = new Map();
const caja = (w, h, d) => { const k = `${w}|${h}|${d}`; if (!geos.has(k)) geos.set(k, new THREE.BoxGeometry(w, h, d)); return geos.get(k); };
const cil = (r1, r2, h, n = 12) => { const k = `c${r1}|${r2}|${h}|${n}`; if (!geos.has(k)) geos.set(k, new THREE.CylinderGeometry(r1, r2, h, n)); return geos.get(k); };
const esf = (r, n = 10) => { const k = `s${r}|${n}`; if (!geos.has(k)) geos.set(k, new THREE.SphereGeometry(r, n, Math.max(6, n - 2))); return geos.get(k); };
const mats = new Map();
const mat = c => { if (!mats.has(c)) mats.set(c, new THREE.MeshLambertMaterial({ color: c })); return mats.get(c); };
const brilla = c => { const k = 'b' + c; if (!mats.has(k)) mats.set(k, new THREE.MeshBasicMaterial({ color: c })); return mats.get(k); };
function lienzoTex(w, h, dibuja) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const x = cv.getContext('2d'); dibuja(x, w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t._cv = cv; t._x = x; return t;
}
function rr(x, X, Y, W, H, R) { x.beginPath(); if (x.roundRect) x.roundRect(X, Y, W, H, R); else x.rect(X, Y, W, H); }
const malla = (g, m, x = 0, y = 0, z = 0, padre) => { const me = new THREE.Mesh(g, m); me.position.set(x, y, z); if (padre) padre.add(me); return me; };
function tono(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v + amt))).toString(16).padStart(2, '0')).join('');
}

// ---------- Tiempo y animaciones ----------
let T = 0;
const tareas = new Set();
function animar(dur, fn) {
  return new Promise(res => { let p = 0; tareas.add({ paso(dt) { p += dt / dur; const k = Math.min(1, p); fn(k); if (k >= 1) { res(); return true; } return false; } }); });
}
const esperar = s => animar(s, () => { });
const suave = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;

// ============================================================
//   MUÑECOS DE BLOQUES
// ============================================================
const PIELES = ['#ffdcc0', '#f5c99b', '#e8b27a', '#c68642', '#a0663a', '#7a4a2a', '#5a3520', '#ffe6d5', '#f8d64e'];
const PELOS = ['#1c1209', '#1c1209', '#3b2314', '#6b3e1f', '#a8682e', '#e0b25a', '#f2d98a', '#c8432b', '#7b5cff', '#ff5ab4', '#2fd0c0', '#e9e9ef'];
const ROPAS = ['#ff4f8b', '#7a5cff', '#00b8a9', '#ffb300', '#43a047', '#e53935', '#29b6f6', '#ab47bc', '#ff7043', '#f5f5f5', '#2b2f3a', '#1e63d8', '#7dff8a', '#ffd23f', '#00897b', '#8d6e63'];
const PANTALON = ['#22345c', '#2e5d8a', '#3d3d4e', '#1b1b1f', '#5b4636', '#c9b08a', '#7a2048', '#2e7d32', '#e9e4da', '#4a6fa5'];
const ZAPATOS = ['#f5f5f5', '#f5f5f5', '#1b1b1b', '#ff4f8b', '#ffb300', '#29b6f6', '#6b3e1f', '#e53935', '#7dff8a'];
const GORRAS = ['#e53935', '#1e63d8', '#1b1b1f', '#ffd23f', '#43a047', '#ff4f8b', '#f5f5f5', '#7a5cff', '#ff7043'];
const DISENOS = ['liso', 'rayas', 'carita', 'estrella', 'numero', 'corazon', 'rayo', 'cuadros', 'llamas', 'degradado', 'puntos', 'logo', 'liso', 'rayas'];
const ESTILOS = ['casual', 'casual', 'casual', 'chaqueta', 'chaqueta', 'sueter', 'sueter', 'enterizo', 'falda', 'falda', 'deportivo', 'elegante'];
const PEINADOS = ['corto', 'corto', 'flequillo', 'raya', 'afro', 'rizos', 'largo', 'largo', 'cola', 'chongos', 'trenzas', 'mohicano', 'puntas',
  'gorra', 'gorra', 'gorra_atras', 'gorro', 'sombrero', 'bandana', 'calvo'];
const OJOS = ['normal', 'normal', 'normal', 'grandes', 'grandes', 'felices', 'gafas', 'lentes', 'guino'];
const BOCAS = ['sonrisa', 'sonrisa', 'feliz', 'feliz', 'recta', 'picaro', 'sorpresa', 'lengua', 'dientes'];
const CEJAS = ['normal', 'normal', 'gruesas', 'arriba', 'enojada', 'ninguna'];
const EXTRAS = ['nada', 'nada', 'nada', 'nada', 'pecas', 'barba', 'bigote', 'lunar', 'labial', 'curita'];
const BAILES = ['brazos', 'lado', 'salto', 'robot', 'gira', 'floss', 'disco', 'cabeza', 'caballo'];

const G = {
  cabeza: new THREE.CylinderGeometry(.34, .34, .62, LIGERO ? 14 : 20, 1, false, Math.PI), sombra: new THREE.CircleGeometry(.62, 16),
  torso: caja(1, 1, .52),
};
const MAT_SOMBRA = new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .35, depthWrite: false });
const MAT_VC = new THREE.MeshLambertMaterial({ vertexColors: true });

// --- piezas unidas: muchas cajas de colores en una sola malla (menos trabajo para el teléfono) ---
const _vp = new THREE.Vector3(), _col = new THREE.Color(), _n3 = new THREE.Matrix3();
function fundir(items) {
  let nv = 0, ni = 0;
  for (const it of items) { const P = it.geo.attributes.position; nv += P.count; ni += it.geo.index ? it.geo.index.count : P.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3);
  const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let ov = 0, oi = 0;
  for (const it of items) {
    const P = it.geo.attributes.position, N = it.geo.attributes.normal, I = it.geo.index;
    _n3.getNormalMatrix(it.m); _col.set(it.color);
    for (let i = 0; i < P.count; i++) {
      const o = (ov + i) * 3;
      _vp.fromBufferAttribute(P, i).applyMatrix4(it.m); pos[o] = _vp.x; pos[o + 1] = _vp.y; pos[o + 2] = _vp.z;
      _vp.fromBufferAttribute(N, i).applyMatrix3(_n3).normalize(); nor[o] = _vp.x; nor[o + 1] = _vp.y; nor[o + 2] = _vp.z;
      col[o] = _col.r; col[o + 1] = _col.g; col[o + 2] = _col.b;
    }
    if (I) for (let i = 0; i < I.count; i++) idx[oi + i] = I.getX(i) + ov; else for (let i = 0; i < P.count; i++) idx[oi + i] = ov + i;
    ov += P.count; oi += I ? I.count : P.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeBoundingSphere(); return g;
}
function pieza() {
  const items = [];
  const api = {
    add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
      items.push({ geo, color, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)) });
      return api;
    },
    malla(padre, x = 0, y = 0, z = 0) {
      if (!items.length) return null;
      const me = new THREE.Mesh(fundir(items), MAT_VC); me.userData.propia = true; me.position.set(x, y, z); if (padre) padre.add(me); return me;
    },
  };
  return api;
}
const geoExtra = new Map();
const geoX = (k, f) => { if (!geoExtra.has(k)) geoExtra.set(k, f()); return geoExtra.get(k); };
const cono = (r, h, n = 4) => geoX(`cono${r}|${h}|${n}`, () => new THREE.ConeGeometry(r, h, n));
const media = r => geoX('media' + r, () => new THREE.SphereGeometry(r, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2));
const casco = (r, h, desde, largo) => geoX(`casco${r}|${h}|${desde}|${largo}`, () => new THREE.CylinderGeometry(r, r, h, 16, 1, true, desde, largo));
const ico = r => geoX('ico' + r, () => new THREE.IcosahedronGeometry(r, 1));
const falda = () => geoX('falda', () => new THREE.CylinderGeometry(.72, .9, .55, 4).rotateY(Math.PI / 4));
const arco = () => geoX('arco', () => new THREE.TorusGeometry(.4, .045, 6, 16, Math.PI));

// --- caras: "ojos:boca:cejas:extra" ---
const texCaras = new Map();
function texCara(cara, piel, abierta) {
  const k = cara + piel + (abierta ? 1 : 0);
  if (texCaras.has(k)) return texCaras.get(k);
  const [ojos = 'normal', boca = 'sonrisa', cejas = 'normal', extra = 'nada'] = String(cara).split(':');
  const t = lienzoTex(512, 256, x => {
    x.fillStyle = piel; x.fillRect(0, 0, 512, 256);
    x.lineCap = 'round'; x.lineJoin = 'round';
    if (extra === 'barba') { x.fillStyle = 'rgba(30,18,10,.32)'; rr(x, 188, 128, 136, 110, 46); x.fill(); }
    const ojo = (cx, grande) => {
      x.fillStyle = '#1a1020'; x.beginPath(); x.ellipse(cx, 104, grande ? 13 : 10, grande ? 19 : 15, 0, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(cx - 3, 96, grande ? 5.5 : 4, 0, 7); x.fill();
      if (grande) { x.strokeStyle = '#1a1020'; x.lineWidth = 4; const s = cx < 256 ? -1 : 1; x.beginPath(); x.moveTo(cx + s * 8, 88); x.lineTo(cx + s * 18, 80); x.moveTo(cx + s * 12, 94); x.lineTo(cx + s * 22, 90); x.stroke(); }
    };
    switch (ojos) {
      case 'grandes': ojo(224, true); ojo(288, true); break;
      case 'felices': x.strokeStyle = '#1a1020'; x.lineWidth = 7; x.beginPath(); x.arc(226, 112, 13, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); x.beginPath(); x.arc(286, 112, 13, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); break;
      case 'gafas': ojo(226); ojo(286); x.strokeStyle = '#2a2030'; x.lineWidth = 6; x.beginPath(); x.arc(226, 104, 23, 0, 7); x.stroke(); x.beginPath(); x.arc(286, 104, 23, 0, 7); x.stroke(); x.beginPath(); x.moveTo(249, 102); x.lineTo(263, 102); x.stroke(); break;
      case 'lentes': x.fillStyle = '#0b0b10'; rr(x, 194, 84, 124, 40, 12); x.fill(); x.fillStyle = '#5ef2ff99'; x.fillRect(206, 92, 30, 7); x.fillRect(268, 92, 30, 7); break;
      case 'guino': ojo(226); x.strokeStyle = '#1a1020'; x.lineWidth = 7; x.beginPath(); x.moveTo(272, 106); x.lineTo(300, 102); x.stroke(); break;
      case 'cansados': x.fillStyle = '#1a1020'; [226, 286].forEach(cx => { x.beginPath(); x.ellipse(cx, 108, 10, 8, 0, 0, Math.PI); x.fill(); });
        x.strokeStyle = '#1a1020'; x.lineWidth = 5; x.beginPath(); x.moveTo(212, 106); x.lineTo(240, 106); x.moveTo(272, 106); x.lineTo(300, 106); x.stroke();
        x.strokeStyle = 'rgba(120,60,90,.35)'; x.lineWidth = 4; x.beginPath(); x.arc(226, 112, 12, .15 * Math.PI, .85 * Math.PI); x.stroke(); x.beginPath(); x.arc(286, 112, 12, .15 * Math.PI, .85 * Math.PI); x.stroke(); break;
      default: ojo(226); ojo(286);
    }
    x.strokeStyle = '#2a1a14';
    if (cejas !== 'ninguna' && ojos !== 'lentes') {
      x.lineWidth = cejas === 'gruesas' ? 10 : 6; x.beginPath();
      if (cejas === 'enojada') { x.moveTo(208, 70); x.lineTo(242, 82); x.moveTo(304, 70); x.lineTo(270, 82); }
      else if (cejas === 'arriba') { x.moveTo(208, 70); x.quadraticCurveTo(226, 58, 244, 70); x.moveTo(268, 70); x.quadraticCurveTo(286, 58, 304, 70); }
      else { x.moveTo(210, 76); x.lineTo(242, 73); x.moveTo(270, 73); x.lineTo(302, 76); }
      x.stroke();
    }
    x.fillStyle = extra === 'gripe' ? 'rgba(230,60,80,.45)' : 'rgba(255,107,139,.3)'; x.beginPath(); x.ellipse(198, 140, 16, 10, 0, 0, 7); x.ellipse(314, 140, 16, 10, 0, 0, 7); x.fill();
    if (extra === 'gripe') { x.fillStyle = '#e8434f'; x.beginPath(); x.ellipse(256, 126, 15, 12, 0, 0, 7); x.fill(); x.fillStyle = '#ffffffaa'; x.beginPath(); x.arc(251, 121, 4, 0, 7); x.fill();
      x.fillStyle = '#9fe3ff'; x.beginPath(); x.ellipse(262, 142, 4, 7, 0, 0, 7); x.fill(); }
    if (extra === 'pecas') { x.fillStyle = 'rgba(120,60,30,.55)'; [[192, 128], [204, 134], [196, 142], [306, 128], [318, 134], [310, 142]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 3, 0, 7); x.fill(); }); }
    if (extra === 'lunar') { x.fillStyle = '#3a2216'; x.beginPath(); x.arc(296, 158, 4, 0, 7); x.fill(); }
    if (extra === 'curita') { x.save(); x.translate(312, 122); x.rotate(-.5); x.fillStyle = '#f4c38c'; rr(x, -22, -8, 44, 16, 6); x.fill(); x.fillStyle = '#e0a872'; x.fillRect(-6, -8, 12, 16); x.restore(); }
    if (extra === 'bigote') { x.fillStyle = '#2a1a10'; x.beginPath(); x.ellipse(242, 138, 18, 8, .25, 0, 7); x.ellipse(270, 138, 18, 8, -.25, 0, 7); x.fill(); }
    const cb = extra === 'labial' ? '#c2185b' : '#3a1d2a';
    x.strokeStyle = cb; x.fillStyle = cb; x.lineWidth = 8;
    const y0 = extra === 'bigote' || extra === 'gripe' ? 10 : 0;
    if (abierta) { x.beginPath(); x.ellipse(256, 156 + y0, 20, 16, 0, 0, 7); x.fill(); x.fillStyle = '#ff6b8b'; x.beginPath(); x.ellipse(256, 164 + y0, 10, 6, 0, 0, 7); x.fill(); }
    else switch (boca) {
      case 'feliz': x.beginPath(); x.arc(256, 138 + y0, 28, .05 * Math.PI, .95 * Math.PI); x.closePath(); x.fill(); x.fillStyle = '#fff'; x.fillRect(236, 139 + y0, 40, 7); break;
      case 'recta': x.beginPath(); x.moveTo(238, 156 + y0); x.lineTo(274, 156 + y0); x.stroke(); break;
      case 'sorpresa': x.beginPath(); x.ellipse(256, 158 + y0, 10, 13, 0, 0, 7); x.fill(); break;
      case 'picaro': x.beginPath(); x.moveTo(232, 150 + y0); x.quadraticCurveTo(260, 166 + y0, 284, 142 + y0); x.stroke(); break;
      case 'lengua': x.beginPath(); x.arc(256, 132 + y0, 28, .2 * Math.PI, .8 * Math.PI); x.stroke(); x.fillStyle = '#ff6b8b'; x.beginPath(); x.ellipse(262, 162 + y0, 9, 8, 0, 0, Math.PI); x.fill(); break;
      case 'dientes': x.beginPath(); rr(x, 228, 142 + y0, 56, 22, 10); x.fill(); x.fillStyle = '#fff'; x.fillRect(234, 145 + y0, 44, 8); break;
      default: x.beginPath(); x.arc(256, 130 + y0, 30, .18 * Math.PI, .82 * Math.PI); x.stroke();
    }
    if (extra === 'tapabocas') {
      // pañuelo oscuro tapando la boca y la nariz
      x.fillStyle = '#16161c'; x.beginPath(); x.moveTo(150, 116); x.lineTo(362, 116); x.lineTo(362, 196); x.lineTo(256, 250); x.lineTo(150, 196); x.closePath(); x.fill();
      x.fillStyle = '#ffffff55'; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(170 + i * 22, 138 + (i % 2) * 26, 4, 0, 7); x.fill(); }
      x.strokeStyle = '#2c2c36'; x.lineWidth = 4; x.beginPath(); x.moveTo(150, 118); x.lineTo(362, 118); x.stroke();
    }
    if (extra === 'cicatriz') { x.strokeStyle = '#8a3a3a'; x.lineWidth = 4; x.beginPath(); x.moveTo(298, 84); x.lineTo(310, 128); x.stroke();
      for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(296 + i * 4, 96 + i * 12); x.lineTo(310 + i * 4, 94 + i * 12); x.stroke(); } }
  });
  texCaras.set(k, t); return t;
}

// --- estampados de la camisa (cara frontal del torso) ---
const matsTorso = new Map();
function matTorso(ropa, diseno, num, ropa2) {
  const k = ropa + diseno + (num || '') + ropa2;
  if (matsTorso.has(k)) return matsTorso.get(k);
  const t = lienzoTex(256, 256, x => {
    x.fillStyle = ropa; x.fillRect(0, 0, 256, 256);
    const claro = parseInt(ropa.slice(1), 16) > 0xbbbbbb;
    const contra = claro ? '#e53935' : '#ffffff';
    switch (diseno) {
      case 'rayas': x.fillStyle = (ropa2 || contra) + 'dd'; for (let y = 28; y < 256; y += 64) x.fillRect(0, y, 256, 26); break;
      case 'carita': x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(128, 128, 58, 0, 7); x.fill(); x.fillStyle = '#3a2200';
        x.beginPath(); x.ellipse(108, 112, 7, 12, 0, 0, 7); x.ellipse(148, 112, 7, 12, 0, 0, 7); x.fill();
        x.strokeStyle = '#3a2200'; x.lineWidth = 8; x.lineCap = 'round'; x.beginPath(); x.arc(128, 128, 32, .2 * Math.PI, .8 * Math.PI); x.stroke(); break;
      case 'estrella': x.fillStyle = contra + 'dd'; x.beginPath();
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 26 : 62; x.lineTo(128 + r * Math.cos(a), 128 + r * Math.sin(a)); } x.fill(); break;
      case 'numero': x.fillStyle = ropa2 || contra; x.fillRect(0, 0, 256, 18); x.fillStyle = contra; x.font = '900 130px Bungee, Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(num || 7), 128, 146); break;
      case 'corazon': x.fillStyle = '#ff2d55'; x.beginPath(); x.moveTo(128, 190); x.bezierCurveTo(30, 120, 70, 50, 128, 96); x.bezierCurveTo(186, 50, 226, 120, 128, 190); x.fill(); break;
      case 'rayo': x.fillStyle = '#ffd23f'; x.beginPath(); x.moveTo(140, 30); x.lineTo(84, 140); x.lineTo(124, 140); x.lineTo(108, 226); x.lineTo(176, 108); x.lineTo(134, 108); x.closePath(); x.fill(); break;
      case 'cuadros': x.fillStyle = '#00000033'; for (let i = 0; i < 256; i += 64) { x.fillRect(i, 0, 26, 256); x.fillRect(0, i, 256, 26); } break;
      case 'llamas': x.fillStyle = '#ff7a00'; x.beginPath(); x.moveTo(0, 256);
        for (let i = 0; i < 8; i++) { const xx = i * 32; x.quadraticCurveTo(xx + 8, 150 + (i % 2) * 40, xx + 16, 120 + (i % 3) * 30); x.quadraticCurveTo(xx + 24, 190, xx + 32, 256); }
        x.closePath(); x.fill(); x.fillStyle = '#ffd23f'; x.fillRect(0, 236, 256, 20); break;
      case 'degradado': { const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, ropa); g.addColorStop(1, ropa2 || '#1b1b1f'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); break; }
      case 'puntos': x.fillStyle = (ropa2 || contra) + 'cc'; for (let yy = 20; yy < 256; yy += 44) for (let xx = (yy / 44 % 2) * 22 + 10; xx < 256; xx += 44) { x.beginPath(); x.arc(xx, yy, 8, 0, 7); x.fill(); } break;
      case 'logo': x.strokeStyle = contra; x.lineWidth = 12; x.beginPath(); x.arc(128, 118, 44, 0, 7); x.stroke(); x.fillStyle = contra; x.font = '900 52px Bungee, Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('★', 128, 122); break;
      case 'seguridad': x.fillStyle = '#fff'; x.beginPath(); x.moveTo(100, 0); x.lineTo(128, 60); x.lineTo(156, 0); x.fill();
        x.fillStyle = '#c3123f'; x.beginPath(); x.moveTo(120, 6); x.lineTo(136, 6); x.lineTo(142, 90); x.lineTo(128, 110); x.lineTo(114, 90); x.fill();
        x.fillStyle = '#ffd23f'; x.font = '900 34px Bungee, Impact, sans-serif'; x.textAlign = 'center'; x.fillText('SEGURIDAD', 128, 178); break;
      case 'dj': x.fillStyle = '#5ef2ff'; x.font = '900 110px Bungee, Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('DJ', 128, 134); break;
      case 'camisa': x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#dcdcdc'; x.fillRect(124, 0, 8, 256);
        x.fillStyle = '#9a9a9a'; [60, 120, 180, 230].forEach(yy => { x.beginPath(); x.arc(128, yy, 5, 0, 7); x.fill(); }); break;
    }
  });
  const m = new THREE.MeshLambertMaterial({ map: t });
  const lado = mat(diseno === 'camisa' ? '#ffffff' : ropa);
  const arr = [lado, lado, lado, lado, m, lado];
  matsTorso.set(k, arr); return arr;
}

// --- pelo y sombreros (cabeza: cilindro r .34, de y .02 a .64) ---
function ponerPelo(P, tipo, pelo, gorra, gorra2) {
  const tapa = (r = .37, h = .13, y = .7) => P.add(cil(r, r, h, 16), pelo, 0, y, 0);
  const nuca = (h = .32, y = .5, r = .372, largo = Math.PI * 1.1) => P.add(casco(r, h, Math.PI - largo / 2, largo), pelo, 0, y, 0);
  const frente = (h = .1, y = .6, ang = 1.6, r = .372) => P.add(casco(r, h, -ang / 2, ang), pelo, 0, y, 0);
  switch (tipo) {
    case 'corto': tapa(); nuca(); frente(.09, .6, 1.5); break;
    case 'flequillo': tapa(.38, .16, .71); nuca(.4, .47, .38, Math.PI * 1.3); frente(.14, .57, 2.4, .38); break;
    case 'raya': tapa(); nuca(); P.add(caja(.5, .1, .14), pelo, -.08, .63, .29, 0, 0, .22); P.add(caja(.2, .12, .12), pelo, .2, .66, .28); break;
    case 'afro': P.add(ico(.5), pelo, 0, .66, -.05, 0, 0, 0, 1.05, .85, 1); break;
    case 'rizos': tapa(.36, .1, .68);
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; P.add(esf(.14, 8), pelo, Math.cos(a) * .3, .72, Math.sin(a) * .3); }
      for (let i = 0; i < 5; i++) { const a = Math.PI * (.25 + i * .125) * 2; P.add(esf(.13, 8), pelo, Math.cos(a) * .34, .5, Math.sin(a) * .34); }
      P.add(esf(.16, 8), pelo, 0, .8, 0); break;
    case 'largo': tapa(.38, .14, .7); nuca(.95, .2, .385, Math.PI * 1.25); P.add(caja(.62, .12, .14), pelo, -.05, .62, .3, 0, 0, .16); break;
    case 'cola': tapa(); nuca(.32, .5); frente(.09, .6, 1.4);
      P.add(cil(.09, .09, .1, 8), '#ff4f8b', 0, .58, -.41, Math.PI / 2); P.add(caja(.2, .6, .2), pelo, 0, .3, -.5, -.35); P.add(caja(.14, .14, .14), pelo, 0, .02, -.58, -.35); break;
    case 'chongos': tapa(); nuca(.3, .5); frente(.1, .6, 1.6); P.add(esf(.18, 10), pelo, -.26, .8, -.05); P.add(esf(.18, 10), pelo, .26, .8, -.05); break;
    case 'trenzas': tapa(); nuca(.34, .5); frente(.1, .6, 1.4);
      for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) P.add(caja(.15, .17, .15), pelo, s * (.35 + i * .01), .32 - i * .17, .04 + i * .02, 0, 0, s * .08); P.add(caja(.12, .06, .12), '#ff4f8b', s * .39, -.36, .11); }
      break;
    case 'mohicano': P.add(caja(.14, .28, .74), pelo, 0, .76, -.02); P.add(caja(.12, .14, .3), pelo, 0, .58, -.36); break;
    case 'puntas': tapa(.37, .12, .69); nuca(.3, .5);
      [[0, .86, .14, .35, 0], [-.19, .84, .04, .1, .55], [.19, .84, .04, .1, -.55], [0, .86, -.12, -.35, 0], [-.14, .82, -.18, -.3, .4], [.14, .82, -.18, -.3, -.4]]
        .forEach(([x, y, z, rx, rz]) => P.add(cono(.11, .34, 4), pelo, x, y, z, rx, 0, rz)); break;
    case 'gorra': case 'gorra_atras': {
      nuca(.18, .47, .37, Math.PI * .9);
      P.add(media(.375), gorra, 0, .56, 0, 0, 0, 0, 1, .78, 1);
      P.add(cil(.378, .378, .06, 16), gorra2, 0, .57, 0);
      const s = tipo === 'gorra' ? 1 : -1;
      P.add(caja(.52, .04, .36), gorra2, 0, .585, s * .46, s * -.12);
      P.add(esf(.05, 6), gorra2, 0, .855, 0);
      if (tipo === 'gorra') P.add(caja(.16, .12, .02), '#ffffff', 0, .7, .355, -.35);
      break;
    }
    case 'gorro': P.add(cil(.375, .385, .3, 16), gorra, 0, .7, 0); P.add(media(.375), gorra, 0, .85, 0, 0, 0, 0, 1, .45, 1);
      P.add(cil(.395, .395, .11, 16), gorra2, 0, .57, 0); P.add(esf(.12, 8), gorra2, 0, 1.03, 0); break;
    case 'sombrero': nuca(.2, .5);
      P.add(cil(.62, .64, .04, 20), gorra, 0, .66, 0); P.add(cil(.31, .36, .34, 16), gorra, 0, .84, 0); P.add(cil(.365, .365, .07, 16), gorra2, 0, .71, 0); break;
    case 'bandana': tapa(); nuca(); P.add(cil(.365, .365, .12, 16), gorra, 0, .58, 0); P.add(caja(.12, .12, .12), gorra, 0, .58, -.4); P.add(caja(.1, .26, .05), gorra, .05, .44, -.42, 0, 0, -.3); break;
    case 'capucha': // capucha puesta (del mismo color del suéter)
      P.add(casco(.41, .7, Math.PI - Math.PI * .68, Math.PI * 1.36), gorra, 0, .4, -.02); P.add(media(.41), gorra, 0, .75, -.02, 0, 0, 0, 1, .5, 1);
      P.add(cil(.43, .43, .08, 16, 1), tono(gorra, -18), 0, .72, .0, .25); break;
    case 'calvo': break;
  }
}

function crearEtiqueta(txt, vip) {
  const t = lienzoTex(512, 112, x => {
    x.font = '900 52px Nunito, system-ui, sans-serif';
    let s = String(txt || ''); if (x.measureText(s).width > 430) { while (s.length > 2 && x.measureText(s + '…').width > 430) s = s.slice(0, -1); s += '…'; }
    const w = Math.min(500, x.measureText(s).width + 60);
    x.fillStyle = vip ? '#ffd23f' : 'rgba(10,4,20,.78)'; rr(x, (512 - w) / 2, 8, w, 96, 48); x.fill();
    if (!vip) { x.strokeStyle = '#5ef2ff'; x.lineWidth = 6; x.stroke(); }
    x.fillStyle = vip ? '#3a2200' : '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 256, 59);
  });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  sp.scale.set(1.6, .35, 1); sp.renderOrder = 10; return sp;
}

const todos = new Set();
const ALTO_ETIQUETA = { gorro: 3.25, sombrero: 3.3, afro: 3.25, puntas: 3.2, chongos: 3.2, capucha: 3.2 };
function crearMono(id, nombre, op = {}) {
  const r = azar(hash(String(id)));
  const p = a => a[Math.floor(r() * a.length)];
  const piel = op.piel || p(PIELES);
  let estilo = op.estilo || p(ESTILOS);
  let ropa = op.ropa || p(ROPAS);
  const ropa2 = p(ROPAS.filter(c => c !== ropa));
  let pant = op.pant || p(PANTALON);
  let zap = op.zap || p(ZAPATOS);
  const pelo = p(PELOS);
  let gorra = p(GORRAS), gorra2 = r() < .5 ? gorra : p(GORRAS);
  let peinado = op.peinado || p(PEINADOS);
  let diseno = op.diseno || p(DISENOS);
  let cara = op.cara || [p(OJOS), p(BOCAS), p(CEJAS), p(EXTRAS)].join(':');
  const num = 1 + Math.floor(r() * 99);
  const acc = { cadena: r() < .18, mochila: r() < .13, reloj: r() < .3, aretes: r() < .2, audifonos: op.audifonos ?? (r() < .1), bufanda: false };
  // personajes especiales de relleno
  if (op.tipo === 'gripe') { cara = 'cansados:recta:arriba:gripe'; peinado = 'gorro'; acc.bufanda = true; acc.audifonos = false; if (estilo === 'falda') estilo = 'sueter'; }
  if (op.tipo === 'malandro') { estilo = 'sueter'; ropa = p(['#1b1b1f', '#2b2f3a', '#3a3a44']); pant = '#1b1b1f'; zap = '#f5f5f5'; peinado = 'capucha'; gorra = ropa; diseno = 'liso';
    cara = 'lentes:recta:enojada:' + (r() < .6 ? 'tapabocas' : 'cicatriz'); acc.cadena = true; acc.mochila = false; acc.audifonos = false; }
  if (estilo === 'deportivo') diseno = 'numero';
  if (estilo === 'elegante') { diseno = 'camisa'; pant = p(['#1b1b1f', '#2b2f3a', '#3d3d4e']); zap = '#141414'; }
  const manga = op.manga || (['chaqueta', 'sueter', 'elegante'].includes(estilo) ? 'larga' : 'corta');
  const colorManga = ['chaqueta', 'elegante'].includes(estilo) ? (estilo === 'elegante' ? p(['#1b1b1f', '#2b2f3a', '#6a1b3a', '#1e3a6b']) : ropa2) : ropa;
  const suela = parseInt(zap.slice(1), 16) < 0x555555 || zap === '#6b3e1f' ? '#f5f5f5' : '#2b2b33';

  const g = new THREE.Group(), cuerpo = new THREE.Group(); g.add(cuerpo);
  // piernas
  const piernaPiel = r() < .5;
  const pierna = sx => {
    const gg = new THREE.Group(); gg.position.set(sx * .25, 1, 0); cuerpo.add(gg);
    const P = pieza();
    if (estilo === 'deportivo') { P.add(caja(.5, .4, .52), pant, 0, -.2, 0); P.add(caja(.42, .4, .44), piel, 0, -.58, 0); P.add(caja(.44, .16, .46), '#f5f5f5', 0, -.78, 0); }
    else if (estilo === 'falda') P.add(caja(.44, .86, .46), piernaPiel ? piel : pant, 0, -.43, 0);
    else { P.add(caja(.48, .84, .5), pant, 0, -.42, 0); P.add(caja(.5, .06, .52), tono(pant, -18), 0, -.8, 0); }
    P.add(caja(.52, .16, .64), zap, 0, -.9, .05); P.add(caja(.54, .05, .66), suela, 0, -.985, .05);
    P.add(caja(.3, .02, .22), suela, 0, -.81, .14);
    P.malla(gg); return gg;
  };
  const pI = pierna(-1), pD = pierna(1);
  // torso
  malla(G.torso, matTorso(ropa, diseno, num, ropa2), 0, 1.5, 0, cuerpo);
  const T2 = pieza();
  if (estilo !== 'falda' && estilo !== 'enterizo' && estilo !== 'deportivo') { T2.add(caja(1.02, .08, .54), '#2a1f1a', 0, -.46, 0); T2.add(caja(.14, .09, .02), '#e0b02a', 0, -.46, .275); }
  if (estilo === 'chaqueta' || estilo === 'elegante') {
    const cj = colorManga;
    T2.add(caja(.32, 1.0, .06), cj, -.35, 0, .27); T2.add(caja(.32, 1.0, .06), cj, .35, 0, .27); T2.add(caja(1.04, 1.0, .06), cj, 0, 0, -.27);
    T2.add(caja(.06, 1.0, .56), cj, -.5, 0, 0); T2.add(caja(.06, 1.0, .56), cj, .5, 0, 0); T2.add(caja(1.04, .07, .58), cj, 0, .48, 0);
    T2.add(caja(.16, .34, .04), tono(cj, -22), -.21, .3, .305, 0, 0, -.35); T2.add(caja(.16, .34, .04), tono(cj, -22), .21, .3, .305, 0, 0, .35);
    if (estilo === 'elegante') { T2.add(caja(.12, .52, .03), ropa, 0, .12, .275); T2.add(caja(.16, .1, .035), ropa, 0, .4, .277); }
  }
  if (estilo === 'sueter') {
    if (peinado !== 'capucha') T2.add(caja(.84, .34, .24), tono(ropa, -14), 0, .46, -.34);
    T2.add(caja(.58, .26, .04), tono(ropa, -22), 0, -.24, .275);
    T2.add(caja(.03, .24, .02), '#f5f5f5', -.1, .3, .275); T2.add(caja(.03, .24, .02), '#f5f5f5', .1, .3, .275);
  }
  if (estilo === 'enterizo') {
    T2.add(caja(.64, .5, .04), pant, 0, -.24, .275); T2.add(caja(1.02, .14, .54), pant, 0, -.44, 0);
    T2.add(caja(.11, .54, .04), pant, -.27, .24, .275); T2.add(caja(.11, .54, .04), pant, .27, .24, .275);
    T2.add(caja(.07, .07, .02), '#e0b02a', -.27, .02, .3); T2.add(caja(.07, .07, .02), '#e0b02a', .27, .02, .3);
    T2.add(caja(.22, .14, .02), tono(pant, -18), 0, -.22, .3);
  }
  if (estilo === 'falda') T2.add(falda(), ropa2, 0, -.62, 0, 0, 0, 0, 1, 1, .62);
  if (estilo === 'deportivo') T2.add(caja(1.02, .1, .54), ropa2, 0, .46, 0);
  if (acc.cadena) { T2.add(caja(.04, .36, .03), '#ffd23f', -.1, .32, .275, 0, 0, .45); T2.add(caja(.04, .36, .03), '#ffd23f', .1, .32, .275, 0, 0, -.45); T2.add(caja(.12, .14, .03), '#ffd23f', 0, .12, .28); }
  if (acc.mochila) { const cm = p(GORRAS); T2.add(caja(.72, .8, .3), cm, 0, -.02, -.42); T2.add(caja(.5, .3, .08), tono(cm, -25), 0, -.2, -.6);
    T2.add(caja(.1, .9, .04), tono(cm, -25), -.3, .02, .28); T2.add(caja(.1, .9, .04), tono(cm, -25), .3, .02, .28); }
  if (acc.bufanda) { const cb = '#d32f2f', cb2 = '#f5f5f5';
    T2.add(caja(1.06, .18, .62), cb, 0, .5, 0); T2.add(caja(1.07, .05, .63), cb2, 0, .5, 0);
    T2.add(caja(.2, .56, .06), cb, .24, .16, .3, 0, 0, .08); T2.add(caja(.21, .05, .07), cb2, .25, .02, .3, 0, 0, .08); T2.add(caja(.21, .05, .07), cb2, .23, .26, .3, 0, 0, .08); }
  T2.malla(cuerpo, 0, 1.5, 0);
  // brazos
  const brazo = sx => {
    const gg = new THREE.Group(); gg.position.set(sx * .74, 1.94, 0); cuerpo.add(gg);
    const P = pieza();
    if (manga === 'larga') { P.add(caja(.46, .72, .48), colorManga, 0, -.33, 0); P.add(caja(.48, .08, .5), tono(colorManga, -25), 0, -.69, 0); P.add(caja(.42, .28, .44), piel, 0, -.86, 0); }
    else { P.add(caja(.48, .34, .5), colorManga, 0, -.16, 0); P.add(caja(.42, .66, .44), piel, 0, -.65, 0); if (estilo === 'deportivo' && sx > 0) P.add(caja(.45, .1, .47), ropa2, 0, -.72, 0); }
    if (acc.reloj && sx < 0) P.add(caja(.46, .08, .48), p(['#ffd23f', '#1b1b1f', '#7dff8a', '#ff4f8b']), 0, -.66, 0);
    P.malla(gg); return gg;
  };
  const bI = brazo(-1), bD = brazo(1);
  // cabeza
  const cabeza = new THREE.Group(); cabeza.position.y = 2.0; cuerpo.add(cabeza);
  const mS = mat(piel);
  const caraMat = new THREE.MeshLambertMaterial({ map: texCara(cara, piel, false) });
  const cab = malla(G.cabeza, [caraMat, mS, mS], 0, .33, 0, cabeza);
  const H = pieza();
  ponerPelo(H, peinado, pelo, gorra, gorra2);
  if (acc.aretes) { H.add(esf(.05, 6), '#ffd23f', -.35, .26, .02); H.add(esf(.05, 6), '#ffd23f', .35, .26, .02); }
  if (acc.audifonos && !['gorro', 'sombrero', 'afro', 'capucha'].includes(peinado)) {
    const ca = p(['#1b1b1f', '#f5f5f5', '#ff4f8b', '#29b6f6']);
    H.add(arco(), ca, 0, .4, 0); H.add(cil(.13, .13, .12, 12), ca, -.38, .36, 0, 0, 0, Math.PI / 2); H.add(cil(.13, .13, .12, 12), ca, .38, .36, 0, 0, 0, Math.PI / 2);
    H.add(cil(.1, .1, .13, 12), '#5ef2ff', -.385, .36, 0, 0, 0, Math.PI / 2); H.add(cil(.1, .1, .13, 12), '#5ef2ff', .385, .36, 0, 0, 0, Math.PI / 2);
  }
  H.malla(cabeza);
  const sombra = malla(G.sombra, MAT_SOMBRA, 0, .02, 0, g); sombra.rotation.x = -Math.PI / 2;
  const altoEt = ALTO_ETIQUETA[peinado] || 3.1;
  let etiqueta = null;
  if (nombre) { etiqueta = crearEtiqueta(nombre, op.vip); etiqueta.position.y = altoEt; g.add(etiqueta); }
  if (op.escala) g.scale.setScalar(op.escala);
  return { id, g, cuerpo, cabeza, cab, bI, bD, pI, pD, caraMat, piel, cara, estado: 'quieto', ph: r() * 20, baile: p(BAILES), altoEt, tipo: op.tipo || null,
    ruta: [], vel: 2.2, andando: false, mirar: null, rumbo: 0, accion: null, over: null, habla: false, etiqueta, nombre, vip: !!op.vip, bailaHasta: 0 };
}
function poner(m, padre) { padre.add(m.g); todos.add(m); return m; }
function quitar(m) {
  if (!m) return;
  m.g.removeFromParent(); todos.delete(m);
  if (m.alLlegar) { const f = m.alLlegar; m.alLlegar = null; f(); }
  if (m.etiqueta) { m.etiqueta.material.map.dispose(); m.etiqueta.material.dispose(); }
  m.g.traverse(o => { if (o.userData && o.userData.propia) o.geometry.dispose(); });
  m.caraMat.dispose();
}
function cambiarEtiqueta(m, nombre, vip) {
  if (m.etiqueta) { m.etiqueta.removeFromParent(); m.etiqueta.material.map.dispose(); m.etiqueta.material.dispose(); }
  m.etiqueta = crearEtiqueta(nombre, vip); m.etiqueta.position.y = m.altoEt; m.g.add(m.etiqueta); m.vip = vip;
}
// teléfono que algunos sacan mientras esperan
function celular(m, ver) {
  if (!m.cel) { if (!ver) return; m.cel = new THREE.Group(); m.cel.position.set(0, -.92, .25); malla(caja(.24, .4, .04), mat('#15151c'), 0, 0, 0, m.cel);
    malla(new THREE.PlaneGeometry(.2, .34), brilla('#8fd8ff'), 0, 0, .025, m.cel); m.bD.add(m.cel); }
  m.cel.visible = ver;
}
function ir(m, puntos, vel = 2.2) {
  if (m.alLlegar) { const f = m.alLlegar; m.alLlegar = null; f(); }
  m.ruta = puntos.map(([x, z]) => ({ x, z })); m.vel = vel;
  return new Promise(res => { m.alLlegar = res; });
}
function mover(m, dt) {
  if (!m.ruta.length) { m.andando = false; return; }
  const o = m.ruta[0], pos = m.g.position, dx = o.x - pos.x, dz = o.z - pos.z, d = Math.hypot(dx, dz), paso = m.vel * dt;
  m.andando = true;
  if (d <= paso || d < .001) {
    pos.x = o.x; pos.z = o.z; m.ruta.shift();
    if (!m.ruta.length) { m.andando = false; const f = m.alLlegar; m.alLlegar = null; f && f(); }
  } else { pos.x += dx / d * paso; pos.z += dz / d * paso; m.rumbo = Math.atan2(dx, dz); }
}
function girarHacia(actual, meta, k) { let d = meta - actual; d = Math.atan2(Math.sin(d), Math.cos(d)); return actual + d * k; }

// ---------- Poses: caminar, esperar, bailes y acciones ----------
let ritmoBpm = 120, ritmoN = 0;
function pose(m, dt) {
  const t = T + m.ph, b = (T * ritmoBpm / 60) * Math.PI * 2 + m.ph * .2;
  let cx = 0, cy = 0, crx = 0, cry = 0, crz = 0, hx = 0, hy = 0, hz = 0, aIx = 0, aIz = -.06, aDx = 0, aDz = .06, lI = 0, lD = 0;
  let est = m.andando ? (m.vel > 3.6 ? 'corre' : 'camina') : m.estado;
  if (!m.andando && m.bailaHasta > T) est = 'baila';
  let acc = null;
  if (m.accion && T < m.accion.hasta) acc = m.accion; else if (m.accion) m.accion = null;
  if (acc && !m.andando) est = 'acc';
  const baile = (nombre, bb) => {
    const s = Math.sin(bb);
    switch (nombre) {
      case 'brazos': cy = Math.abs(s) * .12; aIz = -(2.5 + .4 * Math.sin(bb)); aDz = 2.5 + .4 * Math.sin(bb + Math.PI); hz = s * .12; lI = -Math.max(0, s) * .4; lD = -Math.max(0, -s) * .4; break;
      case 'lado': { const s2 = Math.sin(bb / 2); cx = s2 * .35; crz = s2 * .1; aIx = s * .7; aDx = -s * .7; aIz = -.3; aDz = .3; hz = -s2 * .15; cy = Math.abs(s) * .06; break; }
      case 'salto': { const u = Math.max(0, s); cy = u * .55; aIz = -(.3 + 2.3 * u); aDz = .3 + 2.3 * u; lI = -u * .3; lD = -u * .3; break; }
      case 'robot': { const q = Math.floor((T * ritmoBpm / 60) * 2 + m.ph) % 4, P = [[-1.57, 0, 0, 0], [0, 0, -1.57, 0], [-1.57, 0, -1.57, 0], [0, -1.5, 0, 1.5]][q];
        aIx = P[0]; aIz = P[1] - .06; aDx = P[2]; aDz = P[3] + .06; hy = [.4, -.4, 0, 0][q]; cry = [0, 0, .3, -.3][q]; break; }
      case 'gira': cry = T * 2.4 + m.ph; aIz = -1.4; aDz = 1.4; cy = Math.abs(s) * .1; break;
      case 'floss': aIx = s * .7; aDx = s * .7; aIz = -.35 + s * .3; aDz = .35 + s * .3; crz = -s * .12; cx = -s * .12; break;
      case 'disco': { const s2 = Math.sin(bb / 2); if (s2 > 0) { aDz = 2.5; aDx = -.3; } else { aDz = -.5; aDx = -.6; } aIz = -.6; aIx = .2; cx = s2 * .15; crz = s2 * .08; hz = s2 * .12; cy = Math.abs(s) * .05; break; }
      case 'cabeza': hx = s * .35; cy = Math.abs(s) * .1; aIx = -1.2 + s * .6; aDx = -1.2 + s * .6; break;
      case 'caballo': cy = Math.abs(s) * .18; lI = s > 0 ? -.5 : 0; lD = s < 0 ? -.5 : 0; aIx = -1.3; aDx = -1.3; aIz = .45; aDz = -.45; cx = Math.sin(bb / 2) * .25; break;
    }
  };
  switch (est) {
    case 'camina': case 'corre': {
      const corre = est === 'corre', f = corre ? 14 : 8.5, s = Math.sin(t * f), c = Math.cos(t * f), k = corre ? 1 : .62;
      lI = s * k; lD = -s * k; aIx = -s * k * .85; aDx = s * k * .85;
      cy = Math.abs(c) * (corre ? .13 : .065); cry = s * (corre ? .1 : .07); hy = -s * .05; crz = s * .025;
      crx = corre ? .16 : .035; aIz = -.08 - Math.abs(s) * .05; aDz = .08 + Math.abs(s) * .05;
      if (corre) { aIz = -.45; aDz = .45; if (m.panico) { aIx = -2.8 + s * .5; aDx = -2.8 - s * .5; } }
      if (m.triste) { hx = .45; aIx *= .25; aDx *= .25; cy *= .5; crx = .08; }
      if (m.tipo === 'malandro') { hy = Math.sin(t * 2.2) * .5; }
      break;
    }
    case 'quieto': {
      if (m.tipo === 'malandro') m.idle = 'vigila';
      else if (m.vivo) {
        if (!m.idleHasta || T > m.idleHasta) { const r = Math.random(); m.idle = r < .3 ? 'mira' : r < .5 ? 'celular' : r < .62 ? 'impaciente' : r < .72 ? 'saluda' : 'ritmo'; m.idleHasta = T + 3 + Math.random() * 5; }
      } else m.idle = 'mira';
      switch (m.idle) {
        case 'celular': aDx = -1.3; aDz = -.38; aIx = Math.sin(t * 1.6) * .05; hx = .4; hy = -.12; cy = Math.sin(t * 2) * .012; break;
        case 'impaciente': aIx = -1.25; aIz = .85; aDx = -1.35; aDz = -.85; lD = -Math.max(0, Math.sin(t * 9)) * .22; hy = Math.sin(t * .6) * .3; break;
        case 'saluda': aDz = 2.7 + Math.sin(t * 10) * .35; aDx = -.2; hz = .1; cy = Math.sin(t * 2) * .015; break;
        case 'ritmo': { const s2 = Math.sin(b); cy = Math.abs(s2) * .05; hx = s2 * .12; aIx = s2 * .15; aDx = -s2 * .15; crz = Math.sin(b / 2) * .04; break; }
        case 'vigila': hy = Math.max(-.6, Math.min(.6, Math.sin(t * 1.1) * 1.6)); aIx = .18; aDx = .18; aIz = .05; aDz = -.05; cy = Math.sin(t * 2) * .01; break;
        default: cy = Math.sin(t * 2) * .015; aIx = Math.sin(t * 1.6) * .05; aDx = -aIx; hy = Math.sin(t * .45) * .35 + Math.sin(t * 1.3) * .1; hx = Math.sin(t * .7) * .05;
      }
      if (m.tipo === 'gripe') { hx += .12; aIz -= .02; }
      break;
    }
    case 'charla': cy = Math.sin(t * 2) * .015; hy = Math.sin(t * .8) * .3; hx = Math.sin(t * 3.1) * .08; aDx = -.5 - Math.abs(Math.sin(t * 2.3)) * .5; aDz = -.2; break;
    case 'cruzado': aIx = -1.25; aIz = .85; aDx = -1.35; aDz = -.85; cy = Math.sin(t * 1.8) * .012; hy = Math.sin(t * .5) * .25; break;
    case 'piensa': aIx = -1.2; aIz = .8; aDx = -2.5; aDz = -.25; hz = .12; hx = -.06; hy = Math.sin(t * 1.5) * .1; break;
    case 'triste': hx = .4; cy = -.03; break;
    case 'baila': baile(m.baile, b); break;
    case 'flojo': baile('cabeza', b); hx *= .4; aIx = Math.sin(b) * .2; aDx = -aIx; cy *= .5; break;
    case 'acc': {
      const e = T - acc.t0;
      switch (acc.tipo) {
        case 'celebra': case 'salta': { const p = (e % .62) / .62; cy = Math.sin(p * Math.PI) * (acc.tipo === 'salta' ? 1.3 : .8); aIz = -2.7; aDz = 2.7; lI = -.3; lD = -.3; break; }
        case 'gira': cry = e * 9; aIz = -1.5; aDz = 1.5; cy = .15; break;
        case 'baila': baile('brazos', b * 2); break;
        case 'fuego': baile('cabeza', b * 2); break;
        case 'beso': aDx = -2.4 + Math.min(1, e * 2) * 1.2; aDz = -.3; hz = .15; cy = Math.abs(Math.sin(e * 6)) * .05; break;
        case 'habla': hx = Math.sin(e * 9) * .08; aDx = -.7 - Math.abs(Math.sin(e * 5)) * .6; aDz = -.3; aIx = -.4; break;
        case 'si': if (m.estadoBase === 'cruzado') { aIx = -1.25; aIz = .85; aDx = -1.35; aDz = -.85; } hx = Math.sin(e * 14) * .28; break;
        case 'no': if (m.estadoBase === 'cruzado') { aIx = -1.25; aIz = .85; aDx = -1.35; aDz = -.85; } hy = Math.sin(e * 16) * .45; break;
        case 'susto': cy = Math.max(0, Math.sin(e * 10)) * .2; aIz = -2.2; aDz = 2.2; hx = -.2; break;
        case 'estornuda': if (e < .55) { hx = -.4 * (e / .55); crx = -.06 * (e / .55); aDx = -2.2; aDz = -.5; } else { const q = Math.max(0, 1 - (e - .55) * 3); hx = .55 * q; crx = .2 * q; aDx = -2.0; aDz = -.5; } break;
      }
      break;
    }
  }
  if (m.cel || (est === 'quieto' && m.idle === 'celular')) celular(m, est === 'quieto' && m.idle === 'celular');
  if (m.over) { if (m.over.aDx != null) aDx = m.over.aDx; if (m.over.aDz != null) aDz = m.over.aDz; if (m.over.crx != null) crx = m.over.crx; if (m.over.cy != null) cy = m.over.cy; }
  m.cuerpo.position.set(cx, cy, 0); m.cuerpo.rotation.set(crx, cry, crz);
  m.cabeza.rotation.set(hx, hy, hz);
  m.bI.rotation.set(aIx, 0, aIz); m.bD.rotation.set(aDx, 0, aDz);
  m.pI.rotation.x = lI; m.pD.rotation.x = lD;
  // boca cuando habla
  if (m.habla) { const ab = Math.floor(T * 9) % 2 === 0; const tx = texCara(m.cara, m.piel, ab); if (m.caraMat.map !== tx) m.caraMat.map = tx; }
  else if (m.caraMat.map !== texCara(m.cara, m.piel, false) && !m.caraFija) m.caraMat.map = texCara(m.cara, m.piel, false);
}

// ============================================================
//   LA CALLE Y LA DISCOTECA
// ============================================================
// Acera y calle
(() => {
  const acera = lienzoTex(256, 256, x => { x.fillStyle = '#3b3550'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#2a2540'; x.lineWidth = 6; x.strokeRect(0, 0, 256, 256); x.fillStyle = '#ffffff08'; x.fillRect(8, 8, 120, 120); });
  acera.wrapS = acera.wrapT = THREE.RepeatWrapping; acera.repeat.set(30, 7);
  const suelo = malla(new THREE.PlaneGeometry(60, 14), new THREE.MeshLambertMaterial({ map: acera }), 0, 0, 1, calle); suelo.rotation.x = -Math.PI / 2;
  malla(caja(60, .22, .5), mat('#5a5470'), 0, .1, 8.2, calle);
  const via = malla(new THREE.PlaneGeometry(60, 20), mat('#17151f'), 0, -.01, 18, calle); via.rotation.x = -Math.PI / 2;
  for (let x = -28; x < 30; x += 4) { const l = malla(new THREE.PlaneGeometry(2, .18), brilla('#c9a227'), x, .005, 13, calle); l.rotation.x = -Math.PI / 2; }
  for (const x of [-4.6, 4.6]) {
    malla(cil(.1, .12, 4.6, 8), mat('#2a2838'), x, 2.3, 7.6, calle);
    malla(esf(.32, 10), brilla('#ffe9a8'), x, 4.7, 7.6, calle);
  }
})();

// Pared con hueco de la puerta
const PUERTA_W = 2.6, PUERTA_H = 3.3;
const ventanas = [];
const letreroTex = lienzoTex(768, 160, () => { });
(() => {
  const ladrillo = lienzoTex(256, 256, x => {
    x.fillStyle = '#4a1d3f'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#2b0f24';
    for (let y = 0; y < 256; y += 64) { x.fillRect(0, y, 256, 6); for (let c = (y / 64) % 2 ? 64 : 0; c < 256; c += 128) x.fillRect(c, y, 6, 64); }
  });
  ladrillo.wrapS = ladrillo.wrapT = THREE.RepeatWrapping; ladrillo.repeat.set(1 / 2.2, 1 / 2.2);
  const forma = new THREE.Shape(); forma.moveTo(-16, 0); forma.lineTo(16, 0); forma.lineTo(16, 11); forma.lineTo(-16, 11); forma.lineTo(-16, 0);
  const hueco = new THREE.Path(); hueco.moveTo(-PUERTA_W / 2, 0); hueco.lineTo(-PUERTA_W / 2, PUERTA_H); hueco.lineTo(PUERTA_W / 2, PUERTA_H); hueco.lineTo(PUERTA_W / 2, 0);
  forma.holes.push(hueco);
  malla(new THREE.ShapeGeometry(forma), new THREE.MeshLambertMaterial({ map: ladrillo }), 0, 0, -4, calle);
  // luz de adentro
  const luz = lienzoTex(128, 256, x => { const g = x.createLinearGradient(0, 0, 128, 256); g.addColorStop(0, '#ff2d75'); g.addColorStop(.5, '#7b2ff7'); g.addColorStop(1, '#00d1ff'); x.fillStyle = g; x.fillRect(0, 0, 128, 256); });
  malla(new THREE.PlaneGeometry(PUERTA_W, PUERTA_H), new THREE.MeshBasicMaterial({ map: luz }), 0, PUERTA_H / 2, -4.35, calle);
  // marco dorado
  const oro = mat('#d4a017');
  malla(caja(.22, PUERTA_H + .2, .3), oro, -PUERTA_W / 2 - .11, (PUERTA_H + .2) / 2, -3.95, calle);
  malla(caja(.22, PUERTA_H + .2, .3), oro, PUERTA_W / 2 + .11, (PUERTA_H + .2) / 2, -3.95, calle);
  malla(caja(PUERTA_W + .44, .22, .3), oro, 0, PUERTA_H + .1, -3.95, calle);
  malla(caja(32, .3, .2), mat('#2b0f24'), 0, .15, -3.95, calle);
  // letrero de neón
  const pintaNeon = x => {
    x.clearRect(0, 0, 1024, 256);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 170px Bungee, Impact, sans-serif';
    x.shadowColor = '#ff00b3'; x.shadowBlur = 40; x.fillStyle = '#ff5ad1'; x.fillText('FIESTA', 512, 132); x.shadowBlur = 12; x.fillStyle = '#ffd6f5'; x.fillText('FIESTA', 512, 132);
  };
  const neon = lienzoTex(1024, 256, pintaNeon);
  if (document.fonts) document.fonts.ready.then(() => { pintaNeon(neon._x); neon.needsUpdate = true; letrero(textoLetrero); });
  malla(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ map: neon, transparent: true, depthWrite: false }), 0, 5.0, -3.9, calle);
  // pantalla de puntos encima de la puerta
  malla(caja(3.6, .82, .12), mat('#0c0814'), 0, PUERTA_H + .72, -3.92, calle);
  malla(new THREE.PlaneGeometry(3.4, .7), new THREE.MeshBasicMaterial({ map: letreroTex, transparent: true }), 0, PUERTA_H + .72, -3.85, calle);
  // ventanas que brillan al ritmo
  for (const x of [-3.5, 3.6]) {
    malla(caja(1.9, 1.5, .1), mat('#1b0b18'), x, 2.7, -3.97, calle);
    const v = malla(new THREE.PlaneGeometry(1.65, 1.25), new THREE.MeshBasicMaterial({ color: '#7b2ff7' }), x, 2.7, -3.9, calle);
    ventanas.push(v);
  }
  const l1 = new THREE.PointLight('#ff3fb4', 5, 9, 1.2); l1.position.set(0, 3.4, -2.6); calle.add(l1);
  const l2 = new THREE.PointLight('#5ef2ff', 3, 7, 1.2); l2.position.set(2.8, 3.2, .4); calle.add(l2);
})();
let textoLetrero = '★ BIENVENIDOS ★';
function letrero(texto) {
  textoLetrero = texto; const x = letreroTex._x; x.clearRect(0, 0, 768, 160);
  x.fillStyle = '#0c0814'; x.fillRect(0, 0, 768, 160);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 70px Bungee, Impact, sans-serif';
  x.shadowColor = '#5ef2ff'; x.shadowBlur = 18; x.fillStyle = '#9ff8ff'; x.fillText(texto, 384, 84); x.shadowBlur = 0;
  letreroTex.needsUpdate = true;
}

// Puertas, cuerda y escritorio
const hojas = [];
(() => {
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * PUERTA_W / 2, 0, -3.95); calle.add(piv);
    const h = malla(caja(PUERTA_W / 2, PUERTA_H, .12), mat('#6b1440'), -s * PUERTA_W / 4, PUERTA_H / 2, 0, piv);
    malla(caja(.1, .4, .16), mat('#d4a017'), -s * (PUERTA_W / 2 - .22), PUERTA_H / 2, 0, piv);
    hojas.push({ piv, s });
  }
})();
const cuerda = new THREE.Group(); cuerda.position.set(-1.5, 0, -2.6); calle.add(cuerda);
(() => {
  const oro = mat('#e0b02a');
  const poste = (x, padre) => { malla(cil(.08, .1, 1, 10), oro, x, .5, 0, padre); malla(esf(.14, 10), oro, x, 1.05, 0, padre); malla(cil(.3, .3, .08, 14), oro, x, .04, 0, padre); };
  const fijo = new THREE.Group(); fijo.position.set(-1.5, 0, -2.6); calle.add(fijo); poste(0, fijo);
  poste(3, cuerda);
  const curva = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, .95, 0), new THREE.Vector3(1.5, .5, 0), new THREE.Vector3(3, .95, 0));
  malla(new THREE.TubeGeometry(curva, 16, .06, 6), mat('#c3123f'), 0, 0, 0, cuerda);
})();
const escritorio = new THREE.Group(); escritorio.position.set(2.2, 0, -1.3); calle.add(escritorio);
let sellito;
(() => {
  malla(caja(1.5, 1.1, .8), mat('#3b2a22'), 0, .55, 0, escritorio);
  malla(caja(1.62, .08, .92), mat('#6b4a35'), 0, 1.13, 0, escritorio);
  const placa = lienzoTex(256, 96, x => { x.fillStyle = '#1a0f24'; x.fillRect(0, 0, 256, 96); x.strokeStyle = '#ffd23f'; x.lineWidth = 6; x.strokeRect(4, 4, 248, 88);
    x.fillStyle = '#ffd23f'; x.font = '900 40px Bungee, Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('LISTA VIP', 128, 50); });
  malla(new THREE.PlaneGeometry(1.2, .45), new THREE.MeshBasicMaterial({ map: placa }), 0, .7, .41, escritorio);
  malla(caja(.5, .01, .62), mat('#fdf6e3'), -.3, 1.18, 0, escritorio);
  sellito = new THREE.Group(); sellito.position.set(.4, 1.17, .05); escritorio.add(sellito);
  malla(caja(.28, .12, .22), mat('#7a1b4a'), 0, .06, 0, sellito);
  malla(cil(.05, .05, .28, 8), mat('#2a1a14'), 0, .26, 0, sellito);
  malla(esf(.09, 8), mat('#2a1a14'), 0, .42, 0, sellito);
})();

// El portero
const B = poner(crearMono('portero-de-la-fiesta', null, { escala: 1.25, piel: '#a86f4c', ropa: '#15151c', pant: '#20202a', zap: '#0b0b0f', diseno: 'seguridad', cara: 'lentes:recta:gruesas:barba', peinado: 'calvo', estilo: 'casual', manga: 'larga', audifonos: false }), calle);
B.g.position.set(2.2, 0, -2.2); B.estado = 'cruzado'; B.estadoBase = 'cruzado'; B.mirar = 0;
malla(caja(.08, .2, .12), mat('#111'), .36, .38, 0, B.cabeza);

// Gente de ambiente: pegada a la pared y caminando por la acera
const GENTE_PARED = LIGERO ? [[-2.5, -3.2, .5], [-3.4, -3.3, -.6], [-4.4, -3.0, .3], [4.0, -3.2, -.5]]
  : [[-2.5, -3.2, .5], [-3.4, -3.3, -.6], [-4.4, -3.0, .3], [-5.3, -3.2, -.4], [4.0, -3.2, -.5], [4.9, -3.1, .4], [3.6, -2.4, -1.2]];
GENTE_PARED.forEach(([x, z, ry], i) => {
  const m = poner(crearMono('pared-' + i, null), calle); m.g.position.set(x, 0, z); m.mirar = ry; m.g.rotation.y = ry;
  m.estado = i % 3 === 0 ? 'flojo' : 'charla';
});
let ultimoPeaton = 0;
function peatones() {
  if (T - ultimoPeaton < (LIGERO ? 9 : 6) || pista.visible) return;
  ultimoPeaton = T;
  const izq = Math.random() < .5, z = 6.9 + Math.random() * .9;
  const m = poner(crearMono('peaton-' + Math.floor(Math.random() * 1e6), null), calle);
  m.g.position.set(izq ? -16 : 16, 0, z);
  ir(m, [[izq ? 16 : -16, z]], 1.5 + Math.random() * .8).then(() => quitar(m));
}

// ============================================================
//   LA FILA, EL QUE ESTÁ AL FRENTE Y LO QUE LE PASA
// ============================================================
const MAX_FILA = LIGERO ? 10 : 13;
const monosFila = new Map();
let frente = null;
const PUESTO = [2.2, -.1];
const slot = i => { const r = Math.floor(i / 4), k = i % 4; return [(r % 2 ? -3.3 + k * 1.15 : .55 - k * 1.15) + ((i * 37) % 3 - 1) * .08, 1.0 + r * 1.45]; };
const mirarPortero = (x, z) => Math.atan2(PUESTO[0] - x, PUESTO[1] - z);
const SALIDA = [[3.4, 1.4], [13, 6.8]];
const MIN_FILA = LIGERO ? 7 : 9;
function fila(lista) {
  const vis = lista.slice(0, MAX_FILA);
  // gente de relleno (sin nombre) para que la calle nunca se vea vacía; se van cuando llega gente real
  for (let k = 0; vis.length < MIN_FILA; k++) vis.push({ id: 'npc-fila-' + k, nombre: null, tipo: k === 2 ? 'gripe' : k === 5 ? 'malandro' : k === 8 ? 'gripe' : null });
  const ids = new Set(vis.map(x => x.id));
  for (const [id, m] of monosFila) if (!ids.has(id)) { monosFila.delete(id); ir(m, [[m.g.position.x, 6.6], [-12, 7.2]], 2.8).then(() => quitar(m)); }
  vis.forEach((x, i) => {
    let m = monosFila.get(x.id);
    if (frente && frente.id === x.id) return;
    if (!m) { m = poner(crearMono(x.id, x.nombre, { vip: x.vip, tipo: x.tipo }), calle); m.vivo = true; m.g.position.set(-9 - Math.random() * 2, 0, 1.0 + Math.floor(i / 4) * 1.45); monosFila.set(x.id, m); }
    else if (!!x.vip !== m.vip) cambiarEtiqueta(m, x.nombre, !!x.vip);
    m.slot = i;
    const [sx, sz] = slot(i);
    if (Math.hypot(m.g.position.x - sx, m.g.position.z - sz) > .05) {
      m.mirar = null;
      ir(m, [[sx, sz]], m.g.position.x < -7 ? 3.4 : 1.9).then(() => { if (m.slot === i) m.mirar = mirarPortero(sx, sz) + (hash(x.id) % 7 - 3) * .06; });
    }
  });
}
function salta(id) { const m = monosFila.get(id) || (frente && frente.id === id ? frente : null); if (m) m.accion = { tipo: 'celebra', t0: T, hasta: T + 1.9 }; }
async function alFrente(u) {
  let m = monosFila.get(u.id);
  if (m) monosFila.delete(u.id);
  else { m = poner(crearMono(u.id, u.nombre, { vip: u.vip }), calle); m.g.position.set(-7, 0, .6); }
  if (frente && frente !== m) quitar(frente);
  frente = m; m.triste = false; m.estado = 'quieto'; m.vivo = false; celular(m, false);
  if (u.vip && !m.vip) cambiarEtiqueta(m, u.nombre, true);
  const d = Math.hypot(m.g.position.x - PUESTO[0], m.g.position.z - PUESTO[1]);
  await ir(m, [[1.5, .55], PUESTO], d > 5 ? 3.4 : 2.4);
  m.mirar = Math.PI + .35;
}
function abrirPuerta(abre) {
  const desde = hojas.map(h => h.piv.rotation.y), c0 = cuerda.rotation.y;
  return animar(.55, k => {
    const e = suave(k);
    hojas.forEach((h, i) => { h.piv.rotation.y = desde[i] + ((abre ? h.s * -1.25 : 0) - desde[i]) * e; });
    cuerda.rotation.y = c0 + ((abre ? -1.35 : 0) - c0) * e;
  });
}
async function aprobar() {
  const m = frente; if (!m) return;
  m.accion = { tipo: 'celebra', t0: T, hasta: T + 1.25 };
  abrirPuerta(true);
  await esperar(1.25);
  await ir(m, [[1.1, -1.0], [0, -2.2], [0, -4.9]], 2.7);
  abrirPuerta(false);
  quitar(m); if (frente === m) frente = null;
}
async function sinRespuesta() {
  const m = frente; if (!m) return;
  m.triste = true;
  await ir(m, SALIDA, 1.7);
  quitar(m); if (frente === m) frente = null;
}

// Castigos: cada rechazado recibe uno distinto (se barajan y no se repiten hasta usarlos todos)
const efectosHTML = document.getElementById('efectos');
function destello() { if (!efectosHTML) return; const d = document.createElement('div'); d.className = 'destello'; efectosHTML.appendChild(d); setTimeout(() => d.remove(), 600); }
function emojiSprite(e, tam = .9) {
  const t = texEmoji(e);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); sp.scale.set(tam, tam, 1); sp.renderOrder = 12; return sp;
}
const texEmojis = new Map();
function texEmoji(e) {
  if (!texEmojis.has(e)) texEmojis.set(e, lienzoTex(128, 128, x => { x.font = '100px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 64, 72); }));
  return texEmojis.get(e);
}
function ennegrecer(m, c = '#1c1c1c') {
  m.caraFija = true;
  m.g.traverse(o => { if (o.isMesh && o.material !== MAT_SOMBRA) o.material = Array.isArray(o.material) ? o.material.map(() => mat(c)) : mat(c); });
}
const CASTIGOS = {
  trampa: { txt: '🕳️ ¡Trampa!', async fn(m) {
    const hoyo = malla(new THREE.CircleGeometry(.95, 20), brilla('#050208'), m.g.position.x, .03, m.g.position.z, calle); hoyo.rotation.x = -Math.PI / 2; hoyo.scale.setScalar(.01);
    await animar(.25, k => hoyo.scale.setScalar(.01 + k));
    m.accion = { tipo: 'susto', t0: T, hasta: T + 2 };
    await esperar(.25);
    await animar(.8, k => { m.g.position.y = -4 * k * k; m.cuerpo.rotation.z = k * 4; });
    await animar(.25, k => hoyo.scale.setScalar(1 - k)); hoyo.removeFromParent();
  } },
  cohete: { txt: '🚀 ¡A volar!', async fn(m) {
    m.over = { cy: -.25 }; await esperar(.35); m.over = null;
    const p0 = m.g.position.clone();
    m.accion = { tipo: 'susto', t0: T, hasta: T + 3 };
    await animar(1.4, k => { m.g.position.set(p0.x - 9 * k, p0.y + 14 * k - 3 * k * k, p0.z - 8 * k); m.g.rotation.z = k * 12; m.g.rotation.x = k * 6; });
    const brillo = emojiSprite('✨', 1.4); brillo.position.copy(m.g.position); calle.add(brillo);
    await animar(.5, k => brillo.scale.setScalar(1.4 * (1 - k) + .01)); brillo.removeFromParent();
  } },
  nube: { txt: '🌧️ Nube de la tristeza', async fn(m) {
    const nube = new THREE.Group(); nube.position.y = 4.1; m.g.add(nube);
    [[0, 0, 0, .55], [-.5, -.05, 0, .42], [.5, -.05, 0, .45], [.2, .25, 0, .4], [-.25, .2, 0, .38]].forEach(([x, y, z, r]) => malla(esf(r, 10), mat('#5b5f70'), x, y, z, nube));
    const gotas = []; for (let i = 0; i < 10; i++) gotas.push(malla(caja(.04, .35, .04), brilla('#8ec8ff'), (Math.random() - .5) * 1.1, -Math.random() * 1.6, (Math.random() - .5) * .5, nube));
    const lluvia = { paso(dt) { gotas.forEach(g => { g.position.y -= dt * 5; if (g.position.y < -2.2) g.position.y = -.3; }); return !nube.parent; } };
    tareas.add(lluvia);
    m.triste = true; m.estado = 'triste'; await esperar(1);
    await ir(m, SALIDA, 1.3);
  } },
  globos: { txt: '🎈 Se lo llevaron los globos', async fn(m) {
    const gl = new THREE.Group(); gl.position.y = 3.3; m.g.add(gl);
    ['#ff2d75', '#ffd23f', '#5ef2ff', '#7dff8a', '#b14dff'].forEach((c, i) => {
      const a = (i / 5) * Math.PI * 2; malla(esf(.3, 10), mat(c), Math.cos(a) * .45, .9 + (i % 2) * .3, Math.sin(a) * .3, gl);
      const hilo = malla(caja(.015, .9, .015), mat('#ffffff'), Math.cos(a) * .22, .45, Math.sin(a) * .15, gl); hilo.rotation.z = -Math.cos(a) * .4;
    });
    m.over = { aDz: 2.9 };
    await animar(.6, k => gl.scale.setScalar(.2 + .8 * k));
    m.accion = { tipo: 'susto', t0: T, hasta: T + 5 };
    const p0 = m.g.position.clone();
    await animar(3, k => { m.g.position.set(p0.x + Math.sin(k * 9) * .4, p0.y + 13 * k * k, p0.z); m.g.rotation.z = Math.sin(k * 7) * .2; });
  } },
  rayo: { txt: '⚡ ¡Le cayó un rayo!', async fn(m) {
    const ray = new THREE.Group(); calle.add(ray);
    let y = 13, x = m.g.position.x; const z = m.g.position.z;
    while (y > 2.6) { const ny = y - 1.6, nx = m.g.position.x + (Math.random() - .5) * 1.2; const seg = malla(caja(.12, 1.7, .12), brilla('#fff36b'), (x + nx) / 2, (y + ny) / 2, z, ray); seg.rotation.z = Math.atan2(nx - x, 1.6); y = ny; x = nx; }
    destello(); await esperar(.12); ray.visible = false; await esperar(.08); ray.visible = true; destello(); await esperar(.15); ray.removeFromParent();
    ennegrecer(m);
    for (let i = 0; i < 4; i++) { const h = malla(esf(.25, 8), mat('#9a9aa8'), m.g.position.x + (Math.random() - .5) * .6, 2.8, z, calle); animar(1.6, k => { h.position.y = 2.8 + k * 1.8; h.scale.setScalar(1 + k * 2); }).then(() => h.removeFromParent()); }
    m.accion = { tipo: 'susto', t0: T, hasta: T + .9 }; await esperar(1);
    m.triste = true; await ir(m, SALIDA, 1.4);
  } },
  cascara: { txt: '🍌 ¡Se resbaló!', async fn(m) {
    const ban = emojiSprite('🍌', .7); ban.position.set(m.g.position.x + .3, .3, m.g.position.z + .9); calle.add(ban);
    m.mirar = 0; await esperar(.25); await ir(m, [[m.g.position.x + .3, m.g.position.z + .9]], 2);
    m.over = { crx: 0 };
    await animar(.35, k => { m.over.crx = -1.5 * k; m.g.position.y = Math.sin(k * Math.PI) * .9; });
    m.over = { crx: -1.5, cy: .3 };
    ban.removeFromParent();
    const p0 = m.g.position.clone();
    await animar(1.3, k => { m.g.position.x = p0.x + 7 * k; m.g.position.z = p0.z + 6 * k; m.g.rotation.y = k * 6; });
    m.over = null;
  } },
  perro: { txt: '🐕 ¡Lo sacó el perro!', async fn(m) {
    const perro = new THREE.Group(); perro.position.set(7, 0, 4); calle.add(perro);
    const cafe = mat('#8a5a2b');
    malla(caja(1.0, .45, .45), cafe, 0, .6, 0, perro); malla(caja(.45, .42, .42), cafe, -.62, .85, 0, perro);
    malla(caja(.2, .14, .3), mat('#1b1b1b'), -.88, .82, 0, perro); malla(caja(.12, .2, .1), cafe, -.55, 1.1, .15, perro); malla(caja(.12, .2, .1), cafe, -.55, 1.1, -.15, perro);
    const patas = [[-.35, .16], [-.35, -.16], [.35, .16], [.35, -.16]].map(([x, z]) => malla(caja(.14, .4, .14), cafe, x, .2, z, perro));
    const cola = malla(caja(.35, .1, .1), cafe, .62, .85, 0, perro); cola.rotation.z = .6;
    const ladra = emojiSprite('💢', .7); ladra.position.set(-.6, 1.6, 0); perro.add(ladra);
    const v = new THREE.Vector3();
    const persigue = { paso(dt) {
      patas.forEach((p, i) => p.rotation.z = Math.sin(T * 22 + i * 1.6) * .6); cola.rotation.x = Math.sin(T * 30) * .5;
      v.subVectors(m.g.position, perro.position); v.y = 0; const L = v.length();
      if (L > .01) perro.rotation.y = Math.atan2(v.z, -v.x);
      if (L > 1.1) { v.multiplyScalar(Math.min(L - 1.1, 6.4 * dt) / L); perro.position.add(v); }
      return !perro.parent; } };
    tareas.add(persigue);
    await esperar(.7);
    m.accion = { tipo: 'susto', t0: T, hasta: T + .5 }; m.mirar = Math.atan2(7 - m.g.position.x, 4 - m.g.position.z); await esperar(.45);
    m.panico = true;
    const sp = emojiSprite('😱', .8); sp.position.y = m.altoEt + .7; m.g.add(sp);
    await ir(m, [[1.2, 1.6], [-1.6, 7.6], [-13, 8.2]], 6);
    perro.removeFromParent();
  } },
  enano: { txt: '🤏 ¡Lo encogieron!', async fn(m) {
    const s0 = m.g.scale.x;
    await animar(.4, k => m.g.scale.setScalar(s0 * (1 - .68 * k)));
    m.panico = true; await ir(m, SALIDA, 5);
  } },
  pastel: { txt: '🥧 ¡Pastelazo!', async fn(m) {
    const pie = new THREE.Group(); malla(cil(.32, .28, .14, 14), mat('#f5d7a1'), 0, 0, 0, pie); malla(cil(.3, .3, .05, 14), mat('#ffffff'), 0, .09, 0, pie); malla(esf(.07, 8), mat('#e53935'), 0, .15, 0, pie);
    calle.add(pie); const desde = new THREE.Vector3(6, 3.4, -2.2), cabeza = new THREE.Vector3(); m.cabeza.getWorldPosition(cabeza); cabeza.y += .3;
    await animar(.45, k => { pie.position.lerpVectors(desde, cabeza, k); pie.position.y += Math.sin(k * Math.PI) * .8; pie.rotation.x = k * 8; });
    pie.removeFromParent(); m.caraFija = true; m.cab.material = [mat('#ffffff'), mat('#ffffff'), m.cab.material[2]];
    m.accion = { tipo: 'susto', t0: T, hasta: T + .8 }; await esperar(1);
    m.triste = true; await ir(m, SALIDA, 1.5);
  } },
  tornado: { txt: '🌪️ ¡Tornado!', async fn(m) {
    const p0 = m.g.position.clone();
    await animar(2, k => { m.g.rotation.y = k * k * 40; m.g.position.y = p0.y + 9 * k * k; m.g.position.x = p0.x + Math.sin(k * 20) * .5 * k; m.g.scale.setScalar(Math.max(.05, 1 - k * .8)); });
  } },
};
let bolsa = [];
let ultimoCastigo = '';
async function castigo() {
  const m = frente; if (!m) return '';
  if (!bolsa.length) bolsa = Object.keys(CASTIGOS).sort(() => Math.random() - .5);
  const k = bolsa.pop(), c = CASTIGOS[k];
  ultimoCastigo = c.txt;
  if (m.etiqueta) m.etiqueta.visible = k !== 'tornado';
  try { await c.fn(m); } catch (e) { console.error(e); }
  quitar(m); if (frente === m) frente = null;
  return c.txt;
}

// El portero: estados, sello y baile
function portero(estado, ms) {
  if (estado === 'si' || estado === 'no') { B.estado = 'cruzado'; B.accion = { tipo: estado, t0: T, hasta: T + .9 }; return; }
  if (estado === 'baila') { B.bailaHasta = T + (ms || 12000) / 1000; B.baile = 'disco'; return; }
  B.estado = estado === 'quieto' ? 'cruzado' : estado;
}
async function sello() {
  B.over = { aDx: -2.2, aDz: -.2 };
  await animar(.2, k => { sellito.position.y = 1.17 + .55 * k; });
  B.over = { aDx: -1.0, aDz: -.15 };
  await animar(.07, k => { sellito.position.y = 1.72 - .55 * k; });
  temblor = .18;
  await esperar(.3); B.over = null;
}
function bailaTodos(ms) {
  const h = T + ms / 1000;
  B.bailaHasta = h; B.baile = 'disco';
  for (const m of monosFila.values()) m.bailaHasta = h;
  for (const m of todos) if (String(m.id).startsWith('pared-')) m.bailaHasta = h;
}

// ============================================================
//   LA PISTA DE BAILE
// ============================================================
let losetas, bola, conos = [], lucesPista = [];
(() => {
  const COLS = 10, FILAS = 8, tam = 1.2;
  losetas = new THREE.InstancedMesh(new THREE.PlaneGeometry(tam * .96, tam * .96), new THREE.MeshBasicMaterial({ color: '#ffffff' }), COLS * FILAS);
  const o = new THREE.Object3D(); let i = 0;
  for (let c = 0; c < COLS; c++) for (let f = 0; f < FILAS; f++) {
    o.position.set((c - (COLS - 1) / 2) * tam, .01, (f - (FILAS - 1) / 2) * tam + .4); o.rotation.x = -Math.PI / 2; o.updateMatrix();
    losetas.setMatrixAt(i, o.matrix); losetas.setColorAt(i, new THREE.Color('#2c0f52')); i++;
  }
  pista.add(losetas);
  malla(new THREE.PlaneGeometry(40, 30), mat('#120420'), 0, -.01, 0, pista).rotation.x = -Math.PI / 2;
  const fondo = lienzoTex(512, 256, x => {
    const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#0e0220'); g.addColorStop(1, '#3a0e5e'); x.fillStyle = g; x.fillRect(0, 0, 512, 256);
    ['#ff2d75', '#5ef2ff', '#ffe14d'].forEach((c, i) => { x.fillStyle = c; x.fillRect(0, 40 + i * 14, 512, 6); });
  });
  malla(new THREE.PlaneGeometry(22, 11), new THREE.MeshBasicMaterial({ map: fondo }), 0, 5.5, -6.2, pista);
  // cabina del DJ
  malla(caja(3.4, 1.15, 1.0), mat('#1d1b26'), 0, .58, -4.4, pista);
  const djTex = lienzoTex(256, 96, x => { x.fillStyle = '#0c0814'; x.fillRect(0, 0, 256, 96); x.strokeStyle = '#5ef2ff'; x.lineWidth = 6; x.strokeRect(4, 4, 248, 88);
    x.shadowColor = '#5ef2ff'; x.shadowBlur = 14; x.fillStyle = '#9ff8ff'; x.font = '900 60px Bungee, Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('DJ', 128, 52); });
  malla(new THREE.PlaneGeometry(1.6, .6), new THREE.MeshBasicMaterial({ map: djTex }), 0, .62, -3.89, pista);
  malla(cil(.32, .32, .05, 16), mat('#111'), -.8, 1.18, -4.4, pista); malla(cil(.32, .32, .05, 16), mat('#111'), .8, 1.18, -4.4, pista);
  const dj = poner(crearMono('dj-de-la-fiesta-7', null, { diseno: 'dj', ropa: '#2b2f3a', cara: 'lentes:feliz:normal:nada', peinado: 'gorra_atras', estilo: 'casual', audifonos: true }), pista); dj.g.position.set(0, 0, -5.1); dj.mirar = 0; dj.estado = 'baila'; dj.baile = 'cabeza';
  for (const s of [-1, 1]) {
    malla(caja(1.3, 2.4, 1.0), mat('#15131c'), s * 3.9, 1.2, -4.6, pista);
    malla(cil(.38, .38, .06, 16), mat('#3a3550'), s * 3.9, 1.6, -4.08, pista).rotation.x = Math.PI / 2;
    malla(cil(.24, .24, .06, 16), mat('#3a3550'), s * 3.9, .7, -4.08, pista).rotation.x = Math.PI / 2;
  }
  bola = malla(new THREE.IcosahedronGeometry(.75, 1), new THREE.MeshLambertMaterial({ color: '#e8e8f0', flatShading: true, emissive: '#333344' }), 0, 6.3, -1.2, pista);
  malla(cil(.02, .02, 2, 4), mat('#888'), 0, 7.6, -1.2, pista);
  ['#ff2d75', '#5ef2ff', '#ffe14d'].forEach((c, i) => {
    const gr = new THREE.Group(); gr.position.set((i - 1) * 3.4, 8, -1); pista.add(gr);
    const cono = malla(new THREE.ConeGeometry(1.5, 8, 18, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: LIGERO ? .12 : .18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 0, -4, 0, gr);
    conos.push({ gr, i });
  });
  ['#ff2d75', '#5ef2ff'].forEach((c, i) => { const l = new THREE.PointLight(c, 6, 14, 1); l.position.set(0, 3, 2); pista.add(l); lucesPista.push(l); });
})();
const PALETA = ['#ff2d75', '#5ef2ff', '#7b2ff7', '#ffd23f', '#2c0f52', '#1a0733'].map(c => new THREE.Color(c));
let ultimoPulso = -1;
function animarPista() {
  bola.rotation.y = T * .8;
  conos.forEach(({ gr, i }) => { gr.rotation.z = Math.sin(T * (.7 + i * .2) + i) * .45; gr.rotation.x = Math.cos(T * (.6 + i * .15)) * .25; });
  lucesPista.forEach((l, i) => { l.position.x = Math.sin(T * 1.3 + i * 3) * 4; l.position.z = Math.cos(T * 1.1 + i * 3) * 3 + .5; });
  const pulso = Math.floor(T * ritmoBpm / 60);
  if (pulso !== ultimoPulso) {
    ultimoPulso = pulso;
    for (let i = 0; i < 80; i++) { const c = Math.floor(i / 8), f = i % 8; losetas.setColorAt(i, PALETA[(c + f + pulso) % 2 ? (pulso + c) % 4 : 4 + ((c + f) % 2)]); }
    losetas.instanceColor.needsUpdate = true;
    ventanas.forEach((v, i) => v.material.color.copy(PALETA[(pulso + i) % 4]).multiplyScalar(.75));
  }
}
const PUESTOS_PISTA = [[0, 2.5], [-1.4, 2.4], [1.4, 2.4], [-2.7, 2.1], [2.7, 2.1], [-.75, .8], [.75, .8], [-2.1, .7], [2.1, .7], [-3.3, .4], [3.3, .4], [0, -.8], [-1.6, -.9], [1.6, -.9], [-3.0, -1.0]];
const monosPista = new Map();
function verPista(lista, reyId) {
  const vis = lista.slice(0, PUESTOS_PISTA.length);
  const orden = vis.slice(); const ir0 = orden.findIndex(x => x.id === reyId); if (ir0 > 0) orden.unshift(orden.splice(ir0, 1)[0]);
  const ids = new Set(orden.map(x => x.id));
  for (const [id, m] of monosPista) if (!ids.has(id)) { quitar(m); monosPista.delete(id); }
  orden.forEach((x, i) => {
    let m = monosPista.get(x.id);
    const nombre = x.npc ? null : (x.id === reyId ? '👑 ' : '') + x.nombre;
    if (!m) { m = poner(crearMono(x.id, nombre, { vip: x.vip || x.id === reyId }), pista); monosPista.set(x.id, m); m.nuevo = true; }
    const [px, pz] = PUESTOS_PISTA[i]; m.g.position.set(px, 0, pz); m.mirar = (hash(x.id) % 9 - 4) * .06; m.g.rotation.y = m.mirar;
    m.estado = 'baila'; m.baile = BAILES[hash(x.id + ':' + ritmoN) % BAILES.length];
  });
  pista.visible = true; calle.visible = false; cam('pista', true);
}
function verCalle() { pista.visible = false; calle.visible = true; cam('general', true); }
function ritmo(bpm) {
  ritmoBpm = bpm || 120; ritmoN++;
  for (const [id, m] of monosPista) m.baile = BAILES[hash(id + ':' + ritmoN) % BAILES.length];
}
function accion(id, tipo) { const m = monosPista.get(id); if (m) m.accion = { tipo, t0: T, hasta: T + 2.2 }; }
const flotantes = new Set();
function emoji(id, e) {
  const m = monosPista.get(id) || monosFila.get(id); if (!m) return; flotar(m, e);
}
function flotar(m, e) {
  const sp = emojiSprite(e, .8); sp.position.set((Math.random() - .5) * .8, 3.4, 0); m.g.add(sp);
  const dx = (Math.random() - .5) * .8;
  animar(1.6, k => { sp.position.y = 3.4 + k * 2; sp.position.x += dx * .01; sp.material.opacity = 1 - k; }).then(() => { sp.removeFromParent(); sp.material.dispose(); });
}
function globo(id, texto) {
  const m = monosPista.get(id); if (!m) return;
  if (m.globo) { m.globo.removeFromParent(); m.globo.material.map.dispose(); m.globo.material.dispose(); }
  const t = lienzoTex(512, 200, x => {
    x.font = '900 40px Nunito, system-ui, sans-serif';
    const palabras = String(texto).split(/\s+/), lineas = ['']; for (const p of palabras) { const prueba = (lineas[lineas.length - 1] + ' ' + p).trim(); if (x.measureText(prueba).width > 440 && lineas[lineas.length - 1]) { if (lineas.length === 2) { lineas[1] += '…'; break; } lineas.push(p); } else lineas[lineas.length - 1] = prueba; }
    x.fillStyle = '#fff'; rr(x, 16, 10, 480, 150, 36); x.fill(); x.beginPath(); x.moveTo(236, 158); x.lineTo(256, 192); x.lineTo(276, 158); x.fill();
    x.fillStyle = '#2a1640'; x.textAlign = 'center'; x.textBaseline = 'middle'; lineas.forEach((l, i) => x.fillText(l, 256, lineas.length === 1 ? 86 : 62 + i * 48));
  });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); sp.scale.set(2.6, 1.02, 1); sp.position.y = 4.1; sp.renderOrder = 11; m.g.add(sp); m.globo = sp;
  setTimeout(() => { if (m.globo === sp) { sp.removeFromParent(); t.dispose(); sp.material.dispose(); m.globo = null; } }, 3800);
}

// ============================================================
//   CÁMARA
// ============================================================
const TOMAS = {
  general: { pos: [3.1, 7.4, -3.5], mira: [-1.1, .6, 2.9] },
  invitado: { pos: [0, 2.75, -2.9], mira: [2.2, 2.0, -.1] },
  portero: { pos: [.3, 2.9, 1.6], mira: [2.2, 2.45, -2.2] },
  puerta: { pos: [4.6, 3.7, 3.6], mira: [.2, 1.8, -3.0] },
  castigo: { pos: [5.9, 3.7, 4.7], mira: [1.9, 2.0, -.5] },
  pista: { pos: [0, 5.2, 11.2], mira: [0, .55, -.6] },
};
const camPos = new THREE.Vector3(...TOMAS.general.pos), camMira = new THREE.Vector3(...TOMAS.general.mira);
let camDesde = null, camHacia = null, camK = 1, toma = 'general', temblor = 0;
function cam(nombre, corte = false) {
  const tm = TOMAS[nombre]; if (!tm) return;
  // entre primeros planos se corta directo (como en los videos que funcionan): así la cámara no atraviesa a nadie
  if (['invitado', 'portero'].includes(nombre) || ['invitado', 'portero'].includes(toma)) corte = true;
  toma = nombre;
  const off = nombre === 'pista' ? 100 : 0;
  const pos = new THREE.Vector3(tm.pos[0] + off, tm.pos[1], tm.pos[2]), mira = new THREE.Vector3(tm.mira[0] + off, tm.mira[1], tm.mira[2]);
  if (corte || (nombre === 'pista') !== (camPos.x > 50)) { camPos.copy(pos); camMira.copy(mira); camK = 1; camDesde = null; return; }
  camDesde = { pos: camPos.clone(), mira: camMira.clone() }; camHacia = { pos, mira }; camK = 0;
}
function moverCamara(dt) {
  if (camDesde && camK < 1) {
    camK = Math.min(1, camK + dt / .7); const e = suave(camK);
    camPos.lerpVectors(camDesde.pos, camHacia.pos, e); camMira.lerpVectors(camDesde.mira, camHacia.mira, e);
  }
  const vaiven = .04;
  camara.position.set(camPos.x + Math.sin(T * .6) * vaiven, camPos.y + Math.sin(T * .9) * vaiven * .6, camPos.z);
  if (temblor > 0) { temblor = Math.max(0, temblor - dt); camara.position.x += (Math.random() - .5) * temblor * .6; camara.position.y += (Math.random() - .5) * temblor * .6; }
  camara.lookAt(camMira);
}

// ============================================================
//   BUCLE
// ============================================================
let ultimo = performance.now(), acumulado = 0;
const _cerca = new THREE.Vector3();
function cuadro(ahora) {
  requestAnimationFrame(cuadro);
  let dt = (ahora - ultimo) / 1000; ultimo = ahora;
  if (LIGERO) { acumulado += dt; if (acumulado < 1 / 31) return; dt = acumulado; acumulado = 0; }
  dt = Math.min(.06, dt); T += dt;
  for (const t of [...tareas]) if (t.paso(dt)) tareas.delete(t);
  for (const m of todos) {
    if (!m.g.parent || !m.g.parent.visible) continue;
    mover(m, dt); pose(m, dt);
    if (m.tipo === 'gripe' && !m.andando) {
      if (!m.proxEstornudo) m.proxEstornudo = T + 2 + Math.random() * 6;
      else if (T > m.proxEstornudo) { m.proxEstornudo = T + 6 + Math.random() * 7; m.accion = { tipo: 'estornuda', t0: T, hasta: T + 1.2 }; setTimeout(() => m.g.parent && flotar(m, '🤧'), 600); }
    }
    // nada se mete delante de la cámara: el portero en la vista general, el invitado en el plano del portero y cualquiera muy cerca
    m.g.getWorldPosition(_cerca); _cerca.y += 1.5 * m.g.scale.y;
    m.g.visible = !((toma === 'general' && m === B) || (toma === 'portero' && m === frente) || _cerca.distanceTo(camara.position) < 2.1);
    const meta = m.andando ? m.rumbo : m.mirar;
    if (meta != null) m.g.rotation.y = girarHacia(m.g.rotation.y, meta, Math.min(1, dt * 9));
  }
  if (pista.visible) animarPista(); else { peatones(); if (Math.floor(T * ritmoBpm / 60) !== ultimoPulso) animarPista2(); }
  moverCamara(dt);
  renderer.render(scene, camara);
}
function animarPista2() { const p = Math.floor(T * ritmoBpm / 60); ultimoPulso = p; ventanas.forEach((v, i) => v.material.color.copy(PALETA[(p + i) % 4]).multiplyScalar(.75)); }
letrero('★ BIENVENIDOS ★');
cam('general', true);
requestAnimationFrame(cuadro);

window.E3D = {
  listo: true, _camara: camara, _B: B, cam, fila, salta, alFrente, portero, sello, habla(si) { B.habla = !!si; }, aprobar, castigo, sinRespuesta, bailaTodos, letrero,
  verPista, verCalle, accion, globo, emoji, ritmo,
  get ultimoCastigo() { return ultimoCastigo; },
  get hayFrente() { return !!frente; },
  raro() { // uno de relleno con gripe o con pinta de malandro que está quieto en la fila
    const l = [...monosFila.entries()].filter(([, m]) => m.tipo && m !== frente && !m.andando);
    if (!l.length) return null; const [id, m] = l[Math.floor(Math.random() * l.length)]; return { id, tipo: m.tipo };
  },
  _ver(pos, mira) { TOMAS._ver = { pos, mira }; cam('_ver', true); }, // solo para pruebas
};
dispatchEvent(new Event('e3d-listo'));
