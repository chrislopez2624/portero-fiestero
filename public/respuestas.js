// Cerebro del portero: decide si entras y qué te dice. Sin IA, cero costo.
// Para cambiar el humor del portero, edita estas listas.

const PALABRAS_ES = ['el','la','los','las','que','de','en','una','un','esta','fiesta','porque','quiero','soy','tengo','para','por','con','mi','yo','hola','todos','aqui','aquí','traigo','sé','se','bailar','entrar','pueblo'];
const PALABRAS_EN = ['the','in','this','party','i','am','want','to','because','have','my','is','everyone','bring','can','dance','let','me','hi','hello','with','for','you','are'];

function idioma(texto) {
  const w = texto.toLowerCase().replace(/[^a-záéíóúñü\s']/g, ' ').split(/\s+/).filter(Boolean);
  let es = 0, en = 0;
  w.forEach(x => { if (PALABRAS_ES.includes(x)) es++; if (PALABRAS_EN.includes(x)) en++; });
  if (/[ñáéíóú¿¡]/i.test(texto)) es += 2;
  return en > es ? 'en' : 'es';
}

// Reglas: "En esta fiesta…", "In this party…"
function esRegla(texto) {
  return /^\s*(en\s+esta\s+fiesta|en\s+la\s+fiesta|aqu[ií]\s+todos|in\s+this\s+(party|club)|at\s+this\s+party)/i.test(texto);
}

// Palabras que cambian el mundo cuando se aprueba una regla
const EFECTOS = [
  { id: 'perro',  claves: ['perro','perros','perrito','dog','dogs','puppy'], emoji: '🐕', modo: 'caminar', nombre: { es: 'perros', en: 'dogs' } },
  { id: 'gato',   claves: ['gato','gatos','gatito','cat','cats','kitty'], emoji: '🐈', modo: 'caminar', nombre: { es: 'gatos', en: 'cats' } },
  { id: 'pizza',  claves: ['pizza','pizzas'], emoji: '🍕', modo: 'llover', nombre: { es: 'pizza', en: 'pizza' } },
  { id: 'taco',   claves: ['taco','tacos','comida','food','free food'], emoji: '🌮', modo: 'llover', nombre: { es: 'comida', en: 'food' } },
  { id: 'arepa',  claves: ['arepa','arepas','empanada','empanadas'], emoji: '🫓', modo: 'llover', nombre: { es: 'arepas', en: 'arepas' } },
  { id: 'dinero', claves: ['dinero','plata','rico','ricos','money','rich','cash','millonario','millonarios'], emoji: '💸', modo: 'llover', nombre: { es: 'dinero', en: 'money' } },
  { id: 'lluvia', claves: ['lluvia','llueve','llover','rain','raining'], emoji: '💧', modo: 'lluvia', nombre: { es: 'lluvia', en: 'rain' } },
  { id: 'nieve',  claves: ['nieve','nieva','frio','frío','snow','cold'], emoji: '❄️', modo: 'lluvia', nombre: { es: 'nieve', en: 'snow' } },
  { id: 'globo',  claves: ['globo','globos','cumple','cumpleaños','birthday','balloon','balloons'], emoji: '🎈', modo: 'subir', nombre: { es: 'globos', en: 'balloons' } },
  { id: 'baile',  claves: ['baila','bailar','bailan','baile','perreo','dance','dancing','reggaeton'], emoji: '🪩', modo: 'baile', nombre: { es: 'baile', en: 'dance' } },
  { id: 'amor',   claves: ['amor','novia','novio','beso','besos','love','kiss','crush'], emoji: '💖', modo: 'subir', nombre: { es: 'amor', en: 'love' } },
];

function efectoDe(texto) {
  const t = ' ' + texto.toLowerCase().replace(/[^a-záéíóúñü\s]/g, ' ') + ' ';
  return EFECTOS.find(e => e.claves.some(c => t.includes(' ' + c + ' '))) || null;
}

const GROSERIAS = ['puta','puto','mierda','verga','marico','pendejo','idiota','fuck','shit','bitch','nigga','nigger','retard','pinga','coño','culo'];

const R = {
  es: {
    si: [
      '«{m}»… Me convenciste, {n}. ¡Pasa!',
      'Con esa excusa… está bien. Adelante, {n}.',
      'Eso suena a fiesta. Pasa, {n}.',
      'Te dejo pasar solo porque me hiciste reír.',
      'Lista revisada. {n}, estás adentro.',
      '¿En serio? Jaja. Pasa antes de que me arrepienta.',
      'Buena energía. La cuerda se abre para ti, {n}.',
    ],
    no: [
      'Ni con lista VIP entras con eso, {n}.',
      '«{m}»? No. Siguiente.',
      'Hoy no, {n}. Vuelve con mejor excusa.',
      'Esa razón no pasa la cuerda.',
      'Mi jefe dice que no. Bueno… yo digo que no.',
      'Con esos zapatos no, {n}. 👟',
      'Mmm… no te veo en la lista. Atrás de la fila.',
    ],
    regla_si: [
      'Nueva regla aprobada: {m}. ¡Pasa, {n}!',
      'Regla aceptada. Desde ahora: {m}.',
      'Me gusta esa ley. Queda escrita, {n}.',
    ],
    regla_no: [
      'Esa regla no se aprueba ni en sueños, {n}.',
      '¿Esa ley? Rechazada. Siguiente.',
    ],
    corto: [
      '¿Solo «{m}»? Necesito una razón para dejarte entrar, {n}.',
      'Dime POR QUÉ quieres entrar, {n}. Así no.',
    ],
    grosero: [
      'Así no se habla en la puerta. Fuera, {n}. 🚫',
      'Con esa boca no entras a ningún lado.',
    ],
    vip: [
      '{n} trae regalo 🎁 Pase VIP, ¡directo adentro!',
      '¡Abran paso! {n} es VIP. Bienvenido.',
      'Con regalo todo es más fácil. Pasa, {n} 😎',
    ],
    estrella: [
      '¡LLEGÓ UNA ESTRELLA! {n}, la fiesta es tuya ✨',
      '¡Alfombra roja para {n}! 🌟',
    ],
    dueno: '👑 {n} ahora es DUEÑO DE LA FIESTA',
    seguir: '{n} ahora sigue la fiesta ❤️',
  },
  en: {
    si: [
      '"{m}"… You convinced me, {n}. Come in!',
      'With that excuse… fine. Go ahead, {n}.',
      'That sounds like a party. Get in, {n}.',
      'I only let you in because you made me laugh.',
      'List checked. {n}, you\'re in.',
      'Seriously? Haha. Get in before I change my mind.',
    ],
    no: [
      'Not even VIP gets in with that, {n}.',
      '"{m}"? No. Next.',
      'Not tonight, {n}. Come back with a better excuse.',
      'That reason doesn\'t pass the rope.',
      'Not with those shoes, {n}. 👟',
      'Hmm… you\'re not on the list. Back of the line.',
    ],
    regla_si: [
      'New rule approved: {m}. Come in, {n}!',
      'Rule accepted. From now on: {m}.',
    ],
    regla_no: [
      'That rule? Denied. Next.',
      'Not in a million years, {n}.',
    ],
    corto: [
      'Just "{m}"? Give me a reason to let you in, {n}.',
      'Tell me WHY you want in, {n}.',
    ],
    grosero: [
      'No talking like that at my door. Out, {n}. 🚫',
    ],
    vip: [
      '{n} brought a gift 🎁 VIP pass, straight in!',
      'Make way! {n} is VIP. Welcome.',
    ],
    estrella: [
      'A STAR HAS ARRIVED! {n}, the party is yours ✨',
    ],
    dueno: '👑 {n} is now the PARTY OWNER',
    seguir: '{n} now follows the party ❤️',
  },
};

function al(a) { return a[Math.floor(Math.random() * a.length)]; }
function corta(t, n) { t = t.trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; }
function rellena(plantilla, nombre, motivo) {
  return plantilla.replace(/\{n\}/g, nombre).replace(/\{m\}/g, corta(motivo, 42));
}

const rechazados = new Set();
// Devuelve { aceptado, texto, idioma, regla, efecto }
function decidir(entrada) {
  const { texto, usuario, vip, estrella } = entrada;
  const lang = idioma(texto);
  const r = R[lang];
  const nombre = corta(usuario.nombre, 18);
  const limpio = texto.toLowerCase();
  const regla = esRegla(texto);
  const efecto = regla ? efectoDe(texto) : null;

  if (estrella) return { aceptado: true, texto: rellena(al(r.estrella), nombre, texto), idioma: lang, regla, efecto };
  if (vip) return { aceptado: true, texto: rellena(al(r.vip), nombre, texto), idioma: lang, regla, efecto };
  const palabras = limpio.normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-zñ]+/);
  if (GROSERIAS.some(g => palabras.includes(g.normalize('NFD').replace(/[̀-ͯ]/g, '')))) return { aceptado: false, texto: rellena(al(r.grosero), nombre, texto), idioma: lang };
  // el que ya fue rechazado entra la próxima vez (así nadie se queda afuera para siempre)
  const insistio = rechazados.has(usuario.id);
  const fin = res => { if (res.aceptado) rechazados.delete(usuario.id); else rechazados.add(usuario.id); return res; };
  if (texto.replace(/\s/g, '').length < 6 && !insistio && Math.random() < 0.35) return fin({ aceptado: false, texto: rellena(al(r.corto), nombre, texto), idioma: lang });

  if (regla) {
    const ok = insistio || Math.random() < (efecto ? 0.9 : 0.8);
    const sinInicio = texto.replace(/^\s*(en\s+esta\s+fiesta|en\s+la\s+fiesta|in\s+this\s+(party|club)|at\s+this\s+party)[\s,:]*/i, '');
    return fin({ aceptado: ok, texto: rellena(al(ok ? r.regla_si : r.regla_no), nombre, sinInicio || texto), idioma: lang, regla: ok, efecto: ok ? efecto : null });
  }
  const ok = insistio || Math.random() < 0.75;
  return fin({ aceptado: ok, texto: rellena(al(ok ? r.si : r.no), nombre, texto), idioma: lang });
}

window.Portero = { decidir, idioma, R, rellena, corta, esRegla };
