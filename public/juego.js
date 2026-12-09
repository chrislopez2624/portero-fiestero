(() => {
  const $ = s => document.querySelector(s);
  const qs = new URLSearchParams(location.search);
  const escena = $('#escena');
  // Modo ligero: automático en iPhone/iPad (transmitir + juego a la vez es pesado). ?completo=1 lo quita, ?ligero=1 lo fuerza.
  const LIGERO = qs.has('ligero') || (!qs.has('completo') && /iPhone|iPad|iPod/.test(navigator.userAgent));
  if (LIGERO) document.documentElement.classList.add('ligero');
  const inv = $('#invitado');
  const portero = $('#portero');
  const tarjeta = $('#tarjeta');
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const mundo = $('#mundo');
  // ---------- Cámara: acerca la escena al portero o al invitado ----------
  function camara(cx, cy, s, sx = 540, sy = 900) {
    const lim = (v, a, b) => Math.max(a, Math.min(b, v));
    const tx = lim(sx - cx * s, 1080 - 1080 * s, 0), ty = lim(sy - cy * s, 1920 - 1920 * s, 0);
    mundo.style.transform = s === 1 ? '' : `translate(${tx.toFixed(0)}px, ${ty.toFixed(0)}px) scale(${s})`;
  }
  // Escena 3D (escena3d.js). Si el teléfono no tiene WebGL, se usa el dibujo 2D de antes.
  const E3 = () => (window.E3D && window.E3D.listo) ? window.E3D : null;
  const CAM = {
    general: () => E3() ? E3().cam('general') : camara(540, 960, 1),
    portero: () => E3() ? E3().cam('portero') : camara(850, 990, 1.7, 560, 860),
    invitado: () => E3() ? E3().cam('invitado') : camara(525, 1100, 1.45, 540, 900),
    puerta: () => E3() ? E3().cam('puerta') : camara(540, 1010, 1.25, 540, 900),
    castigo: () => E3() ? E3().cam('castigo') : camara(540, 960, 1),
  };
  const azarDe = a => a[Math.floor(Math.random() * a.length)];

  // ---------- Escala 1080x1920 a cualquier pantalla ----------
  function ajustar() {
    const s = Math.min(innerWidth / 1080, innerHeight / 1920);
    escena.style.transform = `translate(${(innerWidth - 1080 * s) / 2}px, ${(innerHeight - 1920 * s) / 2}px) scale(${s})`;
  }
  addEventListener('resize', ajustar); ajustar();

  // ---------- Azar con semilla (mismo usuario = mismo personaje) ----------
  function hash(s) { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
  function azar(seed) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ---------- Personajes estilo bloques (cajas con volumen) ----------
  function tono2(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v + amt))));
    return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  }
  function caja(x, y, w, h, c, d = 12, extra = '') {
    return `<polygon points="${x},${y} ${x + d},${y - d} ${x + w + d},${y - d} ${x + w},${y}" fill="${tono2(c, 40)}"/>
      <polygon points="${x + w},${y} ${x + w + d},${y - d} ${x + w + d},${y + h - d} ${x + w},${y + h}" fill="${tono2(c, -45)}"/>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" ${extra}/>`;
  }
  const PIELES = ['#ffd9b8', '#f5c99b', '#e0ac69', '#c68642', '#8d5524', '#6b4226', '#ffe0cc', '#f8d64e'];
  const PELOS = ['#1c1209', '#3b2314', '#6b3e1f', '#c98a3e', '#f2d16b', '#e2522f', '#7b5cff', '#ff5ab4', '#2fd0c0', '#eeeeee'];
  const ROPAS = ['#ff4f8b', '#6a5acd', '#00b8a9', '#ffb300', '#4caf50', '#ef5350', '#29b6f6', '#ab47bc', '#ff7043', '#f5f5f5', '#2b2f3a', '#1e88e5'];
  const PANTALON = ['#1f2a44', '#3d3d4e', '#5b4636', '#2e5d8a', '#1b1b1b', '#7a2048', '#2e7d32'];
  const cacheSVG = new Map();
  function personaSVG(id) {
    if (cacheSVG.has(id)) return cacheSVG.get(id);
    const r = azar(hash(id));
    const p = a => a[Math.floor(r() * a.length)];
    const piel = p(PIELES), pelo = p(PELOS), ropa = p(ROPAS), pant = p(PANTALON);
    const zap = p(['#f5f5f5', '#1b1b1b', '#ff4f8b', '#ffb300', '#29b6f6']);
    const tipoPelo = Math.floor(r() * 7), acc = Math.floor(r() * 7), boca = Math.floor(r() * 4), detalle = Math.floor(r() * 4);
    let s = caja(60, 262, 44, 92, pant) + caja(106, 262, 44, 92, pant) + caja(58, 338, 48, 22, zap, 10) + caja(104, 338, 48, 22, zap, 10);
    s += caja(14, 162, 40, 74, ropa) + caja(14, 236, 40, 30, piel);
    s += caja(54, 160, 104, 106, ropa, 12, 'stroke="#0002" stroke-width="2"');
    if (detalle === 0) s += `<rect x="54" y="196" width="104" height="14" fill="#0002"/><rect x="54" y="224" width="104" height="14" fill="#0002"/>`;
    if (detalle === 1) s += `<text x="106" y="228" font-family="Bungee" font-size="44" text-anchor="middle" fill="#fff9">★</text>`;
    if (detalle === 2) s += `<rect x="54" y="248" width="104" height="14" fill="${tono2(pant, -20)}"/><rect x="98" y="248" width="16" height="14" fill="#e0b02a"/>`;
    if (detalle === 3) s += `<polygon points="84,160 106,196 128,160" fill="#fff6"/>`;
    s += caja(158, 162, 40, 74, ropa) + caja(158, 236, 40, 30, piel);
    if (tipoPelo === 2) s += caja(54, 70, 102, 112, pelo, 12);
    s += caja(62, 66, 88, 92, piel, 14);
    if (tipoPelo === 0) s += caja(58, 56, 96, 24, pelo, 14);
    if (tipoPelo === 1) s += caja(50, 40, 112, 44, pelo, 16);
    if (tipoPelo === 2) s += caja(58, 56, 96, 22, pelo, 14);
    if (tipoPelo === 3) s += caja(58, 58, 96, 18, pelo, 14) + caja(90, 26, 32, 34, pelo, 10);
    if (tipoPelo === 4) s += caja(58, 50, 96, 30, ropa === '#f5f5f5' ? '#e53935' : ropa, 14) + caja(120, 70, 56, 10, tono2(ropa, -30), 8);
    if (tipoPelo === 5) s += caja(58, 56, 96, 20, pelo, 14) + caja(58, 74, 14, 56, pelo, 6) + caja(140, 74, 12, 56, pelo, 6);
    if (tipoPelo === 6) s += caja(60, 44, 92, 36, '#2b2f3a', 14) + `<rect x="60" y="72" width="92" height="8" fill="#ff4f8b"/>`;
    const ojos = acc === 0
      ? `<rect x="70" y="96" width="74" height="22" fill="#111"/><rect x="76" y="100" width="16" height="5" fill="#fff8"/>`
      : `<rect x="80" y="98" width="12" height="18" rx="3" fill="#1a1020"/><rect x="120" y="98" width="12" height="18" rx="3" fill="#1a1020"/><rect x="82" y="100" width="4" height="5" fill="#fff"/><rect x="122" y="100" width="4" height="5" fill="#fff"/>`;
    const bocas = [
      `<path d="M88 130 Q106 144 124 130" fill="none" stroke="#3a1d2a" stroke-width="5" stroke-linecap="square"/>`,
      `<path d="M88 128 L124 128 L118 142 L94 142 Z" fill="#3a1d2a"/><rect x="96" y="128" width="20" height="5" fill="#fff"/>`,
      `<rect x="98" y="130" width="16" height="10" fill="#3a1d2a"/>`,
      `<path d="M90 134 L100 130 L112 134 L122 130" fill="none" stroke="#3a1d2a" stroke-width="5"/>`];
    s += ojos + bocas[boca];
    s += `<rect x="70" y="120" width="12" height="7" fill="#ff6b8b" opacity=".35"/><rect x="130" y="120" width="12" height="7" fill="#ff6b8b" opacity=".35"/>`;
    if (acc === 1) s += caja(50, 92, 14, 34, '#ff4f8b', 6) + caja(148, 92, 14, 34, '#ff4f8b', 6) + `<rect x="60" y="48" width="94" height="8" fill="#222"/>`;
    if (acc === 2) s += caja(116, 42, 18, 16, '#ff4f8b', 6) + caja(134, 38, 18, 24, '#ff4f8b', 6);
    if (acc === 3) s += `<rect x="96" y="210" width="18" height="18" fill="#ffd23f" transform="rotate(45 105 219)"/><path d="M86 166 L105 210 L124 166" fill="none" stroke="#ffd23f" stroke-width="4"/>`;
    const svg = `<svg viewBox="0 0 210 380"><ellipse cx="108" cy="366" rx="80" ry="11" fill="#0007"/>${s}</svg>`;
    cacheSVG.set(id, svg);
    if (cacheSVG.size > 400) cacheSVG.delete(cacheSVG.keys().next().value);
    return svg;
  }

  portero.innerHTML = `<svg viewBox="0 0 300 560">
    <ellipse cx="150" cy="550" rx="130" ry="13" fill="#0008"/>
    ${caja(86, 400, 60, 130, '#20202a', 14)}${caja(150, 400, 60, 130, '#20202a', 14)}
    ${caja(82, 512, 66, 26, '#0b0b0f', 10)}${caja(146, 512, 66, 26, '#0b0b0f', 10)}
    ${caja(10, 204, 42, 150, '#1d1d26', 12)}
    ${caja(52, 196, 194, 214, '#15151c', 16)}
    <text x="149" y="252" font-family="Bungee" font-size="25" text-anchor="middle" fill="#ffe14d">SEGURIDAD</text>
    ${caja(246, 204, 42, 150, '#1d1d26', 12)}
    ${caja(40, 296, 210, 46, '#9a6444', 12)}
    ${caja(64, 330, 200, 42, '#a86f4c', 12)}
    ${caja(118, 166, 64, 36, '#9a6444', 10)}
    <g class="cabeza">
      ${caja(86, 60, 128, 112, '#a86f4c', 18)}
      <rect x="86" y="60" width="128" height="10" fill="#ffffff22"/>
      <rect x="98" y="88" width="42" height="10" fill="#3a2214" transform="rotate(8 119 93)"/>
      <rect x="160" y="88" width="42" height="10" fill="#3a2214" transform="rotate(-8 181 93)"/>
      <rect x="92" y="102" width="116" height="30" fill="#0b0b10"/>
      <rect x="100" y="107" width="26" height="6" fill="#5ef2ff88"/><rect x="166" y="107" width="26" height="6" fill="#5ef2ff88"/>
      <rect class="boca" x="124" y="148" width="52" height="8" fill="#3a2214"/>
      <rect x="214" y="104" width="12" height="20" fill="#111"/>
      <path d="M220 124 q10 30 -4 60" fill="none" stroke="#111" stroke-width="5"/>
    </g>
    <g class="burbuja-piensa">
      <rect x="244" y="12" width="14" height="14" fill="#fff"/><rect x="262" y="-12" width="20" height="20" fill="#fff"/>
      <rect x="226" y="-86" width="112" height="64" rx="10" fill="#fff"/>
      <text x="282" y="-42" font-family="Bungee" font-size="34" text-anchor="middle" fill="#2a1640">...</text>
    </g>
  </svg>`;

  function pose(c) { portero.className = c; const e = E3(); if (e) e.portero(c || 'quieto'); }

  // ---------- Sonidos (sin archivos) ----------
  let ac = null;
  function tono(f, dur, tipo = 'sine', vol = .15, delay = 0, fFin) {
    if (!ac) return;
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t); if (fFin) o.frequency.exponentialRampToValueAtTime(fFin, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + .05);
  }
  const sonido = {
    si: () => { tono(660, .15, 'triangle', .2); tono(990, .3, 'triangle', .2, .12); },
    no: () => { tono(150, .45, 'sawtooth', .12); tono(110, .45, 'square', .06); },
    sello: () => tono(120, .18, 'sine', .4, 0, 50),
    vip: () => [523, 659, 784, 1046].forEach((f, i) => tono(f, .25, 'triangle', .16, i * .08)),
    pop: () => tono(500, .08, 'sine', .1, 0, 900),
    llega: () => tono(880, .07, 'sine', .05, 0, 1300),
    fiesta: () => [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tono(f, .3, 'square', .07, i * .07)),
  };

  // ---------- Música (toda original, hecha en el momento) ----------
  // Afuera: piano tranquilo. Adentro: cambia de ritmo cada ~30 s (house, reggaetón, electro).
  const musica = (() => {
    const midi = n => 440 * Math.pow(2, (n - 69) / 12);
    const OCTAVO = 60 / 92 / 2;
    const PIANO = [
      { ac: [57, 60, 64], bajo: 45, mel: { 0: 76, 3: 74, 4: 72, 6: 71 } },
      { ac: [53, 57, 60], bajo: 41, mel: { 0: 69, 2: 72, 4: 77 } },
      { ac: [55, 60, 64], bajo: 48, mel: { 0: 76, 3: 79, 4: 76, 6: 74 } },
      { ac: [56, 59, 64], bajo: 40, mel: { 0: 71, 2: 68, 4: 71, 6: 76 } },
    ];
    const ARP = [0, 1, 2, 3, 2, 1, 2, 3];
    const AM_F_C_G = [{ ac: [57, 60, 64], r: 33 }, { ac: [53, 57, 60], r: 29 }, { ac: [55, 60, 64], r: 36 }, { ac: [55, 59, 62], r: 31 }];
    const DM_BB_F_C = [{ ac: [62, 65, 69], r: 38 }, { ac: [58, 62, 65], r: 34 }, { ac: [57, 60, 65], r: 41 }, { ac: [55, 60, 64], r: 36 }];
    const VOL_PIANO = .16, VOL_PISTA = .11;
    let busPiano = null, busPista = null, ruido = null, paso = 0, proximo = 0;
    let afuera = true, hablando = false, activa = false, forzarHasta = 0, estilo = 0, compasesEstilo = 0;
    let onEstilo = () => { };

    function nota(n, t, dur, vol) {
      const f = midi(n), g = ac.createGain();
      [[1, 'sine', 1], [2, 'triangle', .25], [3, 'sine', .08]].forEach(([m, tipo, v]) => {
        const o = ac.createOscillator(), gg = ac.createGain();
        o.type = tipo; o.frequency.value = f * m; gg.gain.value = v;
        o.connect(gg); gg.connect(g); o.start(t); o.stop(t + dur + .1);
      });
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008);
      g.gain.exponentialRampToValueAtTime(.0008, t + dur);
      g.connect(busPiano);
    }
    function pasoPiano(i, t) {
      const ciclo = Math.floor(i / 32), c = PIANO[Math.floor(i / 8) % 4], s = i % 8;
      nota((ARP[s] === 3 ? c.ac[0] + 12 : c.ac[ARP[s]]) + 12, t, 1.1, s % 2 ? .18 : .26);
      if (s === 0 || s === 4) nota(c.bajo, t, 1.8, .32);
      if (ciclo % 2 === 1 && c.mel[s]) nota(c.mel[s], t, 1.4, .3);
    }
    // instrumentos de la pista
    const env = (g, t, vol, dur) => { g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); };
    function bombo(t, vol = 1) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + .12);
      env(g, t, vol, .3); o.connect(g); g.connect(busPista); o.start(t); o.stop(t + .32);
    }
    function golpe(t, tipo, frec, vol, dur) {
      const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      src.buffer = ruido; f.type = tipo; f.frequency.value = frec;
      env(g, t, vol, dur); src.connect(f); f.connect(g); g.connect(busPista); src.start(t); src.stop(t + dur + .02);
    }
    function bajo(n, t, dur = .2, corte = 520) {
      const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
      o.type = 'sawtooth'; o.frequency.value = midi(n); f.type = 'lowpass'; f.frequency.value = corte;
      env(g, t, .42, dur); o.connect(f); f.connect(g); g.connect(busPista); o.start(t); o.stop(t + dur + .02);
    }
    function acorde(notas, t, dur, vol = .14, tipo = 'square') {
      const f = ac.createBiquadFilter(), g = ac.createGain();
      f.type = 'lowpass'; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(700, t + dur);
      env(g, t, vol, dur); f.connect(g); g.connect(busPista);
      notas.forEach(n => { const o = ac.createOscillator(); o.type = tipo; o.frequency.value = midi(n + 12); o.connect(f); o.start(t); o.stop(t + dur + .02); });
    }
    function lead(n, t, dur, vol = .09) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle'; o.frequency.value = midi(n); env(g, t, vol, dur); o.connect(g); g.connect(busPista); o.start(t); o.stop(t + dur + .02);
    }
    const ESTILOS = [
      { nombre: 'house', bpm: 124, paso(s, b, v, t) {
        const c = AM_F_C_G[b % 4];
        if (s % 4 === 0) bombo(t);
        if (s === 4 || s === 12) golpe(t, 'bandpass', 1500, .5, .16);
        if (s % 4 === 2) golpe(t, 'highpass', 7000, .22, .05);
        if (s % 4 === 2 || s === 15) bajo(c.r + (s === 15 ? 12 : 0), t);
        if (s === 3 || s === 10 || (v % 2 && s === 14)) acorde(c.ac, t, .18);
      } },
      { nombre: 'reggaetón', bpm: 96, paso(s, b, v, t) {
        const c = AM_F_C_G[b % 4];
        if (s % 4 === 0) bombo(t, .95);
        if (s === 3 || s === 6 || s === 11 || s === 14) { golpe(t, 'bandpass', 2200, .5, .12); tono2b(t); }
        if (s === 2 || s === 10) golpe(t, 'highpass', 8000, .16, .04);
        if (s === 0 || s === 8) bajo(c.r, t, .38, 300);
        if (s === 0 && b % 2 === 0) acorde(c.ac, t, .9, .07, 'triangle');
        if (v % 2 && (s === 7 || s === 15)) lead(c.ac[2] + 12, t, .14);
      } },
      { nombre: 'electro', bpm: 128, paso(s, b, v, t) {
        const c = DM_BB_F_C[b % 4];
        if (s % 4 === 0) bombo(t);
        if (s === 4 || s === 12) golpe(t, 'bandpass', 1800, .45, .14);
        if (s % 2 === 1) golpe(t, 'highpass', 9000, .07, .03);
        if (s % 2 === 0) bajo(c.r + (s % 4 === 2 ? 12 : 0), t, .12, 700);
        if (s % 3 === 0) lead(c.ac[(s / 3) % 3] + 12, t, .13);
      } },
    ];
    function tono2b(t) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 210; env(g, t, .12, .08); o.connect(g); g.connect(busPista); o.start(t); o.stop(t + .1); }
    const enPista = () => !afuera || Date.now() < forzarHasta;
    function programar() {
      while (proximo < ac.currentTime + .4) {
        if (enPista()) {
          const E = ESTILOS[estilo], s = paso % 16, b = Math.floor(paso / 16);
          E.paso(s, b, Math.floor(b / 4), proximo);
          proximo += 60 / E.bpm / 4; paso++;
          if (s === 15 && ++compasesEstilo >= 16) { compasesEstilo = 0; estilo = (estilo + 1) % ESTILOS.length; paso = 0; onEstilo(ESTILOS[estilo]); }
        } else { pasoPiano(paso++, proximo); proximo += OCTAVO; }
      }
    }
    function volumen() {
      if (!busPiano) return;
      const t = ac.currentTime, p = enPista();
      busPiano.gain.setTargetAtTime(p ? 0 : VOL_PIANO * (hablando ? .35 : 1), t, .3);
      busPista.gain.setTargetAtTime(p ? VOL_PISTA * (hablando ? .3 : 1) : 0, t, .3);
    }
    return {
      iniciar() {
        if (!ac || activa || qs.has('sinmusica')) return;
        activa = true;
        busPiano = ac.createGain(); busPiano.gain.value = 0;
        const filtro = ac.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 2600;
        const eco = ac.createDelay(); eco.delayTime.value = .32;
        const fb = ac.createGain(); fb.gain.value = .28;
        busPiano.connect(filtro); filtro.connect(ac.destination);
        filtro.connect(eco); eco.connect(fb); fb.connect(eco); fb.connect(ac.destination);
        busPista = ac.createGain(); busPista.gain.value = 0; busPista.connect(ac.destination);
        ruido = ac.createBuffer(1, ac.sampleRate * .3, ac.sampleRate);
        const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        proximo = ac.currentTime + .1; setInterval(() => { programar(); volumen(); }, 120); volumen();
      },
      afuera(si) { if (si === afuera) return; afuera = si; paso = 0; if (ac) proximo = Math.max(proximo, ac.currentTime + .05); volumen(); },
      fiesta(ms) { forzarHasta = Date.now() + ms; paso = 0; volumen(); },
      hablando(si) { hablando = si; volumen(); },
      set onEstilo(f) { onEstilo = f; },
      get estilo() { return ESTILOS[estilo]; },
    };
  })();

  // ---------- Voz (Sebastián, voz natural del servidor) ----------
  let vozOn = false;
  const audioVoz = new Audio(); audioVoz.preload = 'auto';
  function hablaNatural(limpio, lang) {
    return new Promise((res, mal) => {
      audioVoz.onended = res; audioVoz.onerror = () => mal(new Error('audio'));
      audioVoz.src = 'voz?l=' + (lang === 'en' ? 'en' : 'es') + '&t=' + encodeURIComponent(limpio);
      audioVoz.play().catch(mal);
    });
  }
  let hablandoAhora = false;
  function habla(texto, lang) {
    if (!vozOn) return Promise.resolve();
    const limpio = texto.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}«»"@_]/gu, ' ').replace(/\s+/g, ' ').trim();
    if (!limpio) return Promise.resolve();
    hablandoAhora = true; musica.hablando(true); escena.classList.add('habla'); E3() && E3().habla(true);
    const fin = () => { hablandoAhora = false; musica.hablando(false); escena.classList.remove('habla'); E3() && E3().habla(false); };
    return hablaNatural(limpio, lang).catch(e => console.warn('voz natural falló', e)).then(fin, fin);
  }

  // ---------- Estado del juego ----------
  const fila = [];
  const ultimos = new Map();
  const ranking = new Map();
  const reglas = [];
  let actual = null, ocupado = false;
  let adentro = 0, rebotados = 0, energia = 0, enFiesta = false;
  const META_LIKES = 300;
  const nombreDe = u => Portero.corta(u.nombre || 'alguien', 18);
  const nombreCorto = u => Portero.corta(u.nombre || 'alguien', 11);
  const nombreVoz = u => String(u.nombre || 'amigo').replace(/[._\d]+$/g, '').replace(/[._]/g, ' ').slice(0, 20) || 'amigo';

  // ---------- Globo del portero ----------
  let timerGlobo = null;
  function decir(texto, clase = '', ms = 0) {
    const r = $('#respuesta');
    $('#r-texto').textContent = texto;
    r.className = ''; void r.offsetWidth; r.className = 'ver ' + clase;
    clearTimeout(timerGlobo);
    if (!vozOn) { escena.classList.add('habla'); E3() && E3().habla(true); setTimeout(() => { if (!hablandoAhora) { escena.classList.remove('habla'); E3() && E3().habla(false); } }, Math.min(2600, 60 * texto.length)); }
    if (ms) timerGlobo = setTimeout(() => r.classList.remove('ver'), ms);
  }
  const callar = () => { clearTimeout(timerGlobo); $('#respuesta').classList.remove('ver'); };

  // ---------- La calle: todos los que están en el live ----------
  const publico = new Map();      // id -> { usuario, el, vip, llego, llamado }
  const MAX_VISIBLES = 12;
  // tres filas de gente a la izquierda de la cuerda (de adelante hacia atrás)
  const FILAS_CALLE = [{ top: 1130, w: 118, h: 214, z: 3 }, { top: 1062, w: 100, h: 181, z: 2 }, { top: 1004, w: 84, h: 152, z: 1 }];
  function enPublico(u, extra = {}) {
    if (!u || estaDentro(u.id) || (actual && actual.usuario.id === u.id)) return;
    let p = publico.get(u.id);
    const nuevo = !p;
    if (!p) { p = { usuario: u, el: null, vip: false, llego: Date.now(), llamado: 0 }; publico.set(u.id, p); }
    p.usuario = u; Object.assign(p, extra);
    if (publico.size > 80) {
      for (const [id, x] of publico) { if (!fila.some(f => f.usuario.id === id)) { x.el && x.el.remove(); publico.delete(id); break; } }
    }
    pintarPublico(nuevo ? u.id : null);
  }
  function sacarPublico(id) {
    const p = publico.get(id); if (!p) return;
    if (p.el) p.el.remove();
    publico.delete(id); pintarPublico();
  }
  function pintarPublico(nuevoId) {
    const enFila = new Set(fila.map(f => f.usuario.id));
    const lista = [...publico.values()].sort((a, b) =>
      (enFila.has(b.usuario.id) - enFila.has(a.usuario.id)) || (b.vip - a.vip) || (b.llego - a.llego));
    const e3 = E3();
    if (e3) {
      lista.forEach((p, i) => { p.visible = i < 12; if (p.el) { p.el.remove(); p.el = null; } });
      e3.fila(lista.map(p => ({ id: p.usuario.id, nombre: nombreCorto(p.usuario), vip: !!p.vip })));
      return;
    }
    const cont = $('#publico');
    lista.forEach((p, i) => {
      p.visible = i < MAX_VISIBLES;
      if (i >= MAX_VISIBLES) { if (p.el) { p.el.remove(); p.el = null; } return; }
      const f = Math.floor(i / 4), k = i % 4, F = FILAS_CALLE[f];
      const enEsta = Math.min(4, Math.min(lista.length, MAX_VISIBLES) - f * 4);
      const paso = enEsta > 1 ? (390 - F.w) / (enEsta - 1) : 0;
      const rr = azar(hash(p.usuario.id));
      if (!p.el) {
        p.el = document.createElement('div');
        p.el.innerHTML = `<div class="fig">${personaSVG(p.usuario.id)}</div><div class="nom"></div><div class="icono"></div>`;
        if (!LIGERO) p.el.querySelector('.fig').style.animationDelay = (-Math.random() * 1.6).toFixed(2) + 's';
        cont.appendChild(p.el);
        if (p.usuario.id === nuevoId) { p.el.classList.add('llega'); setTimeout(() => p.el && p.el.classList.remove('llega'), 700); }
      }
      const fil = enFila.has(p.usuario.id);
      p.el.className = 'pp bote' + (fil ? ' fila' : '') + (p.vip ? ' vip' : '') + (p.el.classList.contains('llega') ? ' llega' : '');
      p.el.querySelector('.nom').textContent = nombreCorto(p.usuario);
      p.el.querySelector('.nom').style.display = f === 0 || fil || p.vip ? '' : 'none';
      p.el.querySelector('.icono').textContent = p.vip ? '🎁' : fil ? '💬' : '';
      Object.assign(p.el.style, { left: (6 + k * paso + (rr() - .5) * 14).toFixed(0) + 'px', top: (F.top + (rr() - .5) * 10).toFixed(0) + 'px',
        width: F.w + 'px', height: F.h + 'px', zIndex: F.z });
    });
  }
  // Gente de relleno para que siempre se vea lleno
  (function gentio() {
    const cont = $('#gentio'), n = LIGERO ? 6 : 10;
    for (let i = 0; i < n; i++) {
      const d = document.createElement('div'); d.className = 'npc';
      const r = azar(hash('npc-calle-' + i));
      const atras = i % 2;
      Object.assign(d.style, { left: (r() * 330).toFixed(0) + 'px', top: (atras ? 950 : 975) + (r() * 20).toFixed(0) * 1 + 'px', transform: `scale(${atras ? .86 : 1})` });
      d.innerHTML = personaSVG('npc-calle-' + i);
      if (!LIGERO) d.firstElementChild.style.animationDelay = (-r() * 1.4).toFixed(2) + 's';
      cont.appendChild(d);
    }
  })();
  function saltaPublico(id) {
    if (E3()) E3().salta(id);
    const p = publico.get(id); if (!p || !p.el) return;
    p.el.classList.remove('salta'); void p.el.offsetWidth; p.el.classList.add('salta');
    setTimeout(() => p.el && p.el.classList.remove('salta'), 1900);
  }

  // Saludo a los que llegan (sin llenar la pantalla)
  let ultimoSaludo = 0;
  function llegaAlguien(u) {
    const ya = publico.has(u.id) || estaDentro(u.id);
    enPublico(u);
    if (ya) return;
    sonido.llega();
    if (Date.now() - ultimoSaludo > 7000) { ultimoSaludo = Date.now(); aviso(`👋 ${nombreDe(u)} llegó a la fiesta`); }
  }

  // El portero llama por su nombre a los que miran sin comentar
  const LLAMADOS = [
    n => `Oye ${n}, ¿tú no vas a pedir entrar? 👀`,
    n => `${n}, te estoy viendo… ¡Comenta para entrar!`,
    n => `¿Y ${n}? Dime por qué te dejo pasar 🤔`,
    n => `${n}, la fila está corta, ¡aprovecha!`,
    n => `¡${n}! Con una rosa pasas de una 🌹`,
  ];
  // Frases para llamar a la gente de afuera cuando no hay nadie a quien nombrar
  const INVITAR = [
    '¡La fiesta está buenísima adentro! Comenta tu excusa para entrar',
    '¿Quién quiere pasar? Escribe por qué te dejo entrar',
    'Aquí entra el que me convenza. ¡Comenta ya!',
    '¡Dale like para subir la energía de la fiesta!',
    'Con una rosa entras directo como VIP 🌹',
    '¡Sígueme y te pongo en la lista de invitados!',
    'Comparte el live y trae a tus panas a la fiesta',
    'Dime algo bueno y abro la cuerda. ¡Escribe!',
    '¿Nadie se atreve? La puerta está abierta 👀',
    'El que más regale es el rey de la fiesta 👑',
  ];
  let ultimaInvitacion = -1, ultimoHablar = Date.now();
  setInterval(() => {
    if (ocupado || fila.length || hablandoAhora || (salonVisible && Date.now() - salonDesde < 12000)) { ultimoHablar = Date.now(); return; }
    if (Date.now() - ultimoHablar < 8000) return;
    ultimoHablar = Date.now();
    const enFila = new Set(fila.map(f => f.usuario.id));
    const libres = [...publico.values()].filter(p => p.visible && !enFila.has(p.usuario.id) && Date.now() - p.llamado > 90000);
    if (!salonVisible && Math.random() < 0.2 && E3() && E3().raro()) { colado(); return; }
    if (!libres.length || Math.random() < 0.25) {
      if (salonVisible) return;
      let i; do { i = Math.floor(Math.random() * INVITAR.length); } while (i === ultimaInvitacion && INVITAR.length > 1);
      ultimaInvitacion = i;
      pose('si'); CAM.portero();
      decir(INVITAR[i], '', 5000);
      habla(INVITAR[i], 'es');
      setTimeout(() => { if (!ocupado) pose(''); }, 900);
      setTimeout(() => { if (!ocupado && !salonVisible) CAM.general(); }, 5000);
      return;
    }
    const p = azarDe(libres); p.llamado = Date.now();
    entrevistar(p.usuario);
  }, 1000);

  // ---------- Colados: de vez en cuando uno con gripe o con pinta de malandro intenta entrar y lo sacan ----------
  const COLADOS = {
    gripe: { nombre: 'Señor Estornudo', motivo: 'achú… vengo a bailar… ¡achú!', frases: ['¿Con esa gripe? ¡Ni loco! Ve a curarte primero', '¡Achú no es contraseña! Para tu casa con esa gripe', 'Aquí no se contagia nadie. ¡Fuera, gripe!'] },
    malandro: { nombre: 'El Sospechoso', motivo: 'tranquilo pana, yo vengo en paz…', frases: ['Mmm… esa capucha no me da confianza. ¡No pasas!', 'Con esa pinta de malandro, ni lo sueñes', 'Te estoy viendo… ¡fuera de mi fila, sospechoso!'] },
  };
  async function colado() {
    const e3 = E3(), r = e3 && e3.raro(); if (!r || ocupado) return;
    const c = COLADOS[r.tipo]; ocupado = true;
    try {
      mostrarTarjeta({ usuario: { nombre: c.nombre }, texto: c.motivo });
      sonido.pop(); callar(); CAM.general();
      await Promise.race([e3.alFrente({ id: r.id, nombre: null }), espera(7000)]);
      CAM.invitado(); await espera(900);
      CAM.portero(); pose('piensa'); await espera(1100);
      pose('no');
      const s = $('#sello'); s.textContent = 'NO PASA'; s.className = 'no ver';
      const rolEl = $('#t-rol'); rolEl.className = ''; rolEl.textContent = r.tipo === 'gripe' ? '🤧 Con gripe' : '🚨 Sospechoso';
      sonido.sello(); e3.sello(); setTimeout(() => sonido.no(), 150);
      const frase = azarDe(c.frases); decir(frase, 'no');
      rebotados++; $('#rebotados').textContent = rebotados;
      await Promise.all([espera(1900), Promise.race([habla(frase, 'es'), espera(6500)])]);
      CAM.castigo();
      const k = e3.castigo(); aviso(e3.ultimoCastigo, 'grande');
      await Promise.race([k, espera(8000)]);
    } catch (err) { console.error(err); }
    CAM.general(); pose(''); callar(); ponerEspera();
    ocupado = false; pintarPublico(); setTimeout(siguiente, 150);
  }

  // ---------- Entrevista: el portero agarra a alguien, le pregunta y espera su respuesta en el chat ----------
  const PREGUNTAS = [
    '¿por qué debería dejarte entrar?', '¿qué traes para la fiesta?', '¿quién te invitó?', '¿qué sabes hacer en la pista?',
    'dime algo que me convenza', '¿cuál es tu talento secreto?', '¿vienes solo o con tu crush?', '¿qué vas a hacer allá adentro?',
    '¿de dónde nos estás viendo?', '¿qué canción le pides al DJ?',
  ];
  let entrevista = null;
  async function entrevistar(u) {
    if (ocupado) return;
    ocupado = true; actual = { usuario: u, texto: '' };
    clearTimeout(timerSalon);
    if (salonVisible) { salirSalon(); await espera(650); }
    prepararLlegada(u, (publico.get(u.id) || {}).vip);
    sacarPublico(u.id);
    try {
      const preg = azarDe(PREGUNTAS);
      await llegaInvitado({ usuario: u });
      mostrarTarjeta({ usuario: u, texto: '' });
      $('#t-motivo').textContent = '❓ ' + preg.charAt(0).toUpperCase() + preg.slice(1);
      CAM.portero(); pose('si');
      const dicho = `${nombreCorto(u)}, ${preg}`;
      decir(dicho + ' ¡Responde en el chat!', '');
      habla(`${nombreVoz(u)}, ${preg} Responde en el chat.`, 'es');
      setTimeout(() => { if (portero.className === 'si') pose(''); }, 900);
      // espera la respuesta (menos tiempo si hay gente esperando)
      const limite = fila.length ? 10 : 16;
      const rol = $('#t-rol');
      const respuesta = await new Promise(res => {
        let quedan = limite;
        const tic = () => { rol.className = 'revisando'; rol.textContent = `⏳ Responde en el chat · ${quedan}`; };
        tic();
        const int = setInterval(() => { quedan--; tic(); if (quedan <= 0) { clearInterval(int); entrevista = null; res(null); } }, 1000);
        entrevista = { usuario: u, responder: t => { clearInterval(int); entrevista = null; res(t); } };
      });
      if (respuesta) {
        await atender({ usuario: u, texto: respuesta, vip: (publico.get(u.id) || {}).vip }, true);
      } else {
        const nada = azarDe([`¿No dices nada, ${nombreCorto(u)}? ¡Pa' la fila otra vez!`, `${nombreCorto(u)} se quedó mudo… ¡Siguiente!`, `Silencio total… ${nombreCorto(u)}, vuelve cuando tengas respuesta.`]);
        pose('no'); decir(nada, 'no');
        await Promise.race([habla(nada.replace(nombreCorto(u), nombreVoz(u)), 'es'), espera(4000)]);
        CAM.general();
        if (E3()) await Promise.race([E3().sinRespuesta(), espera(6000)]);
        else {
          inv.className = 'camina triste';
          inv.querySelector('.g').style.transform = 'scaleX(-1)';
          inv.style.left = '-320px';
          await espera(1000);
        }
        pose(''); callar(); ponerEspera();
        enPublico(u);
      }
    } catch (err) { console.error(err); }
    actual = null; ocupado = false; entrevista = null;
    setTimeout(siguiente, 150);
  }

  // ---------- Fila ----------
  function encolar(e) {
    const id = e.usuario.id;
    if (actual && actual.usuario.id === id) return;
    const ya = fila.find(x => x.usuario.id === id);
    if (ya) {
      if (e.vip && !ya.vip) { ya.vip = true; ya.estrella = e.estrella; ya.regaloImg = e.regaloImg; fila.splice(fila.indexOf(ya), 1); meterVip(ya); }
      else if (e.estrella) ya.estrella = true;
      else if (Portero.esRegla(e.texto)) ya.texto = e.texto;
    } else if (e.vip) meterVip(e);
    else fila.push(e);
    while (fila.length > 30) { const i = fila.map(x => x.vip).lastIndexOf(false); if (i < 0) break; fila.splice(i, 1); }
    enPublico(e.usuario, { vip: !!e.vip || (publico.get(id) || {}).vip });
    siguiente();
  }
  function meterVip(e) {
    let i = 0; while (i < fila.length && fila[i].vip && (fila[i].estrella || !e.estrella)) i++;
    fila.splice(i, 0, e);
  }
  async function siguiente() {
    if (ocupado) return;
    if (!fila.length) {
      if (!salonVisible) ponerEspera();
      clearTimeout(timerSalon);

      return;
    }
    clearTimeout(timerSalon);
    ocupado = true;
    actual = fila.shift();
    prepararLlegada(actual.usuario, actual.vip);
    sacarPublico(actual.usuario.id);
    try { await atender(actual); } catch (err) { console.error(err); }
    actual = null; ocupado = false;
    setTimeout(siguiente, 150);
  }
  function ponerEspera() { tarjeta.className = 'vacia'; }

  const ROLES = [
    [/bail|danc|perreo|moonwalk|twerk/i, 'Rey de la Pista'], [/arepa|comida|pizza|food|empanada|tequeñ|hamburg|taco|cena/i, 'Jefe del Buffet'],
    [/\bdj\b|música|music|canci|playlist/i, 'DJ Invitado'], [/primo|herman|amig|pana|due[ñn]o|owner|know|conozco/i, 'Pana del Dueño'],
    [/crush|novi|amor|love|besar|cita/i, 'Cupido de la Fiesta'], [/cumple|birthday/i, 'Cumpleañero VIP'], [/mamá|mama|papá|permiso|mom/i, 'Invitado con Permiso'],
    [/dinero|plata|millonari|rich|money|pag[oa]|real(es)?\b|dólar/i, 'Patrocinador Millonario'], [/perro|gato|dog|cat|mascota/i, 'Entrenador de Mascotas'],
    [/pueblo|presidente|alcalde|polic|gobierno/i, 'Autoridad del Barrio'], [/cant|sing|karaoke/i, 'Cantante Sorpresa'], [/regalo|gift|🎁/i, 'Invitado con Regalo'],
    [/llueve|nieva|lluvia|rain|snow/i, 'Meteorólogo Oficial'], [/^\s*(hola|hi|hello|buenas)/i, 'Recién Llegado'], [/fútbol|futbol|messi|ronaldo|gol/i, 'Estrella del Fútbol'],
    [/juego|gamer|roblox|free ?fire|minecraft|fortnite/i, 'Gamer Legendario'], [/foto|selfie|tiktok|viral/i, 'Influencer de la Pista'],
  ];
  const ROLES_AZAR = ['Fiestero Profesional', 'Alma de la Fiesta', 'Experto en Selfies', 'Rey del Karaoke', 'Bailarín Misterioso', 'Animador Oficial',
    'Invitado Sorpresa', 'Coleccionista de Snacks', 'Guardián del Ponche', 'Maestro del Perreo', 'Detective de Chismes', 'Leyenda del Barrio'];
  function rolDe(e) {
    if (e.estrella) return '⭐ Estrella de la Noche';
    const t = String(e.texto || ''), m = ROLES.find(([re]) => re.test(t));
    if (m) return m[1];
    return ROLES_AZAR[hash(e.usuario.id + t) % ROLES_AZAR.length];
  }

  function mostrarTarjeta(e) {
    tarjeta.className = ''; void tarjeta.offsetWidth;
    tarjeta.className = 'entra' + (e.vip ? ' vip' : '') + (e.estrella ? ' estrella' : '');
    const pase = $('#t-pase');
    pase.textContent = e.estrella ? '⭐ ESTRELLA' : e.vip ? 'VIP' : Portero.esRegla(e.texto) ? (Portero.idioma(e.texto) === 'en' ? '📜 RULE' : '📜 REGLA') : '';
    if (e.vip && e.regaloImg) { const pi = document.createElement('img'); pi.src = e.regaloImg; pi.referrerPolicy = 'no-referrer'; pase.prepend(pi); }
    $('#t-nombre').textContent = e.usuario.nombre || 'alguien';
    $('#t-motivo').textContent = '«' + Portero.corta(e.texto, 80) + '»';
    const img = $('#t-foto');
    img.onerror = () => img.removeAttribute('src');
    if (e.usuario.foto) img.src = e.usuario.foto; else img.removeAttribute('src');
    $('#t-inicial').textContent = (e.usuario.nombre || '?').trim().charAt(0).toUpperCase();
    const s = $('#sello'); s.className = ''; s.textContent = '';
    const rol = $('#t-rol'); rol.textContent = 'Revisando…'; rol.className = 'revisando';
  }

  // ---------- Pase VIP y confeti al aprobar ----------
  function confeti(n) {
    const capa = $('#efectos'), colores = ['#ff2d75', '#ffd23f', '#5ef2ff', '#7dff8a', '#b14dff', '#ff8a00', '#ffffff'];
    for (let i = 0; i < n; i++) {
      const c = document.createElement('div'); c.className = 'conf';
      Object.assign(c.style, { left: (Math.random() * 1060) + 'px', background: azarDe(colores), animationDuration: (1500 + Math.random() * 1300) + 'ms',
        animationDelay: (Math.random() * 300) + 'ms', '--dx': ((Math.random() - .5) * 260).toFixed(0) + 'px', '--rot': (360 + Math.random() * 720).toFixed(0) + 'deg' });
      c.addEventListener('animationend', () => c.remove());
      capa.appendChild(c);
    }
  }
  function mostrarPase(e, rol) {
    const pv = $('#pase-vip'), img = $('#pv-foto');
    img.onerror = () => img.removeAttribute('src');
    if (e.usuario.foto) img.src = e.usuario.foto; else img.removeAttribute('src');
    $('#pv-inicial').textContent = (e.usuario.nombre || '?').trim().charAt(0).toUpperCase();
    $('#pv-nombre').textContent = nombreDe(e.usuario);
    $('#pv-rol').textContent = rol;
    $('#pv-num').textContent = 'N.º ' + String(adentro).padStart(5, '0') + ' · ' + new Date().toLocaleDateString('es', { day: '2-digit', month: 'short' }).toUpperCase();
    pv.className = ''; void pv.offsetWidth; pv.className = 'ver';
  }

  const CUERDA_CERRADA = 'M30 40 Q170 120 310 40', CUERDA_ABIERTA = 'M30 40 Q40 110 60 140';

  // En 3D el muñeco sale de la fila antes de que se borre de la lista (así no aparece repetido)
  let llegada3d = null;
  function prepararLlegada(u, vip) { const e = E3(); if (e) llegada3d = e.alFrente({ id: u.id, nombre: nombreCorto(u), vip: !!vip }); }
  async function llegaInvitado(e, T = espera) {
    const e3 = E3();
    if (e3) {
      sonido.pop(); callar(); CAM.general();
      const p = llegada3d || e3.alFrente({ id: e.usuario.id, nombre: nombreCorto(e.usuario), vip: !!e.vip });
      llegada3d = null;
      await Promise.race([p, espera(7000)]);
      CAM.invitado();
      await T(e.vip ? 500 : 900);
      return;
    }
    inv.innerHTML = `<div class="g" style="width:100%;height:100%">${personaSVG(e.usuario.id)}</div>`;
    const et = document.createElement('div'); et.className = 'etiqueta'; et.textContent = nombreDe(e.usuario); inv.appendChild(et);
    inv.style.transition = 'none';
    Object.assign(inv.style, { left: '-260px', top: '990px', transform: 'none', opacity: '1' });
    inv.className = 'camina' + (e.vip ? ' vip' : '');
    void inv.offsetWidth; inv.style.transition = '';
    inv.style.left = '420px';
    sonido.pop(); callar(); CAM.general();
    await T(650);
    CAM.invitado();
    await T(900);
    inv.classList.remove('camina');
    await T(e.vip ? 300 : 700);
  }

  async function atender(e, yaLlego = false) {
    const rapido = fila.length > 8 ? .6 : 1;
    const T = ms => espera(ms * rapido);
    if (salonVisible && !yaLlego) { salirSalon(); await espera(650); }
    const dec = Portero.decidir(e);
    const rol = rolDe(e);

    if (e.estrella) escena.classList.add('estrella-on');
    if (!yaLlego) { mostrarTarjeta(e); await llegaInvitado(e, T); }
    else { $('#t-motivo').textContent = '«' + Portero.corta(e.texto, 80) + '»'; $('#t-rol').textContent = 'Revisando…'; $('#t-rol').className = 'revisando'; }
    CAM.portero();
    pose('piensa');
    await T(e.vip ? 700 : 1200);

    pose(dec.aceptado ? 'si' : 'no');
    const s = $('#sello');
    s.textContent = dec.aceptado ? (dec.idioma === 'en' ? 'IN!' : 'PASA') : (dec.idioma === 'en' ? 'NOPE' : 'NO PASA');
    s.className = (dec.aceptado ? 'si' : 'no') + ' ver';
    const rolEl = $('#t-rol'); rolEl.className = ''; rolEl.textContent = dec.aceptado ? rol : '❌ Rechazado';
    sonido.sello(); E3() && E3().sello(); setTimeout(() => (dec.aceptado ? sonido.si() : sonido.no()), 150);
    decir(dec.texto, dec.aceptado ? 'si' : 'no');

    if (dec.aceptado) {
      adentro++; $('#adentro').textContent = adentro;
      meterDentro(e);
      if (dec.regla) agregarRegla(e);
    } else { rebotados++; $('#rebotados').textContent = rebotados; }

    await Promise.all([T(1900), Promise.race([habla(dec.texto, dec.idioma), espera(6500)])]);

    if (dec.aceptado) {
      CAM.puerta();
      confeti(LIGERO ? 16 : 36);
      mostrarPase(e, rol);
      if (dec.efecto) lanzarEfecto(dec.efecto, dec.idioma);
      if (E3()) { await Promise.race([E3().aprobar(), espera(7000)]); }
      else {
      $('#cuerda-path').setAttribute('d', CUERDA_ABIERTA);
      $('#puerta').classList.add('abierta');
      await T(700);
      inv.className = 'camina' + (e.vip ? ' vip' : '');
      inv.style.left = '435px';
      await T(800);
      Object.assign(inv.style, { top: '900px', transform: 'scale(.55)', opacity: '0' });
      await T(1000);
      $('#puerta').classList.remove('abierta');
      $('#cuerda-path').setAttribute('d', CUERDA_CERRADA);
      }
    } else if (E3()) {
      // cada rechazado recibe un castigo distinto
      CAM.castigo();
      const c = E3().castigo();
      aviso(E3().ultimoCastigo, 'grande');
      await Promise.race([c, espera(8000)]);
      enPublico(e.usuario);           // vuelve a la fila a intentarlo otra vez
    } else {
      CAM.general();
      inv.className = 'camina triste';
      inv.querySelector('.g').style.transform = 'scaleX(-1)';
      inv.style.left = '-320px';
      await T(1000);
      enPublico(e.usuario);           // vuelve a la fila a intentarlo otra vez
    }
    CAM.general();
    pose('');
    callar();
    escena.classList.remove('estrella-on');
    if (dec.aceptado) { ronda++; pintarRonda(); }
    if (dec.aceptado && ronda >= RONDA) {
      aviso('🎉 ¡5 APROBADOS! SE ABRE LA PISTA 🎉', 'grande');
      verSalon();
      await espera(Math.max(12000, pendientes.length * 1000 + 1500));
      if (fila.length) { salirSalon(); await espera(650); }
    }
  }

  // ---------- Adentro (la pista) ----------
  const dentro = [];
  const elems = new Map();
  const pendientes = [];
  let salonDesde = 0;
  // La pista solo se abre cuando el portero aprueba a 5 personas
  const RONDA = 5;
  let ronda = 0;
  function pintarRonda() { $('#neon .n2').textContent = `★ ${ronda}/${RONDA} APROBADOS PARA ABRIR LA PISTA ★`; E3() && E3().letrero(`${ronda}/${RONDA} APROBADOS`); }
  let salonVisible = false, timerSalon = null, nuevoId = null, reproduciendo = false;
  $('#dj').innerHTML = personaSVG('dj-de-la-fiesta-7');
  const estaDentro = id => dentro.some(x => x.usuario.id === id);
  function reyDentro() { const R = reyGlobal(); return R && dentro.find(x => x.usuario.id === R.usuario.id) || null; }

  function meterDentro(e) {
    const i = dentro.findIndex(x => x.usuario.id === e.usuario.id);
    const antes = i >= 0 ? dentro.splice(i, 1)[0] : null;
    dentro.unshift({ usuario: e.usuario, vip: !!e.vip || !!(antes && antes.vip) });
    const max = LIGERO ? 9 : 15;
    while (dentro.length > max) {
      const R = reyDentro(); const k = dentro.map(x => x !== R).lastIndexOf(true);
      dentro.splice(k < 0 ? dentro.length - 1 : k, 1);
    }
    nuevoId = e.usuario.id;
  }

  const MOVS = [
    { tipo: 'baila', re: /bail|danc|perreo|twerk|🕺|💃/i, emojis: ['🎶', '🎵', '💃'] },
    { tipo: 'salta', re: /salt|brinc|jump|⬆/i, emojis: ['✨', '⭐'] },
    { tipo: 'gira', re: /gir|vuelta|spin|🌀/i, emojis: ['💫', '🌀'] },
    { tipo: 'beso', re: /beso|bes[oa]|kiss|amor|love|te amo|❤|😘|💋/i, emojis: ['💋', '❤️', '💖'] },
    { tipo: 'fuego', re: /fuego|fire|🔥|hot|caliente|duro/i, emojis: ['🔥', '🔥', '💥'] },
  ];
  const movDe = t => MOVS.find(m => m.re.test(t)) || { tipo: 'habla', emojis: [] };
  const BAILES = ['d-bote', 'd-lado', 'd-salto', 'd-gira', 'd-robot'];
  let ritmo = 0;
  function bailePara(id) { const r = azar(hash(id) + ritmo * 7919); return BAILES[Math.floor(r() * BAILES.length)]; }

  const FILAS = [{ top: 400, escala: .8 }, { top: 285, escala: .62 }, { top: 200, escala: .5 }];
  function pintarSalon() {
    const cont = $('#bailarines'); cont.innerHTML = ''; elems.clear();
    $('#salon-cuenta').textContent = adentro;
    const R = reyDentro();
    if (E3()) {
      const orden = dentro.map(x => ({ id: x.usuario.id, nombre: nombreCorto(x.usuario), vip: x.vip }));
      for (let k = 0; orden.length < (LIGERO ? 9 : 14); k++) orden.push({ id: 'npc-baile-' + k, npc: true });
      E3().verPista(orden, R ? R.usuario.id : null);
      nuevoId = null; return;
    }
    let orden = dentro.slice();
    if (R) { orden = orden.filter(x => x !== R); orden.splice(Math.min(2, orden.length), 0, R); }
    // relleno: la pista nunca se ve vacía
    const MIN = LIGERO ? 8 : 11;
    for (let k = 0; orden.length < MIN; k++) orden.push({ usuario: { id: 'npc-baile-' + k, nombre: '' }, npc: true });
    const bpm = musica.estilo ? musica.estilo.bpm : 124;
    [orden.slice(0, 5), orden.slice(5, 10), orden.slice(10, 15)].forEach((lista, f) => {
      const { top, escala } = FILAS[f];
      const ancho = 210 * escala, hueco = (1080 - lista.length * ancho) / (lista.length + 1);
      lista.forEach((x, k) => {
        const rr = azar(hash(x.usuario.id));
        let left = hueco + k * (ancho + hueco) + (rr() - .5) * 40;
        if (f >= 1) {
          const izq = Math.ceil(lista.length / 2), enIzq = k < izq;
          const n = enIzq ? izq : lista.length - izq, idx = enIzq ? k : k - izq;
          left = (enIzq ? 20 : 720) + (n === 1 ? (340 - ancho) / 2 : idx * (340 - ancho) / (n - 1));
        }
        const esRey = x === R;
        if (esRey) { const fo = document.createElement('div'); fo.className = 'foco'; fo.style.left = (left + ancho / 2 - 160) + 'px'; cont.appendChild(fo); }
        const b = document.createElement('div');
        b.className = 'bailarin' + (x.npc ? ' npc' : '') + (x.vip ? ' vip' : '') + (esRey ? ' rey' : '') + (x.usuario.id === nuevoId ? ' nuevo' : '');
        Object.assign(b.style, { left: left + 'px', top: (top + (rr() - .5) * 24) + 'px', transform: `scale(${escala})`, zIndex: 10 - f + (esRey ? 1 : 0) });
        b.dataset.cx = left + ancho / 2; b.dataset.cy = top + 20; b.dataset.escala = escala;
        const der = document.createElement('div'); der.className = 'deriva';
        der.style.animationDuration = (4 + rr() * 4).toFixed(1) + 's'; der.style.animationDelay = (-rr() * 6).toFixed(1) + 's';
        const mov = document.createElement('div'); mov.className = 'mov';
        const cu = document.createElement('div'); cu.className = 'cuerpo ' + bailePara(x.usuario.id); cu.innerHTML = personaSVG(x.usuario.id);
        cu.style.animationDuration = ((60 / bpm) * (cu.className.includes('gira') ? 2 : 1)).toFixed(2) + 's';
        cu.style.animationDelay = (-rr()).toFixed(2) + 's';
        mov.appendChild(cu); der.appendChild(mov);
        const n = document.createElement('div'); n.className = 'nombre'; n.textContent = (esRey ? '👑 ' : '') + nombreDe(x.usuario);
        b.append(n, der); cont.appendChild(b);
        if (!x.npc) elems.set(x.usuario.id, b);
      });
    });
    nuevoId = null;
  }
  // Cuando cambia el ritmo, todos cambian de paso
  musica.onEstilo = E => {
    ritmo++;
    E3() && E3().ritmo(E.bpm);
    if (!salonVisible) return;
    const dur = (60 / E.bpm).toFixed(2);
    elems.forEach((b, id) => { const cu = b.querySelector('.cuerpo'); const st = bailePara(id); cu.className = 'cuerpo ' + st; cu.style.animationDuration = (st === 'd-gira' ? dur * 2 : dur) + 's'; });
    djDice(`🎶 ¡Cambio de ritmo: ${E.nombre.toUpperCase()}!`, false);
  };

  let partVivas = 0;
  function particula(contenido, x, y, clase, ms) {
    if (LIGERO && partVivas >= 6) return;
    partVivas++; setTimeout(() => partVivas--, ms);
    const d = document.createElement('div'); d.className = 'part ' + clase;
    if (contenido.startsWith('http')) { const i = document.createElement('img'); i.src = contenido; i.referrerPolicy = 'no-referrer'; d.appendChild(i); }
    else d.textContent = contenido;
    Object.assign(d.style, { left: x + 'px', top: y + 'px', animationDuration: ms + 'ms', '--dx': ((Math.random() - .5) * 160).toFixed(0) + 'px' });
    d.addEventListener('animationend', () => d.remove());
    $('#salon').appendChild(d);
  }
  function hacer(id, texto, tipoForzado) {
    const m = tipoForzado ? (MOVS.find(x => x.tipo === tipoForzado) || movDe(texto)) : movDe(texto);
    if (E3()) {
      if (!estaDentro(id)) return;
      E3().accion(id, m.tipo);
      if (texto) E3().globo(id, Portero.corta(texto, 46));
      m.emojis.forEach((e, i) => setTimeout(() => E3().emoji(id, e), i * 160));
      sonido.pop(); return;
    }
    const b = elems.get(id); if (!b) return;
    const mov = b.querySelector('.mov');
    mov.className = 'mov'; void mov.offsetWidth; mov.className = 'mov ' + m.tipo;
    setTimeout(() => { mov.className = 'mov'; }, 2200);
    b.querySelectorAll('.globo').forEach(g => g.remove());
    if (texto) {
      const g = document.createElement('div'); g.className = 'globo';
      g.style.fontSize = Math.round(30 / Number(b.dataset.escala)) + 'px';
      g.textContent = Portero.corta(texto, 46);
      b.appendChild(g); setTimeout(() => g.remove(), 3800);
    }
    const cx = Number(b.dataset.cx), cy = Number(b.dataset.cy);
    m.emojis.forEach((e, i) => setTimeout(() => particula(e, cx - 30 + Math.random() * 60, cy, 'sube', 1600 + Math.random() * 600), i * 160));
    sonido.pop();
  }
  function accionAdentro(u, texto, tipo, img) {
    if (salonVisible) { hacer(u.id, texto, tipo); if (img) lluviaRegalo(img); return; }
    pendientes.push({ id: u.id, texto, tipo, img });
    if (pendientes.length > 8) pendientes.shift();
  }
  async function reproducirPendientes() {
    if (reproduciendo) return; reproduciendo = true;
    while (pendientes.length && salonVisible) {
      const p = pendientes.shift();
      hacer(p.id, p.texto, p.tipo); if (p.img) lluviaRegalo(p.img);
      await espera(1000);
    }
    reproduciendo = false;
  }
  function lluviaRegalo(img) {
    for (let i = 0; i < 14; i++) setTimeout(() => particula(img || '🎁', Math.random() * 1020, -90, 'cae', 2200 + Math.random() * 1500), i * 90);
  }
  let ultimoCorazon = 0;
  function corazonesAdentro() {
    if (E3()) {
      if (!salonVisible || !dentro.length || Date.now() - ultimoCorazon < 350) return;
      ultimoCorazon = Date.now(); E3().emoji(azarDe(dentro).usuario.id, azarDe(['❤️', '💖', '💗'])); return;
    }
    if (!salonVisible || !elems.size || Date.now() - ultimoCorazon < 350) return;
    ultimoCorazon = Date.now();
    const b = azarDe([...elems.values()]);
    particula(azarDe(['❤️', '💖', '💗', '🩷']), Number(b.dataset.cx) - 20, Number(b.dataset.cy), 'sube', 1800);
  }
  function djDice(texto, hablar) {
    const g = $('#dj-globo'); g.textContent = texto;
    g.className = ''; void g.offsetWidth; g.className = 'ver';
    if (hablar && !ocupado && !hablandoAhora) habla(texto, 'es');
  }
  setInterval(() => {
    if (!salonVisible || !dentro.length) return;
    const R = reyGlobal(), x = azarDe(dentro);
    const frases = [
      R ? `¡Esta va para ${nombreCorto(R.usuario)}, el rey del live! 👑` : '¡El que mande un regalo es el rey! 👑',
      `¡Saludos a ${nombreCorto(x.usuario)}! 🙌`,
      '¡Escriban BAILA, SALTA o GIRA!',
      '¡Que suba esa energía! ❤️ Dale like',
    ];
    djDice(azarDe(frases), true);
  }, 10000);

  function verSalon() {
    ronda = 0; pintarRonda();
    E3() && E3().ritmo(musica.estilo ? musica.estilo.bpm : 124);
    pintarSalon(); callar();
    $('#salon').classList.add('ver'); salonVisible = true; salonDesde = Date.now(); musica.afuera(false);
    tarjeta.className = 'vacia';
    setTimeout(reproducirPendientes, 700);
  }
  function salirSalon() { $('#salon').classList.remove('ver'); salonVisible = false; musica.afuera(true); E3() && E3().verCalle(); }

  // ---------- Reglas ----------
  function agregarRegla(e) {
    const texto = e.texto.replace(/^\s*(en\s+esta\s+fiesta|en\s+la\s+fiesta|in\s+this\s+(party|club)|at\s+this\s+party)[\s,:]*/i, '');
    reglas.unshift({ texto: Portero.corta(texto || e.texto, 50), nombre: nombreDe(e.usuario) });
    if (reglas.length > 2) reglas.pop();
    const ol = $('#lista-reglas'); ol.innerHTML = '';
    reglas.forEach((r, i) => {
      const li = document.createElement('li'); if (i === 0) li.className = 'nueva';
      li.textContent = r.texto.charAt(0).toUpperCase() + r.texto.slice(1);
      const sm = document.createElement('small'); sm.textContent = '— ' + r.nombre; li.appendChild(sm);
      ol.appendChild(li);
    });
  }

  // ---------- Efectos ----------
  const efectosActivos = new Map();
  function lanzarEfecto(ef, lang) {
    aviso(`${ef.emoji} ${lang === 'en' ? 'Now there is ' + ef.nombre.en + '!' : '¡Ahora hay ' + ef.nombre.es + '!'}`, 'grande');
    if (efectosActivos.has(ef.id)) clearInterval(efectosActivos.get(ef.id).int);
    const capa = $('#efectos');
    const dur = 20000, inicio = Date.now();
    const crear = (clase, estilo, ms) => {
      const d = document.createElement('div'); d.className = 'fx ' + clase; d.textContent = ef.emoji;
      Object.assign(d.style, estilo, { animationDuration: ms + 'ms' });
      d.addEventListener('animationend', () => d.remove()); capa.appendChild(d);
    };
    let cada = 300, fn;
    if (ef.modo === 'caminar') { cada = 1500; fn = () => crear(Math.random() < .5 ? 'caminar' : 'caminar alreves', { top: (1100 + Math.random() * 120) + 'px', fontSize: (70 + Math.random() * 40) + 'px' }, 6000 + Math.random() * 3000); }
    if (ef.modo === 'llover') { cada = LIGERO ? 420 : 260; fn = () => crear('llover', { left: Math.random() * 1040 + 'px', fontSize: (50 + Math.random() * 50) + 'px' }, 3000 + Math.random() * 2000); }
    if (ef.modo === 'lluvia') { cada = LIGERO ? 160 : 70; fn = () => crear('lluvia', { left: Math.random() * 1070 + 'px' }, 1400 + Math.random() * 800); }
    if (ef.modo === 'subir') { cada = LIGERO ? 600 : 380; fn = () => crear('subir', { left: Math.random() * 1000 + 'px', fontSize: (60 + Math.random() * 50) + 'px' }, 5000 + Math.random() * 2500); }
    if (ef.modo === 'baile') { porteroBaila(15000); return; }
    const int = setInterval(() => { if (Date.now() - inicio > dur) { clearInterval(int); efectosActivos.delete(ef.id); return; } fn(); }, cada);
    efectosActivos.set(ef.id, { int });
    fn();
  }
  let timerBaile = null;
  function porteroBaila(ms) {
    escena.classList.add('bailando'); musica.fiesta(ms); E3() && E3().bailaTodos(ms);
    const capa = $('#efectos');
    if (!capa.querySelector('.bola')) { const bola = document.createElement('div'); bola.className = 'fx bola'; bola.textContent = '🪩'; capa.appendChild(bola); }
    clearTimeout(timerBaile);
    timerBaile = setTimeout(() => { escena.classList.remove('bailando'); const b = capa.querySelector('.bola'); b && b.remove(); }, ms);
  }

  // ---------- Avisos ----------
  function aviso(texto, clase = '', img = '') {
    const d = document.createElement('div'); d.className = 'aviso ' + clase;
    if (img) { const i = document.createElement('img'); i.src = img; i.referrerPolicy = 'no-referrer'; i.onerror = () => i.remove(); d.appendChild(i); }
    d.appendChild(document.createTextNode(texto));
    const cont = $('#avisos'); cont.appendChild(d);
    while (cont.children.length > 3) cont.firstChild.remove();
    setTimeout(() => d.remove(), 3300);
  }

  // ---------- Likes ----------
  function likes(n) {
    corazonesAdentro();
    if (enFiesta) return;
    energia = Math.min(META_LIKES, energia + n);
    $('#energia').style.width = (energia / META_LIKES * 100) + '%';
    if (energia >= META_LIKES) fiesta('❤️ ¡LOS LIKES PRENDIERON LA FIESTA!');
  }
  function fiesta(texto) {
    enFiesta = true; energia = 0;
    escena.classList.add('fiesta'); sonido.fiesta();
    aviso(texto || '🔥 ¡SE PRENDIÓ LA FIESTA! 🔥', 'grande');
    porteroBaila(12000);
    setTimeout(() => { escena.classList.remove('fiesta'); enFiesta = false; $('#energia').style.width = '0%'; }, 15000);
  }
  setInterval(() => { if (!enFiesta && energia > 0) { energia = Math.max(0, energia - 4); $('#energia').style.width = (energia / META_LIKES * 100) + '%'; } }, 5000);

  // ---------- Meta de regalos en pantalla ----------
  const METAS = [
    { n: 50, premio: '🕺 EL PORTERO BAILA', fn: () => { porteroBaila(15000); habla('¡Meta cumplida! ¡El portero se pone a bailar!', 'es'); } },
    { n: 100, premio: '💸 LLUVIA DE DINERO', fn: () => lanzarEfecto({ id: 'meta-dinero', emoji: '💸', modo: 'llover', nombre: { es: 'lluvia de dinero', en: 'money rain' } }, 'es') },
    { n: 200, premio: '🔥 FIESTA TOTAL', fn: () => fiesta('🔥 ¡FIESTA TOTAL! 🔥') },
  ];
  let metaIdx = 0, metaVuelta = 1, metaLlevan = 0;
  const metaActual = () => ({ ...METAS[metaIdx], n: METAS[metaIdx].n * metaVuelta });
  function pintarMeta() {
    const m = metaActual();
    $('#meta-relleno').style.width = Math.min(100, metaLlevan / m.n * 100) + '%';
    $('#meta-texto').textContent = `🎁 ${metaLlevan} / ${m.n}  →  ${m.premio}`;
  }
  function sumarMeta(monedas) {
    metaLlevan += monedas;
    let m = metaActual();
    while (metaLlevan >= m.n) {
      metaLlevan -= m.n;
      const hecha = m;
      $('#meta').classList.remove('lleno'); void $('#meta').offsetWidth; $('#meta').classList.add('lleno');
      aviso(`🎉 ¡META CUMPLIDA! ${hecha.premio}`, 'grande');
      setTimeout(hecha.fn, 600);
      metaIdx++; if (metaIdx >= METAS.length) { metaIdx = 0; metaVuelta++; }
      m = metaActual();
    }
    pintarMeta();
  }
  pintarMeta();

  // ---------- Rey del live (el que más regala) ----------
  let reyId = null;
  function reyGlobal() { let r = null; ranking.forEach(x => { if (!r || x.monedas > r.monedas) r = x; }); return r; }
  function pintarRey() {
    const R = reyGlobal(), el = $('#rey');
    if (!R) return;
    el.classList.remove('vacio');
    $('#rey-nombre').textContent = nombreDe(R.usuario);
    $('#rey-monedas').textContent = '🪙 ' + R.monedas;
    const img = $('#rey-img');
    img.onerror = () => img.removeAttribute('src');
    if (R.usuario.foto) { img.src = R.usuario.foto; $('#rey-ini').textContent = ''; } else { img.removeAttribute('src'); $('#rey-ini').textContent = '👑'; }
    if (R.usuario.id !== reyId) {
      const antes = reyId; reyId = R.usuario.id;
      el.classList.remove('nuevo'); void el.offsetWidth; el.classList.add('nuevo');
      aviso(`👑 ${nombreDe(R.usuario)} es el REY DEL LIVE`, 'oro');
      if (antes && !ocupado && !hablandoAhora) habla(`¡${nombreVoz(R.usuario)} es el nuevo rey del live!`, 'es');
      if (salonVisible) pintarSalon();
    }
  }

  // ---------- Regalos ----------
  function regalo(ev) {
    const u = ev.usuario, m = Number(ev.monedas) || 1;
    const r = ranking.get(u.id) || { usuario: u, monedas: 0 };
    r.monedas += m; r.usuario = u; ranking.set(u.id, r);
    const img = ev.imagen || (listaRegalos.find(g => g.nombre === ev.regalo) || {}).imagen || '';
    const dentroYa = dentro.some(x => x.usuario.id === u.id);
    aviso(dentroYa ? `${img ? '' : '🎁 '}${nombreDe(u)} mandó ${traducir(ev.regalo || 'un regalo')}${ev.cantidad > 1 ? ' x' + ev.cantidad : ''}`
      : `⚡ ${nombreDe(u)} se saltó la fila`, 'oro', img);
    if (m >= 100) setTimeout(() => fiesta(`🎮 ¡${nombreDe(u)} prendió la FIESTA TOTAL!`), 800);
    sonido.vip();
    const nivel = m >= 100 ? '#nivel100' : m >= 30 ? '#nivel30' : '#nivel1';
    const nv = $(nivel); nv.classList.remove('pum'); void nv.offsetWidth; nv.classList.add('pum');
    sumarMeta(m);
    pintarRey();
    const d = dentro.find(x => x.usuario.id === u.id);
    if (d) { d.vip = true; accionAdentro(u, `🎁 ¡${traducir(ev.regalo || 'Regalo')} para todos!`, 'baila', img || '🎁'); return; }
    encolar({ usuario: u, texto: ultimos.get(u.id) || '🎁 Traigo regalo', vip: true, estrella: m >= 30, regaloImg: img });
  }

  // ---------- Imágenes reales de los regalos de TikTok ----------
  let listaRegalos = [];
  const NOMBRES_ES = { 'Rose': 'Rosa', 'Doughnut': 'Rosquilla', 'Game Controller': 'Control Retro', 'Finger Heart': 'Corazón', 'Confetti': 'Confeti', 'Hand Hearts': 'Corazones', 'Ice Cream Cone': 'Helado', 'Heart Me': 'Quiéreme', 'Perfume': 'Perfume' };
  const traducir = n => NOMBRES_ES[n] || n;
  function elegirRegalo(monedas, preferidos) {
    const mismos = listaRegalos.filter(g => g.monedas === monedas);
    return mismos.find(g => preferidos.some(re => re.test(g.nombre))) || mismos[0] || null;
  }
  function ponerNivel(id, g) {
    if (!g) return;
    const el = $('#' + id), ico = el.querySelector('.ico');
    const img = document.createElement('img'); img.src = g.imagen; img.referrerPolicy = 'no-referrer';
    img.onload = () => { ico.textContent = ''; ico.appendChild(img); };
    el.querySelector('.nom').textContent = traducir(g.nombre);
    el.querySelector('.mon').textContent = '🪙 ' + g.monedas;
  }
  function ponerRegalos(lista) {
    if (!Array.isArray(lista) || !lista.length) return;
    listaRegalos = lista;
    ponerNivel('nivel1', elegirRegalo(1, [/^rose$/i, /rosa/i]));
    ponerNivel('nivel30', elegirRegalo(30, [/doughnut|donut|rosquilla/i]));
    ponerNivel('nivel100', elegirRegalo(100, [/game controller|control/i, /confetti|confeti/i, /hand hearts/i]));
  }
  fetch('regalos.json').then(r => r.ok ? r.json() : []).then(ponerRegalos).catch(() => { });

  // ---------- Eventos que llegan ----------
  function manejar(ev) {
    if (!ev || !ev.tipo) return;
    if (ev.tipo === 'regalos') { ponerRegalos(ev.lista); return; }
    if (ev.tipo === 'estado') {
      const msg = ev.conectado ? '' : /no estás en vivo|not live/i.test(ev.mensaje || '') ? '⏳ Esperando el live…' : /Sin usuario/i.test(ev.mensaje || '') ? '' : '⚠️ Reconectando con TikTok…';
      $('#conexion').textContent = qs.has('demo') ? '' : msg;
      return;
    }
    if (ev.tipo === 'viendo') { $('#viendo').textContent = ev.cantidad; return; }
    if (!ev.usuario) return;
    if (ev.tipo === 'entra') { llegaAlguien(ev.usuario); return; }
    if (ev.tipo === 'comentario') {
      const texto = String(ev.texto || '').slice(0, 200);
      ultimos.set(ev.usuario.id, texto);
      if (entrevista && mismaPersona(entrevista.usuario, ev.usuario)) { entrevista.responder(texto); return; }
      if (estaDentro(ev.usuario.id) && !Portero.esRegla(texto) && MOVS.some(m => m.re.test(texto))) { accionAdentro(ev.usuario, texto); return; }
      encolar({ usuario: ev.usuario, texto });
    } else if (ev.tipo === 'regalo') regalo(ev);
    else if (ev.tipo === 'like') likes(Number(ev.cantidad) || 1);
    else if (ev.tipo === 'seguir') { aviso(`➕ ${nombreDe(ev.usuario)} sigue la fiesta ❤️`); enPublico(ev.usuario); saltaPublico(ev.usuario.id); }
    else if (ev.tipo === 'compartir') aviso(`🔁 ${nombreDe(ev.usuario)} compartió el live`);
  }

  // TikTok a veces manda a la misma persona con otro id: se compara también por nombre
  function mismaPersona(a, b) {
    if (!a || !b) return false;
    if (a.id && a.id === b.id) return true;
    const n = x => String(x || '').toLowerCase().replace(/\s+/g, '');
    return !!n(a.nombre) && n(a.nombre) === n(b.nombre);
  }

  // ---------- Conexión con el servidor ----------
  let ws = null;
  function conectar() {
    if (!location.host) return;
    ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
    ws.onopen = () => { if (/servidor/.test($('#conexion').textContent)) $('#conexion').textContent = ''; };
    ws.onmessage = m => { try { manejar(JSON.parse(m.data)); } catch (e) { console.error(e); } };
    ws.onclose = () => { if (!qs.has('demo')) $('#conexion').textContent = '⚠️ Sin servidor (reintentando)'; setTimeout(conectar, 3000); };
  }
  conectar();
  if (location.host) setInterval(() => fetch('salud', { cache: 'no-store' }).catch(() => { }), 4 * 60 * 1000);

  // ---------- Modo demo (sin live) ----------
  const DEMO_NOMBRES = ['Valeria', 'xX_Gamer_Xx', 'Luisito22', 'Camila💖', 'Jhon_Rd', 'AnaPau', 'dylan.tv', 'Mariangel', 'el_brayan', 'Sofi', 'KevinPro', 'yeraldin', 'Teo', 'Kira🌸', 'chamo.vzla', 'RahAndre', 'nico_ok', 'Mafe', 'Santi07', 'LaReina', 'Dani', 'pipe_x'];
  const DEMO_TEXTOS = [
    'En esta fiesta todos tienen un perro', 'Quiero entrar porque soy el mejor bailando', 'Traigo arepas para todos', 'hola',
    'En esta fiesta llueve pizza', 'In this party everyone dances', 'I bring free food for everyone', 'Soy primo del DJ, déjame pasar',
    'En esta fiesta todos son millonarios', 'Vine a buscar a mi crush', 'Let me in, I know the owner', 'En esta fiesta nieva',
    'Mi mamá me dio permiso hasta las 12', 'Es mi cumpleaños 🎂', 'Vengo en nombre del pueblo', 'Porque sé hacer el moonwalk',
    'baila!!', 'SALTA', 'gira gira 🌀', 'te amo DJ ❤️', 'fuego 🔥🔥', 'dance dance',
  ];
  let demoViendo = 3;
  function eventoDemo() {
    const nombre = azarDe(DEMO_NOMBRES);
    const usuario = { id: nombre, nombre, foto: '' };
    const r = Math.random();
    if (r < .22) { manejar({ tipo: 'entra', usuario }); demoViendo += 1; manejar({ tipo: 'viendo', cantidad: demoViendo }); }
    else if (r < .62) manejar({ tipo: 'comentario', usuario, texto: azarDe(DEMO_TEXTOS) });
    else if (r < .74) manejar({ tipo: 'regalo', usuario, regalo: azarDe(['Rosa', 'Rosquilla', 'GG', 'Control Retro']), monedas: azarDe([1, 1, 1, 5, 30, 100]), cantidad: 1 });
    else if (r < .94) manejar({ tipo: 'like', usuario, cantidad: 10 + Math.floor(Math.random() * 30) });
    else manejar({ tipo: 'seguir', usuario });
  }
  let demoInt = null;
  function demo(on) { clearInterval(demoInt); demoInt = on ? setInterval(eventoDemo, 1700) : null; if (on) eventoDemo(); }
  if (qs.has('demo')) demo(true);
  addEventListener('keydown', k => { if (k.key === 'd' || k.key === 'D') demo(!demoInt); });

  // ---------- Panel de pruebas ----------
  if (qs.has('panel')) {
    window.__prueba = { manejar, llenarSalon(n) { for (let i = 0; i < n; i++) { adentro++; meterDentro({ usuario: { id: 'inv' + i, nombre: 'invitado_' + i }, vip: i % 4 === 0 }); } verSalon(); } };
    const panel = $('#panel'); panel.hidden = false;
    panel.addEventListener('click', ev => {
      const a = ev.target.dataset && ev.target.dataset.a; if (!a) return;
      const nombre = $('#p-nombre').value || 'tester';
      const usuario = { id: nombre, nombre, foto: '' };
      const e = a === 'comentario' ? { tipo: 'comentario', usuario, texto: $('#p-texto').value }
        : a === 'entra' ? { tipo: 'entra', usuario }
        : a.startsWith('regalo') ? { tipo: 'regalo', usuario, regalo: 'prueba', monedas: Number(a.slice(6)), cantidad: 1 }
        : a === 'like' ? { tipo: 'like', usuario, cantidad: 50 } : { tipo: 'seguir', usuario };
      if (ws && ws.readyState === 1) ws.send(JSON.stringify({ prueba: e, clave: qs.get('clave') || '' })); else manejar(e);
    });
  }

  // ---------- Inicio (activar voz y sonido) ----------
  const inicio = $('#inicio');
  async function empezar() {
    inicio.hidden = true;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume && ac.resume(); } catch { }
    musica.iniciar();
    if (!qs.has('mudo')) { vozOn = true; habla('¡La puerta está abierta! Comenta para entrar a la fiesta.', 'es'); }
    try { await navigator.wakeLock?.request('screen'); } catch { }
  }
  if (qs.has('auto')) inicio.hidden = true;
  else inicio.addEventListener('click', empezar);

  ponerEspera();
  pintarRonda();
  // cuando la escena 3D termina de cargar, se pinta lo que ya había
  addEventListener('e3d-listo', () => { pintarRonda(); pintarPublico(); });
  if (E3()) pintarPublico();
})();
