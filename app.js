// Paso 1: convertir segundos a texto "MM:SS"
function formatear(segundos) {
  const minutos = Math.floor(segundos / 60);
  const resto = segundos % 60;

  const mm = String(minutos).padStart(2, "0");
  const ss = String(resto).padStart(2, "0");

  return mm + ":" + ss;
}

// Paso 2: botón Iniciar

let fase = "estudio"; // "estudio" o "descanso"

// Lee los minutos que escribió el usuario y los pasa a segundos
function duracionDe(unaFase) {
  const id = unaFase === "estudio" ? "minEstudio" : "minDescanso";
  const minutos = Number(document.getElementById(id).value);
  return Math.max(1, Math.round((minutos > 0 ? minutos : 1) * 60)); // si el valor no sirve, usa 1 minuto
}

let sesionTerminada = false;
let planIndice = 0;   // en qué punto del plan vamos (0 = el primero)
let bolsa = 0;        // segundos del punto actual que aún no se reparten en bloques
let bloqueActual = 0; // segundos del bloque que está corriendo

// Toma el siguiente bloque de la bolsa; el último puede salir más corto
function siguienteBloque() {
  const bloque = Math.min(duracionDe(fase), bolsa);
  bolsa -= bloque;
  bloqueActual = bloque;
  return bloque;
}

let segundosRestantes = duracionDe(fase); // cuánto falta ahora mismo
let horaFin = null;               // el momento exacto en que terminará
let intervalo = null;             // guarda el "repetidor" para poder pararlo

const reloj = document.getElementById("reloj");

function actualizar() {
  const msRestantes = horaFin - Date.now();
  segundosRestantes = Math.max(0, Math.round(msRestantes / 1000));
  reloj.textContent = formatear(segundosRestantes);
  mostrarRestante();
  actualizarAnillo();

  if (segundosRestantes === 0) {
    clearInterval(intervalo);
    intervalo = null;
    alTerminarBloque(); // suma la XP y decide qué viene después
  }
}

function iniciar() {
  // no hacer nada si ya corre, si la sesión acabó o si el plan está vacío
  if (intervalo !== null || sesionTerminada || planActual().length === 0) return;
  horaFin = Date.now() + segundosRestantes * 1000;
  intervalo = setInterval(actualizar, 250);
  actualizar();
}

document.getElementById("iniciar").addEventListener("click", iniciar);

// Paso 3: botones Pausar y Reiniciar

function pausar() {
  if (intervalo === null) return; // si no está corriendo, no hay nada que pausar
  actualizar();                   // fija cuánto falta justo ahora
  clearInterval(intervalo);       // detiene el repetidor
  intervalo = null;
  mostrarRestante();              // en pausa ya no se estima la hora de término
}

function reiniciar() {
  clearInterval(intervalo);
  intervalo = null;
  fase = "estudio";
  sesionTerminada = false;
  planIndice = 0;
  if (planActual().length === 0) {
    segundosRestantes = duracionDe(fase); // sin plan, solo se muestra el reloj
    bloqueActual = 0;
  } else {
    empezarPuntoDelPlan();
  }
  reloj.textContent = formatear(segundosRestantes);
  mostrarFase();
}

document.getElementById("pausar").addEventListener("click", pausar);
document.getElementById("reiniciar").addEventListener("click", reiniciar);

// Paso 4: minutos configurables y cambio entre estudio y descanso

const etiquetaFase = document.getElementById("fase");

function mostrarFase() {
  mostrarEtiquetaFase();
  dibujarAvatar(); // el personaje cambia de acción según la fase
  mostrarRestante();
  actualizarAnillo();
}

function mostrarEtiquetaFase() {
  if (sesionTerminada) {
    etiquetaFase.textContent = "Sesión completada";
    return;
  }
  if (planActual().length === 0) {
    etiquetaFase.textContent = "Agrega una materia al plan";
    return;
  }
  if (fase === "estudio") {
    etiquetaFase.textContent = "Estudio · " + planActual()[planIndice].skill;
  } else {
    etiquetaFase.textContent = "Descanso";
  }
}

function cambiarFase() {
  fase = fase === "estudio" ? "descanso" : "estudio";
  segundosRestantes = siguienteBloque();
  mostrarFase();
}

// Si cambias los minutos con el reloj parado, el reloj se ajusta al momento
function alCambiarMinutos() {
  guardarAjustes(); // recuerda los números en el perfil activo
  if (intervalo === null) reiniciar();
}

document.getElementById("minEstudio").addEventListener("input", alCambiarMinutos);
document.getElementById("minDescanso").addEventListener("input", alCambiarMinutos);

// Paso 5: la sesión total termina cuando se reparte todo su tiempo

function terminarSesion() {
  sesionTerminada = true;
  mostrarFase();
  avisar("fin");
  Sonido.detener(); // la música se apaga al terminar
  actualizarBotonSonido();
}

// Paso 6: perfiles guardados en el navegador (localStorage)

const CLAVE = "pomodoro-datos"; // nombre bajo el que se guarda todo
const AJUSTES_INICIALES = { minEstudio: 25, minDescanso: 5 };

// Lee lo guardado. Si no hay nada (o está dañado), crea un perfil "Principal".
function cargarDatos() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE));
    if (guardado && guardado.perfiles && Object.keys(guardado.perfiles).length > 0) {
      return guardado;
    }
  } catch (error) {
    // si falla, seguimos con el perfil por defecto
  }
  return {
    perfilActivo: "Principal",
    perfiles: { Principal: { ...AJUSTES_INICIALES } }
  };
}

function guardarDatos() {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(datos));
  } catch (error) {
    // si el navegador no deja guardar, la página sigue funcionando sin recordar
  }
}

let datos = cargarDatos();

const selectorPerfil = document.getElementById("perfil");

// Rellena la lista desplegable con los nombres de los perfiles
function llenarSelector() {
  selectorPerfil.innerHTML = "";
  for (const nombre of Object.keys(datos.perfiles)) {
    const opcion = document.createElement("option");
    opcion.value = nombre;
    opcion.textContent = nombre;
    selectorPerfil.appendChild(opcion);
  }
  selectorPerfil.value = datos.perfilActivo;
}

// Pone en los campos los ajustes del perfil activo y reinicia el reloj
function cargarPerfilEnPantalla() {
  const ajustes = datos.perfiles[datos.perfilActivo];
  document.getElementById("minEstudio").value = ajustes.minEstudio;
  document.getElementById("minDescanso").value = ajustes.minDescanso;
  dibujarPlan();
  concederLoEquipado();
  dibujarOro();
  llenarEditorPersonaje();
  llenarEditorApariencia();
  dibujarPersonaje();
  reiniciar();
}

// Copia lo que hay en los campos al perfil activo y lo guarda
function guardarAjustes() {
  datos.perfiles[datos.perfilActivo] = {
    ...datos.perfiles[datos.perfilActivo], // conserva lo demás (personaje y skills, más adelante)
    minEstudio: document.getElementById("minEstudio").value,
    minDescanso: document.getElementById("minDescanso").value
  };
  guardarDatos();
}

selectorPerfil.addEventListener("change", function () {
  datos.perfilActivo = selectorPerfil.value;
  guardarDatos();
  cargarPerfilEnPantalla();
});

document.getElementById("nuevoPerfil").addEventListener("click", function () {
  const nombre = (prompt("Nombre del nuevo perfil:") || "").trim();
  if (nombre === "") return;
  if (Object.hasOwn(datos.perfiles, nombre)) {
    alert("Ya existe un perfil con ese nombre.");
    return;
  }
  datos.perfiles[nombre] = { ...AJUSTES_INICIALES };
  datos.perfilActivo = nombre;
  guardarDatos();
  llenarSelector();
  cargarPerfilEnPantalla();
});

document.getElementById("borrarPerfil").addEventListener("click", function () {
  if (Object.keys(datos.perfiles).length === 1) {
    alert("Tiene que quedar al menos un perfil.");
    return;
  }
  if (!confirm('¿Borrar el perfil "' + datos.perfilActivo + '"?')) return;
  delete datos.perfiles[datos.perfilActivo];
  datos.perfilActivo = Object.keys(datos.perfiles)[0];
  guardarDatos();
  llenarSelector();
  cargarPerfilEnPantalla();
});

// Paso 7: personaje, XP y niveles

const MINUTOS_BASE = 60; // el nivel 2 se alcanza a los 60 min; cada nivel pide más que el anterior

// XP guardada de una skill en el perfil activo (1 minuto estudiado = 1 XP)
function xpDe(skill) {
  const perfil = datos.perfiles[datos.perfilActivo];
  return (perfil.xp && perfil.xp[skill]) || 0;
}

