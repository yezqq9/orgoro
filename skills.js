// Materias de Ingeniería Civil en Informática y Telecomunicaciones (UDP)
//
// Cada línea es una materia:  [ "nombre", semestre, "área" ]
//   - El semestre sirve para ELEGIR la materia en el plan de la sesión.
//   - El área es la skill principal que se ve en el panel (Matemáticas, Física...).
//     La XP de un área es la suma de la XP de sus materias.
//
// Para cambiar algo, edita la línea: otro nombre, otro semestre u otra área.
// Para agregar una materia, copia una línea. Respeta las comillas y las comas.
// OJO: no repitas el mismo nombre de materia en dos líneas.

const MATERIAS = [
  // Semestre 1
  ["Álgebra y Geometría", 1, "Matemáticas"],
  ["Cálculo I", 1, "Matemáticas"],
  ["Química", 1, "Química"],
  ["Programación", 1, "Programación"],
  ["Comunicación para la Ingeniería", 1, "Comunicación e Idiomas"],

  // Semestre 2
  ["Álgebra Lineal", 2, "Matemáticas"],
  ["Cálculo II", 2, "Matemáticas"],
  ["Mecánica", 2, "Física"],
  ["Programación Avanzada", 2, "Programación"],
  ["Curso de Formación General I", 2, "Formación General"],

  // Semestre 3
  ["Ecuaciones Diferenciales", 3, "Matemáticas"],
  ["Cálculo III", 3, "Matemáticas"],
  ["Calor y Ondas", 3, "Física"],
  ["Estructura de Datos y Algoritmos", 3, "Programación"],
  ["Redes de Datos", 3, "Redes y Telecomunicaciones"],

  // Semestre 4
  ["Probabilidades y Estadísticas", 4, "Matemáticas"],
  ["Electrónica y Electrotecnia", 4, "Electrónica y Electricidad"],
  ["Electricidad y Magnetismo", 4, "Electrónica y Electricidad"],
  ["Bases de Datos", 4, "Datos e Inteligencia Artificial"],
  ["Desarrollo Web y Móvil", 4, "Ingeniería de Software"],
  ["Inglés I", 4, "Comunicación e Idiomas"],

  // Semestre 5
  ["Optimización", 5, "Matemáticas"],
  ["Taller de Redes y Servicios", 5, "Redes y Telecomunicaciones"],
  ["Proyecto en TICs I", 5, "Gestión y Proyectos"],
  ["Bases de Datos Avanzadas", 5, "Datos e Inteligencia Artificial"],
  ["Curso de Formación General II", 5, "Formación General"],
  ["Inglés II", 5, "Comunicación e Idiomas"],

  // Semestre 6
  ["Contabilidad y Costos", 6, "Gestión y Proyectos"],
  ["Arquitectura y Organización de Computadores", 6, "Sistemas y Arquitectura"],
  ["Señales y Sistemas", 6, "Redes y Telecomunicaciones"],
  ["Sistemas Operativos", 6, "Sistemas y Arquitectura"],
  ["Curso de Formación General III", 6, "Formación General"],
  ["Inglés III", 6, "Comunicación e Idiomas"],

  // Semestre 7
  ["Gestión Organizacional", 7, "Gestión y Proyectos"],
  ["Sistemas Distribuidos", 7, "Sistemas y Arquitectura"],
  ["Comunicaciones Digitales", 7, "Redes y Telecomunicaciones"],
  ["Ingeniería de Software", 7, "Ingeniería de Software"],
  ["Curso de Formación General IV", 7, "Formación General"],

  // Semestre 8
  ["Introducción a la Economía", 8, "Gestión y Proyectos"],
  ["Tecnologías Inalámbricas", 8, "Redes y Telecomunicaciones"],
  ["Criptografía y Seguridad en Redes", 8, "Redes y Telecomunicaciones"],
  ["Inteligencia Artificial", 8, "Datos e Inteligencia Artificial"],
  ["Evaluación de Proyectos TIC", 8, "Gestión y Proyectos"],

  // Semestre 9
  ["Electivo Profesional 1", 9, "Electivos"],
  ["Arquitecturas Emergentes", 9, "Sistemas y Arquitectura"],
  ["Electivo Profesional 2", 9, "Electivos"],
  ["Arquitectura de Software", 9, "Ingeniería de Software"],
  ["Data Science", 9, "Datos e Inteligencia Artificial"],

  // Semestre 10
  ["Electivo Profesional 3", 10, "Electivos"],
  ["Electivo Profesional 4", 10, "Electivos"],
  ["Electivo Profesional 5", 10, "Electivos"],
  ["Electivo Profesional 6", 10, "Electivos"],
  ["Proyecto en TICs II", 10, "Gestión y Proyectos"],

  // Semestre 11
  ["Actividad de Titulación", 11, "Gestión y Proyectos"]
];

