<div align="center">

<img src="media/logo.svg" width="440" alt="Вордли">

### Un juego de palabras en ruso donde tus amigos te lanzan dinosaurios

Hasta cuatro jugadores compiten por adivinar la misma palabra, atrapan cartas al vuelo y se fastidian unos a otros.<br>
Al acabar la ronda, un tiranosaurio con gafas de sol representa cómo ha ido.

[English](../README.md) · [Русский](README.ru.md) · **Español** · [Deutsch](README.de.md) · [中文](README.zh.md)

<a href="https://wordle-server-bay.vercel.app/"><img src="media/play-es.svg" height="52" alt="Jugar en el navegador"></a>

<img src="media/hero.webp" width="860" alt="Una carrera a tres: un intento, dos cartas al vuelo, un maleficio para un rival, la palabra ganadora y los dibujos del final">

<img src="media/badges/js.svg" alt="JavaScript sin frameworks"> <img src="media/badges/nobuild.svg" alt="Sin compilación"> <img src="media/badges/webgl.svg" alt="Motor WebGL2"> <img src="media/badges/node.svg" alt="Node.js"> <img src="media/badges/socket.svg" alt="Socket.IO 4"> <img src="media/badges/licence.svg" alt="Licencia MIT">

</div>

> La interfaz y las palabras están en ruso. Las reglas son las de siempre: seis intentos, verde si la letra está en su sitio y amarillo si está en la palabra, pero en otro lugar.

## Modos de juego

| Modo | Jugadores | Cómo funciona |
| --- | --- | --- |
| **Carrera** (en línea) | 2–4 | Una palabra para todos, cinco rondas. El anfitrión decide quién gana la ronda: el que usa menos intentos o el más rápido. Si cuenta la rapidez, la ronda acaba con la primera respuesta correcta; si no, cuando alguien termina, a los demás les queda un minuto |
| **Por turnos** (en línea) | 2 | Uno pone la palabra, el otro la adivina y luego cambian |
| **Contra el bot** | 1 | Palabra tras palabra, con racha de victorias. Cada tres victorias seguidas te llevas una pista |
| **En un solo dispositivo** | 2 | Escribe una palabra y pasa el móvil |

Las palabras tienen de 4 a 7 letras, o una longitud al azar en cada ronda. Para crear una sala basta un toque: envía el enlace, y tus amigos escriben su nombre y entran. No hace falta registrarse.

<table>
<tr>
<td><img src="media/room.webp" width="600" alt="La sala antes de jugar: el código, los jugadores y tres ajustes"></td>
<td><img src="media/phone.webp" width="230" alt="Una carrera a cuatro en el móvil"></td>
</tr>
</table>

## Cartas

Casi todos los gritos son por ellas. Las letras nuevas te dan puntos: medio por cada amarilla y uno por cada verde. Al llegar a tres, dos cartas cruzan volando el tablero, y solo puedes atrapar una. Cada carta o te ayuda a ti o le estropea la ronda a otro.

<table>
<tr>
<td><img src="media/cards/catch.webp" width="210" alt="Vuelan dos cartas legendarias y solo se puede atrapar una"></td>
<td><img src="media/cards/cat.webp" width="210" alt="El gato escribe unas letras y se duerme encima del teclado"></td>
<td><img src="media/cards/crab.webp" width="210" alt="Por culpa del cangrejo hay que escribir al revés"></td>
<td><img src="media/cards/gift.webp" width="210" alt="El regalo: una palabra ajena en tu fila"></td>
</tr>
</table>

Cuanto más fuerte es la carta, menos aparece:

| | Te ayudan | Van a tus amigos |
| --- | --- | --- |
| **Comunes**<br>70 % | 🛡️ Escudo · 🧹 Escoba · 📞 Llamada · 🧤 Robo · 🎲 A ver si cuela | 🌊 Inundación · 📢 Anuncios · ↔️ Espejo · 🙃 Boca abajo · 🎈 Ingravidez · 👽 Dibujos en vez de letras · 🛸 Ovni · 🦖 El almuerzo de Rex · 🦶 Pisotón · 📺 Interferencias · 🌋 Terremoto · 💾 «Actualización» |
| **Raras**<br>25 % | ↩️ Bumerán · 🔑 Letra · 🔍 Rayos X · 🎭 Cabeza de turco | 🥴 Teclado borracho · 🏃 Intro a la fuga · 🔦 Apagón · 🧊 Hielo · 🐜 Miniatura · 🤯 Amnesia · 🦀 Cangrejo |
| **Legendarias**<br>5 % | 🥅 Colador · ⏪ Rebobinar · 🤝 Cambio de tablero | 🐈 Gato · 🕳️ Agujero negro · 🎁 Regalo |