// Suma XP a una skill, la guarda y redibuja el panel.
// Si con eso sube de nivel la materia o su área, avisa y el personaje celebra.
function sumarXP(skill, minutos) {
  const perfil = datos.perfiles[datos.perfilActivo];
  const area = AREA_DE[skill];

  const antes = {
    materia: nivelDe(xpDe(skill)),
    area: area ? nivelDeArea(area) : 0
  };

  perfil.xp = perfil.xp || {};
  perfil.xp[skill] = (perfil.xp[skill] || 0) + minutos;
  guardarDatos();
  dibujarPersonaje();

  const despues = {
    materia: nivelDe(xpDe(skill)),
    area: area ? nivelDeArea(area) : 0
  };
  if (despues.materia > antes.materia || despues.area > antes.area) {
    anunciarSubida(skill, area, antes, despues);
  }
}

// Nivel según la XP: 0 min = nivel 1, 60 = 2, 240 = 3, 540 = 4, ...
function nivelDe(xp) {
  return Math.floor(Math.sqrt(xp / MINUTOS_BASE)) + 1;
}

// Cuánto de la barra está llena (de 0 a 1) dentro del nivel actual
function progresoDe(xp) {
  const nivel = nivelDe(xp);
  const desde = MINUTOS_BASE * (nivel - 1) ** 2;
  const hasta = MINUTOS_BASE * nivel ** 2;
  return (xp - desde) / (hasta - desde);
}

// Una fila del panel: nombre, barra y nivel
function crearFila(nombre, xp, esPrincipal) {
  const fila = document.createElement("div");
  fila.className = esPrincipal ? "skill padre" : "skill";

  const etiqueta = document.createElement("span");
  etiqueta.textContent = nombre;

  const barra = document.createElement("div");
  barra.className = "barra";
  const relleno = document.createElement("div");
  relleno.className = "relleno";
  relleno.style.width = Math.round(progresoDe(xp) * 100) + "%";
  barra.appendChild(relleno);

  const nivel = document.createElement("span");
  nivel.className = "nivel";
  nivel.textContent = "LVL " + nivelDe(xp);

  fila.append(etiqueta, barra, nivel);
  return fila;
}

// Dibuja el personaje y todas sus skills
function dibujarPersonaje() {
  dibujarAvatar();
  dibujarPersonalidad();

  const contenedor = document.getElementById("skills");
  // recordar qué áreas estaban desplegadas, para no cerrarlas al redibujar
  const abiertos = new Set(
    Array.from(contenedor.querySelectorAll("details[open]")).map(function (d) {
      return d.dataset.area;
    })
  );
  contenedor.innerHTML = "";

  for (const [area, materias] of Object.entries(CATALOGO_AREAS)) {
    // la skill principal vale la suma de la XP de sus materias
    let total = 0;
    for (const materia of materias) total += xpDe(materia);

    const detalles = document.createElement("details");
    detalles.dataset.area = area;
    detalles.open = abiertos.has(area);
    const resumen = document.createElement("summary");
    resumen.appendChild(crearFila(area, total, true));
    detalles.appendChild(resumen);

    for (const materia of materias) {
      detalles.appendChild(crearFila(materia, xpDe(materia), false));
    }
    contenedor.appendChild(detalles);
  }
}

// Paso 8: plan de la sesión (qué materia estudio y cuántas horas)

// El plan del perfil activo: una lista como [{ skill: "Cálculo I", horas: 2 }, ...]
function planActual() {
  const perfil = datos.perfiles[datos.perfilActivo];
  perfil.plan = perfil.plan || [];
  return perfil.plan;
}

// Llena la lista de materias, agrupadas por semestre
function llenarSelectorSkills() {
  const selector = document.getElementById("planSkill");
  for (const [grupo, materias] of Object.entries(CATALOGO_SEMESTRES)) {
    const bloque = document.createElement("optgroup");
    bloque.label = grupo;
    for (const materia of materias) {
      const opcion = document.createElement("option");
      opcion.value = materia;
      opcion.textContent = materia;
      bloque.appendChild(opcion);
    }
    selector.appendChild(bloque);
  }
}

// Muestra el plan en pantalla, con un botón para quitar cada punto
function dibujarPlan() {
  const lista = document.getElementById("listaPlan");
  lista.innerHTML = "";
  let total = 0;

  planActual().forEach(function (punto, posicion) {
    total += punto.horas;

    const item = document.createElement("li");
    const texto = document.createElement("span");
    texto.textContent = punto.skill + " · " + punto.horas + " h";

    const quitar = document.createElement("button");
    quitar.className = "chico";
    quitar.textContent = "Quitar";
    quitar.addEventListener("click", function () {
      quitarDelPlan(posicion);
    });

    item.append(texto, quitar);
    lista.appendChild(item);
  });

  const totalRedondeado = Math.round(total * 100) / 100;
  document.getElementById("totalPlan").textContent =
    total > 0 ? "Total: " + totalRedondeado + " h" : "";
}

// Cambiar el plan reinicia la sesión, así que no se permite con el reloj corriendo
function planBloqueado() {
  if (intervalo !== null) {
    alert("Pausa o reinicia el reloj antes de cambiar el plan.");
    return true;
  }
  return false;
}

function agregarAlPlan() {
  if (planBloqueado()) return;
  const skill = document.getElementById("planSkill").value;
  const horas = Number(document.getElementById("planHoras").value);
  if (!(horas > 0)) {
    alert("Escribe cuántas horas vas a estudiar (más que 0).");
    return;
  }
  planActual().push({ skill: skill, horas: horas });
  guardarDatos();
  dibujarPlan();
  reiniciar();
}

function quitarDelPlan(posicion) {
  if (planBloqueado()) return;
  planActual().splice(posicion, 1);
  guardarDatos();
  dibujarPlan();
  reiniciar();
}

// Prepara el punto actual del plan: su bolsa de tiempo y su primer bloque de estudio
function empezarPuntoDelPlan() {
  fase = "estudio";
  bolsa = Math.round(planActual()[planIndice].horas * 3600);
  segundosRestantes = siguienteBloque();
  mostrarFase();
}

// Se llama cuando un bloque llega a 0: suma la XP y decide qué sigue
function alTerminarBloque() {
  // solo el estudio suma XP, y va a la materia de este punto del plan
  if (fase === "estudio") {
    const minutosEstudiados = bloqueActual / 60;
    sumarXP(planActual()[planIndice].skill, minutosEstudiados);
    sumarOro(minutosEstudiados * ORO_POR_MINUTO); // además de XP, gana oro para gastar en la tienda
    registrarEstudio(planActual()[planIndice].skill, minutosEstudiados); // y queda anotado en el historial
  }

  if (bolsa > 0) {
    cambiarFase(); // aún queda tiempo en este punto: estudio <-> descanso
    avisar(fase === "descanso" ? "descanso" : "estudio");
    iniciar();
    return;
  }

  planIndice++; // este punto del plan se completó
  if (planIndice >= planActual().length) {
    terminarSesion(); // era el último punto
  } else {
    empezarPuntoDelPlan(); // empieza la siguiente materia
    avisar("estudio");
    iniciar();
  }
}

document.getElementById("agregarPlan").addEventListener("click", agregarAlPlan);
llenarSelectorSkills();

// Paso 9: personaje configurable (nombre, emoji o letra, color e imagen)

// Los datos del personaje del perfil activo: { nombre, emoji, color, imagen }
function personajeActual() {
  const perfil = datos.perfiles[datos.perfilActivo];
  perfil.personaje = perfil.personaje || {};
  return perfil.personaje;
}

// Intenta crear el visor 3D. Si el navegador no tiene WebGL o falta Three.js,
// se queda con el avatar simple de antes.
let visor3D = null;
try {
  if (typeof THREE !== "undefined") {
    visor3D = crearVisor3D(document.getElementById("avatar"));
    document.getElementById("avatar").classList.add("avatar3d");
    document.body.classList.add("modo3d"); // el CSS usa esta marca para mostrar los controles 3D
  }
} catch (error) {
  visor3D = null;
}

// Pone el avatar, el nombre y el color en pantalla
function dibujarAvatar() {
  const pj = personajeActual();
  const nombre = pj.nombre || datos.perfilActivo; // sin nombre propio, usa el del perfil
  if (visor3D) {
    // personaje 3D: su apariencia, su acción del momento y los rasgos que ganó con sus skills
    visor3D.actualizar(pj.apariencia, accionActual(), rasgosActivos());
  } else {
    // sin 3D: avatar simple con imagen, emoji o inicial
    const avatar = document.getElementById("avatar");
    avatar.innerHTML = "";
    if (pj.imagen) {
      const foto = document.createElement("img");
      foto.src = pj.imagen;
      foto.alt = nombre;
      avatar.appendChild(foto);
    } else {
      avatar.textContent = pj.emoji || nombre.charAt(0).toUpperCase();
    }
  }

  document.getElementById("nombrePersonaje").textContent = nombre;
  // el color se aplica a todo el panel: borde del avatar y barras
  document.documentElement.style.setProperty("--color-pj", pj.color || "");
}

