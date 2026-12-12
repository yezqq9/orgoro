# orgoro

Un temporizador Pomodoro para estudiar, con un personaje en 3D que sube de nivel según lo que estudias.

## Qué es

Es una página web hecha con HTML, CSS y JavaScript, sin frameworks ni servidor. Antes de empezar armas un plan de la sesión, por ejemplo 2 horas de Cálculo I y 3 de Programación, y eliges cuánto dura cada bloque de estudio y de descanso. El reloj va recorriendo ese plan solo, alterna estudio y descanso, avisa con un sonido en cada cambio y se detiene al completar todas las horas.

Cada bloque de estudio terminado le da al personaje experiencia (XP) en la materia que estudiaste y monedas de oro. La XP sube el nivel de la materia y de su área. Al subir de nivel, el personaje celebra y va ganando rasgos según lo que más estudias: gafas, audífonos, una bata de laboratorio, insignias. El oro se gasta en una tienda de peinados, lentes, sombreros y otros cosméticos.

Las materias son las de la malla de Ingeniería Civil en Informática y Telecomunicaciones de la Universidad Diego Portales, pero se pueden cambiar por cualquier otra (ver más abajo).

## Planificar con IA (opcional)

En la tarjeta del plan puedes escribir, por ejemplo, "tengo 4 horas, certamen de Cálculo I y tarea de Programación", y un modelo de IA propone el plan. Nada cambia hasta que pulsas **Usar este plan**.

