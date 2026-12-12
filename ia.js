// "Planificar con IA": describes tu día y un modelo local (Ollama) propone el plan de la sesión.
// Usa MATERIAS (skills.js) y, al aceptar la propuesta, las funciones del plan de app.js,
// así que este archivo se carga después de los dos.

// Ollama corre en tu computador y escucha en este puerto.
const OLLAMA_URL = "http://localhost:11434/api/chat";
// Cualquier modelo que hayas bajado con "ollama pull <nombre>".
const MODELO_IA = "llama3.2";
// La primera respuesta tarda más, porque Ollama tiene que cargar el modelo.
const ESPERA_IA_MS = 3 * 60 * 1000;

const textoIA = document.getElementById("iaTexto");
const botonIA = document.getElementById("iaBoton");
const estadoIA = document.getElementById("iaEstado");
const cajaPropuesta = document.getElementById("iaPropuesta");
const listaPropuesta = document.getElementById("iaLista");

let propuestaIA = []; // [{ skill, horas }] todavía sin aceptar

// Pide el plan al modelo. "format" obliga a responder con esta forma y solo con materias que existen.
async function pedirPlan(texto) {
  const nombres = MATERIAS.map(function (materia) { return materia[0]; });
  const esquema = {
    type: "object",
    properties: {
      plan: {
        type: "array",
        items: {
          type: "object",
          properties: {
            materia: { type: "string", enum: nombres },
            horas: { type: "number" }
          },
          required: ["materia", "horas"]
        }
      }
    },
    required: ["plan"]
  };

  const respuesta = await fetch(OLLAMA_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(ESPERA_IA_MS),
    body: JSON.stringify({
      model: MODELO_IA,
      stream: false,
      format: esquema,
      options: { temperature: 0.2 },
      messages: [
        {
          role: "system",
          content: "Eres un asistente que arma el plan de una sesión de estudio. " +
                   "Usa solo las materias que el estudiante menciona, con su nombre exacto de la lista. " +
                   "Si dice cuántas horas tiene, la suma de las horas debe ser esa. " +
                   "Da más horas a lo más urgente y ponlo primero. " +
                   "Materias: " + nombres.join(", ") + "."
        },
        { role: "user", content: texto }
      ]
    })
  });

  if (!respuesta.ok) {
    throw new Error("Ollama respondió " + respuesta.status + ": " + await respuesta.text());
  }

  const datosRespuesta = await respuesta.json();
  return limpiarPlan(JSON.parse(datosRespuesta.message.content).plan, nombres);
}

// El modelo puede equivocarse: se descartan materias y horas que no sirven,
// se redondea a cuartos de hora y se juntan las materias repetidas.
function limpiarPlan(plan, nombres) {
  const horasPorMateria = new Map();
  for (const punto of Array.isArray(plan) ? plan : []) {
    const horas = Math.round(Number(punto.horas) * 4) / 4;
    if (!nombres.includes(punto.materia) || !(horas > 0) || horas > 12) continue;
    horasPorMateria.set(punto.materia, (horasPorMateria.get(punto.materia) || 0) + horas);
  }
  return Array.from(horasPorMateria, function ([skill, horas]) {
    return { skill: skill, horas: horas };
  });
}

function descartarPropuesta() {
  propuestaIA = [];
  cajaPropuesta.hidden = true;
  estadoIA.textContent = "";
}

function mostrarPropuesta() {
  listaPropuesta.innerHTML = "";
  let total = 0;
  for (const punto of propuestaIA) {
    total += punto.horas;
    const item = document.createElement("li");
    item.textContent = punto.skill + " · " + punto.horas + " h";
    listaPropuesta.appendChild(item);
  }
  cajaPropuesta.hidden = false;
  estadoIA.textContent = "Propuesta (" + total + " h en total):";
}

async function planificarConIA() {
  const texto = textoIA.value.trim();
  if (texto === "" || botonIA.disabled) return;

  descartarPropuesta();
  botonIA.disabled = true;
  estadoIA.textContent = "Pensando… la primera vez puede tardar.";
  const perfilQuePidio = datos.perfilActivo;

  try {
    const plan = await pedirPlan(texto);
    if (datos.perfilActivo !== perfilQuePidio) {
      estadoIA.textContent = "";
    } else if (plan.length === 0) {
      estadoIA.textContent = "No reconocí ninguna materia. Prueba nombrándolas como aparecen en la lista.";
    } else {
      propuestaIA = plan;
      mostrarPropuesta();
    }
  } catch (error) {
    estadoIA.textContent = "No se pudo usar la IA. ¿Está abierto Ollama y bajaste el modelo " +
                           MODELO_IA + "? (" + error.message + ")";
  } finally {
    botonIA.disabled = false;
  }
}

// Reemplaza el plan actual por la propuesta
function usarPropuesta() {
  if (propuestaIA.length === 0 || planBloqueado()) return;
  datos.perfiles[datos.perfilActivo].plan = propuestaIA;
  guardarDatos();
  dibujarPlan();
  reiniciar();
  descartarPropuesta();
  textoIA.value = "";
}

botonIA.addEventListener("click", planificarConIA);
textoIA.addEventListener("keydown", function (evento) {
  if (evento.key === "Enter") planificarConIA();
});
document.getElementById("iaUsar").addEventListener("click", usarPropuesta);
document.getElementById("iaDescartar").addEventListener("click", descartarPropuesta);
// una propuesta pedida para un perfil no debe quedar a la vista en otro
document.getElementById("perfil").addEventListener("change", descartarPropuesta);
document.getElementById("nuevoPerfil").addEventListener("click", descartarPropuesta);
document.getElementById("borrarPerfil").addEventListener("click", descartarPropuesta);
