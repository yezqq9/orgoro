// Personaje 3D estilo Mii, armado con formas simples (usa Three.js)
//
// Dos funciones principales:
//   crearPersonaje3D(apariencia, accion)  -> arma el muñeco con esos colores y esa acción
//   crearVisor3D(contenedor)              -> prepara la escena, la cámara, el giro con el mouse y la animación

// Valores por defecto. Lo que no se indique en "apariencia" usa estos.
const APARIENCIA_BASE = {
  piel: "#f1c27d",
  pelo: "#3b2a20",
  ropa: "#3a6ea5",
  pantalon: "#2b2b3a",
  peinado: "corto",   // corto, largo, mono, calvo
  ojos: "ovalados",   // ovalados, redondos, felices
  boca: "sonrisa",    // sonrisa, neutra, abierta
  cejas: "normales",  // normales, gruesas, ninguna
  lentes: "ninguno",  // ninguno, redondos, cuadrados
  barba: "ninguna",   // ninguna, bigote, barba
  sombrero: "ninguno",// ninguno, gorra, copa, birrete, corona
  colorSombrero: "#c0392b"
};

// "rasgos" es la lista de cosas que el personaje ganó por sus skills: [{ id, color }, ...]
// (ver RASGOS en skills.js). Se suman a la apariencia que eligió el usuario.
function crearPersonaje3D(apariencia, accion, rasgos) {
  const a = { ...APARIENCIA_BASE, ...apariencia };

  const lista = rasgos || [];
  function tiene(id) {
    return lista.some(function (rasgo) { return rasgo.id === id; });
  }
  const sinSombrero = a.sombrero === "ninguno";
  // las gafas de estudio se suman solo si el usuario no eligió unos lentes
  if (tiene("gafasEstudio") && a.lentes === "ninguno") a.lentes = "redondos";
  // con bata, el torso y los brazos se ven blancos
  const colorRopa = tiene("bata") ? "#eef2f5" : a.ropa;
  const grupo = new THREE.Group();

  // La cabeza es un grupo aparte que gira desde el cuello, para poder moverla sola.
  // Mientras "destino" es la cabeza, las piezas se agregan a ella.
  const PIVOTE_CABEZA = 1.5;
  const cabezaGrupo = new THREE.Group();
  cabezaGrupo.position.set(0, PIVOTE_CABEZA, 0);
  grupo.add(cabezaGrupo);

  let destino = grupo;
  let desfase = 0;

  function enCabeza() {
    destino = cabezaGrupo;
    desfase = PIVOTE_CABEZA;
  }
  function enCuerpo() {
    destino = grupo;
    desfase = 0;
  }

  // Crea una pieza (forma + color) en una posición y la agrega al muñeco.
  // Guarda su posición original en userData.base, para poder animarla desde ahí.
  function pieza(geometria, color, x, y, z) {
    const material = new THREE.MeshLambertMaterial({ color: color });
    const malla = new THREE.Mesh(geometria, material);
    malla.position.set(x, y - desfase, z);
    malla.userData.base = malla.position.clone();
    destino.add(malla);
    return malla;
  }

  // Piezas que luego se animan
  const ojos = [];
  const manos = [null, null]; // [izquierda, derecha]
  const objetos = [];         // lo que sostiene en las manos y se mueve con ellas
  const vapor = [];           // el vapor de la taza
  let lapiz = null;

  // ---------- CABEZA ----------
  enCabeza();

  // Cabeza (una esfera un poco achatada hacia atrás)
  const cabeza = pieza(new THREE.SphereGeometry(1, 32, 24), a.piel, 0, 2.3, 0);
  cabeza.scale.set(1, 1.05, 0.95);

  // Orejas
  for (const lado of [-1, 1]) {
    const oreja = pieza(new THREE.SphereGeometry(0.17, 16, 12), a.piel, lado * 0.97, 2.25, 0);
    oreja.scale.set(0.5, 1, 0.8);
  }

  // Nariz
  pieza(new THREE.SphereGeometry(0.07, 12, 10), a.piel, 0, 2.12, 0.95);

  // Ojos: ovalados, redondos o felices (un arco, como ojos cerrados)
  for (const lado of [-1, 1]) {
    if (a.ojos === "felices") {
      pieza(new THREE.TorusGeometry(0.11, 0.025, 8, 16, Math.PI), "#1a1a1a", lado * 0.34, 2.26, 0.88);
    } else {
      const redondo = a.ojos === "redondos";
      const ojo = pieza(
        new THREE.SphereGeometry(redondo ? 0.11 : 0.1, 16, 12),
        "#1a1a1a", lado * 0.34, 2.28, 0.87
      );
      if (redondo) ojo.scale.set(1, 1, 0.5);
      else ojo.scale.set(0.8, 1.4, 0.5);
      ojo.userData.escalaY = ojo.scale.y; // para el parpadeo
      ojos.push(ojo);
    }
  }

  // Boca: sonrisa (medio aro girado), neutra (una rayita) o abierta (un óvalo oscuro)
  if (a.boca === "neutra") {
    const boca = pieza(new THREE.CapsuleGeometry(0.025, 0.28, 4, 8), "#7a2e2e", 0, 2.0, 0.88);
    boca.rotation.z = Math.PI / 2;
  } else if (a.boca === "abierta") {
    const boca = pieza(new THREE.SphereGeometry(0.13, 16, 12), "#5a1a1a", 0, 2.0, 0.87);
    boca.scale.set(1, 0.8, 0.4);
  } else {
    const boca = pieza(new THREE.TorusGeometry(0.17, 0.03, 8, 24, Math.PI), "#7a2e2e", 0, 2.02, 0.87);
    boca.rotation.z = Math.PI;
  }

  // Pelo: un casquete de esfera inclinado hacia atrás para dejar la frente libre.
  // "calvo" no lleva nada; "largo" y "mono" le suman una pieza extra.
  if (a.peinado !== "calvo") {
    const pelo = pieza(
      new THREE.SphereGeometry(1.04, 32, 24, 0, Math.PI * 2, 0, 1.75),
      a.pelo, 0, 2.32, -0.05
    );
    pelo.material.side = THREE.DoubleSide;
    pelo.scale.set(1, 1.05, 1);
    pelo.rotation.x = -0.45;

    if (a.peinado === "largo") {
      // una masa de pelo que cae por la espalda
      const cola = pieza(new THREE.SphereGeometry(0.95, 24, 16), a.pelo, 0, 1.75, -0.3);
      cola.scale.set(0.9, 1.2, 0.55);
    } else if (a.peinado === "mono") {
      // un moño arriba
      pieza(new THREE.SphereGeometry(0.32, 16, 12), a.pelo, 0, 3.45, -0.15);
    }
  }

  // Cejas (del color del pelo)
  if (a.cejas !== "ninguna") {
    const grosor = a.cejas === "gruesas" ? 0.055 : 0.03;
    for (const lado of [-1, 1]) {
      const ceja = pieza(new THREE.CapsuleGeometry(grosor, 0.2, 4, 8), a.pelo, lado * 0.34, 2.5, 0.88);
      ceja.rotation.z = Math.PI / 2;
    }
  }

  // Lentes: dos marcos, un puente en medio y una patilla hacia cada oreja
  if (a.lentes !== "ninguno") {
    const negro = "#151515";
    const z = 0.91;
    for (const lado of [-1, 1]) {
      const x = lado * 0.34;
      if (a.lentes === "redondos") {
        pieza(new THREE.TorusGeometry(0.2, 0.025, 8, 24), negro, x, 2.28, z);
      } else {
        // marco cuadrado hecho con cuatro barras
        pieza(new THREE.BoxGeometry(0.42, 0.04, 0.05), negro, x, 2.28 + 0.16, z);
        pieza(new THREE.BoxGeometry(0.42, 0.04, 0.05), negro, x, 2.28 - 0.16, z);
        pieza(new THREE.BoxGeometry(0.04, 0.36, 0.05), negro, x - 0.21, 2.28, z);
        pieza(new THREE.BoxGeometry(0.04, 0.36, 0.05), negro, x + 0.21, 2.28, z);
      }
      // patilla: va del borde del marco hacia la oreja
      const geometriaPatilla = new THREE.CapsuleGeometry(0.02, 0.87, 4, 8);
      geometriaPatilla.rotateX(Math.PI / 2); // la deja apuntando hacia adelante
      const patilla = pieza(geometriaPatilla, negro, lado * 0.745, 2.28, 0.505);
      patilla.rotation.y = -lado * 0.468;
    }
    const puente = pieza(new THREE.CapsuleGeometry(0.02, 0.3, 4, 8), negro, 0, 2.3, z);
    puente.rotation.z = Math.PI / 2;
  }

  // Bigote y barba (del color del pelo). La "barba" incluye bigote.
  if (a.barba === "bigote" || a.barba === "barba") {
    const bigote = pieza(new THREE.CapsuleGeometry(0.045, 0.28, 4, 8), a.pelo, 0, 2.1, 0.92);
    bigote.rotation.z = Math.PI / 2;
  }
  if (a.barba === "barba") {
    // un casquete que cubre la parte de abajo de la cara (el mentón)
    const barba = pieza(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 2.0, 1.1), a.pelo, 0, 2.3, 0);
    barba.scale.set(1.03, 1.08, 0.98);
    barba.material.side = THREE.DoubleSide;
  }

  // Sombrero
  if (a.sombrero === "gorra") {
    const cupula = pieza(
      new THREE.SphereGeometry(1.12, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      a.colorSombrero, 0, 2.62, -0.02
    );
    cupula.material.side = THREE.DoubleSide;
    const visera = pieza(new THREE.SphereGeometry(0.6, 20, 12), a.colorSombrero, 0, 2.6, 1.05);
    visera.scale.set(1, 0.1, 0.9);
  } else if (a.sombrero === "copa") {
    pieza(new THREE.CylinderGeometry(1.35, 1.35, 0.08, 32), a.colorSombrero, 0, 3.0, 0); // ala
    pieza(new THREE.CylinderGeometry(0.78, 0.78, 0.95, 32), a.colorSombrero, 0, 3.5, 0); // copa
  } else if (a.sombrero === "birrete") {
    // gorro de graduado: una base redonda, una tabla cuadrada encima y una borla
    pieza(new THREE.CylinderGeometry(0.72, 0.78, 0.35, 24), a.colorSombrero, 0, 3.22, 0);
    const tabla = pieza(new THREE.BoxGeometry(1.7, 0.08, 1.7), a.colorSombrero, 0, 3.45, 0);
    tabla.rotation.y = Math.PI / 4;
    entre([0, 3.5, 0], [1.15, 3.45, 0], 0.015, "#f1c40f");
    pieza(new THREE.CapsuleGeometry(0.03, 0.25, 4, 6), "#f1c40f", 1.15, 3.25, 0);
  } else if (a.sombrero === "corona") {
    // corona dorada: un aro, cinco puntas y una gema al frente
    const oro = "#f1c40f";
    const aro = pieza(new THREE.CylinderGeometry(0.68, 0.62, 0.3, 24, 1, true), oro, 0, 3.3, 0);
    aro.material.side = THREE.DoubleSide;
    for (let i = 0; i < 5; i++) {
      const angulo = (i * Math.PI * 2) / 5;
      pieza(new THREE.ConeGeometry(0.13, 0.4, 8), oro, Math.sin(angulo) * 0.66, 3.65, Math.cos(angulo) * 0.66);
    }
    pieza(new THREE.SphereGeometry(0.07, 10, 8), "#e74c3c", 0, 3.3, 0.66);
  }

  // ----- Rasgos de la cabeza (los que se ganan con las skills) -----

  // Lápiz tras la oreja
  if (tiene("lapiz")) {
    const lapizOreja = pieza(new THREE.CapsuleGeometry(0.03, 0.3, 4, 8), "#f1c40f", 1.1, 2.4, 0.05);
    lapizOreja.rotation.z = -0.25;
  }

  // Audífonos (la diadema solo si no lleva sombrero) y headset (audífonos + micrófono)
  if (tiene("audifonos") || tiene("headset")) {
    for (const lado of [-1, 1]) {
      const copa = pieza(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 20), "#2c2c2c", lado * 1.08, 2.25, 0);
      copa.rotation.z = Math.PI / 2;
    }
    if (sinSombrero) {
      pieza(new THREE.TorusGeometry(1.16, 0.045, 8, 40, Math.PI), "#2c2c2c", 0, 2.3, 0);
    }
  }
  if (tiene("headset")) {
    entre([1.08, 2.15, 0.1], [0.38, 1.93, 0.93], 0.02, "#2c2c2c");
    pieza(new THREE.SphereGeometry(0.055, 10, 8), "#2c2c2c", 0.38, 1.93, 0.93);
  }

  // Gafas de laboratorio sobre la frente (con sombrero no se ven, así que se omiten)
  if (tiene("gafasSeguridad") && sinSombrero) {
    for (const lado of [-1, 1]) {
      const marco = pieza(new THREE.TorusGeometry(0.16, 0.035, 8, 20), "#2d7dd2", lado * 0.3, 2.78, 0.88);
      marco.rotation.x = -0.4;
      const cristal = pieza(new THREE.CircleGeometry(0.15, 20), "#bfe3ff", lado * 0.3, 2.78, 0.885);
      cristal.rotation.x = -0.4;
      cristal.material.transparent = true;
      cristal.material.opacity = 0.4;
      cristal.material.side = THREE.DoubleSide;
    }
    const puenteGafas = pieza(new THREE.CapsuleGeometry(0.025, 0.15, 4, 6), "#2d7dd2", 0, 2.78, 0.88);
    puenteGafas.rotation.z = Math.PI / 2;
  }

  // Antena en la cabeza
  if (tiene("antena") && sinSombrero) {
    pieza(new THREE.CapsuleGeometry(0.02, 0.45, 4, 6), "#9aa0a6", 0.3, 3.62, -0.1);
    pieza(new THREE.SphereGeometry(0.06, 10, 8), "#e74c3c", 0.3, 3.88, -0.1);
  }

  // ---------- CUERPO ----------
  enCuerpo();

  // Torso
  const torso = pieza(new THREE.CapsuleGeometry(0.5, 0.8, 8, 16), colorRopa, 0, 0.45, 0);
  torso.scale.set(1, 1, 0.75);

  // ----- Rasgos del cuerpo (los que se ganan con las skills) -----

  // Bata: el color ya cambió arriba; aquí va el bolsillo con un bolígrafo
  if (tiene("bata")) {
    pieza(new THREE.BoxGeometry(0.2, 0.16, 0.02), "#d3d9de", 0.22, 0.7, 0.39);
    pieza(new THREE.CapsuleGeometry(0.012, 0.1, 4, 6), "#2f6fb0", 0.25, 0.8, 0.4);
  }

  // Corbata
  if (tiene("corbata")) {
    pieza(new THREE.BoxGeometry(0.12, 0.1, 0.05), "#a93226", 0, 1.05, 0.34);
    pieza(new THREE.BoxGeometry(0.14, 0.5, 0.03), "#a93226", 0, 0.78, 0.38);
  }

  // Colgante atómico: un núcleo y tres órbitas
  if (tiene("atomo")) {
    pieza(new THREE.SphereGeometry(0.05, 10, 8), "#e74c3c", -0.22, 0.95, 0.4);
    for (let i = 0; i < 3; i++) {
      const orbita = pieza(new THREE.TorusGeometry(0.14, 0.012, 6, 24), "#3498db", -0.22, 0.95, 0.4);
      orbita.rotation.set(Math.PI * 0.3 * i, Math.PI * 0.2 * i, Math.PI * 0.25 * i);
    }
  }

  // Capucha de la sudadera, detrás del cuello
  if (tiene("capucha")) {
    const capucha = pieza(new THREE.SphereGeometry(0.5, 20, 14), a.ropa, 0, 1.3, -0.3);
    capucha.scale.set(1.15, 0.7, 0.75);
  }

  // Insignias: una por cada área llegada al nivel 6, del color de esa área (hasta 6)
  lista.filter(function (rasgo) { return rasgo.id === "insignia"; }).slice(0, 6).forEach(function (rasgo, i) {
    const columna = i % 3;
    const fila = Math.floor(i / 3);
    const insignia = pieza(
      new THREE.CylinderGeometry(0.09, 0.09, 0.03, 20),
      rasgo.color || "#f1c40f",
      0.08 + columna * 0.17, 1.0 - fila * 0.2, 0.385
    );
    insignia.rotation.x = Math.PI / 2; // de pie, mirando al frente
  });

  // Una pieza redondeada que va de un punto a otro (sirve para brazos y para el lápiz)
  function entre(inicio, fin, radio, color) {
    const desde = new THREE.Vector3(inicio[0], inicio[1], inicio[2]);
    const hasta = new THREE.Vector3(fin[0], fin[1], fin[2]);
    const direccion = hasta.clone().sub(desde);
    const largo = direccion.length();
    const malla = pieza(
      new THREE.CapsuleGeometry(radio, Math.max(largo - 2 * radio, 0.01), 8, 12),
      color, 0, 0, 0
    );
    malla.position.copy(desde).add(hasta).multiplyScalar(0.5);
    malla.position.y -= desfase; // si la pieza va en la cabeza, se mide desde el cuello
    malla.userData.base = malla.position.clone();
    malla.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direccion.normalize());
    return malla;
  }

  // Dónde van las manos según la acción: [mano izquierda, mano derecha].
  // null = ese brazo queda colgando.
  const POSES = {
    libro:    [[-0.33, 0.55, 0.62], [0.33, 0.55, 0.62]],
    laptop:   [[-0.22, 0.48, 0.82], [0.22, 0.48, 0.82]],
    cuaderno: [[-0.38, 0.5, 0.62], [0.38, 0.55, 0.75]],
    ciencia:  [null, [0.5, 1.12, 0.55]],
    cafe:     [null, [0.3, 0.72, 0.58]]
  };
  const pose = POSES[accion];

  // Brazos y manos
  for (const lado of [-1, 1]) {
    const indice = lado === -1 ? 0 : 1;
    const mano = pose ? pose[indice] : null;
    if (mano) {
      // brazo desde el hombro hasta la mano
      entre([lado * 0.62, 1.0, 0], mano, 0.16, colorRopa);
      manos[indice] = pieza(new THREE.SphereGeometry(0.17, 16, 12), a.piel, mano[0], mano[1], mano[2]);
    } else {
      // brazo colgando
      const brazo = pieza(new THREE.CapsuleGeometry(0.16, 0.7, 8, 12), colorRopa, lado * 0.72, 0.5, 0);
      brazo.rotation.z = lado * 0.15;
      pieza(new THREE.SphereGeometry(0.17, 16, 12), a.piel, lado * 0.8, -0.05, 0);
    }
  }

  // Lo que sostiene en las manos
  if (accion === "libro") {
    const tapa = pieza(new THREE.BoxGeometry(0.72, 0.5, 0.08), "#8e3b46", 0, 0.68, 0.64);
    tapa.rotation.x = 0.35;
    const paginas = pieza(new THREE.BoxGeometry(0.64, 0.44, 0.07), "#f5f1e6", 0, 0.68, 0.59);
    paginas.rotation.x = 0.35;
    objetos.push(tapa, paginas);
  } else if (accion === "laptop") {
    pieza(new THREE.BoxGeometry(0.8, 0.05, 0.55), "#b0b5ba", 0, 0.4, 0.78); // base con el teclado
    const pantalla = pieza(new THREE.BoxGeometry(0.8, 0.52, 0.04), "#9aa0a6", 0, 0.68, 1.05);
    pantalla.rotation.x = 0.2;
  } else if (accion === "cuaderno") {
    const cuaderno = pieza(new THREE.BoxGeometry(0.6, 0.42, 0.04), "#2f6fb0", -0.08, 0.64, 0.62);
    cuaderno.rotation.x = 0.4;
    lapiz = entre([0.44, 0.6, 0.8], [0.1, 0.66, 0.68], 0.025, "#f1c40f");
  } else if (accion === "ciencia") {
    // matraz: vidrio transparente, cuello y un líquido verde dentro
    const vidrio = pieza(new THREE.CylinderGeometry(0.08, 0.3, 0.5, 24), "#cfe8ff", 0.5, 0.95, 0.55);
    const cuello = pieza(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 16), "#cfe8ff", 0.5, 1.3, 0.55);
    for (const parte of [vidrio, cuello]) {
      parte.material.transparent = true;
      parte.material.opacity = 0.45;
    }
    const liquido = pieza(new THREE.CylinderGeometry(0.19, 0.28, 0.24, 24), "#2ecc71", 0.5, 0.82, 0.55);
    objetos.push(vidrio, cuello, liquido);
  } else if (accion === "cafe") {
    const taza = pieza(new THREE.CylinderGeometry(0.14, 0.12, 0.24, 20), "#f4f4f4", 0.35, 0.78, 0.55);
    const cafe = pieza(new THREE.CylinderGeometry(0.125, 0.125, 0.01, 20), "#5b3a29", 0.35, 0.895, 0.55);
    const asa = pieza(new THREE.TorusGeometry(0.07, 0.02, 8, 12, Math.PI), "#f4f4f4", 0.5, 0.78, 0.55);
    asa.rotation.z = -Math.PI / 2;
    objetos.push(taza, cafe, asa);
    for (const datos of [[0.33, 1.0, 0.04], [0.38, 1.13, 0.035]]) {
      const humo = pieza(new THREE.SphereGeometry(datos[2], 10, 8), "#ffffff", datos[0], datos[1], 0.55);
      humo.material.transparent = true;
      humo.material.opacity = 0.5;
      vapor.push(humo);
    }
  }

  // Piernas y zapatos
  for (const lado of [-1, 1]) {
    pieza(new THREE.CylinderGeometry(0.2, 0.2, 0.8, 16), a.pantalon, lado * 0.27, -0.75, 0);
    const zapato = pieza(new THREE.SphereGeometry(0.27, 16, 12), "#222222", lado * 0.27, -1.2, 0.12);
    zapato.scale.set(1, 0.55, 1.5);
  }

  // ---------- MOVIMIENTO ----------
  // Las manos y los objetos que se mueven juntos
  const movibles = manos.filter(Boolean).concat(objetos);

  // Mueve una pieza respecto de su posición original
  function desplazar(malla, dx, dy, dz) {
    const base = malla.userData.base;
    malla.position.set(base.x + dx, base.y + dy, base.z + dz);
  }

  // "t" son los segundos que han pasado. Se llama varias veces por segundo.
  // "celebracion" va de 0 a 1 mientras dura la celebración de subir de nivel (null si no hay)
  grupo.userData.animar = function (t, celebracion) {
    // celebración: tres saltitos que se van apagando
    grupo.position.y = (celebracion !== null && celebracion !== undefined)
      ? Math.abs(Math.sin(celebracion * Math.PI * 3)) * 0.45 * (1 - celebracion * 0.4)
      : 0;

    // respirar: el torso sube y baja muy poco
    const respiro = Math.sin(t * 1.8);
    torso.scale.y = 1 + 0.015 * respiro;

    // cabeza: acompaña la respiración, mira un poco a los lados
    // y, si lee, escribe o usa el laptop, mira hacia abajo
    const miraAbajo = (accion === "libro" || accion === "cuaderno" || accion === "laptop") ? 0.1 : 0;
    cabezaGrupo.position.y = PIVOTE_CABEZA + 0.012 * respiro;
    cabezaGrupo.rotation.y = 0.12 * Math.sin(t * 0.7);
    cabezaGrupo.rotation.x = miraAbajo + 0.03 * Math.sin(t * 1.1);

    // parpadeo: los ojos se cierran un instante cada ~4 segundos
    const cerrado = (t % 4.2) > 4.05;
    for (const ojo of ojos) {
      ojo.scale.y = ojo.userData.escalaY * (cerrado ? 0.12 : 1);
    }

    if (accion === "libro") {
      // el libro sube y baja con la respiración
      for (const pieza of movibles) desplazar(pieza, 0, 0.012 * respiro, 0);
    } else if (accion === "cuaderno" && manos[1] && lapiz) {
      // escribe: la mano y el lápiz van y vienen
      const dx = 0.035 * Math.sin(t * 9);
      const dz = 0.02 * Math.sin(t * 4.5);
      desplazar(manos[1], dx, 0, dz);
      desplazar(lapiz, dx, 0, dz);
    } else if (accion === "laptop") {
      // teclea: cada mano sube un poco, una y luego la otra
      if (manos[0]) desplazar(manos[0], 0, 0.025 * Math.max(0, Math.sin(t * 11)), 0);
      if (manos[1]) desplazar(manos[1], 0, 0.025 * Math.max(0, Math.sin(t * 11 + 2.1)), 0);
    } else if (accion === "ciencia") {
      // el matraz se balancea un poco
      for (const pieza of movibles) desplazar(pieza, 0, 0.03 * Math.sin(t * 1.5), 0);
    } else if (accion === "cafe") {
      // cada 7 segundos levanta la taza (un sorbo) y la baja
      const ciclo = t % 7;
      const sorbo = (ciclo > 4.5 && ciclo < 6) ? Math.sin(((ciclo - 4.5) / 1.5) * Math.PI) : 0;
      for (const pieza of movibles) desplazar(pieza, 0, 0.14 * sorbo, 0);
      // el vapor sube y se desvanece
      vapor.forEach(function (humo, i) {
        const fase = (t * 0.25 + i * 0.5) % 1;
        desplazar(humo, 0, 0.14 * sorbo + fase * 0.3, 0);
        humo.material.opacity = 0.5 * (1 - fase);
      });
    }
  };

  return grupo;
}