// Rellena los campos del editor con los datos del personaje
function llenarEditorPersonaje() {
  const pj = personajeActual();
  document.getElementById("pjNombre").value = pj.nombre || datos.perfilActivo;
  document.getElementById("pjEmoji").value = pj.emoji || "";
  document.getElementById("pjColor").value = pj.color || "#222222";
}

document.getElementById("pjNombre").addEventListener("input", function (evento) {
  personajeActual().nombre = evento.target.value.trim();
  guardarDatos();
  dibujarAvatar();
});

document.getElementById("pjEmoji").addEventListener("input", function (evento) {
  // máximo 2 caracteres (Array.from cuenta bien los emojis)
  personajeActual().emoji = Array.from(evento.target.value.trim()).slice(0, 2).join("");
  guardarDatos();
  dibujarAvatar();
});

document.getElementById("pjColor").addEventListener("input", function (evento) {
  personajeActual().color = evento.target.value;
  guardarDatos();
  dibujarAvatar();
});

// La imagen se recorta a un cuadrado de 256x256 para que ocupe poco espacio
document.getElementById("pjImagen").addEventListener("change", function (evento) {
  const archivo = evento.target.files[0];
  if (!archivo) return;

  const lector = new FileReader();
  lector.onload = function () {
    const imagen = new Image();
    imagen.onerror = function () {
      alert("No pude leer esa imagen.");
    };
    imagen.onload = function () {
      const lado = 256;
      const lienzo = document.createElement("canvas");
      lienzo.width = lado;
      lienzo.height = lado;

      // recorte cuadrado desde el centro de la imagen
      const corte = Math.min(imagen.width, imagen.height);
      const x = (imagen.width - corte) / 2;
      const y = (imagen.height - corte) / 2;
      lienzo.getContext("2d").drawImage(imagen, x, y, corte, corte, 0, 0, lado, lado);

      personajeActual().imagen = lienzo.toDataURL("image/png");
      guardarDatos();
      dibujarAvatar();
    };
    imagen.src = lector.result;
  };
  lector.readAsDataURL(archivo);
  evento.target.value = ""; // permite volver a elegir el mismo archivo después
});

document.getElementById("pjQuitarImagen").addEventListener("click", function () {
  delete personajeActual().imagen;
  guardarDatos();
  dibujarAvatar();
});

// Paso 10: controles de apariencia del personaje 3D

const TONOS_PIEL = ["#fde2c8", "#f1c27d", "#e0a96d", "#c68642", "#8d5524", "#5c3a21"];

// Qué campo del editor controla qué parte de la apariencia
const CAMPOS_APARIENCIA = {
  pjPeinado: "peinado",
  pjPelo: "pelo",
  pjRopa: "ropa",
  pjPantalon: "pantalon",
  pjOjos: "ojos",
  pjBoca: "boca",
  pjCejas: "cejas",
  pjLentes: "lentes",
  pjBarba: "barba",
  pjSombrero: "sombrero",
  pjColorSombrero: "colorSombrero"
};

// La apariencia guardada en el perfil activo (puede estar incompleta: lo que falta usa APARIENCIA_BASE)
function aparienciaActual() {
  const pj = personajeActual();
  pj.apariencia = pj.apariencia || {};
  return pj.apariencia;
}

// Cambia una parte, la guarda y redibuja el muñeco
function cambiarApariencia(parte, valor) {
  aparienciaActual()[parte] = valor;
  guardarDatos();
  dibujarAvatar();
  marcarPiel();
}

// Resalta el tono de piel que está en uso
function marcarPiel() {
  const piel = { ...APARIENCIA_BASE, ...aparienciaActual() }.piel;
  for (const boton of document.querySelectorAll("#pjPiel button")) {
    boton.classList.toggle("activa", boton.dataset.tono === piel);
  }
}

// Pone en los campos del editor los valores del perfil activo
function llenarEditorApariencia() {
  actualizarOpcionesBloqueadas(); // marca con candado lo que aún no se compró
  const a = { ...APARIENCIA_BASE, ...aparienciaActual() };
  for (const [id, parte] of Object.entries(CAMPOS_APARIENCIA)) {
    document.getElementById(id).value = a[parte];
  }
  marcarPiel();
}

// Crea los botones redondos de los tonos de piel
for (const tono of TONOS_PIEL) {
  const boton = document.createElement("button");
  boton.type = "button";
  boton.style.background = tono;
  boton.dataset.tono = tono;
  boton.addEventListener("click", function () {
    cambiarApariencia("piel", tono);
  });
  document.getElementById("pjPiel").appendChild(boton);
}

// Cada campo (lista o selector de color) cambia su parte al moverlo
for (const [id, parte] of Object.entries(CAMPOS_APARIENCIA)) {
  document.getElementById(id).addEventListener("input", function (evento) {
    cambiarApariencia(parte, evento.target.value);
  });
}

// Paso 11: personaje aleatorio

// Colores entre los que sortea el botón "Aleatorio" (así no salen colores feos)
const PALETAS = {
  pelo: ["#1a1a1a", "#2b1b12", "#3b2a20", "#6b4423", "#c9a227", "#e8d48b", "#b5442e", "#8e8e8e", "#7e57c2", "#26a69a"],
  ropa: ["#3a6ea5", "#c0392b", "#27ae60", "#f39c12", "#8e44ad", "#16a085", "#ecf0f1", "#e84393", "#2c3e50"],
  pantalon: ["#2b2b3a", "#34495e", "#5d4037", "#1b1b1b", "#455a64", "#6d4c41"],
  colorSombrero: ["#c0392b", "#2980b9", "#27ae60", "#f1c40f", "#1b1b1b", "#8e44ad"]
};

function elegirAlAzar(lista) {
  return lista[Math.floor(Math.random() * lista.length)];
}

// Arma una apariencia nueva sorteando cada parte y la aplica
function personajeAleatorio() {
  actualizarOpcionesBloqueadas();
  const nueva = { piel: elegirAlAzar(TONOS_PIEL) };
  for (const [id, parte] of Object.entries(CAMPOS_APARIENCIA)) {
    const campo = document.getElementById(id);
    if (campo.tagName === "SELECT") {
      // las opciones se leen de la propia lista, así no hay que repetirlas aquí
      nueva[parte] = elegirAlAzar(Array.from(campo.options).filter(function (opcion) {
        return !opcion.disabled; // lo bloqueado (sin comprar) no sale
      }).map(function (opcion) {
        return opcion.value;
      }));
    } else {
      nueva[parte] = elegirAlAzar(PALETAS[parte]);
    }
  }
  personajeActual().apariencia = nueva;
  guardarDatos();
  dibujarAvatar();
  llenarEditorApariencia();
}

document.getElementById("pjAleatorio").addEventListener("click", personajeAleatorio);

// Paso 12: el personaje hace algo distinto según lo que estudias

// Qué acción le toca ahora: descansa, estudia una materia concreta, o nada
function accionActual() {
  const plan = planActual();
  if (sesionTerminada || plan.length === 0 || !plan[planIndice]) return "ninguna";
  if (fase === "descanso") return ACCION_DESCANSO;
  const area = AREA_DE[plan[planIndice].skill];
  return ACCION_POR_AREA[area] || "libro"; // lo que no esté en la tabla, lee un libro
}

// Paso 13: animación del personaje (se puede apagar para ahorrar batería)

// Si nunca se eligió, arranca encendida, salvo que el sistema pida menos movimiento
function aplicarAnimacion() {
  if (!visor3D) return;
  const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const animar = datos.animar !== undefined ? datos.animar : !reducirMovimiento;
  document.getElementById("pjAnimar").checked = animar;
  visor3D.animar(animar);
}

document.getElementById("pjAnimar").addEventListener("change", function (evento) {
  datos.animar = evento.target.checked; // es un ajuste general, no de un perfil
  guardarDatos();
  aplicarAnimacion();
});

aplicarAnimacion();

// Paso 14: tiempo restante de la sesión, avisos con sonido y música de ambiente

// ---- Tiempo restante ----

const etiquetaRestante = document.getElementById("restante");