// Personalidad del personaje.
// Cada área tiene:
//   perfil      -> aparece en el título ("Perfil matemático")
//   cualidades  -> las palabras de su personalidad
//   color       -> el color de su insignia
//   rasgos      -> lo que se desbloquea al llegar a ese NIVEL EN EL ÁREA (suma de sus materias)
//                  nivel 2 = 1 hora de estudio, nivel 4 = 9 horas, nivel 6 = 25 horas
//
// Rasgos que existen (el "id"): lapiz, gafasEstudio, gafasSeguridad, audifonos,
//   headset, antena, bata, corbata, atomo, capucha, insignia
// Puedes cambiar el id, el nombre o el nivel de cualquier rasgo.
// El nombre del área debe ser igual al que usas en MATERIAS.
const RASGOS = {
  "Matemáticas": {
    perfil: "matemático", cualidades: ["Rigor", "Precisión"], color: "#4a6cf7",
    rasgos: [
      { nivel: 2, id: "lapiz", nombre: "Lápiz tras la oreja" },
      { nivel: 4, id: "gafasEstudio", nombre: "Gafas de estudio" },
      { nivel: 6, id: "insignia", nombre: "Insignia de Matemáticas" }
    ]
  },
  "Física": {
    perfil: "físico", cualidades: ["Curiosidad", "Observación"], color: "#9b59b6",
    rasgos: [
      { nivel: 2, id: "atomo", nombre: "Colgante atómico" },
      { nivel: 4, id: "gafasSeguridad", nombre: "Gafas de laboratorio" },
      { nivel: 6, id: "insignia", nombre: "Insignia de Física" }
    ]
  },
  "Química": {
    perfil: "químico", cualidades: ["Experimentación", "Cuidado"], color: "#27ae60",
    rasgos: [
      { nivel: 2, id: "gafasSeguridad", nombre: "Gafas de laboratorio" },
      { nivel: 4, id: "bata", nombre: "Bata de laboratorio" },
      { nivel: 6, id: "insignia", nombre: "Insignia de Química" }
    ]
  },
  "Programación": {
    perfil: "programador", cualidades: ["Lógica", "Persistencia"], color: "#16a085",
    rasgos: [
      { nivel: 2, id: "audifonos", nombre: "Audífonos para concentrarse" },
      { nivel: 4, id: "capucha", nombre: "Sudadera con capucha" },
      { nivel: 6, id: "insignia", nombre: "Insignia de Programación" }
    ]
  },
  "Ingeniería de Software": {
    perfil: "de software", cualidades: ["Orden", "Creatividad"], color: "#e67e22",
    rasgos: [
      { nivel: 2, id: "capucha", nombre: "Sudadera con capucha" },
      { nivel: 4, id: "audifonos", nombre: "Audífonos para concentrarse" },
      { nivel: 6, id: "insignia", nombre: "Insignia de Software" }
    ]
  },
  "Datos e Inteligencia Artificial": {
    perfil: "analítico", cualidades: ["Análisis", "Visión"], color: "#8e44ad",
    rasgos: [
      { nivel: 2, id: "gafasEstudio", nombre: "Gafas de estudio" },
      { nivel: 4, id: "headset", nombre: "Headset de análisis" },
      { nivel: 6, id: "insignia", nombre: "Insignia de Datos e IA" }
    ]
  },
  "Sistemas y Arquitectura": {
    perfil: "de sistemas", cualidades: ["Estructura", "Estrategia"], color: "#34495e",
    rasgos: [
      { nivel: 2, id: "audifonos", nombre: "Audífonos para concentrarse" },
      { nivel: 4, id: "corbata", nombre: "Corbata de arquitecto" },
      { nivel: 6, id: "insignia", nombre: "Insignia de Sistemas" }
    ]
  },
  "Redes y Telecomunicaciones": {
    perfil: "de redes", cualidades: ["Conexión", "Comunicación"], color: "#2980b9",
    rasgos: [
      { nivel: 2, id: "antena", nombre: "Antena de señal" },
      { nivel: 4, id: "headset", nombre: "Headset" },
      { nivel: 6, id: "insignia", nombre: "Insignia de Redes" }
    ]
  },
  "Electrónica y Electricidad": {
    perfil: "electrónico", cualidades: ["Ingenio", "Practicidad"], color: "#f39c12",
    rasgos: [
      { nivel: 2, id: "gafasSeguridad", nombre: "Gafas de laboratorio" },
      { nivel: 4, id: "atomo", nombre: "Colgante atómico" },
      { nivel: 6, id: "insignia", nombre: "Insignia de Electrónica" }
    ]
  },
  "Gestión y Proyectos": {
    perfil: "de gestión", cualidades: ["Organización", "Liderazgo"], color: "#c0392b",
    rasgos: [
      { nivel: 2, id: "corbata", nombre: "Corbata" },
      { nivel: 4, id: "lapiz", nombre: "Lápiz tras la oreja" },
      { nivel: 6, id: "insignia", nombre: "Insignia de Gestión" }
    ]
  },
  "Comunicación e Idiomas": {
    perfil: "comunicador", cualidades: ["Expresión", "Sociabilidad"], color: "#e84393",
    rasgos: [
      { nivel: 2, id: "headset", nombre: "Headset de idiomas" },
      { nivel: 4, id: "lapiz", nombre: "Lápiz tras la oreja" },
      { nivel: 6, id: "insignia", nombre: "Insignia de Idiomas" }
    ]
  },
  "Formación General": {
    perfil: "generalista", cualidades: ["Versatilidad", "Apertura"], color: "#7f8c8d",
    rasgos: [
      { nivel: 2, id: "gafasEstudio", nombre: "Gafas de estudio" },
      { nivel: 4, id: "lapiz", nombre: "Lápiz tras la oreja" },
      { nivel: 6, id: "insignia", nombre: "Insignia de Formación General" }
    ]
  },
  "Electivos": {
    perfil: "explorador", cualidades: ["Exploración", "Libertad"], color: "#d35400",
    rasgos: [
      { nivel: 2, id: "audifonos", nombre: "Audífonos para concentrarse" },
      { nivel: 4, id: "capucha", nombre: "Sudadera con capucha" },
      { nivel: 6, id: "insignia", nombre: "Insignia de Electivos" }
    ]
  }
};

