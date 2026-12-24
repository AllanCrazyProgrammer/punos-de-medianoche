# Puños de Medianoche

Boxeo de monstruos en 3D para celular y computadora. Se pelea visto desde atrás del personaje: esquivas, te agachas, te cubres y contragolpeas. Hay siete monstruos, cada uno con sus golpes, combos, técnica, poder, furia y arena.

![Tizón, el jinete sin cabeza: su entrada, una pelea y su furia](taller/fotos/tizon.jpg)

## Jugar en la web

https://allancrazyprogrammer.github.io/punos-de-medianoche/ funciona en iPhone, Android y computadora, sin instalar nada. En el iPhone, para verlo a pantalla completa: Compartir y luego «Agregar a inicio».

Se publica sola con cada cambio en `main` (`.github/workflows/pagina.yml`, que corre `taller/web/arma.py`). Necesita que en Settings > Pages la fuente sea «GitHub Actions». El avance se guarda en cada navegador.

## Jugar en tu computadora

No hay nada que compilar. Solo hace falta servir la carpeta, porque el navegador no abre módulos con doble clic:

```bash
python3 taller/servidor.py
```

Luego abre http://localhost:8000. Con `--red` también puedes entrar desde el celular, si está en la misma red Wi-Fi. Cualquier otro servidor de archivos estáticos funciona igual.

| Acción | Teclado | Celular |
|---|---|---|
| Esquivar a los lados | ← → o A D | Botones, o deslizar con el pulgar izquierdo |
| Agacharse | ↓ o S | Botón, o deslizar hacia abajo |
| Guardia | ↑ o W | Botón, o dejar el pulgar izquierdo quieto |
| Jab, gancho, cuerpo, upper | J K L I, o Z X C V | Botones, o tocar y deslizar con el pulgar derecho |
| Técnica y poder | U y Espacio | Botones, o deslizar el pulgar izquierdo hacia arriba |
| Pausa | Esc o P | Botón de arriba |

También funciona con control. En el celular se escoge entre botones y solo gestos, y los botones se pueden mover.

**Si va lento.** Con los gráficos en Auto, el juego mide cada cuadro y baja la calidad hasta que alcanza, también en los menús, y lo recuerda para la próxima vez. Para revisar un aparato abre la página con `?fps` al final de la dirección: abajo salen los cuadros por segundo, la calidad en uso y el chip de video.

## Jugar en Android

