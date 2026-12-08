(() => {
  const $ = s => document.querySelector(s);
  const qs = new URLSearchParams(location.search);
  const escena = $('#escena');
  // Modo ligero: automático en iPhone/iPad (transmitir + juego a la vez es pesado). ?completo=1 lo quita, ?ligero=1 lo fuerza.
  const LIGERO = qs.has('ligero') || (!qs.has('completo') && /iPhone|iPad|iPod/.test(navigator.userAgent));
  if (LIGERO) document.documentElement.classList.add('ligero');
  let partVivas = 0;
  const inv = $('#invitado');
  const portero = $('#portero');
  const tarjeta = $('#tarjeta');
  const espera = ms => new Promise(r => setTimeout(r, ms));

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
  // Caja: cara de frente + tapa de arriba (más clara) + lado derecho (más oscuro)
  function caja(x, y, w, h, c, d = 12, extra = '') {
    return `<polygon points="${x},${y} ${x + d},${y - d} ${x + w + d},${y - d} ${x + w},${y}" fill="${tono2(c, 40)}"/>
      <polygon points="${x + w},${y} ${x + w + d},${y - d} ${x + w + d},${y + h - d} ${x + w},${y + h}" fill="${tono2(c, -45)}"/>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" ${extra}/>`;
  }

  const PIELES = ['#ffd9b8', '#f5c99b', '#e0ac69', '#c68642', '#8d5524', '#6b4226', '#ffe0cc', '#f8d64e'];
  const PELOS = ['#1c1209', '#3b2314', '#6b3e1f', '#c98a3e', '#f2d16b', '#e2522f', '#7b5cff', '#ff5ab4', '#2fd0c0', '#eeeeee'];
  const ROPAS = ['#ff4f8b', '#6a5acd', '#00b8a9', '#ffb300', '#4caf50', '#ef5350', '#29b6f6', '#ab47bc', '#ff7043', '#f5f5f5', '#2b2f3a', '#1e88e5'];
  const PANTALON = ['#1f2a44', '#3d3d4e', '#5b4636', '#2e5d8a', '#1b1b1b', '#7a2048', '#2e7d32'];

  function personaSVG(id) {
    const r = azar(hash(id));
    const p = a => a[Math.floor(r() * a.length)];
    const piel = p(PIELES), pelo = p(PELOS), ropa = p(ROPAS), pant = p(PANTALON);
    const zap = p(['#f5f5f5', '#1b1b1b', '#ff4f8b', '#ffb300', '#29b6f6']);
    const tipoPelo = Math.floor(r() * 7), acc = Math.floor(r() * 7), boca = Math.floor(r() * 4), detalle = Math.floor(r() * 4);

    // piernas y zapatos
    let s = caja(60, 262, 44, 92, pant) + caja(106, 262, 44, 92, pant)
      + caja(58, 338, 48, 22, zap, 10) + caja(104, 338, 48, 22, zap, 10);
    // brazo izquierdo (detrás), torso, brazo derecho
    s += caja(14, 162, 40, 74, ropa) + caja(14, 236, 40, 30, piel);
    s += caja(54, 160, 104, 106, ropa, 12, 'stroke="#0002" stroke-width="2"');
    if (detalle === 0) s += `<rect x="54" y="196" width="104" height="14" fill="#0002"/><rect x="54" y="224" width="104" height="14" fill="#0002"/>`;
    if (detalle === 1) s += `<text x="106" y="228" font-family="Bungee" font-size="44" text-anchor="middle" fill="#fff9">★</text>`;
    if (detalle === 2) s += `<rect x="54" y="248" width="104" height="14" fill="${tono2(pant, -20)}"/><rect x="98" y="248" width="16" height="14" fill="#e0b02a"/>`;
    if (detalle === 3) s += `<polygon points="84,160 106,196 128,160" fill="#fff6"/>`;
    s += caja(158, 162, 40, 74, ropa) + caja(158, 236, 40, 30, piel);

    // pelo largo por detrás
    if (tipoPelo === 2) s += caja(54, 70, 102, 112, pelo, 12);
    // cabeza
    s += caja(62, 66, 88, 92, piel, 14);
    // pelo / gorros
    if (tipoPelo === 0) s += caja(58, 56, 96, 24, pelo, 14);
    if (tipoPelo === 1) s += caja(50, 40, 112, 44, pelo, 16);                       // afro cuadrado
    if (tipoPelo === 2) s += caja(58, 56, 96, 22, pelo, 14);
    if (tipoPelo === 3) s += caja(58, 58, 96, 18, pelo, 14) + caja(90, 26, 32, 34, pelo, 10);   // cresta
    if (tipoPelo === 4) s += caja(58, 50, 96, 30, ropa === '#f5f5f5' ? '#e53935' : ropa, 14) + caja(120, 70, 56, 10, tono2(ropa, -30), 8); // gorra
    if (tipoPelo === 5) s += caja(58, 56, 96, 20, pelo, 14) + caja(58, 74, 14, 56, pelo, 6) + caja(140, 74, 12, 56, pelo, 6);
    if (tipoPelo === 6) s += caja(60, 44, 92, 36, '#2b2f3a', 14) + `<rect x="60" y="72" width="92" height="8" fill="#ff4f8b"/>`; // gorro

    // cara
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
    if (acc === 1) s += caja(50, 92, 14, 34, '#ff4f8b', 6) + caja(148, 92, 14, 34, '#ff4f8b', 6) + `<rect x="60" y="48" width="94" height="8" fill="#222"/>`; // audífonos
    if (acc === 2) s += caja(116, 42, 18, 16, '#ff4f8b', 6) + caja(134, 38, 18, 24, '#ff4f8b', 6);  // lazo
    if (acc === 3) s += `<rect x="96" y="210" width="18" height="18" fill="#ffd23f" transform="rotate(45 105 219)"/><path d="M86 166 L105 210 L124 166" fill="none" stroke="#ffd23f" stroke-width="4"/>`; // cadena

    return `<svg viewBox="0 0 210 380"><ellipse cx="108" cy="366" rx="80" ry="11" fill="#0007"/>${s}</svg>`;
  }

  const porteroSVG = `<svg viewBox="0 0 300 560">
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
      <rect x="124" y="150" width="52" height="7" fill="#3a2214"/>
      <rect x="214" y="104" width="12" height="20" fill="#111"/>
      <path d="M220 124 q10 30 -4 60" fill="none" stroke="#111" stroke-width="5"/>
    </g>
    <g class="burbuja-piensa">
      <rect x="244" y="12" width="14" height="14" fill="#fff"/><rect x="262" y="-12" width="20" height="20" fill="#fff"/>
      <rect x="226" y="-86" width="112" height="64" rx="10" fill="#fff"/>
      <text x="282" y="-42" font-family="Bungee" font-size="34" text-anchor="middle" fill="#2a1640">...</text>
    </g>
  </svg>`;
  portero.innerHTML = porteroSVG;

  // ---------- Sonidos (sin archivos) ----------
  let ac = null;
  function tono(f, dur, tipo = 'sine', vol = .15, delay = 0, fFin) {
    if (!ac) return;
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t); if (fFin) o.frequency.exponentialRampToValueAtTime(fFin, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + .05);
  }
  // ---------- Música de afuera: piano original en bucle (compuesto para el juego) ----------
  const musica = (() => {
    const midi = n => 440 * Math.pow(2, (n - 69) / 12);
    // ===== Afuera: piano original (Am – F – C – E), 92 BPM, en octavos =====
    const OCTAVO = 60 / 92 / 2;
    const COMPASES = [
      { ac: [57, 60, 64], bajo: 45, mel: { 0: 76, 3: 74, 4: 72, 6: 71 } },
      { ac: [53, 57, 60], bajo: 41, mel: { 0: 69, 2: 72, 4: 77 } },
      { ac: [55, 60, 64], bajo: 48, mel: { 0: 76, 3: 79, 4: 76, 6: 74 } },
      { ac: [56, 59, 64], bajo: 40, mel: { 0: 71, 2: 68, 4: 71, 6: 76 } },
    ];
    const ARP = [0, 1, 2, 3, 2, 1, 2, 3];
    // ===== Pista: dance original (Am – F – C – G), 124 BPM, en semicorcheas =====
    const SEMI = 60 / 124 / 4;
    const PISTA = [
      { ac: [57, 60, 64], raiz: 33 }, { ac: [53, 57, 60], raiz: 29 },
      { ac: [55, 60, 64], raiz: 36 }, { ac: [55, 59, 62], raiz: 31 },
    ];
    const VOL_PIANO = .16, VOL_PISTA = .11;
    let busPiano = null, busPista = null, ruido = null, paso = 0, proximo = 0, timer = null;
    let afuera = true, hablando = false, activa = false;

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
      const ciclo = Math.floor(i / 32), c = COMPASES[Math.floor(i / 8) % 4], s = i % 8;
      const ton = ARP[s] === 3 ? c.ac[0] + 12 : c.ac[ARP[s]];
      nota(ton + 12, t, 1.1, s % 2 ? .18 : .26);
      if (s === 0 || s === 4) nota(c.bajo, t, 1.8, .32);
      if (ciclo % 2 === 1 && c.mel[s]) nota(c.mel[s], t, 1.4, .3);
    }

    // --- instrumentos de la pista ---
    function env(g, t, vol, dur) { g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); }
    function bombo(t) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + .12);
      env(g, t, 1, .32); o.connect(g); g.connect(busPista); o.start(t); o.stop(t + .35);
    }
    function golpeRuido(t, tipo, frec, vol, dur) {
      const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      src.buffer = ruido; f.type = tipo; f.frequency.value = frec;
      env(g, t, vol, dur); src.connect(f); f.connect(g); g.connect(busPista); src.start(t); src.stop(t + dur + .02);
    }
    function bajoPista(n, t) {
      const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
      o.type = 'sawtooth'; o.frequency.value = midi(n); f.type = 'lowpass'; f.frequency.value = 520;
      env(g, t, .42, .2); o.connect(f); f.connect(g); g.connect(busPista); o.start(t); o.stop(t + .22);
    }
    function acorde(notas, t, dur) {
      const f = ac.createBiquadFilter(), g = ac.createGain();
      f.type = 'lowpass'; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(700, t + dur);
      env(g, t, .14, dur); f.connect(g); g.connect(busPista);
      notas.forEach(n => { const o = ac.createOscillator(); o.type = 'square'; o.frequency.value = midi(n + 12); o.connect(f); o.start(t); o.stop(t + dur + .02); });
    }
    function pasoPista(i, t) {
      const s = i % 16, c = PISTA[Math.floor(i / 16) % 4], vuelta = Math.floor(i / 64);
      if (s % 4 === 0) bombo(t);                                   // bombo en cada tiempo
      if (s === 4 || s === 12) golpeRuido(t, 'bandpass', 1500, .5, .16); // palmas
      if (s % 4 === 2) golpeRuido(t, 'highpass', 7000, .22, .05);  // charles a contratiempo
      if (s % 4 === 2 || s === 15) bajoPista(c.raiz + (s === 15 ? 12 : 0), t);
      if (s === 3 || s === 10 || (vuelta % 2 && s === 14)) acorde(c.ac, t, .18);
    }

    function programar() {
      const dur = afuera ? OCTAVO : SEMI;
      while (proximo < ac.currentTime + .4) { (afuera ? pasoPiano : pasoPista)(paso++, proximo); proximo += dur; }
    }
    function volumen() {
      if (!busPiano) return;
      const k = hablando ? .35 : 1, t = ac.currentTime;
      busPiano.gain.setTargetAtTime(afuera ? VOL_PIANO * k : 0, t, .3);
      busPista.gain.setTargetAtTime(afuera ? 0 : VOL_PISTA * (hablando ? .3 : 1), t, .3);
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
        proximo = ac.currentTime + .1; timer = setInterval(programar, 120); volumen();
      },
      afuera(si) {
        if (si === afuera) return;
        afuera = si; paso = 0;
        if (ac) proximo = Math.max(proximo, ac.currentTime + .05);
        volumen();
      },
      hablando(si) { hablando = si; volumen(); },
    };
  })();

  const sonido = {
    si:() => { tono(660, .15, 'triangle', .2); tono(990, .3, 'triangle', .2, .12); },
    no: () => { tono(150, .45, 'sawtooth', .12); tono(110, .45, 'square', .06); },
    sello: () => tono(120, .18, 'sine', .4, 0, 50),
    vip: () => [523, 659, 784, 1046].forEach((f, i) => tono(f, .25, 'triangle', .16, i * .08)),
    pop: () => tono(500, .08, 'sine', .12, 0, 900),
    fiesta: () => [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tono(f, .3, 'square', .07, i * .07)),
  };

  // ---------- Voz del portero (gratis, del navegador) ----------
  let vozOn = false;
  function elegirVoz(lang) {
    const voces = speechSynthesis.getVoices();
    const base = lang.slice(0, 2);
    return voces.find(v => v.lang === lang && /male|hombre|jorge|diego|juan|carlos|pablo|daniel|alex|guy/i.test(v.name))
      || voces.find(v => v.lang === lang) || voces.find(v => v.lang.startsWith(base)) || null;
  }
  // Voz natural del servidor; si falla, usa la del navegador
  const audioVoz = new Audio(); audioVoz.preload = 'auto';
  function hablaNatural(limpio, lang) {
    return new Promise((res, mal) => {
      audioVoz.onended = res; audioVoz.onerror = () => mal(new Error('audio'));
      audioVoz.src = 'voz?l=' + (lang === 'en' ? 'en' : 'es') + '&t=' + encodeURIComponent(limpio);
      audioVoz.play().catch(mal);
    });
  }
  function habla(texto, lang) {
    if (!vozOn) return Promise.resolve();
    const limpio = texto.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}«»"]/gu, '').trim();
    if (!limpio) return Promise.resolve();
    musica.hablando(true);
    const fin = () => musica.hablando(false);
    // Solo voz natural. La robótica solo si se pide con ?robot
    const p = hablaNatural(limpio, lang).catch(e => { console.warn('voz natural falló', e); if (qs.has('robot')) return hablaRobot(limpio, lang); });
    return p.then(fin, fin);
  }
  function hablaRobot(limpio, lang) {
    if (!('speechSynthesis' in window)) return Promise.resolve();
    return new Promise(res => {
      const u = new SpeechSynthesisUtterance(limpio);
      u.lang = lang === 'en' ? 'en-US' : 'es-MX';
      const v = elegirVoz(u.lang); if (v) u.voice = v;
      u.rate = 1; u.pitch = .95; u.onend = res; u.onerror = res;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    });
  }

  // ---------- Estado del juego ----------
  const fila = [];
  const ultimos = new Map();
  const ranking = new Map();
  const reglas = [];
  let actual = null, ocupado = false;
  let adentro = 0, rebotados = 0, energia = 0, enFiesta = false, dueno = null;
  const META_LIKES = 300;

  const nombreDe = u => Portero.corta(u.nombre || 'alguien', 18);

  function pintarFila() {
    const cont = $('#fila-lista'); cont.innerHTML = '';
    fila.slice(0, 6).forEach(e => {
      const c = document.createElement('div');
      c.className = 'chip' + (e.vip ? ' vip' : '');
      c.textContent = (e.estrella ? '⭐ ' : e.vip ? '🎁 ' : '') + nombreDe(e.usuario);
      cont.appendChild(c);
    });
    if (fila.length > 6) { const m = document.createElement('div'); m.className = 'chip mas'; m.textContent = `+${fila.length - 6}`; cont.appendChild(m); }
    if (!fila.length) { const m = document.createElement('div'); m.className = 'chip mas'; m.textContent = 'vacía · ¡comenta!'; cont.appendChild(m); }
  }

  function encolar(e) {
    const id = e.usuario.id;
    if (actual && actual.usuario.id === id) return;
    const ya = fila.find(x => x.usuario.id === id);
    if (ya) {
      if (e.vip && !ya.vip) { ya.vip = true; ya.estrella = e.estrella; fila.splice(fila.indexOf(ya), 1); meterVip(ya); }
      else if (e.estrella) ya.estrella = true;
      else if (Portero && /^(en esta fiesta|in this party)/i.test(e.texto)) ya.texto = e.texto;
    } else if (e.vip) meterVip(e);
    else fila.push(e);
    while (fila.length > 30) {
      const i = fila.map(x => x.vip).lastIndexOf(false);
      if (i < 0) break; fila.splice(i, 1);
    }
    pintarFila();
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
      timerSalon = setTimeout(() => { if (!ocupado && !fila.length) verSalon(); }, 5000);
      return;
    }
    clearTimeout(timerSalon);
    ocupado = true;
    actual = fila.shift(); pintarFila();
    try { await atender(actual); } catch (err) { console.error(err); }
    actual = null; ocupado = false;
    setTimeout(siguiente, 150);
  }

  function ponerEspera() {
    tarjeta.className = 'vacia';
    $('#r-texto').textContent = 'Esperando al próximo… ¡Comenta para entrar!';
    $('#respuesta').className = '';
  }

  function mostrarTarjeta(e, dec) {
    tarjeta.className = ''; void tarjeta.offsetWidth;
    tarjeta.className = 'entra' + (e.vip ? ' vip' : '') + (e.estrella ? ' estrella' : '');
    $('#t-pase').textContent = e.estrella ? '⭐ ESTRELLA' : e.vip ? '🎁 VIP' : Portero.idioma(e.texto) === 'en' && /^\s*(in this|at this)/i.test(e.texto) ? '📜 NEW RULE'
      : /^\s*(en esta fiesta|en la fiesta|aqu[ií] todos)/i.test(e.texto) ? '📜 NUEVA REGLA' : 'GENERAL';
    if (e.vip && e.regaloImg) { const pi = document.createElement('img'); pi.src = e.regaloImg; pi.referrerPolicy = 'no-referrer'; $('#t-pase').prepend(pi); }
    $('#t-nombre').textContent = e.usuario.nombre || 'alguien';
    $('#t-motivo').textContent = '«' + Portero.corta(e.texto, 90) + '»';
    const img = $('#t-foto');
    img.onerror = () => img.removeAttribute('src');
    if (e.usuario.foto) img.src = e.usuario.foto; else img.removeAttribute('src');
    $('#t-inicial').textContent = (e.usuario.nombre || '?').trim().charAt(0).toUpperCase();
    const s = $('#sello'); s.className = ''; s.textContent = '';
  }

  const CUERDA_CERRADA = 'M30 40 Q170 120 310 40', CUERDA_ABIERTA = 'M30 40 Q40 110 60 140';

  async function atender(e) {
    const rapido = fila.length > 8 ? .6 : 1;
    const T = ms => espera(ms * rapido);
    if (salonVisible) { salirSalon(); await espera(650); }
    const dec = Portero.decidir(e);

    // entra el invitado caminando
    inv.innerHTML = `<div class="g" style="width:100%;height:100%">${personaSVG(e.usuario.id)}</div>`;
    const et = document.createElement('div'); et.className = 'etiqueta'; et.textContent = nombreDe(e.usuario); inv.appendChild(et);
    inv.style.transition = 'none';
    Object.assign(inv.style, { left: '-260px', top: '1060px', transform: 'none', opacity: '1' });
    inv.className = 'camina' + (e.vip ? ' vip' : '');
    void inv.offsetWidth; inv.style.transition = '';
    inv.style.left = '150px';
    if (e.estrella) escena.classList.add('estrella-on');
    mostrarTarjeta(e, dec); sonido.pop();
    $('#respuesta').className = '';
    $('#r-texto').textContent = e.vip ? '🎁 ¡Llegó alguien VIP!' : '🤔 A ver, a ver…';

    await T(950);
    inv.classList.remove('camina');
    portero.className = 'piensa';
    await T(e.vip ? 700 : 1300);

    // veredicto
    portero.className = dec.aceptado ? 'si' : 'no';
    const s = $('#sello');
    s.textContent = dec.aceptado ? (dec.idioma === 'en' ? 'IN!' : 'PASA') : (dec.idioma === 'en' ? 'NOPE' : 'NO PASA');
    s.className = (dec.aceptado ? 'si' : 'no') + ' ver';
    sonido.sello(); setTimeout(() => (dec.aceptado ? sonido.si() : sonido.no()), 150);
    const resp = $('#respuesta');
    resp.className = (dec.aceptado ? 'si' : 'no') + ' pop';
    $('#r-texto').textContent = dec.texto;

    if (dec.aceptado) {
      adentro++; $('#adentro').textContent = adentro;
      meterDentro(e);
      if (dec.regla) agregarRegla(e, dec);
      if (dec.efecto) lanzarEfecto(dec.efecto, dec.idioma);
    } else { rebotados++; $('#rebotados').textContent = rebotados; }

    await Promise.all([T(1900), Promise.race([habla(dec.texto, dec.idioma), espera(6500)])]);

    if (dec.aceptado) {
      $('#cuerda-path').setAttribute('d', CUERDA_ABIERTA);
      $('#puerta').classList.add('abierta');
      inv.className = 'camina' + (e.vip ? ' vip' : '');
      inv.style.left = '435px';
      await T(800);
      Object.assign(inv.style, { top: '990px', transform: 'scale(.6)', opacity: '0' });
      await T(900);
      $('#puerta').classList.remove('abierta');
      $('#cuerda-path').setAttribute('d', CUERDA_CERRADA);
    } else {
      inv.className = 'camina triste';
      inv.querySelector('.g').style.transform = 'scaleX(-1)';
      inv.style.left = '-320px';
      await T(1000);
    }
    portero.className = '';
    escena.classList.remove('estrella-on');
    const toca8 = dec.aceptado && adentro % 8 === 0;
    if (toca8 || pendientes.length >= 3) {
      verSalon(toca8 ? `¡Mira cómo está la fiesta! Ya van ${adentro} adentro 🎉` : '💬 Mientras tanto, adentro…');
      await espera(Math.max(5500, pendientes.length * 1000 + 1500));
      if (fila.length) { salirSalon(); await espera(650); }
    }
  }

  // ---------- Salón de adentro (interactivo) ----------
  // Los que ya entraron no vuelven a la fila: si comentan, su muñeco reacciona adentro.
  const dentro = [];              // { usuario, vip, monedas } — el más nuevo primero
  const elems = new Map();        // id -> div del bailarín (solo mientras el salón se ve)
  const pendientes = [];          // lo que pasó adentro mientras se veía la puerta
  let salonVisible = false, timerSalon = null, nuevoId = null, reproduciendo = false;
  (() => { const p = $('#pista'); for (let i = 0; i < 60; i++) { const d = document.createElement('div'); d.style.animationDelay = (-Math.random() * 1.2).toFixed(2) + 's'; p.appendChild(d); } })();
  $('#dj').innerHTML = personaSVG('dj-de-la-fiesta-7');

  const estaDentro = id => dentro.some(x => x.usuario.id === id);
  function rey() { let r = null; dentro.forEach(x => { if (x.monedas > 0 && (!r || x.monedas > r.monedas)) r = x; }); return r; }

  function meterDentro(e) {
    const i = dentro.findIndex(x => x.usuario.id === e.usuario.id);
    const antes = i >= 0 ? dentro.splice(i, 1)[0] : null;
    const r = ranking.get(e.usuario.id);
    dentro.unshift({ usuario: e.usuario, vip: !!e.vip || !!(antes && antes.vip), monedas: r ? r.monedas : 0 });
    while (dentro.length > (LIGERO ? 9 : 15)) {
      const R = rey(); const k = dentro.map(x => x !== R).lastIndexOf(true);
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

  // 3 filas: atrás chiquitos, adelante grandes. El rey de la pista va adelante en el centro.
  const FILAS = [{ top: 545, escala: .82 }, { top: 395, escala: .64 }, { top: 285, escala: .5 }];
  function pintarSalon() {
    const cont = $('#bailarines'); cont.innerHTML = ''; elems.clear();
    $('#salon-cuenta').textContent = adentro ? `${adentro} ${adentro === 1 ? 'persona ha' : 'personas han'} entrado` : '';
    if (!dentro.length) { const v = document.createElement('div'); v.className = 'vacio'; v.textContent = 'Nadie ha entrado todavía 😢 ¡Comenta!'; cont.appendChild(v); return; }
    const R = rey();
    let orden = dentro.slice();
    if (R) { orden = orden.filter(x => x !== R); orden.splice(Math.min(2, orden.length), 0, R); }
    [orden.slice(0, 5), orden.slice(5, 10), orden.slice(10, 15)].forEach((lista, f) => {
      const { top, escala } = FILAS[f];
      const ancho = 210 * escala, hueco = (1080 - lista.length * ancho) / (lista.length + 1);
      lista.forEach((x, k) => {
        let left = hueco + k * (ancho + hueco);
        if (f >= 1) {
          // filas de atrás: mitad a cada lado, el centro queda para la cabina del DJ
          const izq = Math.ceil(lista.length / 2), enIzq = k < izq;
          const n = enIzq ? izq : lista.length - izq, idx = enIzq ? k : k - izq;
          left = (enIzq ? 20 : 720) + (n === 1 ? (340 - ancho) / 2 : idx * (340 - ancho) / (n - 1));
        }
        const esRey = x === R;
        if (esRey) { const fo = document.createElement('div'); fo.className = 'foco'; fo.style.left = (left + ancho / 2 - 160) + 'px'; cont.appendChild(fo); }
        const b = document.createElement('div');
        b.className = 'bailarin' + (x.vip ? ' vip' : '') + (esRey ? ' rey' : '') + (x.usuario.id === nuevoId ? ' nuevo' : '');
        Object.assign(b.style, { left: left + 'px', top: top + 'px', transform: `scale(${escala})`, transformOrigin: '0 0', zIndex: 10 - f + (esRey ? 1 : 0) });
        b.dataset.cx = left + ancho / 2; b.dataset.cy = top + 20; b.dataset.escala = escala;
        const mov = document.createElement('div'); mov.className = 'mov';
        const cu = document.createElement('div'); cu.className = 'cuerpo'; cu.innerHTML = personaSVG(x.usuario.id);
        cu.style.animationDelay = (-Math.random()).toFixed(2) + 's';
        cu.style.animationDuration = (.38 + Math.random() * .25).toFixed(2) + 's';
        mov.appendChild(cu);
        const n = document.createElement('div'); n.className = 'nombre'; n.textContent = (esRey ? '👑 ' : '') + nombreDe(x.usuario);
        b.append(n, mov); cont.appendChild(b);
        elems.set(x.usuario.id, b);
      });
    });
    nuevoId = null;
  }

  // Partículas (emojis o imagen de regalo) dentro del salón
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

  // Un bailarín hace algo: globo con lo que escribió + paso de baile + emojis
  function hacer(id, texto, tipoForzado) {
    const b = elems.get(id); if (!b) return;
    const m = tipoForzado ? (MOVS.find(x => x.tipo === tipoForzado) || movDe(texto)) : movDe(texto);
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
    aviso(`💃 ${nombreDe(u)} (adentro): ${Portero.corta(texto, 30)}`);
    if (!ocupado && !fila.length) verSalon();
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
    for (let i = 0; i < 16; i++) setTimeout(() => particula(img || '🎁', Math.random() * 1020, -90, 'cae', 2200 + Math.random() * 1500), i * 90);
  }

  // Likes: corazones que salen de los bailarines
  let ultimoCorazon = 0;
  function corazonesAdentro() {
    if (!salonVisible || !elems.size || Date.now() - ultimoCorazon < 350) return;
    ultimoCorazon = Date.now();
    const lista = [...elems.values()], b = lista[Math.floor(Math.random() * lista.length)];
    particula(['❤️', '💖', '💗', '🩷'][Math.floor(Math.random() * 4)], Number(b.dataset.cx) - 20, Number(b.dataset.cy), 'sube', 1800);
  }

  // El DJ habla
  function djDice(texto, hablar) {
    const g = $('#dj-globo'); g.textContent = '🎧 ' + texto;
    g.className = ''; void g.offsetWidth; g.className = 'ver';
    if (hablar && !ocupado) habla(texto, 'es');
  }
  setInterval(() => {
    if (!salonVisible || !dentro.length) return;
    const R = rey(), x = dentro[Math.floor(Math.random() * dentro.length)];
    const frases = [
      R ? `¡Esta va dedicada a ${nombreDe(R.usuario)}, el rey de la pista! 👑` : null,
      `¡Saludos a ${nombreDe(x.usuario)}! 🙌`,
      '¡Los de adentro, escriban BAILA, SALTA o GIRA!',
      '¡Los de afuera, comenten para entrar!',
      `¡Que suba esa energía! ❤️ Dale like`,
      R ? null : '¡El que mande un regalo es el rey de la pista! 👑',
    ].filter(Boolean);
    djDice(frases[Math.floor(Math.random() * frases.length)], true);
  }, 9000);

  function verSalon(texto) {
    pintarSalon();
    $('#salon').classList.add('ver'); salonVisible = true; musica.afuera(false);
    tarjeta.className = 'vacia';
    $('#respuesta').className = '';
    $('#r-texto').textContent = texto || '¡Así está la fiesta adentro! 🎉 Comenta para entrar';
    setTimeout(reproducirPendientes, 700);
  }
  function salirSalon() { $('#salon').classList.remove('ver'); salonVisible = false; musica.afuera(true); }

  // ---------- Reglas ----------
  function agregarRegla(e, dec) {
    const texto = e.texto.replace(/^\s*(en\s+esta\s+fiesta|en\s+la\s+fiesta|in\s+this\s+(party|club)|at\s+this\s+party)[\s,:]*/i, '');
    reglas.unshift({ texto: Portero.corta(texto || e.texto, 70), nombre: nombreDe(e.usuario) });
    if (reglas.length > 3) reglas.pop();
    const ol = $('#lista-reglas'); ol.innerHTML = '';
    reglas.forEach((r, i) => {
      const li = document.createElement('li'); if (i === 0) li.className = 'nueva';
      li.textContent = r.texto.charAt(0).toUpperCase() + r.texto.slice(1);
      const sm = document.createElement('small'); sm.textContent = '— ' + r.nombre; li.appendChild(sm);
      ol.appendChild(li);
    });
  }

  // ---------- Efectos de las reglas ----------
  const efectosActivos = new Map();
  function lanzarEfecto(ef, lang) {
    aviso(`${ef.emoji} ${lang === 'en' ? 'Now there is ' + ef.nombre.en + '!' : '¡Ahora hay ' + ef.nombre.es + '!'}`, 'grande');
    if (efectosActivos.has(ef.id)) clearInterval(efectosActivos.get(ef.id).int);
    const capa = $('#efectos');
    const dur = 25000, inicio = Date.now();
    const crear = (clase, estilo, ms) => {
      const d = document.createElement('div'); d.className = 'fx ' + clase; d.textContent = ef.emoji;
      Object.assign(d.style, estilo, { animationDuration: ms + 'ms' });
      d.addEventListener('animationend', () => d.remove()); capa.appendChild(d);
    };
    let cada = 300, fn;
    if (ef.modo === 'caminar') { cada = 1500; fn = () => crear(Math.random() < .5 ? 'caminar' : 'caminar alreves', { top: (1290 + Math.random() * 130) + 'px', fontSize: (70 + Math.random() * 40) + 'px' }, 6000 + Math.random() * 3000); }
    if (ef.modo === 'llover') { cada = 260; fn = () => crear('llover', { left: Math.random() * 1040 + 'px', fontSize: (50 + Math.random() * 50) + 'px' }, 3000 + Math.random() * 2000); }
    if (ef.modo === 'lluvia') { cada = 70; fn = () => crear('lluvia', { left: Math.random() * 1070 + 'px' }, 1400 + Math.random() * 800); }
    if (ef.modo === 'subir') { cada = 380; fn = () => crear('subir', { left: Math.random() * 1000 + 'px', fontSize: (60 + Math.random() * 50) + 'px' }, 5000 + Math.random() * 2500); }
    if (ef.modo === 'baile') {
      escena.classList.add('bailando');
      const bola = document.createElement('div'); bola.className = 'fx bola'; bola.textContent = '🪩'; capa.appendChild(bola);
      setTimeout(() => { escena.classList.remove('bailando'); bola.remove(); }, 20000);
      return;
    }
    const int = setInterval(() => { if (Date.now() - inicio > dur) { clearInterval(int); efectosActivos.delete(ef.id); return; } fn(); }, cada);
    efectosActivos.set(ef.id, { int });
    fn();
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

  // ---------- Likes y energía ----------
  function likes(n) {
    corazonesAdentro();
    if (enFiesta) return;
    energia = Math.min(META_LIKES, energia + n);
    $('#energia').style.width = (energia / META_LIKES * 100) + '%';
    if (energia >= META_LIKES) fiesta();
  }
  function fiesta() {
    enFiesta = true; energia = 0;
    escena.classList.add('fiesta'); sonido.fiesta();
    if (!ocupado) verSalon('🔥 ¡SE PRENDIÓ LA FIESTA! 🔥');
    aviso('🔥 ¡SE PRENDIÓ LA FIESTA! 🔥', 'grande');
    setTimeout(() => { escena.classList.remove('fiesta'); enFiesta = false; $('#energia').style.width = '0%'; }, 15000);
  }
  setInterval(() => { if (!enFiesta && energia > 0) { energia = Math.max(0, energia - 4); $('#energia').style.width = (energia / META_LIKES * 100) + '%'; } }, 5000);

  // ---------- Regalos ----------
  function pintarVIP() {
    const top = [...ranking.values()].sort((a, b) => b.monedas - a.monedas).slice(0, 3);
    const ol = $('#lista-vip'); ol.innerHTML = '';
    top.forEach((r, i) => {
      const li = document.createElement('li');
      const a = document.createElement('span'); a.textContent = ['🥇', '🥈', '🥉'][i] + ' ' + nombreDe(r.usuario);
      const b = document.createElement('b'); b.textContent = '🪙 ' + r.monedas;
      li.append(a, b); ol.appendChild(li);
    });
    $('#dueno').textContent = dueno ? '👑 Dueño: ' + nombreDe(dueno) : '';
  }
  function regalo(ev) {
    const u = ev.usuario, m = Number(ev.monedas) || 1;
    const r = ranking.get(u.id) || { usuario: u, monedas: 0 };
    r.monedas += m; r.usuario = u; ranking.set(u.id, r);
    const img = ev.imagen || (listaRegalos.find(g => g.nombre === ev.regalo) || {}).imagen || '';
    aviso(`${img ? '' : '🎁 '}${nombreDe(u)} mandó ${traducir(ev.regalo || 'un regalo')}${ev.cantidad > 1 ? ' x' + ev.cantidad : ''}`, 'oro', img);
    sonido.vip();
    if (m >= 100) {
      dueno = u;
      const lang = Portero.idioma(ultimos.get(u.id) || '');
      aviso(Portero.rellena(Portero.R[lang].dueno, nombreDe(u), ''), 'grande');
    }
    pintarVIP();
    const d = dentro.find(x => x.usuario.id === u.id);
    if (d) {
      const reyAntes = rey();
      d.monedas = r.monedas; d.vip = true;
      if (salonVisible && rey() !== reyAntes) { pintarSalon(); djDice(`¡${nombreDe(u)} es el nuevo rey de la pista! 👑`, true); }
      accionAdentro(u, `🎁 ¡${traducir(ev.regalo || 'Regalo')} para todos!`, 'baila', img || '🎁');
      return;
    }
    encolar({ usuario: u, texto: ultimos.get(u.id) || '🎁 Traigo regalo', vip: true, estrella: m >= 30, regaloImg: img });
  }

  // ---------- Imágenes reales de los regalos de TikTok ----------
  let listaRegalos = [];
  const NOMBRES_ES = { 'Rose': 'Rosa', 'Doughnut': 'Rosquilla', 'Game Controller': 'Control Retro', 'Finger Heart': 'Corazón con dedos',
    'Confetti': 'Confeti', 'Hand Hearts': 'Corazones', 'Ice Cream Cone': 'Cono de helado', 'Heart Me': 'Quiéreme', 'Perfume': 'Perfume' };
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
    if (ev.tipo === 'estado') { $('#estado').textContent = (ev.conectado ? '🟢 ' : '⚪ ') + ev.mensaje; return; }
    if (!ev.usuario) return;
    if (ev.tipo === 'comentario') {
      const texto = String(ev.texto || '').slice(0, 200);
      ultimos.set(ev.usuario.id, texto);
      if (estaDentro(ev.usuario.id) && !Portero.esRegla(texto) && MOVS.some(m => m.re.test(texto))) { accionAdentro(ev.usuario, texto); return; }
      encolar({ usuario: ev.usuario, texto });
    } else if (ev.tipo === 'regalo') regalo(ev);
    else if (ev.tipo === 'like') likes(Number(ev.cantidad) || 1);
    else if (ev.tipo === 'seguir') aviso(`➕ ${nombreDe(ev.usuario)} ahora sigue la fiesta ❤️`);
    else if (ev.tipo === 'compartir') aviso(`🔁 ${nombreDe(ev.usuario)} compartió el live`);
  }

  // ---------- Conexión con el servidor ----------
  let ws = null;
  function conectar() {
    if (!location.host) return;
    ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
    ws.onmessage = m => { try { manejar(JSON.parse(m.data)); } catch { } };
    ws.onclose = () => { $('#estado').textContent = '🔴 Sin servidor (reintentando)'; setTimeout(conectar, 3000); };
  }
  conectar();
  // En Render gratis el servidor se duerme si pasan 15 min sin visitas: el juego abierto lo mantiene despierto
  if (location.host) setInterval(() => fetch('salud', { cache: 'no-store' }).catch(() => { }), 4 * 60 * 1000);

  // ---------- Modo demo (sin live) ----------
  const DEMO_NOMBRES = ['Valeria', 'xX_Gamer_Xx', 'Luisito22', 'Camila💖', 'Jhon_Rd', 'AnaPau', 'dylan.tv', 'Mariangel', 'el_brayan', 'Sofi', 'KevinPro', 'yeraldin', 'Teo', 'Kira🌸', 'chamo.vzla', 'RahAndre', 'nico_ok'];
  const DEMO_TEXTOS = [
    'En esta fiesta todos tienen un perro', 'Quiero entrar porque soy el mejor bailando', 'Traigo arepas para todos', 'hola',
    'En esta fiesta llueve pizza', 'In this party everyone dances', 'I bring free food for everyone', 'Soy primo del DJ, déjame pasar',
    'En esta fiesta todos son millonarios', 'Vine a buscar a mi crush', 'Let me in, I know the owner', 'En esta fiesta nieva',
    'Mi mamá me dio permiso hasta las 12', 'Es mi cumpleaños 🎂', 'In this party there are cats everywhere', 'Vengo en nombre del pueblo',
    'Porque sé hacer el moonwalk', 'En esta fiesta suena reggaeton toda la noche',
    'baila!!', 'SALTA', 'gira gira 🌀', 'te amo DJ ❤️', 'fuego 🔥🔥', 'qué buena fiesta jajaja', 'dance dance',
  ];
  function eventoDemo() {
    const nombre = DEMO_NOMBRES[Math.floor(Math.random() * DEMO_NOMBRES.length)];
    const usuario = { id: nombre, nombre, foto: '' };
    const r = Math.random();
    if (r < .62) manejar({ tipo: 'comentario', usuario, texto: DEMO_TEXTOS[Math.floor(Math.random() * DEMO_TEXTOS.length)] });
    else if (r < .74) manejar({ tipo: 'regalo', usuario, regalo: ['Rosa', 'Rosquilla', 'GG', 'Control Retro'][Math.floor(Math.random() * 4)], monedas: [1, 1, 1, 30, 100][Math.floor(Math.random() * 5)], cantidad: 1 });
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
    if (!qs.has('mudo')) { vozOn = true; if ('speechSynthesis' in window) speechSynthesis.speak(new SpeechSynthesisUtterance(' ')); habla('¡La puerta está abierta! Comenta para entrar a la fiesta.', 'es'); }
    try { await navigator.wakeLock?.request('screen'); } catch { }
  }
  if (qs.has('auto')) inicio.hidden = true;
  else inicio.addEventListener('click', empezar);

  pintarFila(); ponerEspera();
})();