// NOTAS
//
// Escala de notas. La nota final se redondea a un decimal, así que con 3,95 o más
// ya se aprueba (porque redondea a 4,0).
const NOTA_MIN = 1.0;
const NOTA_MAX = 7.0;
const NOTA_APROBACION = 4.0;

// ORO Y TIENDA
//
// Cada bloque de estudio completado da oro además de XP:
// oro = minutos del bloque x ORO_POR_MINUTO. (Los descansos no dan oro.)
const ORO_POR_MINUTO = 1;

// Lo que se vende en la tienda. Cada línea es una opción de apariencia que empieza bloqueada.
//   id     -> un nombre único (no lo repitas)
//   parte  -> qué parte del personaje cambia: peinado, ojos, boca, cejas, lentes, barba, sombrero
//   valor  -> el valor que toma esa parte (debe existir como opción en el editor)
//   precio -> en monedas de oro
// Lo que NO aparece aquí es gratis desde el principio (pelo corto, ojos ovalados, sonrisa, etc.).
const TIENDA = [
  { id: "peinado-largo",   nombre: "Pelo largo",          parte: "peinado",  valor: "largo",     precio: 40 },
  { id: "peinado-mono",    nombre: "Moño",                parte: "peinado",  valor: "mono",      precio: 40 },
  { id: "peinado-calvo",   nombre: "Calvo",               parte: "peinado",  valor: "calvo",     precio: 20 },

  { id: "ojos-redondos",   nombre: "Ojos redondos",       parte: "ojos",     valor: "redondos",  precio: 20 },
  { id: "ojos-felices",    nombre: "Ojos felices",        parte: "ojos",     valor: "felices",   precio: 30 },

  { id: "boca-neutra",     nombre: "Boca neutra",         parte: "boca",     valor: "neutra",    precio: 15 },
  { id: "boca-abierta",    nombre: "Boca abierta",        parte: "boca",     valor: "abierta",   precio: 25 },

  { id: "cejas-gruesas",   nombre: "Cejas gruesas",       parte: "cejas",    valor: "gruesas",   precio: 20 },

  { id: "lentes-redondos", nombre: "Lentes redondos",     parte: "lentes",   valor: "redondos",  precio: 60 },
  { id: "lentes-cuadrados",nombre: "Lentes cuadrados",    parte: "lentes",   valor: "cuadrados", precio: 80 },

  { id: "barba-bigote",    nombre: "Bigote",              parte: "barba",    valor: "bigote",    precio: 50 },
  { id: "barba-barba",     nombre: "Barba",               parte: "barba",    valor: "barba",     precio: 90 },

  { id: "sombrero-gorra",  nombre: "Gorra",               parte: "sombrero", valor: "gorra",     precio: 120 },
  { id: "sombrero-birrete",nombre: "Birrete de graduado", parte: "sombrero", valor: "birrete",   precio: 150 },
  { id: "sombrero-copa",   nombre: "Sombrero de copa",    parte: "sombrero", valor: "copa",      precio: 200 },
  { id: "sombrero-corona", nombre: "Corona de oro",       parte: "sombrero", valor: "corona",    precio: 500 }
];