// Libera la memoria de la tarjeta gráfica de un muñeco que ya no se usa
function liberarPersonaje3D(grupo) {
  grupo.traverse(function (objeto) {
    if (objeto.geometry) objeto.geometry.dispose();
    if (objeto.material) objeto.material.dispose();
  });
}

// Prepara un lienzo 3D dentro de "contenedor".
// Devuelve { actualizar(apariencia, accion), animar(si_o_no) }.
//
// Para cuidar la batería, la animación:
//   - va a 20 cuadros por segundo (no a 60),
//   - se detiene sola si la pestaña está oculta o el muñeco no se ve en pantalla,
//   - se puede apagar del todo con animar(false).
function crearVisor3D(contenedor) {
  const ANCHO = 176;
  const ALTO = 224;
  const CUADROS_POR_SEGUNDO = 20;

  const renderizador = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderizador.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderizador.setSize(ANCHO, ALTO);
  contenedor.innerHTML = "";
  contenedor.appendChild(renderizador.domElement);

  const escena = new THREE.Scene();

  const camara = new THREE.PerspectiveCamera(30, ANCHO / ALTO, 0.1, 100);
  camara.position.set(0, 1.35, 12.5); // un poco más lejos y alto, para que quepan los sombreros
  camara.lookAt(0, 1.35, 0);

  escena.add(new THREE.AmbientLight(0xffffff, 0.75));
  const luz = new THREE.DirectionalLight(0xffffff, 0.7);
  luz.position.set(3, 5, 6);
  escena.add(luz);

  let personaje = null;
  let giro = 0.4; // hacia dónde mira, en radianes (un poco de lado al inicio)
  let ultimaApariencia = {};
  let ultimaAccion = "ninguna";
  let ultimosRasgos = [];

  function dibujar() {
    renderizador.render(escena, camara);
  }

  function actualizar(apariencia, accion, rasgos) {
    ultimaApariencia = apariencia || {};
    ultimaAccion = accion;
    ultimosRasgos = rasgos || [];
    if (personaje) {
      escena.remove(personaje);
      liberarPersonaje3D(personaje);
    }
    personaje = crearPersonaje3D(ultimaApariencia, accion, ultimosRasgos);
    personaje.rotation.y = giro;
    escena.add(personaje);
    dibujar();
    revisarAnimacion();
  }

  // ---- Animación ----
  let permitida = true;  // el usuario la tiene encendida
  let enPantalla = true; // el muñeco está a la vista
  let idCuadro = null;
  let ultimoCuadro = 0;
  let inicioCelebracion = null; // cuándo empezó la celebración (en milisegundos), o null

  function bucle(ahora) {
    idCuadro = requestAnimationFrame(bucle);
    if (ahora - ultimoCuadro < 1000 / CUADROS_POR_SEGUNDO) return; // salta cuadros para ir a 20 por segundo
    ultimoCuadro = ahora;

    // la celebración dura 1,4 segundos
    let celebracion = null;
    if (inicioCelebracion !== null) {
      celebracion = (ahora - inicioCelebracion) / 1400;
      if (celebracion > 1) {
        inicioCelebracion = null;
        celebracion = null;
      }
    }

    if (personaje && personaje.userData.animar) personaje.userData.animar(ahora / 1000, celebracion);
    dibujar();
  }

  // Enciende o apaga el bucle según corresponda
  function revisarAnimacion() {
    const debeAnimar = permitida && enPantalla;
    if (debeAnimar && idCuadro === null) {
      idCuadro = requestAnimationFrame(bucle);
    } else if (!debeAnimar && idCuadro !== null) {
      cancelAnimationFrame(idCuadro);
      idCuadro = null;
      // vuelve a la pose quieta (sin quedar congelado a medio movimiento)
      if (personaje) {
        escena.remove(personaje);
        liberarPersonaje3D(personaje);
        personaje = crearPersonaje3D(ultimaApariencia, ultimaAccion, ultimosRasgos);
        personaje.rotation.y = giro;
        escena.add(personaje);
        dibujar();
      }
    }
  }

  // El personaje salta de alegría (solo si la animación está encendida y se ve en pantalla)
  function celebrar() {
    if (permitida && enPantalla) inicioCelebracion = performance.now();
  }

  function animar(siONo) {
    permitida = !!siONo;
    revisarAnimacion();
  }

  // Pausar cuando el muñeco sale de la pantalla (por ejemplo, al hacer scroll)
  if (typeof IntersectionObserver !== "undefined") {
    new IntersectionObserver(function (entradas) {
      enPantalla = entradas[0].isIntersecting;
      revisarAnimacion();
    }).observe(renderizador.domElement);
  }

  // ---- Girar el muñeco arrastrando con el mouse (o el dedo) ----
  const lienzo = renderizador.domElement;
  lienzo.style.touchAction = "none";
  lienzo.style.cursor = "grab";
  let arrastrando = false;
  let ultimoX = 0;

  lienzo.addEventListener("pointerdown", function (evento) {
    arrastrando = true;
    ultimoX = evento.clientX;
    lienzo.setPointerCapture(evento.pointerId);
  });

  lienzo.addEventListener("pointermove", function (evento) {
    if (!arrastrando) return;
    giro += (evento.clientX - ultimoX) * 0.01;
    ultimoX = evento.clientX;
    if (personaje) personaje.rotation.y = giro;
    dibujar();
  });

  function soltar() {
    arrastrando = false;
  }
  lienzo.addEventListener("pointerup", soltar);
  lienzo.addEventListener("pointercancel", soltar);

  return { actualizar: actualizar, animar: animar, celebrar: celebrar };
}
