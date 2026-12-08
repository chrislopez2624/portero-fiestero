# Portero de fiesta — juego para TikTok LIVE

La gente comenta por qué quiere entrar a la fiesta y el portero decide: **PASA** o **NO PASA**.

## Cómo se juega (lo que ve la gente)
- **Comentar** → haces fila. Sale tu personaje con tu nombre y tu foto, y el portero te contesta con voz.
- **«En esta fiesta…»** → creas una regla. Si la aprueba, se pega en el tablero. Algunas palabras cambian el mundo: perro, gato, pizza, tacos, arepas, dinero, lluvia, nieve, globos, baile, amor.
- **Cualquier regalo** → pase VIP, te saltas la fila y entras seguro.
- **30+ monedas** → entrada de estrella (alfombra brillante).
- **100+ monedas** → «Dueño de la fiesta» 👑 en pantalla.
- **Adentro** → los que pasan aparecen bailando en el salón con su nombre (los últimos 15). El salón se ve
  cuando la fila está vacía, cada 8 personas que entran y cuando se prende la fiesta.
- **Los de adentro** ya no hacen fila: lo que escriben sale en un globo encima de su muñeco.
  Palabras con paso de baile: **baila, salta, gira, beso, fuego**.
- **Regalo de alguien que ya está adentro** → lluvia de ese regalo sobre la pista. El que más regaló es el
  **Rey de la pista** 👑: va adelante en el centro, con foco, y el DJ le dedica canciones.
- **El DJ** saluda a la gente por su nombre cada pocos segundos.
- **Likes** → llenan la barra de energía. Al llenarse: «¡SE PRENDIÓ LA FIESTA!» (láseres por 15 s).

## Encenderlo
1. Abre PowerShell en esta carpeta.
2. Primera vez: `npm install`
3. Con tu live YA encendido: `node server.js tu_usuario_de_tiktok`
4. Abre en el navegador la dirección que sale en pantalla y **toca la pantalla una vez** (activa la voz).

Pruebas sin live:
- `http://localhost:3000/?demo=1` → llegan comentarios y regalos falsos solos (la tecla **D** lo prende y lo apaga)
- `http://localhost:3000/?panel=1` → botones para mandar comentarios y regalos a mano
- `?mudo=1` → sin voz

## Transmitir
**Desde la laptop:** TikTok LIVE Studio → agregar fuente «Ventana» o «Navegador» con `http://localhost:3000`, en formato vertical.

**Desde el iPhone (11 o X):**
1. iPhone y laptop en el mismo Wi-Fi, con `node server.js tu_usuario` corriendo en la laptop.
2. En Safari, abre la dirección «En el celular: http://192.168.x.x:3000» que muestra la laptop.
3. Compartir → «Agregar a pantalla de inicio» y ábrelo desde ese ícono (así sale en pantalla completa). Toca una vez.
4. Ajustes → Pantalla → Bloqueo automático: **Nunca**. Activa «No molestar».
5. En la app de TikTok: LIVE → «Transmitir pantalla» o «Juegos móviles» → empieza el live y vuelve al juego.
6. Déjalo conectado al cargador.

## Imágenes de los regalos
Abajo salen la Rosa, la Rosquilla y el Control Retro con su imagen real de TikTok. La lista completa de TikTok
es de pago, así que el juego **aprende cada regalo la primera vez que alguien lo manda** y lo guarda en
`public/regalos.json`. Mientras no lo conoce, muestra un emoji parecido.

## Si no conecta
- «Todavía no estás en vivo»: el live tiene que estar prendido. El programa reintenta solo.
- «DEVICE_BLOCKED» o límite: TikTok frena a quien se conecta muchas veces seguidas. Espera unos minutos.
  Si pasa seguido, crea una cuenta gratis en eulerstream.com, copia tu API key y arranca así:
  `$env:EULER_API_KEY="tu_key"; node server.js tu_usuario`

## Cambiar al portero
- Lo que dice: `public/respuestas.js` (listas en español e inglés).
- Qué tan estricto es: en `respuestas.js`, `Math.random() < 0.6` significa que acepta al 60 %.
