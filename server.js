// Portero de fiesta — servidor
// Lee el chat, regalos, likes y seguidores de un LIVE de TikTok y los manda al juego (navegador) por WebSocket.
//
// Uso:
//   node server.js tu_usuario      -> se conecta a tu live (tiene que estar en vivo)
//   node server.js                 -> solo sirve el juego (usa ?demo=1 para probar sin live)
//
// En la nube (Hugging Face) se configura con variables:
//   TIKTOK_USUARIO  tu @ de TikTok
//   CLAVE_PANEL     clave para usar el panel de pruebas (?panel=1&clave=...)

const http = require('http');
const os = require('os');
const path = require('path');
const express = require('express');
const { WebSocketServer } = require('ws');

const PORT = Number(process.env.PORT) || 3000;
const usuario = (process.argv.slice(2).find(a => !a.startsWith('--')) || process.env.TIKTOK_USUARIO || '').replace('@', '').trim();
const CLAVE_PANEL = process.env.CLAVE_PANEL || '';

const app = express();
app.use(express.static(path.join(__dirname, 'public'), { maxAge: 0 }));
app.get('/salud', (_, res) => res.json({ ok: true, ...estado }));

// ---------- Voz natural (voces neurales gratis de Microsoft Edge) ----------
const VOCES = { es: process.env.VOZ_ES || 'es-VE-SebastianNeural', en: process.env.VOZ_EN || 'en-US-AndrewNeural' };
const cacheVoz = new Map();
function generarVoz(texto, lang) {
  const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');
  return new Promise(async (ok, mal) => {
    try {
      const tts = new MsEdgeTTS();
      await tts.setMetadata(VOCES[lang] || VOCES.es, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
      const r = tts.toStream(texto); const s = r.audioStream || r; const trozos = [];
      const t = setTimeout(() => mal(new Error('tiempo')), 12000);
      s.on('data', c => trozos.push(c));
      s.on('end', () => { clearTimeout(t); try { tts.close?.(); } catch { } ok(Buffer.concat(trozos)); });
      s.on('error', e => { clearTimeout(t); mal(e); });
    } catch (e) { mal(e); }
  });
}
app.get('/voz', async (req, res) => {
  const texto = String(req.query.t || '').slice(0, 300).trim();
  const lang = req.query.l === 'en' ? 'en' : 'es';
  if (!texto) return res.status(400).end();
  const clave = lang + '|' + texto;
  try {
    let mp3 = cacheVoz.get(clave);
    if (!mp3) {
      mp3 = await generarVoz(texto, lang);
      if (!mp3.length) throw new Error('vacío');
      cacheVoz.set(clave, mp3);
      if (cacheVoz.size > 300) cacheVoz.delete(cacheVoz.keys().next().value);
    }
    res.set({ 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=86400' }).send(mp3);
  } catch (e) {
    console.log('Voz falló:', e.message);
    res.status(503).end();
  }
});
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

let estado = { conectado: false, usuario, mensaje: usuario ? 'Conectando…' : 'Sin usuario (modo prueba)' };

function enviar(ev) {
  const s = JSON.stringify(ev);
  wss.clients.forEach(c => { if (c.readyState === 1) c.send(s); });
}
function ponerEstado(cambios) {
  estado = { ...estado, ...cambios };
  console.log('[estado]', estado.mensaje);
  enviar({ tipo: 'estado', ...estado });
}

wss.on('connection', ws => {
  ws.send(JSON.stringify({ tipo: 'estado', ...estado }));
  // El panel de pruebas puede mandar eventos falsos que se reenvían a todas las pantallas
  ws.on('message', m => {
    try {
      const ev = JSON.parse(m);
      // En la nube solo con la clave correcta, para que nadie meta comentarios o regalos falsos
      if (CLAVE_PANEL && ev.clave !== CLAVE_PANEL) return;
      if (ev && ev.prueba && ev.prueba.tipo) enviar(ev.prueba);
    } catch { /* ignorar */ }
  });
});

// ---------- Imágenes reales de los regalos ----------
// La lista completa de TikTok es de pago, así que cada vez que alguien manda un regalo
// guardamos su nombre, precio e imagen en public/regalos.json. Con el uso se completa sola.
const fs = require('fs');
const ARCHIVO_REGALOS = path.join(__dirname, 'public', 'regalos.json');
let regalosConocidos = [];
try { regalosConocidos = JSON.parse(fs.readFileSync(ARCHIVO_REGALOS, 'utf8')); } catch { regalosConocidos = []; }
function recordarRegalo(r) {
  if (!r.nombre || !r.imagen) return;
  const ya = regalosConocidos.find(g => g.id === r.id || g.nombre === r.nombre);
  if (ya) { if (!ya.imagen) ya.imagen = r.imagen; return; }
  regalosConocidos.push(r);
  try { fs.writeFileSync(ARCHIVO_REGALOS, JSON.stringify(regalosConocidos)); } catch { }
  enviar({ tipo: 'regalos', lista: regalosConocidos });
  console.log(`[regalos] nuevo: ${r.nombre} (${r.monedas} monedas)`);
}

// ---------- TikTok ----------
const img = m => (m && (m.urlList?.[0] || m.url_list?.[0] || m.url?.[0])) || '';
function persona(d) {
  const u = d.user || {};
  return {
    id: String(u.id || u.userId || u.displayId || u.uniqueId || u.nickname || Math.random()),
    nombre: u.nickname || u.displayId || u.uniqueId || 'alguien',
    foto: img(u.avatarThumb) || img(u.avatarMedium) || img(u.profilePicture) || u.profilePictureUrl || '',
  };
}

// Al reconectar, TikTok vuelve a mandar los últimos mensajes: se ignoran los ya vistos y los viejos
const vistos = new Map();
let conectadoEn = 0;
function repetido(d) {
  const c = d.common || d.baseMessage || {};
  const ts = Number(c.createTime || d.createTime || 0);
  if (ts > 1e12 && conectadoEn && ts < conectadoEn - 5000) return true;
  const u = d.user || {};
  const clave = String(c.msgId || c.messageId || d.msgId || '') || ('t|' + (u.id || u.userId || u.nickname) + '|' + (d.content || ''));
  const ahora = Date.now(), antes = vistos.get(clave);
  vistos.set(clave, ahora);
  if (vistos.size > 3000) for (const [k, t] of vistos) { if (ahora - t > 600000) vistos.delete(k); if (vistos.size < 2000) break; }
  // Sin id real: el mismo texto de la misma persona en menos de 8 s cuenta como repetido
  if (clave.startsWith('t|')) return antes && ahora - antes < 8000;
  return !!antes;
}

function conectarTikTok(nombreUsuario) {
  const { TikTokLiveConnection, WebcastEvent, ControlEvent } = require('tiktok-live-connector');
  let con = null, esperando = null, intentos = 0;

  function crear() {
    // Opciones gratis: sin lista de regalos ni info de sala al conectar (eso es de pago en el firmador)
    const c = new TikTokLiveConnection(nombreUsuario, {
      enableExtendedGiftInfo: false, fetchRoomInfoOnConnect: false, processInitialData: false,
      signApiKey: process.env.EULER_API_KEY || undefined,
    });

    c.on(WebcastEvent.CHAT, d => {
      if (repetido(d)) return;
      const texto = String(d.content || d.comment || '').trim();
      if (texto) { const u = persona(d); console.log('[chat]', u.id, u.nombre, '→', texto.slice(0, 40)); enviar({ tipo: 'comentario', usuario: u, texto }); }
    });

    // Alguien entra al live: aparece en la calle
    c.on(WebcastEvent.MEMBER, d => { if (!repetido(d)) { const u = persona(d); console.log('[entra]', u.id, u.nombre); enviar({ tipo: 'entra', usuario: u }); } });
    // Cuántos están viendo
    c.on(WebcastEvent.ROOM_USER, d => { const n = Number(d.viewerCount ?? d.totalUser ?? 0); if (n) enviar({ tipo: 'viendo', cantidad: n }); });

    c.on(WebcastEvent.GIFT, d => {
      const g = d.gift || {};
      const det = d.giftDetails || {};
      const tipo = g.type ?? det.giftType;
      // Regalos en racha (rosas seguidas): se cuentan cuando termina la racha
      if (tipo === 1 && !d.repeatEnd) return;
      const nombre = g.name || det.giftName || 'regalo';
      const precio = Number(g.diamondCount ?? det.diamondCount ?? 1) || 1;
      const cantidad = Number(d.repeatCount || 1) || 1;
      const imagen = img(g.image) || img(g.icon) || d.giftPictureUrl || '';
      recordarRegalo({ id: String(g.id || d.giftId || nombre), nombre, monedas: precio, imagen });
      enviar({ tipo: 'regalo', usuario: persona(d), regalo: nombre, imagen, monedas: precio * cantidad, cantidad });
    });

    c.on(WebcastEvent.LIKE, d => enviar({ tipo: 'like', usuario: persona(d), cantidad: Number(d.count ?? d.likeCount) || 1 }));
    c.on(WebcastEvent.FOLLOW, d => enviar({ tipo: 'seguir', usuario: persona(d) }));
    c.on(WebcastEvent.SHARE, d => enviar({ tipo: 'compartir', usuario: persona(d) }));
    c.on(WebcastEvent.STREAM_END, d => { console.log('[tiktok] fin de sala', d && d.action); reintentar('El live terminó', 30); });
    // Diagnóstico: qué tipos de mensaje manda TikTok (se resume cada 60 s en el registro)
    const tipos = {};
    c.on(ControlEvent.DECODED_DATA, (tipo, ev) => {
      tipos[tipo] = (tipos[tipo] || 0) + 1; ultimoMsg = Date.now();
      if (/Chat|Member|Social|Like|Gift/i.test(tipo)) {
        const u = (ev && ev.user) || {};
        console.log('[tt]', tipo, u.nickname || u.uniqueId || '?', ev && ev.content ? '→ ' + String(ev.content).slice(0, 30) : '');
      }
    });
    const resumen = setInterval(() => { if (Object.keys(tipos).length) console.log('[tipos 60s]', JSON.stringify(tipos)); for (const k in tipos) delete tipos[k]; }, 60000);
    c.on(ControlEvent.DISCONNECTED, () => clearInterval(resumen));
    c.on(ControlEvent.DISCONNECTED, () => reintentar('Se cortó la conexión', 20));
    c.on(ControlEvent.ERROR, e => console.log('[tiktok] error:', e && (e.message || e.info || e)));
    return c;
  }

  // Espera cada vez más entre intentos: si se conecta muchas veces seguidas TikTok bloquea un rato (DEVICE_BLOCKED)
  // Vigilante: si la conexión se queda muda 90 s (sin ningún mensaje de TikTok), se reconecta
  let ultimoMsg = Date.now();
  setInterval(() => { if (!esperando && con && Date.now() - ultimoMsg > 90000) { console.log('[vigilante] 90 s sin mensajes de TikTok: reconecto'); ultimoMsg = Date.now(); reintentar('Conexión muda', 5); } }, 15000);
  function reintentar(por, seg) {
    if (esperando) return;
    try { con && con.disconnect(); } catch { }
    const espera = Math.min(60, seg * Math.max(1, Math.min(intentos, 3)));
    ponerEstado({ conectado: false, mensaje: `${por}. Reintento en ${espera} s…` });
    esperando = setTimeout(() => { esperando = null; intentar(); }, espera * 1000);
  }

  // Mira la página pública del live (sin conectarse): status 2 = en vivo
  async function estaEnVivo() {
    try {
      const r = await fetch(`https://www.tiktok.com/@${nombreUsuario}/live`, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36' } });
      const html = await r.text();
      const m = html.match(/"liveRoom":\{[^]*?"status":(\d+)/) || html.match(/"status":(\d+)/);
      return m ? m[1] === '2' : null;
    } catch { return null; }
  }

  async function intentar() {
    const vivo = await estaEnVivo();
    if (vivo === false) {
      ponerEstado({ conectado: false, mensaje: 'Todavía no estás en vivo. Reviso cada 30 s…' });
      esperando = setTimeout(() => { esperando = null; intentar(); }, 30000);
      return;
    }
    intentos++;
    con = crear();
    conectadoEn = Date.now();
    con.connect()
      .then(st => { intentos = 0; ultimoMsg = Date.now(); console.log('[sala]', st && st.roomId || con.roomId); ponerEstado({ conectado: true, mensaje: `Conectado al live de @${nombreUsuario}` }); })
      .catch(err => {
        const msg = String((err && err.message) || err);
        const offline = /offline|not live|UserOffline/i.test(msg);
        reintentar(offline ? 'Todavía no estás en vivo' : `No pude conectar (${msg.slice(0, 70)})`, offline ? 30 : 45);
      });
  }
  intentar();
}

// Al abrir el juego, mandarle los regalos que ya conocemos
wss.on('connection', ws => { if (regalosConocidos.length) ws.send(JSON.stringify({ tipo: 'regalos', lista: regalosConocidos })); });

server.listen(PORT, '0.0.0.0', () => {
  const ips = Object.values(os.networkInterfaces()).flat()
    .filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i.address);
  console.log('\n=== Portero de fiesta ===');
  console.log(`En esta PC:        http://localhost:${PORT}`);
  ips.forEach(ip => console.log(`En el celular:     http://${ip}:${PORT}   (mismo Wi-Fi)`));
  console.log(`Probar sin live:   http://localhost:${PORT}/?demo=1`);
  console.log(`Panel de pruebas:  http://localhost:${PORT}/?panel=1\n`);
  if (usuario) conectarTikTok(usuario);
  else console.log('Sin usuario: pon tu @ así ->  node server.js tu_usuario\n');
});
