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
| Técnica y poder | U para la técnica, Espacio u O para el poder | Botones, o deslizar el pulgar izquierdo hacia arriba |
| Pausa | Esc o P | Botón de arriba |
| Ver el nocaut y volver al resultado | R y Esc | Ver repetición y Volver |

También funciona con control. En el celular se escoge entre botones y solo gestos, y los botones se pueden mover.

### Ensayo de golpes

Abre [el ensayo local](http://localhost:8000/taller/vistas/elenco.html) con el servidor en marcha. Toca los retratos para elegir a los dos luchadores. La flecha doble intercambia sus puestos.

- **Practicar golpes** deja al rival sin guardia. Empiezas con la furia llena y puedes repetir los golpes sin límite de tiempo.
- **Ensayar nocaut** presenta a la pareja con el locutor en inglés y te da la furia completa. Al oír «Fight!», pulsa **J**, **K**, **L**, **I** o **O**. La primera caída decide el combate. Solo en este ensayo, hasta un golpe ligero apaga el último anillo de Tizón.
- **Contra la máquina** abre una pelea con defensa, esquivas, contraataques y cuenta en la lona. Elige Suave, Normal o Brutal con «Nivel de la máquina». El enlace conserva los personajes y el nivel, por ejemplo [Vukán contra Galvano en Brutal](http://localhost:8000/taller/vistas/elenco.html?yo=lobo&rival=galvano&nivel=brutal). La dificultad solo cambia este modo del ensayo.

Puedes probar los siete personajes sin música. El ensayo funciona sin entrar en la sala en línea y sin leer ni guardar el avance de la campaña. Pulsa **Cambiar pareja** para volver al selector.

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
| [`taller/modelos/blender/`](taller/modelos/blender/) | Las escenas editables de los siete luchadores y del caballo de Tizón |
| `taller/modelos/` | El exportador de Blender, los generadores originales, las texturas y las arenas |
| `taller/pruebas/` | Pruebas automáticas que juegan de verdad en Chrome |
| `taller/web/` | El programa que arma la página web, su ícono y la imagen que sale al compartir el enlace |
| `taller/vistas/` | Páginas para ver un modelo suelto, por ejemplo `/taller/vistas/modelo.html?m=tizon&d=6` |

### Peso, cansancio y daño

En `js/postura.js` cada luchador carga las piernas, gira la cadera y frena con un ritmo propio. Al lanzar un upper, el rival ajusta la altura al mentón que tiene enfrente. El salto de Farol y Vesperia termina después del contacto. En `js/actor.js` el puño sigue el blanco hasta tocarlo. Después conserva ese punto del ring mientras el otro luchador retrocede.

El esqueleto de `js/rig.js` resuelve los brazos y las piernas. `js/espacio.js` limita los cambios bruscos de muñeca y codo y separa los brazos del pecho, de la cara y del otro guante. Al recoger un gancho, el codo gira alrededor del eje entre el hombro y la muñeca para despejar la sien. Ante una guardia adelantada el jugador puede frenar con la cadera sin arrastrar los pies. El aletazo de Farol conserva su paso por debajo del mentón. Los límites de velocidad ceden al llegar al blanco. El pie pivota sobre la punta al levantar el talón.

Con poco aguante bajan los hombros y se nota la respiración. Si Tizón pierde varios aros de un solo golpe, se oye un chasquido y cada aro cae por separado. El luchador protege la mejilla o el costado según dónde haya recibido más daño. Puedes cubrirte incluso cuando estás agotado. La máquina usa el esfuerzo de sus ráfagas para animar el cansancio, sin añadirle otra barra ni modificar el daño.

### Cómo elige los golpes el rival

`js/estrategia.js` elige entre las series de cada fase del combate y las de furia. Al decidir la siguiente serie tiene en cuenta las defensas que vio al llegar sus golpes y dónde le acertaste. Por ejemplo, tras varios pasos laterales sube la probabilidad de un barrido. Si insistes en golpear al cuerpo, el rival tiende a bajar la guardia.

La influencia de cada acción disminuye con el tiempo, pesa menos en Suave y se reinicia en cada pelea. La máquina evita repetir inmediatamente la misma serie cuando hay alternativas. Conserva la presentación de cada poder. En práctica y en Dos jugadores se desactiva esta estrategia.

### Esquivas y nocauts

Los pasos laterales y las agachadas de `js/defensas.js` conservan los mismos controles para todo el elenco. Cuando el rival esquiva, el guante sigue hacia donde estaba antes de moverse. Un golpe a destiempo puede encontrarlo de regreso. Al recibir un impacto, el cuello, la cadera y los brazos reaccionan según el lado, la fuerza, la altura y el peso del luchador.

`js/nocauts.js` combina la trayectoria del golpe decisivo con el peso, los apoyos y los gestos de quien cae. El jab provoca dos pasos en falso. El gancho gira la cabeza y derriba al rival de costado, según la mano que conectó. El uppercut lo levanta y lo deja de espaldas. Un golpe al cuerpo lo dobla de rodillas. Cada poder tiene una entrada propia según el atacante.

`js/lona.js` sincroniza el movimiento del esqueleto con la caída, el ruido de la lona y la vibración de las cuerdas. Para incorporarte durante la cuenta, pulsa repetidamente cualquier botón o toca la pantalla. En una pelea normal el árbitro cuenta hasta diez. Algunos retos terminan con la primera caída.

El luchador en pie tiene su propia animación en `js/derribos.js`. Deja que el brazo termine el golpe, sigue la caída con la mirada y mantiene su postura durante la cuenta. Cuando el rival se incorpora, vuelve a la guardia. En un duelo puedes interrumpir la pose con una provocación. La cámara usa la posición de ambos cuerpos para encuadrar la lona tanto en horizontal como en vertical.

| Luchador | Tras derribar al rival | Al caer por un jab | Sonido al recibir un golpe |
|---|---|---|---|
| Vukán | Abre las garras, enseña los colmillos y se inclina hacia el rival | Cae de rodillas, intenta alzarse y aúlla | Cuero y pelaje |
| Neferkal | Recoge un puño sobre el pecho y señala la lona con el otro | Las vendas se sueltan y se desploma de espaldas | Lino y arena |
| Galvano | Choca los guanteletes y salta una chispa | Dos sacudidas, caída en bloque y una última descarga | Metal y arco eléctrico |
| Farol | Se agacha y acerca el señuelo luminoso | La luz parpadea, se apaga y da dos coletazos | Agua y escamas |
| Vesperia | Despliega las alas y recoge una mano al pecho | Intenta levantar el vuelo y pliega las alas al caer | Membrana y aleteo |
| Maestro Umbra | Hace una reverencia y extiende un guante hacia la lona | Se agrieta la máscara y se inclina en una reverencia | Máscara resquebrajada |
| Tizón | Alza la calabaza encendida y la acerca al caído | Busca a tientas la calabaza que rueda por la lona | Corteza hueca y brasas |

### Repetir el nocaut

Cuando ganes o pierdas por nocaut, pulsa **Ver repetición** o **R** en el resultado. Verás el contacto a cámara lenta y el aterrizaje desde otra posición. Pulsa **Volver** o **Esc** para salir antes. Puedes repetir la jugada cuantas veces quieras hasta dejar el resultado. Con un mando, elige el botón con la cruceta y confirma con A. Para volver, pulsa A, B o Inicio. Las peleas decididas por puntos no tienen repetición.

`js/repeticion.js` guarda en memoria hasta 210 muestras recientes de ambos esqueletos, los gestos y los accesorios. Marca el instante del último impacto y la llegada a la lona con el reloj del combate. Una segunda cámara reproduce e interpola esas poses mientras la partida queda en pausa. El sonido y las partículas acompañan los dos contactos. La repetición se descarta al dejar la pelea y no se envía por la red.

### Victoria de Vukán

En **Ensayar nocaut**, selecciona a Vukán, gana con un golpe y deja abierto el marcador. El lobo baja los guantes, toma aire, levanta el hocico y aúlla durante casi cinco segundos. Después mira a la cámara, da un paso y adelanta la garra izquierda. Mantiene la postura de ataque y la mirada hasta que cambies de pantalla. También lo hace cuando gana el rival y al completar la cartelera.

`js/vukan.js` define las poses, el movimiento de cámara y la orientación de cada ojo. El audio empieza con una inhalación a los 1,59 segundos del corte al ganador. `js/audio.js` carga `assets/vukan-aullido.mp3` cuando aparece el lobo y atenúa la música y las campanadas de los retos mientras suena. El control de efectos regula la voz de Vukán. El locutor tiene su propio volumen.

El proceso de edición sube el tono de la vocal en dos impulsos, sin acelerar la respiración ni acortar el aullido. Para rehacer el audio desde la raíz, usa `python3 taller/aullido.py /ruta/a/aullido.wav` con la toma original de Sound, el banco de combate del proyecto, NumPy y FFmpeg. Para jugar basta el MP3 incluido.

### Victoria de Neferkal

En [Neferkal contra Vukán](http://localhost:8000/taller/vistas/elenco.html?yo=momia&rival=lobo), pulsa **Ensayar nocaut**. Cuando oigas «Fight!», pulsa **I** para lanzar un upper o **K** para un gancho. Durante la caída Neferkal sigue al rival con la mirada. Cuando gana, alza el puño izquierdo por fuera del tocado, cierra el derecho sobre el pectoral e inclina la cabeza.

`momia_victoria` en `js/golpes.js` controla el saludo. `planoNeferkal` en `js/cam.js` deja sitio al puño y al marcador. En el corte a la cámara frontal, `js/actor.js` vuelve a colgar las vendas de los anclajes para que el cambio de posición no les dé impulso.

### Golpes y sonido

En `js/golpes.js` cada luchador tiene cuatro golpes básicos. El rival anuncia la misma acción con una preparación más larga. `js/actor.js` y `js/rig.js` ajustan la postura al blanco en el instante de contacto. El juego espera a que el golpe llegue para resolver el daño o el bloqueo. Las reacciones se definen en `js/moves.js`.

| Luchador | Movimiento | Sonido |
|---|---|---|
| Vukán | Zarpazos desde una postura baja | Garras y gruñidos |
| Neferkal | Latigazo de vendas y empujón con ambas manos | Lino que se tensa y cruje |
| Galvano | Retroceso del pistón y ascenso a dos manos | Metal pesado y descargas |
| Farol | Vuelta con la aleta, embestida frontal y salto | Gotas, aletazos y oleaje |
| Vesperia | Estocada, revés y vuelo | Cortes de garra y batir de alas |
| Maestro Umbra | Batuta, barrido de brazo y reverencia | Máscara y aire aspirado |
| Tizón | Calabaza a la izquierda y herradura a la derecha | Golpe hueco o metálico. En furia usa dos herraduras |

El juego carga tres bancos de efectos en paralelo. `assets/efectos.mp3` contiene las voces originales, el público, el caballo, la campana y los golpes de respaldo. `assets/combate.mp3` añade cuero, bloqueos, caídas, pasos, el ambiente de la cripta y las voces de esfuerzo, dolor, respiración y nocaut de los siete luchadores. Vesperia conserva su voz original con recortes específicos para cada acción.

`assets/ring.mp3` añade dos impactos por personaje y las 26 intervenciones del locutor en inglés. Presenta a los luchadores, anuncia los asaltos, da la salida, cuenta las caídas y proclama el resultado. En **Ajustes → Locutor (inglés)** puedes cambiar su volumen sin tocar los efectos ni la música.

Los índices `js/efectos.js`, `js/combate.js` y `js/ring.js` contienen los recortes. `js/audio.js` combina el sonido de la mano que golpea con el material de quien recibe el impacto. Alterna las tomas, amortigua los bloqueos y baja el ambiente mientras habla el locutor. Si falta un banco, los demás siguen disponibles. Los golpes básicos también tienen un sonido sintetizado de respaldo.

El sonido del guante y el del rival arrancan en el cuadro de contacto y pasan directamente al limitador. La reverberación, las voces y el público conservan su propia mezcla. El juego usa la latencia de salida que informa el navegador para anticipar el aire del movimiento. Si el rival esquiva, solo se oye el movimiento.

La música son dieciocho canciones en `assets/musica/`. Cada monstruo tiene la suya y una versión más rápida y agresiva de la misma, que entra con la furia (`vukan.mp3` y `vukan-furia.mp3`). Si una no carga, el juego toca en su lugar un tema sintetizado.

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
| `efectos.py` | Recortes del banco original y sonido de respaldo si faltan los archivos |
| `audio_combate.py`, `audio_ring.py` | Niveles y separación de las tomas, mezcla de voces, cortes del locutor, materiales, silencio y respaldo si falta un banco |
| `sincronia.py` | Comprueba la sincronía de las 42 parejas a 44,1 y 48 kHz y el sonido de respaldo si faltan archivos. Mide la mezcla de Web Audio antes de la salida al dispositivo |
| `lona.py` | Esquivas, caídas por golpes, técnicas y poderes, reacción de las cuerdas, poses de derribo, encuadre de la cuenta y recuperación de los siete luchadores |
| `nocauts.py` | Los cuatro golpes y los poderes desde ambas esquinas, contacto, encuadre, sonido, salida y conservación del resultado a 30, 60 y 120 FPS. Con `--todos` prueba los 42 cruces |
| `victoria.py` | Nocaut, decisión y campeonato de Vukán y Neferkal. Comprueba el aullido, la mirada, el paso de ataque, la salida anticipada, el silencio y el recorrido de los puños y las vendas durante el saludo |
| `elenco.py` | Selector local, práctica, nocaut a un golpe, combate, volumen del locutor, conservación de la partida y encuadre de las fichas en ocho tamaños |
| `estrategia.py` | Selección de series por dificultad, respuesta a hábitos, olvido y conservación de las fichas de ataques. Comprueba con L y W que la máquina espera al contacto |
| `postura.py` | Agotamiento, recuperación, guardia, zonas heridas, trayectoria de los uppers y apoyo de los pies. Con `--todos` recorre los 42 cruces |
| `temporada.py` | Una pelea por cruce, nivel y perfil de piloto. Registra los resultados y las series en `taller/salida/temporada.jsonl` |
| `impactos.py` | Contacto, reacción, pausa, bloqueo y sonido en ambas direcciones a 30, 60 y 120 FPS. Con `--todos` recorre los 42 cruces y con `--irregular` alterna intervalos de 8,3 a 50 ms |
| `musica.py` | Qué canción suena en cada pantalla, en la furia y al ganar o perder |
| `memoria.py`, `sonidos.py`, `guardias.py` | Memoria, volumen de los sonidos y una lámina con las guardias |

### Comparar dos versiones del combate

Desde `taller/pruebas` puedes pasar a `postura.py` y `temporada.py` la raíz de otra copia completa del juego. Usa archivos distintos para guardar cada temporada.

```bash
python3 estrategia.py
python3 postura.py --todos --repetir
python3 impactos.py --todos
python3 impactos.py --todos --irregular
python3 temporada.py --repetir --salida ../salida/actual.jsonl
python3 temporada.py --repetir --raiz /ruta/a/otra/copia --salida ../salida/anterior.jsonl
```

La temporada completa juega 1.260 peleas por versión. Cruza las 42 parejas con tres dificultades y diez perfiles de piloto. Para una tanda corta, añade `--yo lobo --rival momia --nivel normal`. En los archivos JSONL puedes emparejar los resultados por `yo`, `rival`, `nivel`, `perfil` y `semilla`.

- El navegador de prueba da a los módulos de combate, furia y estrategia secuencias de azar independientes. El piloto conoce la guardia del rival y juega sin dibujar la escena. Sus victorias sirven para comparar versiones. Para medir dificultad humana o rendimiento gráfico hace falta jugar con la imagen activa.
- Con `--repetir`, la temporada vuelve a jugar la primera pelea de cada jugador en orden inverso y compara los resultados. El tiempo de cómputo `ms` depende del equipo y se excluye de esa comparación.
- En la prueba de postura, `--repetir` comprueba un cruce por personaje en orden inverso, con semillas fijas para el balanceo, la expresión facial y los aros de Tizón. `cerca` mide proximidad entre puntos del esqueleto. `saltos` cuenta desplazamientos rápidos del codo o el guante. Ambos ayudan a localizar fotogramas que conviene revisar visualmente.

`caras.py`, `gestos.py` y `retrato_tizon.py` no son pruebas: vuelven a tomar los retratos de los menús.

## Editar un personaje en Blender

Abre una de las escenas en Blender 5.2. Cada archivo incluye la malla, las texturas, el esqueleto y una acción de prueba de cuatro segundos. Con **Espacio** puedes ver la guardia y los dos golpes marcados en la línea de tiempo, o el relincho del caballo. Con **F12** puedes renderizar la vista de estudio.

| Escena | Identificador para exportar | Detalle editable |
|---|---|---|
| [Vukán](taller/modelos/blender/Vukan.blend) | `lobo` | Musculatura de los brazos, brazales, pelaje, cicatriz, colmillos, cadena articulada y puntas de las garras |
| [Neferkal](taller/modelos/blender/Neferkal.blend) | `momia` | Media máscara, tocado articulado, cobra, pectoral y anclajes de las vendas |
| [Galvano](taller/modelos/blender/Galvano.blend) | `galvano` | Monóculo, bobina, grapas y electrodos |
| [Farol](taller/modelos/blender/Farol.blend) | `farol` | Aletas y cuatro huesos del señuelo |
| [Vesperia](taller/modelos/blender/Vesperia.blend) | `vesperia` | Clave de forma `abrir` en cada ala y tres huesos del cabello |
| [Maestro Umbra](taller/modelos/blender/MaestroUmbra.blend) | `umbra` | Máscaras de risa y llanto, melena y casaca |
| [Tizón](taller/modelos/blender/Tizon.blend) | `tizon` | Calabaza articulada, herraduras y vestuario |
| [Caballo de Tizón](taller/modelos/blender/Caballo.blend) | `caballo` | Esqueleto de cuadrúpedo, silla, orejas y quijada |

Activa las superposiciones para ver los huesos. Para esculpir, selecciona el esqueleto y elige **Posición de reposo** en sus propiedades. Puedes ocultar el estudio y la colección de efectos de vista previa. Conserva los nombres de las piezas y los huesos que usan las animaciones. Aplica los modificadores de modelado antes de exportar y deja activos el esqueleto y la previsualización del pelo.

### Vukán y Neferkal

En la malla `cuerpo`, las claves de forma `tensionL` y `tensionR` contraen los brazos. La cabeza de Vukán tiene la clave `grunido`. En Neferkal, `sentencia` mueve a la vez la cabeza y la media máscara. Al esculpir una expresión, edita la clave correspondiente y conserva la posición de los ojos.

En Vukán, `Peinado` y `Largo` controlan el pelo. El alfa del atributo `Tono` en la cabeza y el cuerpo regula la cobertura de la pintura sobre el pelaje. Al cambiar la forma del brazo, ajusta también los mechones de `mechonC`, los grilletes y las placas de `brazales`. Cada mitad de los brazales está ligada a su antebrazo, `farmL` o `farmR`. En cada malla de garras, el grupo de vértices `Puntas` marca un vértice por garra para el inicio de cada estela.

Los huesos `cadenaL` y `cadenaR` de Vukán y `nemesL` y `nemesR` de Neferkal permiten revisar la inercia de cada lado. En el ring, `js/actor.js` calcula su movimiento a partir de la velocidad del punto de apoyo. Para probar ambos lados, abre [Vukán contra Neferkal](http://localhost:8000/taller/vistas/elenco.html?yo=lobo&rival=momia) en el servidor local e intercambia los luchadores.

### Pasar cambios al juego

Guarda la escena. Desde la raíz del repositorio en macOS, estos comandos exportan a Vesperia y actualizan la barra de carga. En otros sistemas puedes sustituir la ruta por `blender`.

```bash
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
"$BLENDER" -b --factory-startup --disable-autoexec --python-exit-code 1 -P taller/modelos/exporta_blender.py -- vesperia
python3 taller/modelos/pesos.py
```

Puedes pasar varios identificadores o quitar `vesperia` para exportar los ocho modelos. Con `--salida taller/salida/prueba` puedes ensayar en otra carpeta. Para comprobar que las escenas guardadas corresponden a las mallas publicables, ejecuta lo siguiente. La comprobación solo lee archivos.

```bash
"$BLENDER" -b --factory-startup --disable-autoexec --python-exit-code 1 -P taller/modelos/exporta_blender.py -- --comprobar
```

Para probar también los pesos, las texturas empaquetadas y una edición temporal en cada archivo, ejecuta la prueba desde la raíz. Los cambios de prueba se descartan al cerrar Blender.

```bash
"$BLENDER" -b --factory-startup --disable-autoexec --python-exit-code 1 -P taller/pruebas/modelos_blender.py
```

El exportador genera `assets/<identificador>.json` a partir de la malla en reposo, las normales, las UV, los pesos de los huesos, los colores, las claves de forma y las propiedades del material y del esqueleto. Las texturas del juego son los WebP de `assets/`. Si las repintas, guarda allí las imágenes actualizadas y vuelve a empaquetarlas en la escena.

En la web y en Android, Three.js anima los modelos exportados. Las luces, la cámara y las acciones de prueba se quedan en Blender. El juego sigue calculando los golpes, las expresiones, la caída, la victoria y los efectos en tiempo real. Puedes probar el resultado en [el ensayo local](http://localhost:8000/taller/vistas/elenco.html).

### Reconstruir las bases originales

Los siguientes programas conservan el proceso original de escultura. Escriben sobre los recursos del juego y se usan solo para reconstruir las bases. La edición habitual parte de los archivos `.blend` de arriba. Para reconstruir los cuerpos se descarga la malla de MakeHuman aparte.

```bash
git clone https://github.com/makehumancommunity/mpfb2 taller/externo/mpfb2
git -C taller/externo/mpfb2 checkout 30c159e4632ce72a6c0c6ec9650987cf432608cc

cd taller/modelos
python3 tizon.py            # esculpe y pinta
python3 dano.py tizon       # golpes y heridas
python3 mon2json.py tizon   # malla para el juego
python3 pesos.py            # barra de carga
```

Los otros son `momia.py`, `galvano.py`, `farol.py`, `vesperia.py`, `umbra.py`, `caballo.py` y `wolf.py`. Este último crea la base de Vukán.

Para volver a esculpir a Vukán, ejecuta estos pasos desde `taller/modelos` con Blender 5.2. En macOS, el ejecutable suele estar en `/Applications/Blender.app/Contents/MacOS/Blender`.

```bash
python3 wolf.py
blender -b --factory-startup --python-exit-code 1 -P vukan.py -- --blend ../salida/Vukan.blend
python3 dano.py lobo
python3 pesos.py
cd ../pruebas
python3 caras.py lobo
python3 gestos.py lobo
```

`vukan.py` ensancha el cuerpo, retoca la cabeza y los ojos, modela la crin y añade la hebilla. Conserva los 25 huesos de combate. Escribe directamente el JSON del juego y puede guardar el modelo en reposo con `--blend`. Con `--base` puedes usar una carpeta con el `lobo.mon` o `lobo.json` anterior al rediseño y las tres texturas de color originales del cuerpo, la cabeza y la mandíbula. El script detecta si ya se aplicó la escultura.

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

Para reconstruir el banco de combate, `taller/combate.py` usa los impactos y la voz de Vesperia de `assets/efectos.mp3` junto con las tomas de Sound. Requiere NumPy y FFmpeg con libmp3lame. Los WAV originales se guardan fuera del repositorio.

- En `fuentes-combate` van `cuero.wav`, `ring.wav`, `aire.wav`, `lobo.wav`, `bestia.wav`, `momia.wav`, `nocaut.wav` y `cripta.wav`.
- En `fuentes-elenco` van `voz-galvano.wav`, `voz-farol.wav`, `voz-umbra.wav`, `voz-tizon.wav`, `fx-galvano.wav`, `fx-arco.wav`, `fx-farol.wav`, `fx-vesperia.wav`, `fx-corte.wav`, `fx-umbra.wav` y `fx-tizon.wav`.
- En `fuentes-locutor` van `locutor.wav`, `contacto.wav` y `texturas.wav`. El segundo comando reutiliza también el banco que genera el primero.

```bash
python3 taller/combate.py fuentes-combate fuentes-elenco
python3 taller/ring.py fuentes-locutor
```

Cada programa genera el MP3 y su índice juntos en `assets/` y `js/`. Los WAV y las herramientas de mezcla solo hacen falta para reconstruir los bancos.

## Agregar un monstruo

1. **Modelo y arena:** una escena en `taller/modelos/blender/`, su identificador en `MODELOS` de `exporta_blender.py`, su arena en `arenas.py` y su niebla en `compone.py`.
2. **Ficha:** datos, textos y su lugar en la cartelera, en `chars.js` y `arena.js`.
3. **Cuerpo:** `golpes.js`, `guardias.js`, `gestos.js`, `cara.js` y `dano.js`.
4. **Pelea:** su furia en `furia.js`; técnica, poder y ataque especial en `fight.js`; voz y tema en `audio.js`.
5. **Premios:** aspectos y retos en `premios.js` y `metas.js`. El total de campanadas y los textos que dicen cuántos monstruos hay también cambian.
6. **Dos jugadores:** `duelo.js` y `sala.js`.
7. **Retratos:** `caras.py` y `gestos.py`.

## Licencias

Los personajes, arenas, animaciones y código se hicieron para este juego. La música se generó con Suno. Las piezas de terceros y sus licencias están en `licencias.txt`.