Las favoritas:

- 🎭 **Cabeza de turco.** Tu próximo robo, o maleficio contra un solo jugador, llega firmado con el nombre de otro. La verdad se sabe al final de la ronda.
- 🎁 **Regalo.** La palabra que has escrito se convierte en un intento de tu rival. Le cuesta una fila y casi nunca le sirve.
- 🎲 **A ver si cuela.** O se abre una letra, o cae un maleficio sobre todos, tú incluido.
- 🤝 **Cambio de tablero.** Te quedas con los intentos de un rival y le das los tuyos.
- 🐈 **Gato.** Visita a todos tus rivales a la vez, escribe unas letras y se duerme sobre las teclas. Se va con tres toques.

Las cartas nunca mienten: las letras y los colores del tablero son siempre los verdaderos, solo cuesta más verlos. También se puede crear una sala sin cartas.

## Los dibujos animados

Cada ronda termina con unos dibujos animados: hay 14 de victoria y 10 de derrota. En ellos actúan también las letras de la palabra secreta. Primero salen los que aún no has visto, así que nadie ve los mismos dos veces seguidas.

<table>
<tr>
<td><img src="media/films/neon.webp" width="210" alt="Derrape de neón"></td>
<td><img src="media/films/heist.webp" width="210" alt="El atraco"></td>
<td><img src="media/films/kaiju.webp" width="210" alt="Rexzilla"></td>
<td><img src="media/films/rocket.webp" width="210" alt="Rumbo a la Luna"></td>
</tr>
<tr>
<td><img src="media/films/dance.webp" width="210" alt="Concierto de rock"></td>
<td><img src="media/films/football.webp" width="210" alt="El penalti"></td>
<td><img src="media/films/titanic.webp" width="210" alt="Titanic"></td>
<td><img src="media/films/sixseven.webp" width="210" alt="Six seven"></td>
</tr>
</table>