// 125 minutos -> "2 h 5 min"
function duracionTexto(segundos) {
  const minutos = Math.ceil(segundos / 60);
  if (minutos <= 0) return "menos de 1 min";
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  if (horas === 0) return resto + " min";
  return resto === 0 ? horas + " h" : horas + " h " + resto + " min";
}

// Lo que falta de TODA la sesión: lo que queda del bloque actual,
// más lo que queda por repartir de este punto del plan, más los puntos siguientes
function mostrarRestante() {
  const plan = planActual();
  if (sesionTerminada) {
    etiquetaRestante.textContent = "Sesión completada";
    return;
  }
  if (plan.length === 0) {
    etiquetaRestante.textContent = "";
    return;
  }

  let falta = segundosRestantes + bolsa;
  for (let i = planIndice + 1; i < plan.length; i++) {
    falta += Math.round(plan[i].horas * 3600);
  }

  let texto = "Quedan " + duracionTexto(falta) + " de sesión";
  if (intervalo !== null) {
    // con el reloj corriendo, también la hora estimada de término
    const fin = new Date(Date.now() + falta * 1000);
    texto += " · termina a las " + fin.toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });
  }
  etiquetaRestante.textContent = texto;
}

// ---- Sonido ----

// Los ajustes de sonido son generales (no de un perfil)
function ajustesSonido() {
  datos.sonido = datos.sonido || { tipo: "ninguno", volumen: 0.4, aviso: true };
  return datos.sonido;
}

// Suena la campanita del aviso, si está activada
function avisar(tipo) {
  if (ajustesSonido().aviso !== false) Sonido.aviso(tipo);
}

let pausadoAMano = false; // si el usuario apagó la música a propósito, Iniciar no la enciende sola

function actualizarBotonSonido() {
  const sonando = Sonido.sonando();
  document.getElementById("sonidoPlay").textContent = sonando ? "Pausar" : "Reproducir";
  document.getElementById("sonidoBoton").textContent = sonando ? "♪ Sonando" : "♪ Sonido";
}

// Enciende el ambiente elegido. "silencioso" evita el mensaje de error cuando no lo pidió el usuario.
function reproducirAmbiente(silencioso) {
  const ajustes = ajustesSonido();
  Sonido.ponerVolumen(ajustes.volumen);
  const logrado = Sonido.reproducir(ajustes.tipo);
  if (!logrado && ajustes.tipo === "archivo" && !silencioso) {
    alert("Elige primero un archivo de audio.");
  }
  actualizarBotonSonido();
}

const panelSonido = document.getElementById("sonidoPanel");

document.getElementById("sonidoBoton").addEventListener("click", function () {
  panelSonido.hidden = !panelSonido.hidden;
  this.setAttribute("aria-expanded", String(!panelSonido.hidden));
});

document.getElementById("sonidoTipo").addEventListener("change", function (evento) {
  const tipo = evento.target.value;
  ajustesSonido().tipo = tipo;
  guardarDatos();
  document.getElementById("sonidoArchivoEtiqueta").hidden = tipo !== "archivo";
  if (tipo === "ninguno") {
    Sonido.detener();
    pausadoAMano = true;
    actualizarBotonSonido();
  } else {
    pausadoAMano = false;
    reproducirAmbiente(tipo === "archivo");
  }
});

document.getElementById("sonidoPlay").addEventListener("click", function () {
  if (Sonido.sonando()) {
    Sonido.detener();
    pausadoAMano = true;
    actualizarBotonSonido();
  } else if (ajustesSonido().tipo === "ninguno") {
    alert("Elige primero un ambiente: ahora está en Apagado.");
  } else {
    pausadoAMano = false;
    reproducirAmbiente(false);
  }
});

document.getElementById("sonidoVolumen").addEventListener("input", function (evento) {
  const volumen = Number(evento.target.value) / 100;
  ajustesSonido().volumen = volumen;
  guardarDatos();
  Sonido.ponerVolumen(volumen);
});

document.getElementById("sonidoAviso").addEventListener("change", function (evento) {
  ajustesSonido().aviso = evento.target.checked;
  guardarDatos();
});

document.getElementById("sonidoArchivo").addEventListener("change", function (evento) {
  const archivo = evento.target.files[0];
  if (!archivo) return;
  Sonido.usarArchivo(archivo);
  if (ajustesSonido().tipo === "archivo") {
    pausadoAMano = false;
    reproducirAmbiente(false);
  }
});

// Al pulsar Iniciar: despierta el audio (los navegadores lo exigen tras un clic)
// y enciende el ambiente elegido, salvo que lo hayas apagado tú
document.getElementById("iniciar").addEventListener("click", function () {
  Sonido.preparar();
  if (ajustesSonido().tipo !== "ninguno" && !Sonido.sonando() && !pausadoAMano) {
    reproducirAmbiente(true);
  }
});

// Pone en el panel los ajustes guardados
function llenarSonido() {
  const ajustes = ajustesSonido();
  document.getElementById("sonidoTipo").value = ajustes.tipo;
  document.getElementById("sonidoVolumen").value = Math.round(ajustes.volumen * 100);
  document.getElementById("sonidoAviso").checked = ajustes.aviso !== false;
  document.getElementById("sonidoArchivoEtiqueta").hidden = ajustes.tipo !== "archivo";
  Sonido.ponerVolumen(ajustes.volumen);
  actualizarBotonSonido();
}

llenarSonido();

// Paso 15: el anillo de progreso alrededor del reloj

const anillo = document.getElementById("anillo");

// Llena el anillo según cuánto del bloque actual ha pasado, y le da el color de la fase
function actualizarAnillo() {
  let progreso = 0;
  if (bloqueActual > 0) {
    progreso = 1 - segundosRestantes / bloqueActual;
  }
  anillo.style.setProperty("--progreso", Math.min(1, Math.max(0, progreso)));
  anillo.dataset.fase = fase; // "estudio" o "descanso": el CSS elige el color
}

// Paso 16: el editor del personaje en una ventana emergente

const ventanaPersonaje = document.getElementById("dialogoPersonaje");
const elementoAvatar = document.getElementById("avatar");
const lugarDelAvatar = document.querySelector(".cabecera");
const vistaEnVentana = document.getElementById("vistaPersonaje");

// Al abrir: el muñeco se muda a la ventana, para verlo cambiar mientras se edita
function abrirEditor() {
  vistaEnVentana.appendChild(elementoAvatar);
  ventanaPersonaje.showModal();
  dibujarAvatar(); // lo vuelve a dibujar, porque al cambiar de sitio puede quedar en blanco
}

// Al cerrar (con Listo, con la X, con Esc o haciendo clic afuera): el muñeco vuelve a su tarjeta
ventanaPersonaje.addEventListener("close", function () {
  lugarDelAvatar.insertBefore(elementoAvatar, document.getElementById("nombrePersonaje"));
  dibujarAvatar();
});

document.getElementById("abrirEditor").addEventListener("click", abrirEditor);
document.getElementById("cerrarEditor").addEventListener("click", function () {
  ventanaPersonaje.close();
});
document.getElementById("listoEditor").addEventListener("click", function () {
  ventanaPersonaje.close();
});

// Un clic en lo oscuro de afuera (el "fondo" de la ventana) también la cierra
ventanaPersonaje.addEventListener("click", function (evento) {
  if (evento.target === ventanaPersonaje) ventanaPersonaje.close();
});

// Paso 17: la personalidad del personaje nace de sus skills

// Los datos de personalidad de un área (con valores de respaldo si no está en RASGOS)
function infoArea(area) {
  return RASGOS[area] || { perfil: area.toLowerCase(), cualidades: [], color: "#888888", rasgos: [] };
}

// La XP de un área es la suma de la XP de sus materias
function xpDeArea(area) {
  let total = 0;
  for (const materia of CATALOGO_AREAS[area]) total += xpDe(materia);
  return total;
}

function nivelDeArea(area) {
  return nivelDe(xpDeArea(area));
}

// Todas las áreas, de la que más estudiaste a la que menos
function areasOrdenadas() {
  return Object.keys(CATALOGO_AREAS)
    .map(function (area) {
      const xp = xpDeArea(area);
      return { area: area, xp: xp, nivel: nivelDe(xp) };
    })
    .sort(function (a, b) { return b.xp - a.xp; });
}

// Un rango según el nivel del área dominante
function rangoDe(nivel) {
  if (nivel < 2) return "Novato";
  if (nivel < 4) return "Aprendiz";
  if (nivel < 6) return "Competente";
  if (nivel < 9) return "Experto";
  return "Maestro";
}