// Qué hace el personaje mientras estudias cada área.
// Acciones disponibles: "libro", "cuaderno", "laptop", "ciencia".
// Las áreas que no aparezcan aquí usan "libro".
const ACCION_POR_AREA = {
  "Matemáticas": "cuaderno",
  "Gestión y Proyectos": "cuaderno",
  "Química": "ciencia",
  "Física": "ciencia",
  "Electrónica y Electricidad": "ciencia",
  "Programación": "laptop",
  "Ingeniería de Software": "laptop",
  "Datos e Inteligencia Artificial": "laptop",
  "Sistemas y Arquitectura": "laptop",
  "Redes y Telecomunicaciones": "laptop"
};

// Qué hace el personaje en los descansos.
const ACCION_DESCANSO = "cafe";

// ---- Desde aquí el código arma las dos vistas. No necesitas tocarlo. ----

const CATALOGO_SEMESTRES = {}; // "Semestre 1": [materias...]  -> para elegir en el plan
const CATALOGO_AREAS = {};     // "Matemáticas": [materias...]  -> para el panel de skills
const AREA_DE = {};            // "Cálculo I": "Matemáticas"    -> a qué área pertenece cada materia

for (const [nombre, semestre, area] of MATERIAS) {
  AREA_DE[nombre] = area;
  const claveSemestre = "Semestre " + semestre;
  if (!CATALOGO_SEMESTRES[claveSemestre]) CATALOGO_SEMESTRES[claveSemestre] = [];
  CATALOGO_SEMESTRES[claveSemestre].push(nombre);

  if (!CATALOGO_AREAS[area]) CATALOGO_AREAS[area] = [];
  CATALOGO_AREAS[area].push(nombre);
}