Detrás no hay ni un solo modelo, textura, vídeo o archivo de sonido. Todo se calcula en el navegador: mira [cómo funciona el motor](#el-motor-3d).

## «Жесть»: el modo difícil

Para quienes creen que el bot es demasiado educado. Cada pulsación provoca una explosión, la pantalla se agrieta y cada pocos segundos ocurre uno de los 28 desastres: un platillo volante se lleva el teclado, las teclas se congelan, un agujero negro se traga el tablero. Eso sí, los colores nunca mienten.

<table>
<tr>
<td><img src="media/hard/ufo.webp" width="210" alt="Un platillo roba las teclas"></td>
<td><img src="media/hard/ice.webp" width="210" alt="Las teclas se han congelado"></td>
<td><img src="media/hard/bomb.webp" width="210" alt="Una bomba en el tablero"></td>
<td><img src="media/hard/hole.webp" width="210" alt="Un agujero negro se traga el tablero"></td>
</tr>
</table>

## Tecnologías

| Parte | Con qué está hecha |
| --- | --- |
| Cliente | HTML, CSS y JavaScript puro. Sin framework, sin empaquetador y sin paquetes de npm: el navegador carga los archivos tal cual |
| Juego en línea | Socket.IO 4; el servidor es Node.js con Express 4 |
| Reglas | Separadas del código de red: `server/game-rules.js` y `server/cards.js`, cubiertas por pruebas con `node --test` |
| 3D | Motor WebGL2 propio en `fun/film/`, unos 170 KB comprimidos |
| Sonido | Web Audio: todos los efectos y melodías se sintetizan |
| Diccionario | Python 3 con pymorphy3 y el diccionario de frecuencias del ruso moderno: se aceptan 19 509 palabras, y 3175 de ellas pueden ser la respuesta |
| Alojamiento | Archivos estáticos en Vercel, el servidor en Railway |

```mermaid
flowchart LR
    subgraph Browser["Navegador"]
        app["app.js<br>juego y pantallas"] --> fun["fun/<br>cartas, dibujos, desastres, sonidos"]
        fun --> film["fun/film/<br>motor WebGL2"]
        film --> workers["workers<br>esculpen los modelos"]
    end
    subgraph Server["Servidor (Node.js)"]
        sock["server.js<br>salas y eventos"] --> rules["game-rules.js, cards.js<br>reglas puras"]
        sock --> disk[("data/rooms.json<br>sobrevive a un reinicio")]
    end
    app <-- "Socket.IO" --> sock
    dict["clean_dist.py"] --> words["listas de palabras"]
    words --> app
    words --> sock
```

En una carrera, tu navegador solo recibe los colores de las casillas de los rivales, nunca las letras; la única excepción es la carta «Cambio de tablero». La palabra secreta llega cuando termina la ronda.

### El motor 3D

- Los modelos se describen con campos de distancia con signo y se convierten en mallas con «surface nets» en web workers, así que el juego no se congela.
- Las letras se inflan a partir de su contorno con una transformada de distancia exacta.
- Mapas de sombras, reflejos planares, oclusión ambiental, profundidad de campo, resplandor y desenfoque de movimiento.
- Tres niveles de calidad: si el dispositivo es lento, el juego baja de nivel automáticamente. Si no hay WebGL2, se muestra una animación plana y corta.

### Cómodo para todos

- Se puede jugar solo con el teclado, y las letras rusas se escriben con cualquier distribución activa.
- Si está activada la opción de reducir el movimiento, las cartas se quedan quietas, no hay dibujos animados y la mayoría de los maleficios solo ocultan los colores.
- La pantalla nunca parpadea más de dos veces por segundo.

## Ejecutarlo en tu ordenador

Necesitas Node.js 18 o posterior.

```bash
git clone https://github.com/Veinatt/wordle.git
cd wordle/server
npm install
npm start            # el servidor del juego, http://localhost:3000
```

Para que las salas en línea usen tu servidor, pon en `config.js` `SERVER_URL: "http://localhost:3000"`. Después abre otra terminal y sirve la carpeta raíz con cualquier servidor estático:

```bash
cd wordle
npx serve .          # el juego; abre la dirección que aparece
```

Los modos sin conexión no necesitan servidor.

### Ajustes del servidor

| Variable | Por defecto | Para qué sirve |
| --- | --- | --- |
| `PORT` | `3000` | Puerto |
| `FRONTEND_URL` | cualquiera | El único sitio que puede conectarse. Defínela siempre en producción |
| `ROOMS_FILE` | `server/data/rooms.json` | Dónde se guardan las salas entre reinicios |
| `DISCONNECT_GRACE_MS` | `25000` | Cuánto tiempo conserva su sitio quien pierde la conexión |
| `RACE_FINISH_LIMIT_MS` | `60000` | Tiempo que les queda a los demás cuando termina el primero |

### Publicarlo en internet

1. Despliega `server/` en cualquier alojamiento con Node.js y pon en `FRONTEND_URL` la dirección del sitio.
2. Escribe la dirección del servidor en `SERVER_URL`, en `config.js`, y publica la carpeta raíz como sitio estático.
3. Si cambian las dos partes, actualiza primero el servidor: las páginas ya abiertas seguirán funcionando con él.

### Pruebas y diccionario

```bash
npm --prefix server test       # las reglas de las salas, las carreras y las cartas
python clean_dist.py           # rehace las listas de palabras; requiere pip install pymorphy3
```

## Qué hay en cada sitio

```
index.html, app.js      el juego: pantallas, tablero, teclado, red
settings.js             ajustes de la sala
styles.css, design.css  aspecto y disposición
fun/                    cartas, dibujos animados, desastres, sonidos
  film/                 el motor 3D y las escenas
server/                 salas, reglas, pruebas
clean_dist.py           genera el diccionario
CHANGELOG.md            qué ha cambiado (en ruso)
```

## Licencia

El código se publica con la [licencia MIT](../LICENSE): juega con él, cámbialo, haz tu propio juego, incluso comercial. Solo hay una condición: cada copia conserva el texto de la licencia y la línea con los autores.

> Copyright (c) 2026 [Veinatt](https://github.com/Veinatt) and [ArthurKrantsevich](https://github.com/ArthurKrantsevich)

La licencia MIT cubre solo nuestro código. Las listas de palabras se han hecho a partir del diccionario [OpenCorpora](https://opencorpora.org) y siguen bajo [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/deed.es); las palabras secretas se eligieron con el diccionario de frecuencias del ruso moderno de O. N. Lyashevskaya y S. A. Sharov. La fuente Rubik, el cliente de Socket.IO y algunos iconos tienen sus propias licencias: [THIRD-PARTY-NOTICES.md](../THIRD-PARTY-NOTICES.md).

Si haces un juego a partir de este, pon, por favor, en su página «Basado en “Вордли”, de Veinatt y ArthurKrantsevich», con un enlace a este repositorio. Es una petición, no una condición.

«Вордли» es un proyecto independiente. No tiene relación con The New York Times Company, propietaria de la marca Wordle.