// El título y las cualidades: salen de las dos áreas que más estudiaste
function personalidad() {
  const orden = areasOrdenadas();
  const primera = orden[0];
  if (!primera || primera.xp === 0) {
    return { titulo: "Recién llegado", cualidades: "Todo por descubrir" };
  }

  const info = infoArea(primera.area);
  let titulo = rangoDe(primera.nivel) + " · Perfil " + info.perfil;
  const cualidades = info.cualidades.slice();

  // si la segunda área también tiene peso, le da un "toque" al personaje
  const segunda = orden[1];
  if (segunda && segunda.nivel >= 2) {
    const info2 = infoArea(segunda.area);
    titulo += " con toque " + info2.perfil;
    if (info2.cualidades[0]) cualidades.push(info2.cualidades[0]);
  }
  return { titulo: titulo, cualidades: cualidades.join(" · ") };
}

// Todos los rasgos que ya se ganó: los de cada área cuyo nivel pedido ya se alcanzó
function rasgosDesbloqueados() {
  const ganados = [];
  for (const area of Object.keys(RASGOS)) {
    if (!CATALOGO_AREAS[area]) continue; // un área de RASGOS que ya no existe en MATERIAS
    const nivel = nivelDeArea(area);
    for (const rasgo of RASGOS[area].rasgos) {
      if (rasgo.nivel <= nivel) {
        ganados.push({ id: rasgo.id, nombre: rasgo.nombre, area: area, color: RASGOS[area].color });
      }
    }
  }
  return ganados;
}

// Lo que se le pone al muñeco 3D (nada, si el usuario apagó los rasgos)
function rasgosActivos() {
  if (datos.rasgosAuto === false) return [];
  return rasgosDesbloqueados().map(function (rasgo) {
    return { id: rasgo.id, color: rasgo.color };
  });
}

// El rasgo que está más cerca de ganarse
function proximoRasgo() {
  let mejor = null;
  for (const area of Object.keys(RASGOS)) {
    if (!CATALOGO_AREAS[area]) continue;
    const xp = xpDeArea(area);
    const nivel = nivelDe(xp);
    const siguiente = RASGOS[area].rasgos.find(function (rasgo) { return rasgo.nivel > nivel; });
    if (!siguiente) continue;
    const falta = siguiente.nivel - nivel;
    const avance = progresoDe(xp);
    if (!mejor || falta < mejor.falta || (falta === mejor.falta && avance > mejor.avance)) {
      mejor = { rasgo: siguiente, area: area, falta: falta, avance: avance };
    }
  }
  return mejor;
}

// Muestra el título, las cualidades, los rasgos ganados y el próximo
function dibujarPersonalidad() {
  const p = personalidad();
  document.getElementById("tituloPj").textContent = p.titulo;
  document.getElementById("cualidadesPj").textContent = p.cualidades;

  const lista = document.getElementById("rasgosLista");
  lista.innerHTML = "";
  const ganados = rasgosDesbloqueados();
  // se muestran los 6 primeros; el resto, como "+N más"
  for (const rasgo of ganados.slice(0, 6)) {
    const etiqueta = document.createElement("span");
    etiqueta.className = "rasgo";
    etiqueta.style.setProperty("--c", rasgo.color);
    etiqueta.textContent = rasgo.nombre;
    lista.appendChild(etiqueta);
  }
  if (ganados.length > 6) {
    const mas = document.createElement("span");
    mas.className = "rasgo";
    mas.textContent = "+" + (ganados.length - 6) + " más";
    lista.appendChild(mas);
  }

  const siguiente = proximoRasgo();
  document.getElementById("proximoRasgo").textContent = siguiente
    ? "Próximo: " + siguiente.rasgo.nombre + " (" + siguiente.area + ", nivel " + siguiente.rasgo.nivel + ")"
    : "Todos los rasgos conseguidos";
}

// ---- Aviso y celebración al subir de nivel ----

const avisoNivel = document.getElementById("avisoNivel");
let temporizadorAviso = null;

// Muestra un cuadro abajo con varias líneas durante 6 segundos
function mostrarAviso(lineas) {
  avisoNivel.innerHTML = "";
  lineas.forEach(function (texto, i) {
    const linea = document.createElement("div");
    linea.className = i === 0 ? "aviso-titulo" : "aviso-linea";
    linea.textContent = texto;
    avisoNivel.appendChild(linea);
  });
  avisoNivel.hidden = false;
  avisoNivel.classList.remove("visible");
  void avisoNivel.offsetWidth; // reinicia la animación de entrada
  avisoNivel.classList.add("visible");
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(function () {
    avisoNivel.hidden = true;
  }, 6000);
}

function anunciarSubida(skill, area, antes, despues) {
  const lineas = [];
  if (despues.materia > antes.materia) {
    lineas.push("⬆ " + skill + " subió a nivel " + despues.materia);
  }
  if (despues.area > antes.area) {
    lineas.push(area + " subió a nivel " + despues.area);
  }
  // los rasgos que se desbloquearon con esta subida
  const info = RASGOS[area];
  if (info) {
    for (const rasgo of info.rasgos) {
      if (rasgo.nivel > antes.area && rasgo.nivel <= despues.area) {
        lineas.push("Nuevo rasgo: " + rasgo.nombre);
      }
    }
  }
  mostrarAviso(lineas);
  avisar("nivel");
  if (visor3D) visor3D.celebrar();
}

// ---- Interruptor de los rasgos ----

document.getElementById("pjRasgos").addEventListener("change", function (evento) {
  datos.rasgosAuto = evento.target.checked; // ajuste general, no de un perfil
  guardarDatos();
  dibujarAvatar();
});

document.getElementById("pjRasgos").checked = datos.rasgosAuto !== false;

// Paso 18: oro y tienda

// El oro y las compras se guardan dentro de cada perfil (cada personaje tiene lo suyo)
function perfilActivoDatos() {
  return datos.perfiles[datos.perfilActivo];
}

function oroActual() {
  return perfilActivoDatos().oro || 0;
}

function comprasActuales() {
  const perfil = perfilActivoDatos();
  perfil.compras = perfil.compras || [];
  return perfil.compras;
}

function tieneCompra(id) {
  return comprasActuales().includes(id);
}

const ventanaTienda = document.getElementById("dialogoTienda");
const vistaTienda = document.getElementById("vistaTienda");
const etiquetaOroDelta = document.getElementById("oroDelta");

// Muestra el oro (sin decimales) en la barra y en la tienda
function dibujarOro() {
  const entero = Math.floor(oroActual());
  document.getElementById("oroTotal").textContent = entero;
  document.getElementById("oroTienda").textContent = entero;
  if (ventanaTienda.open) dibujarTienda();
}

// El "+25 🪙" que flota debajo del contador
function animarOro(cantidad) {
  etiquetaOroDelta.textContent = "+" + Number(cantidad.toFixed(1)) + " 🪙";
  etiquetaOroDelta.classList.remove("sube");
  void etiquetaOroDelta.offsetWidth; // reinicia la animación
  etiquetaOroDelta.classList.add("sube");
}

// Suma (o resta, si es negativo) oro al perfil activo
function sumarOro(cantidad) {
  perfilActivoDatos().oro = Math.max(0, oroActual() + cantidad);
  guardarDatos();
  dibujarOro();
  if (cantidad > 0) animarOro(cantidad);
}

// ---- Qué está bloqueado ----

// La apariencia completa, con los valores por defecto donde falte algo
function aparienciaCompleta() {
  return { ...APARIENCIA_BASE, ...aparienciaActual() };
}

// ¿Esta opción se vende en la tienda y todavía no la compraste?
function estaBloqueado(parte, valor) {
  const articulo = TIENDA.find(function (a) {
    return a.parte === parte && a.valor === valor;
  });
  return articulo !== undefined && !tieneCompra(articulo.id);
}

// Lo que ya llevas puesto cuenta como tuyo (así los perfiles de antes de la tienda no pierden nada)
function concederLoEquipado() {
  const actual = aparienciaCompleta();
  for (const articulo of TIENDA) {
    if (actual[articulo.parte] === articulo.valor && !tieneCompra(articulo.id)) {
      comprasActuales().push(articulo.id);
    }
  }
}

// En el editor, las opciones sin comprar aparecen con un candado y no se pueden elegir
function actualizarOpcionesBloqueadas() {
  for (const [id, parte] of Object.entries(CAMPOS_APARIENCIA)) {
    const campo = document.getElementById(id);
    if (campo.tagName !== "SELECT") continue;
    for (const opcion of campo.options) {
      if (opcion.dataset.base === undefined) opcion.dataset.base = opcion.textContent;
      const bloqueada = estaBloqueado(parte, opcion.value);
      opcion.disabled = bloqueada;
      opcion.textContent = bloqueada ? opcion.dataset.base + " 🔒" : opcion.dataset.base;
    }
  }
}

// ---- La tienda ----