La IA corre en tu computador con [Ollama](https://ollama.com):

1. Instala Ollama y déjalo abierto.
2. Baja el modelo con `ollama pull llama3.2`.
3. Haz doble clic en `abrir.cmd` (Windows), que abre la app en `http://localhost:8765`, y pulsa **✨ Planificar con IA**. Con `index.html` abierto directamente como archivo, Ollama rechaza la conexión. El progreso guardado en una de las dos formas de abrirla no aparece en la otra.

Sin Ollama, el resto de la app funciona igual. El modelo se cambia en `ia.js`. Si publicas la página en GitHub Pages, Ollama rechaza la conexión salvo que agregues esa dirección en la variable de entorno `OLLAMA_ORIGINS`.

## Cómo ejecutar

No hay nada que instalar ni compilar (salvo Ollama, si quieres usar la IA). Basta con abrir `index.html` en el navegador (Chrome, Edge o Firefox actuales). Funciona sin internet, porque la única librería externa, Three.js r149, viene incluida en la carpeta `lib/`.

También se puede publicar tal cual con GitHub Pages, ya que son solo archivos estáticos.

## Cómo se usa

1. En **Ritmo** se eligen los minutos de estudio y de descanso, por ejemplo 50 y 10.
2. En **Plan de la sesión** se agregan materias con sus horas. El total de la sesión es la suma del plan, y cuenta tanto el estudio como los descansos.
3. Se pulsa **Iniciar**. El anillo del reloj se llena a medida que avanza el bloque, y debajo aparece cuánto falta de la sesión y a qué hora termina.
4. Al terminar cada bloque de estudio se suman XP y oro, y queda anotado en el historial.

Desde la barra de arriba se accede a lo demás:

- **Perfiles:** cada perfil tiene su propio personaje, plan, XP, oro, notas e historial.
- **📓 Registro:** las notas de cada ramo y el historial de horas estudiadas.
- **🪙 Tienda:** donde se gasta el oro.
- **♪ Sonido:** música de ambiente (lofi, café o lluvia, o un archivo propio), volumen y el aviso de cambio de bloque.

## El personaje

El personaje está armado en 3D con formas simples (esferas, cápsulas y cilindros) y se puede girar arrastrándolo con el mouse. Desde **Editar personaje** se cambia su nombre, piel, peinado, colores, ojos, boca, cejas, lentes, barba y sombrero. Las opciones que se venden en la tienda aparecen con candado hasta comprarlas.

Mientras estudias, el personaje hace algo según el área de la materia: lee un libro, escribe en un cuaderno, usa un laptop o sostiene un matraz. En los descansos toma café. También respira, parpadea y mueve la cabeza.

Su título y su personalidad salen de las dos áreas que más ha estudiado, por ejemplo "Experto · Perfil matemático con toque programador".

## Niveles, oro y rasgos

Un minuto de estudio da 1 de XP. El nivel se calcula como `floor(sqrt(xp / 60)) + 1`, así que el nivel 2 llega a la hora, el 3 a las 4 horas, el 4 a las 9 y el 10 a las 81. Cada nivel pide más que el anterior. El nivel de un área (por ejemplo Matemáticas) usa la suma de la XP de todas sus materias.

Cada área desbloquea tres rasgos visibles al llegar a los niveles 2, 4 y 6 (1, 9 y 25 horas de estudio en esa área). El último siempre es una insignia del color del área, que se ve en el pecho del personaje.

El oro también es 1 moneda por minuto de estudio completado. Los descansos no dan ni XP ni oro, y un bloque interrumpido tampoco.

## Notas e historial

En el registro de notas se eligen un ramo y sus evaluaciones, cada una con su nota y su ponderación en porcentaje. Una evaluación sin nota cuenta como pendiente. Con eso se calcula:

- el promedio actual de lo que ya tiene nota,
- qué promedio hace falta en lo pendiente para aprobar,
- si el ramo ya está asegurado o ya no alcanza,
- la nota final y si se aprobó, cuando todas las evaluaciones tienen nota.

Se usa la escala chilena de 1,0 a 7,0, aprobando con 4,0. La nota final se redondea a un decimal, así que 3,95 ya aprueba. Si las ponderaciones no suman 100%, aparece un aviso.

El historial anota solo cada bloque de estudio completado, con la fecha, la materia y los minutos. Se muestra agrupado por día, con filtros por materia y por período, y con el total de horas de cada materia.

## Cómo adaptarlo

Casi todo lo que define el juego está en `skills.js`, pensado para editarse sin tocar la lógica:

- `MATERIAS`: una línea por materia, con su nombre, su semestre y su área. El semestre sirve para elegirla en el plan y el área es la skill que se ve en el panel.
- `ACCION_POR_AREA`: qué hace el personaje mientras se estudia cada área.
- `RASGOS`: el perfil, las cualidades, el color y los rasgos de cada área, con el nivel que piden.
- `TIENDA` y `ORO_POR_MINUTO`: los artículos, sus precios y cuánto oro se gana.
- `NOTA_MIN`, `NOTA_MAX` y `NOTA_APROBACION`: la escala de notas.

Los colores de la página están todos al principio de `style.css`. Hay modo oscuro automático según el sistema.

## Decisiones de diseño

**Tiempo exacto.** El reloj no resta 1 cada segundo. Al iniciar un bloque guarda la hora exacta en que debe terminar (`horaFin`) y en cada actualización calcula `horaFin - Date.now()`. Así no se atrasa aunque el navegador frene los temporizadores, y al pausar y reanudar se vuelve a calcular desde lo que faltaba.

**El plan como bolsas de tiempo.** Cada materia del plan es una bolsa con sus horas. Cada bloque de estudio o descanso saca su duración de la bolsa, y el último sale más corto si no cuadra. Cuando la bolsa se vacía se pasa a la siguiente materia, y cuando no quedan materias termina la sesión.

**Animación con poco gasto.** El 3D se dibuja a 20 cuadros por segundo y no a 60. Se detiene solo si la pestaña está oculta o el personaje no se ve en pantalla, y se puede apagar desde el editor. Si el sistema pide reducir movimiento, empieza apagada. Si el navegador no tiene WebGL, se muestra un avatar simple en 2D.

**Sonidos generados por código.** La música de ambiente y los avisos se crean con la Web Audio API, sin archivos de audio. El lofi se programa con dos segundos de ventaja, para que siga sonando aunque la pestaña esté en segundo plano.

**Datos en el navegador.** Todo se guarda en `localStorage`, bajo la clave `pomodoro-datos`. No hay cuentas ni servidor, así que los datos son de ese navegador en ese computador.

## Limitaciones conocidas

- Los datos no se sincronizan entre dispositivos y se pierden si se borran los datos del sitio. Todavía no hay una forma de exportarlos.
- Los navegadores solo dejan reproducir audio después de un clic, así que la música empieza con **Iniciar** o **Reproducir**, nunca sola al abrir la página.
- Si se estudia con otra pestaña al frente y sin música, el navegador puede retrasar hasta un minuto el cambio de bloque y su aviso. La cuenta del tiempo sigue siendo exacta.
- Solo se registran los bloques hechos con el reloj; no se pueden anotar horas a mano.

## Pruebas realizadas

No hay pruebas automáticas. La página se revisó abriéndola en Edge sin pantalla (modo headless) sobre una copia del proyecto, con un script que la deja en distintos estados: una sesión en marcha, un personaje con experiencia y rasgos, notas de ejemplo, el historial, la tienda y el editor. En cada caso se sacó una captura y se revisó la consola, sin errores de JavaScript. También se revisaron a mano los cálculos de notas con casos conocidos.

## Estructura del repositorio

- `index.html`: la estructura de la página, las ventanas emergentes y el orden en que se cargan los scripts.
- `style.css`: todos los estilos, ordenados por secciones, con los colores al principio.
- `app.js`: la lógica, organizada en pasos numerados: reloj, plan, perfiles, XP, personaje, sonido, personalidad, oro y tienda, notas e historial.
- `personaje3d.js`: el personaje 3D, sus piezas, sus acciones, sus rasgos y su animación.
- `skills.js`: las materias y todas las tablas editables descritas arriba.
- `sonido.js`: la música de ambiente y los avisos.
- `ia.js`: el botón "Planificar con IA" y la llamada a Ollama.
- `abrir.cmd` y `abrir.ps1`: abren la app en `localhost`, para usar la IA.
- `lib/three.min.js`: Three.js r149.