El APK está en [la última versión publicada](https://github.com/AllanCrazyProgrammer/punos-de-medianoche/releases/latest). Se instala una vez: al abrirse busca cambios y baja solo los archivos distintos. Sin internet abre la última versión que tenga. Necesita Android 7 o más nuevo.

Cada cambio en `main` se pone solo al alcance de los teléfonos (`.github/workflows/publica.yml`, que corre `android/publica.py`). Los archivos quedan en el release «contenido», con su huella SHA-256 por nombre; no hay que tocarlo ni borrarlo.

El APK del release «android» también se arma de nuevo con cada cambio, para quien lo baja por primera vez. Se firma con el secreto `FIRMA` del repositorio, que siempre debe ser la misma llave: con otra, Android no deja instalar encima. Si cambia algo de `android/` (la pantalla de carga, los permisos o el ícono), sube el número en `android/arma.py`; eso sí se tiene que descargar e instalar otra vez.

## Qué cambia fuera de Claude

La versión en línea es un artefacto de Claude y usa dos cosas de ahí:

- **Dos jugadores, cada quien en su aparato.** Se encuentran por las salas de los artefactos, y el código QR de esa pantalla lleva a la página en Claude. Fuera de ahí se usa el servidor de `servidor/`, explicado abajo.
- **Avance compartido entre aparatos.** Fuera de Claude, el avance se guarda solo en el navegador.

Al artefacto se sube todo menos `taller/`, `android/`, `servidor/` y los archivos de Git.

## Dos jugadores por internet

En la aplicación y en la página web, la sala es un programa pequeño en Cloudflare (`servidor/sala.js`): muestra quién busca pelea y pasa los golpes de un aparato al otro. No guarda nada y cabe en el plan gratis. Los nombres se sortean, así nadie puede escribir groserías. `js/red.js` es la parte del juego que le habla.

Está publicado en `punos-de-medianoche.midnight-fists.workers.dev`. Si cambias algo de `servidor/`, publícalo a mano, porque unirlo a `main` no lo actualiza: `cd servidor && npx wrangler deploy`. Para ponerlo en otra cuenta:

1. Corre eso mismo con tu sesión de Cloudflare.
2. Pon la dirección que te dé en `SERVIDOR`, al principio de `js/red.js`, con `wss://` adelante y `/sala` al final. Mientras esté vacía, el juego avisa que ahí no se puede.

Quienes juegan dentro de Claude tienen su propia sala y no se cruzan con los demás.

## Qué hay en cada carpeta

| Carpeta | Contenido |
|---|---|
| `js/` | El juego. `main.js` arranca y maneja las pantallas, `fight.js` lleva la pelea y `chars.js` tiene la ficha de cada monstruo. Cada archivo dice en su primera línea qué hace. |
| `css/`, `fuentes/`, `lib/` | Estilos, letras y three.js 0.169 |
| `assets/` | Mallas, texturas, arenas y retratos, ya listos |
| `android/` | La aplicación de Android, el programa que la arma y sus pruebas |
| `servidor/` | La sala de Dos jugadores por internet |
| `taller/modelos/` | Los programas que esculpen los monstruos, pintan sus texturas y dibujan las arenas |
| `taller/pruebas/` | Pruebas automáticas que juegan de verdad en Chrome |
| `taller/web/` | El programa que arma la página web, su ícono y la imagen que sale al compartir el enlace |
| `taller/vistas/` | Páginas para ver un modelo suelto, por ejemplo `/taller/vistas/modelo.html?m=tizon&d=6` |

Las voces de los monstruos, el público, el caballo, los golpes, las caídas y la campana están juntos en `assets/efectos.mp3`; `js/efectos.js` dice dónde empieza cada uno y el juego escoge una variante al azar. Los demás efectos (rayos, agua, fuego, menús) se sintetizan en `js/audio.js`, igual que los grabados si el archivo no carga. La música son dieciocho canciones en `assets/musica/`. Cada monstruo tiene la suya y una versión más rápida y agresiva de la misma, que entra con la furia (`vukan.mp3` y `vukan-furia.mp3`). Si una no carga, el juego toca en su lugar un tema sintetizado.

## Pruebas

```bash
pip install -r taller/requisitos.txt
cd taller/pruebas
python3 carrera.py lobo tizon,momia .6
```

Usan el Chrome instalado y levantan su propio servidor. Casi todas dicen al final cuántas fallas hubo. De `requisitos.txt`, para las pruebas bastan las tres primeras líneas.

| Prueba | Qué revisa |
|---|---|
| `carrera.py`, `noche.py` | Peleas y noches completas con piloto automático |
| `combos.py` | Los combos de los siete monstruos, botón por botón |
| `escalera.py` | La cartelera desde cero hasta el final |
| `pantallas.py` | Pelea del día, noche sin fin, pausas y premios |
| `toques.py`, `entrenamiento.py` | Botones, gestos y el entrenamiento, con toques reales |
| `dos_aparatos.py` | Una pelea entre dos páginas con una sala fingida |
| `en_linea.py` | Buscar rival, unirse, pelear y perder la señal, con el servidor corriendo en la computadora |
| `compara.py` | La misma pelea en dos versiones, para saber si un cambio movió algo de más |
| `arranque.py` | Que la canción de la portada suene al abrir, y que baste un toque si el navegador lo exige |
| `efectos.py` | Que cada voz y cada golpe grabado cargue, suene y no se encime con el vecino |
| `musica.py` | Qué canción suena en cada pantalla, en la furia y al ganar o perder |
| `lento.py` | Que la calidad automática baje en celulares lentos y no toque a los que van bien |
| `memoria.py`, `sonidos.py`, `guardias.py` | Memoria, volumen de los sonidos y una lámina con las guardias |

`caras.py`, `gestos.py` y `retrato_tizon.py` no son pruebas: vuelven a tomar los retratos de los menús.

## Rehacer los modelos

Solo hace falta si vas a cambiar un monstruo o una arena. Los cuerpos parten de la malla humana de MakeHuman, que se baja aparte:

```bash
git clone https://github.com/makehumancommunity/mpfb2 taller/externo/mpfb2
git -C taller/externo/mpfb2 checkout 30c159e4632ce72a6c0c6ec9650987cf432608cc

cd taller/modelos
python3 tizon.py            # esculpe y pinta
python3 dano.py tizon       # golpes y heridas
python3 mon2json.py tizon   # malla para el juego
python3 pesos.py            # barra de carga
```

Los otros son `momia.py`, `galvano.py`, `farol.py`, `vesperia.py`, `umbra.py`, `caballo.py` y `wolf.py`, que hace al lobo.

Una arena se dibuja con Blender (nombre, modos, escala y muestras) y luego se le pone la niebla:

```bash
python3 arenas.py _f lobo env,plate 1 64
python3 publica_arena.py lobo
```

Se usaron en Linux. La primera vez se compila `sculpt.c`, que necesita OpenMP; en Mac instala gcc con Homebrew y dile cuál usar, por ejemplo `CC=gcc-15 python3 tizon.py`.

## Cambiar una canción

Guarda la nueva en WAV con el nombre que ya tiene en `assets/musica/`, por ejemplo `vukan.wav`, y corre esto. Necesita ffmpeg y numpy.

```bash
python3 taller/musica.py carpeta_con_los_wav vukan
```

Busca dónde da la vuelta sin que se note, empareja el volumen, la pasa a MP3 y apunta la vuelta en `js/canciones.js`.

## Cambiar un efecto

Se editan los cortes de `VOCES` o las recetas de los golpes en `taller/efectos.py`, y se vuelve a armar el archivo:

```bash
python3 taller/efectos.py carpeta_con_los_wav
```

## Agregar un monstruo

1. **Modelo y arena:** un programa nuevo en `taller/modelos/`, su arena en `arenas.py` y su niebla en `compone.py`.
2. **Ficha:** datos, textos y su lugar en la cartelera, en `chars.js` y `arena.js`.
3. **Cuerpo:** `golpes.js`, `guardias.js`, `gestos.js`, `cara.js` y `dano.js`.
4. **Pelea:** su furia en `furia.js`; técnica, poder y ataque especial en `fight.js`; voz y tema en `audio.js`.
5. **Premios:** aspectos y retos en `premios.js` y `metas.js`. El total de campanadas y los textos que dicen cuántos monstruos hay también cambian.
6. **Dos jugadores:** `duelo.js` y `sala.js`.
7. **Retratos:** `caras.py` y `gestos.py`.

## Licencias

Los personajes, arenas, animaciones y código se hicieron para este juego. La música se generó con Suno. Las piezas de terceros y sus licencias están en `licencias.txt`.