const TITULOS_TIENDA = {
  peinado: "Peinados",
  ojos: "Ojos",
  boca: "Bocas",
  cejas: "Cejas",
  lentes: "Lentes",
  barba: "Barba",
  sombrero: "Sombreros"
};

function equiparArticulo(articulo) {
  cambiarApariencia(articulo.parte, articulo.valor);
  llenarEditorApariencia();
  dibujarTienda();
}

function comprarArticulo(articulo) {
  if (tieneCompra(articulo.id)) return;
  if (oroActual() < articulo.precio) return;
  perfilActivoDatos().oro = oroActual() - articulo.precio;
  comprasActuales().push(articulo.id);
  guardarDatos();
  dibujarOro();
  equiparArticulo(articulo); // lo comprado se pone al instante
}

// Arma la lista de la tienda, por categorías
function dibujarTienda() {
  const lista = document.getElementById("tiendaLista");
  lista.innerHTML = "";

  const nota = document.createElement("div");
  nota.className = "tienda-nota";
  nota.textContent = "Ganas " + (ORO_POR_MINUTO === 1 ? "1 moneda de oro" : ORO_POR_MINUTO + " monedas de oro") +
    " por cada minuto de estudio completado.";
  lista.appendChild(nota);

  // agrupar los artículos por parte del personaje
  const grupos = {};
  for (const articulo of TIENDA) {
    if (!grupos[articulo.parte]) grupos[articulo.parte] = [];
    grupos[articulo.parte].push(articulo);
  }

  const actual = aparienciaCompleta();

  for (const [parte, articulos] of Object.entries(grupos)) {
    const seccion = document.createElement("div");
    seccion.className = "tienda-seccion";

    const titulo = document.createElement("h4");
    titulo.textContent = TITULOS_TIENDA[parte] || parte;
    seccion.appendChild(titulo);

    for (const articulo of articulos) {
      const fila = document.createElement("div");
      fila.className = "tienda-item";

      const nombre = document.createElement("span");
      nombre.className = "nombre-item";
      nombre.textContent = articulo.nombre;

      const precio = document.createElement("span");
      precio.className = "precio-item";

      const boton = document.createElement("button");
      boton.type = "button";
      boton.className = "chico";

      if (tieneCompra(articulo.id)) {
        precio.textContent = "Tuyo";
        const puesto = actual[articulo.parte] === articulo.valor;
        boton.textContent = puesto ? "Puesto ✓" : "Ponértelo";
        boton.disabled = puesto;
        boton.addEventListener("click", function () { equiparArticulo(articulo); });
      } else {
        precio.textContent = articulo.precio + " 🪙";
        const falta = Math.ceil(articulo.precio - oroActual());
        if (falta > 0) {
          boton.textContent = "Faltan " + falta + " 🪙";
          boton.disabled = true;
        } else {
          boton.textContent = "Comprar";
          boton.addEventListener("click", function () { comprarArticulo(articulo); });
        }
      }

      fila.append(nombre, precio, boton);
      seccion.appendChild(fila);
    }
    lista.appendChild(seccion);
  }
}

// Al abrir: el muñeco se muda a la tienda, para verlo con lo que te pruebas
function abrirTienda() {
  vistaTienda.appendChild(elementoAvatar);
  ventanaTienda.showModal();
  dibujarTienda();
  dibujarAvatar();
}

// Al cerrar: el muñeco vuelve a su tarjeta
ventanaTienda.addEventListener("close", function () {
  lugarDelAvatar.insertBefore(elementoAvatar, document.getElementById("nombrePersonaje"));
  dibujarAvatar();
});

document.getElementById("abrirTienda").addEventListener("click", abrirTienda);
document.getElementById("cerrarTienda").addEventListener("click", function () {
  ventanaTienda.close();
});
document.getElementById("listoTienda").addEventListener("click", function () {
  ventanaTienda.close();
});
ventanaTienda.addEventListener("click", function (evento) {
  if (evento.target === ventanaTienda) ventanaTienda.close();
});

// Paso 19: registro de notas e historial de estudio

const ventanaRegistro = document.getElementById("dialogoRegistro");

// ============ NOTAS ============
// Se guardan en el perfil así: notas = { "Cálculo I": [{ nombre, peso, nota }, ...], ... }
// "peso" es el porcentaje de la evaluación. "nota" es null mientras aún no la tienes.

let ramoNotas = MATERIAS[0][0]; // el ramo que se está viendo

function notasDelPerfil() {
  const perfil = perfilActivoDatos();
  perfil.notas = perfil.notas || {};
  return perfil.notas;
}

// Las evaluaciones de un ramo, solo para leer (no crea nada)
function evaluacionesDe(ramo) {
  return notasDelPerfil()[ramo] || [];
}

// Las evaluaciones de un ramo, para modificarlas (crea la lista si no existía)
function evaluacionesParaEditar(ramo) {
  const notas = notasDelPerfil();
  if (!notas[ramo]) notas[ramo] = [];
  return notas[ramo];
}

function limitarNota(nota) {
  return Math.min(NOTA_MAX, Math.max(NOTA_MIN, nota));
}

// Se aprueba con 4,0 redondeado a un decimal, o sea con 3,95 o más
const UMBRAL_APROBACION = NOTA_APROBACION - 0.05;

function tieneNota(evaluacion) {
  return evaluacion.nota !== null && evaluacion.nota !== undefined && evaluacion.nota !== "" &&
    !isNaN(Number(evaluacion.nota));
}

// Hace todas las cuentas de un ramo. Devuelve:
//   estado: "sin-datos", "en-curso", "aprobado", "aprobado-seguro", "reprobado" o "perdido"
//   promedio: el promedio de lo que ya tiene nota
//   final: la nota final (solo cuando todas las evaluaciones tienen nota)
//   necesaria: el promedio que necesitas en lo que falta para aprobar
function calcularRamo(evaluaciones) {
  let pesoTotal = 0;  // suma de los porcentajes de todas las evaluaciones
  let pesoNotas = 0;  // suma de los porcentajes de las que ya tienen nota
  let puntos = 0;     // suma de nota x porcentaje

  for (const evaluacion of evaluaciones) {
    const peso = Number(evaluacion.peso) || 0;
    pesoTotal += peso;
    if (tieneNota(evaluacion)) {
      pesoNotas += peso;
      puntos += limitarNota(Number(evaluacion.nota)) * peso;
    }
  }

  const resultado = {
    pesoTotal: pesoTotal,
    pesoNotas: pesoNotas,
    pesoPendiente: pesoTotal - pesoNotas,
    estado: "sin-datos",
    promedio: null,
    final: null,
    necesaria: null
  };
  if (pesoTotal <= 0) return resultado;

  if (pesoNotas > 0) resultado.promedio = puntos / pesoNotas;

  // todas las evaluaciones ya tienen nota: se sabe si aprobó
  if (resultado.pesoPendiente < 0.0001) {
    resultado.final = puntos / pesoTotal;
    resultado.estado = resultado.final >= UMBRAL_APROBACION ? "aprobado" : "reprobado";
    return resultado;
  }

  // aún faltan notas: ¿cuánto hay que sacar en ellas para aprobar?
  resultado.necesaria = (UMBRAL_APROBACION * pesoTotal - puntos) / resultado.pesoPendiente;
  if (resultado.necesaria <= NOTA_MIN) resultado.estado = "aprobado-seguro";
  else if (resultado.necesaria > NOTA_MAX) resultado.estado = "perdido";
  else resultado.estado = "en-curso";
  return resultado;
}

// Cómo se llama cada estado y de qué color se pinta
const ESTADOS_RAMO = {
  "sin-datos": { texto: "Sin datos", clase: "neutro" },
  "en-curso": { texto: "En curso", clase: "neutro" },
  "aprobado": { texto: "Aprobado", clase: "ok" },
  "aprobado-seguro": { texto: "Aprobado", clase: "ok" },
  "reprobado": { texto: "Reprobado", clase: "mal" },
  "perdido": { texto: "Reprobado", clase: "mal" }
};

// 5.4321 -> "5.4"
function nota1(nota) {
  return (Math.round(nota * 10) / 10).toFixed(1);
}

// La nota que se necesita, redondeada hacia arriba a un decimal (para no quedarse corto)
function notaNecesaria(nota) {
  return (Math.ceil(nota * 10) / 10).toFixed(1);
}

// Un 25 -> "25", un 12.5 -> "12.5"
function numeroLimpio(n) {
  return String(Number(n.toFixed(2)));
}

function crearChip(estado) {
  const chip = document.createElement("span");
  chip.className = "chip-estado " + ESTADOS_RAMO[estado].clase;
  chip.textContent = ESTADOS_RAMO[estado].texto;
  return chip;
}

// El cuadro de arriba: promedio o nota final, estado y qué falta para aprobar
function dibujarNotasResumen() {
  const caja = document.getElementById("notasResumen");
  caja.innerHTML = "";
  const r = calcularRamo(evaluacionesDe(ramoNotas));
  const info = ESTADOS_RAMO[r.estado];

  const cuadro = document.createElement("div");
  cuadro.className = "nota-estado " + info.clase;

  const principal = document.createElement("div");
  principal.className = "principal";
  const detalle = document.createElement("div");
  detalle.className = "detalle";

  if (r.estado === "sin-datos") {
    principal.textContent = "Sin evaluaciones todavía";
    detalle.textContent = "Agrega tus evaluaciones con su ponderación (el porcentaje que vale cada una).";
  } else if (r.estado === "aprobado" || r.estado === "reprobado") {
    principal.textContent = "Nota final " + nota1(r.final) + " · " + info.texto;
    detalle.textContent = "Todas las evaluaciones tienen nota.";
  } else if (r.estado === "aprobado-seguro") {
    principal.textContent = "Aprobado, aunque saques " + nota1(NOTA_MIN) + " en lo que falta";
    detalle.textContent = "Promedio actual " + (r.promedio === null ? "—" : r.promedio.toFixed(2)) +
      " · falta evaluar el " + numeroLimpio(r.pesoPendiente) + "%";
  } else if (r.estado === "perdido") {
    principal.textContent = "Reprobado: ya no alcanza";
    detalle.textContent = "Necesitarías " + notaNecesaria(r.necesaria) + " de promedio en el " +
      numeroLimpio(r.pesoPendiente) + "% que falta, y el máximo es " + nota1(NOTA_MAX) + ".";
  } else {
    principal.textContent = "En curso · promedio actual " + (r.promedio === null ? "—" : r.promedio.toFixed(2));
    detalle.textContent = "Necesitas " + notaNecesaria(r.necesaria) + " de promedio en el " +
      numeroLimpio(r.pesoPendiente) + "% que falta para aprobar (" + nota1(NOTA_APROBACION) + ").";
  }

  cuadro.append(principal, detalle);

  // aviso si los porcentajes no suman 100
  if (r.pesoTotal > 0 && Math.abs(r.pesoTotal - 100) > 0.01) {
    const alerta = document.createElement("div");
    alerta.className = "alerta";
    alerta.textContent = "Ojo: las ponderaciones suman " + numeroLimpio(r.pesoTotal) + "% (deberían sumar 100%).";
    cuadro.appendChild(alerta);
  }
  caja.appendChild(cuadro);
}

// Las filas de evaluaciones del ramo, cada una editable
function dibujarNotasFilas() {
  const contenedor = document.getElementById("notasFilas");
  contenedor.innerHTML = "";
  const evaluaciones = evaluacionesDe(ramoNotas);

  if (evaluaciones.length === 0) {
    const vacio = document.createElement("div");
    vacio.className = "vacio";
    vacio.textContent = "Aún no hay evaluaciones en este ramo.";
    contenedor.appendChild(vacio);
    return;
  }

  const encabezado = document.createElement("div");
  encabezado.className = "nota-fila nota-encabezado";
  for (const texto of ["Evaluación", "Nota", "Peso %", ""]) {
    const celda = document.createElement("span");
    celda.textContent = texto;
    encabezado.appendChild(celda);
  }
  contenedor.appendChild(encabezado);

  evaluaciones.forEach(function (evaluacion, i) {
    const fila = document.createElement("div");
    fila.className = "nota-fila";

    const nombre = document.createElement("input");
    nombre.type = "text";
    nombre.value = evaluacion.nombre;
    nombre.setAttribute("aria-label", "Nombre de la evaluación");

    const nota = document.createElement("input");
    nota.type = "number";
    nota.min = NOTA_MIN;
    nota.max = NOTA_MAX;
    nota.step = "0.1";
    nota.placeholder = "—";
    nota.value = tieneNota(evaluacion) ? evaluacion.nota : "";
    nota.setAttribute("aria-label", "Nota");

    const peso = document.createElement("input");
    peso.type = "number";
    peso.min = 0;
    peso.step = "any";
    peso.value = evaluacion.peso;
    peso.setAttribute("aria-label", "Ponderación en porcentaje");

    const quitar = document.createElement("button");
    quitar.type = "button";
    quitar.className = "chico";
    quitar.textContent = "✕";
    quitar.setAttribute("aria-label", "Quitar evaluación");

    nombre.addEventListener("input", function () {
      evaluacion.nombre = nombre.value;
      guardarDatos();
    });
    nota.addEventListener("input", function () {
      evaluacion.nota = nota.value === "" ? null : Number(nota.value);
      guardarDatos();
      refrescarNotas();
    });
    // al salir del campo, una nota fuera de 1 a 7 se corrige sola
    nota.addEventListener("change", function () {
      if (evaluacion.nota !== null && !isNaN(evaluacion.nota)) {
        evaluacion.nota = limitarNota(evaluacion.nota);
        nota.value = evaluacion.nota;
        guardarDatos();
        refrescarNotas();
      }
    });
    peso.addEventListener("input", function () {
      evaluacion.peso = peso.value === "" ? 0 : Math.max(0, Number(peso.value));
      guardarDatos();
      refrescarNotas();
    });
    quitar.addEventListener("click", function () {
      evaluacionesParaEditar(ramoNotas).splice(i, 1);
      guardarDatos();
      dibujarNotas();
    });

    fila.append(nombre, nota, peso, quitar);
    contenedor.appendChild(fila);
  });
}

// La lista de todos los ramos que ya tienen evaluaciones
function dibujarNotasTodos() {
  const contenedor = document.getElementById("notasTodos");
  contenedor.innerHTML = "";
  const notas = notasDelPerfil();
  const conteo = { ok: 0, mal: 0, neutro: 0 };
  const filas = [];

  // en el orden de la malla
  for (const [materia] of MATERIAS) {
    const evaluaciones = notas[materia];
    if (!evaluaciones || evaluaciones.length === 0) continue;
    const r = calcularRamo(evaluaciones);
    conteo[ESTADOS_RAMO[r.estado].clase]++;

    const fila = document.createElement("button");
    fila.type = "button";
    fila.className = "ramo-fila";

    const nombre = document.createElement("span");
    nombre.textContent = materia;

    const valor = document.createElement("span");
    valor.className = "ramo-valor";
    if (r.final !== null) valor.textContent = nota1(r.final);
    else if (r.promedio !== null) valor.textContent = "prom. " + r.promedio.toFixed(2);
    else valor.textContent = "—";

    fila.append(nombre, valor, crearChip(r.estado));
    fila.addEventListener("click", function () {
      ramoNotas = materia;
      document.getElementById("notasRamo").value = materia;
      dibujarNotas();
    });
    filas.push(fila);
  }

  if (filas.length === 0) {
    const vacio = document.createElement("div");
    vacio.className = "vacio";
    vacio.textContent = "Cuando agregues evaluaciones a un ramo, aparecerá aquí con su estado.";
    contenedor.appendChild(vacio);
    return;
  }

  const resumen = document.createElement("div");
  resumen.className = "resumen-ramos";
  function conPlural(cantidad, uno, varios) {
    return cantidad + " " + (cantidad === 1 ? uno : varios);
  }
  resumen.textContent = conPlural(conteo.ok, "aprobado", "aprobados") + " · " +
    conPlural(conteo.mal, "reprobado", "reprobados") + " · " + conteo.neutro + " en curso";
  contenedor.appendChild(resumen);
  for (const fila of filas) contenedor.appendChild(fila);
}

// Recalcula lo que depende de las notas, sin volver a dibujar las filas (así no se pierde el cursor)
function refrescarNotas() {
  dibujarNotasResumen();
  dibujarNotasTodos();
}

function dibujarNotas() {
  dibujarNotasResumen();
  dibujarNotasFilas();
  dibujarNotasTodos();
}

// La lista de ramos, agrupada por semestre
function llenarSelectorRamos() {
  const selector = document.getElementById("notasRamo");
  for (const [grupo, materias] of Object.entries(CATALOGO_SEMESTRES)) {
    const bloque = document.createElement("optgroup");
    bloque.label = grupo;
    for (const materia of materias) {
      const opcion = document.createElement("option");
      opcion.value = materia;
      opcion.textContent = materia;
      bloque.appendChild(opcion);
    }
    selector.appendChild(bloque);
  }
  selector.value = ramoNotas;
}

document.getElementById("notasRamo").addEventListener("change", function (evento) {
  ramoNotas = evento.target.value;
  dibujarNotas();
});

document.getElementById("notasAgregar").addEventListener("click", function () {
  const evaluaciones = evaluacionesParaEditar(ramoNotas);
  // el peso que se propone es lo que falta para llegar a 100
  let usado = 0;
  for (const evaluacion of evaluaciones) usado += Number(evaluacion.peso) || 0;
  evaluaciones.push({
    nombre: "Evaluación " + (evaluaciones.length + 1),
    peso: Math.max(0, Math.round((100 - usado) * 100) / 100),
    nota: null
  });
  guardarDatos();
  dibujarNotas();
});

// ============ HISTORIAL ============
// Se guarda en el perfil así: historial = [{ t: momento en milisegundos, materia, minutos }, ...]
// Cada bloque de estudio completado agrega una línea solo.

function registrarEstudio(materia, minutos) {
  const perfil = perfilActivoDatos();
  perfil.historial = perfil.historial || [];
  perfil.historial.push({ t: Date.now(), materia: materia, minutos: minutos });
  guardarDatos();
  if (ventanaRegistro.open) dibujarHistorial();
}

// 2026-12-10, según tu zona horaria (para agrupar por día)
function claveDia(milisegundos) {
  const f = new Date(milisegundos);
  return f.getFullYear() + "-" + String(f.getMonth() + 1).padStart(2, "0") + "-" + String(f.getDate()).padStart(2, "0");
}

// 135 -> "2 h 15 min"
function textoMinutos(minutos) {
  const redondo = Math.round(minutos);
  if (redondo < 1) return "menos de 1 min";
  const horas = Math.floor(redondo / 60);
  const resto = redondo % 60;
  if (horas === 0) return resto + " min";
  return resto === 0 ? horas + " h" : horas + " h " + resto + " min";
}

function dibujarHistorial() {
  const todos = perfilActivoDatos().historial || [];

  // la lista de materias del filtro: solo las que tienen historial
  const selector = document.getElementById("histMateria");
  const previa = selector.value || "todas";
  const materias = Array.from(new Set(todos.map(function (e) { return e.materia; })))
    .sort(function (a, b) { return a.localeCompare(b, "es"); });
  selector.innerHTML = "";
  const todas = document.createElement("option");
  todas.value = "todas";
  todas.textContent = "Todas las materias";
  selector.appendChild(todas);
  for (const materia of materias) {
    const opcion = document.createElement("option");
    opcion.value = materia;
    opcion.textContent = materia;
    selector.appendChild(opcion);
  }
  selector.value = materias.includes(previa) ? previa : "todas";

  // el período: desde la medianoche de hace N días
  const periodo = document.getElementById("histPeriodo").value;
  let desde = 0;
  if (periodo !== "todo") {
    const hoy = new Date();
    desde = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - (Number(periodo) - 1)).getTime();
  }

  const filtrados = todos.filter(function (e) {
    return e.t >= desde && (selector.value === "todas" || e.materia === selector.value);
  });

  // el total del período
  let total = 0;
  for (const e of filtrados) total += e.minutos;
  const cajaTotal = document.getElementById("histTotal");
  cajaTotal.innerHTML = "";
  if (filtrados.length > 0) {
    cajaTotal.append("Total en este período: ");
    const fuerte = document.createElement("strong");
    fuerte.textContent = textoMinutos(total);
    cajaTotal.appendChild(fuerte);
    cajaTotal.append(" · " + filtrados.length + (filtrados.length === 1 ? " bloque" : " bloques"));
  }

  // agrupar por día, y dentro de cada día por materia
  const dias = {};
  for (const e of filtrados) {
    const clave = claveDia(e.t);
    if (!dias[clave]) dias[clave] = { momento: e.t, total: 0, porMateria: {} };
    dias[clave].total += e.minutos;
    dias[clave].porMateria[e.materia] = (dias[clave].porMateria[e.materia] || 0) + e.minutos;
  }

  const lista = document.getElementById("histLista");
  lista.innerHTML = "";
  const clavesOrdenadas = Object.keys(dias).sort().reverse(); // el día más reciente primero

  if (clavesOrdenadas.length === 0) {
    const vacio = document.createElement("div");
    vacio.className = "vacio";
    vacio.textContent = "No hay horas registradas en este período. Se anotan solas al completar bloques de estudio.";
    lista.appendChild(vacio);
  }

  for (const clave of clavesOrdenadas) {
    const dia = dias[clave];
    const tarjeta = document.createElement("div");
    tarjeta.className = "hist-dia";

    const cabecera = document.createElement("div");
    cabecera.className = "hist-dia-cabecera";
    const fecha = document.createElement("span");
    fecha.textContent = new Date(dia.momento).toLocaleDateString("es", {
      weekday: "long", day: "numeric", month: "long", year: "numeric"
    });
    const suma = document.createElement("span");
    suma.textContent = textoMinutos(dia.total);
    cabecera.append(fecha, suma);
    tarjeta.appendChild(cabecera);

    // las materias de ese día, la que más tiempo tomó primero
    const materiasDelDia = Object.entries(dia.porMateria).sort(function (a, b) { return b[1] - a[1]; });
    for (const [materia, minutos] of materiasDelDia) {
      const linea = document.createElement("div");
      linea.className = "hist-linea";
      const nombre = document.createElement("span");
      nombre.textContent = materia;
      const tiempo = document.createElement("span");
      tiempo.textContent = textoMinutos(minutos);
      linea.append(nombre, tiempo);
      tarjeta.appendChild(linea);
    }
    lista.appendChild(tarjeta);
  }

  // horas por materia en este período, con una barra
  const porMateria = {};
  for (const e of filtrados) porMateria[e.materia] = (porMateria[e.materia] || 0) + e.minutos;
  const ordenadas = Object.entries(porMateria).sort(function (a, b) { return b[1] - a[1]; });
  const mayor = ordenadas.length > 0 ? ordenadas[0][1] : 1;

  const cajaMaterias = document.getElementById("histPorMateria");
  cajaMaterias.innerHTML = "";
  if (ordenadas.length === 0) {
    const vacio = document.createElement("div");
    vacio.className = "vacio";
    vacio.textContent = "Sin datos todavía.";
    cajaMaterias.appendChild(vacio);
  }
  for (const [materia, minutos] of ordenadas) {
    const fila = document.createElement("div");
    fila.className = "hist-fila";

    const nombre = document.createElement("span");
    nombre.textContent = materia;

    const barra = document.createElement("div");
    barra.className = "barra";
    const relleno = document.createElement("div");
    relleno.className = "relleno";
    relleno.style.width = Math.round((minutos / mayor) * 100) + "%";
    barra.appendChild(relleno);

    const tiempo = document.createElement("span");
    tiempo.textContent = textoMinutos(minutos);

    fila.append(nombre, barra, tiempo);
    cajaMaterias.appendChild(fila);
  }
}

document.getElementById("histMateria").addEventListener("change", dibujarHistorial);
document.getElementById("histPeriodo").addEventListener("change", dibujarHistorial);

document.getElementById("histBorrar").addEventListener("click", function () {
  if (!confirm("¿Borrar todo el historial de estudio de este perfil? No se puede deshacer.")) return;
  perfilActivoDatos().historial = [];
  guardarDatos();
  dibujarHistorial();
});

// ============ LA VENTANA Y SUS PESTAÑAS ============

let pestanaRegistro = "notas";

function mostrarPestana(nombre) {
  pestanaRegistro = nombre;
  const esNotas = nombre === "notas";
  document.getElementById("panelNotas").hidden = !esNotas;
  document.getElementById("panelHistorial").hidden = esNotas;
  for (const [id, activa] of [["pestanaNotas", esNotas], ["pestanaHistorial", !esNotas]]) {
    const boton = document.getElementById(id);
    boton.classList.toggle("activa", activa);
    boton.setAttribute("aria-selected", String(activa));
  }
  if (esNotas) dibujarNotas();
  else dibujarHistorial();
}

document.getElementById("pestanaNotas").addEventListener("click", function () { mostrarPestana("notas"); });
document.getElementById("pestanaHistorial").addEventListener("click", function () { mostrarPestana("historial"); });

document.getElementById("abrirRegistro").addEventListener("click", function () {
  ventanaRegistro.showModal();
  mostrarPestana(pestanaRegistro);
});
document.getElementById("cerrarRegistro").addEventListener("click", function () {
  ventanaRegistro.close();
});
ventanaRegistro.addEventListener("click", function (evento) {
  if (evento.target === ventanaRegistro) ventanaRegistro.close();
});

llenarSelectorRamos();

// Al abrir la página: mostrar el perfil que estaba activo
llenarSelector();
cargarPerfilEnPantalla();

mostrarFase();
