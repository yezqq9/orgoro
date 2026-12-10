// Sonido: música de ambiente y avisos.
//
// Todo se genera por código con la Web Audio API, sin archivos de audio:
//   - "lofi"   : acordes suaves, batería tranquila, notas sueltas y crujido de vinilo
//   - "cafe"   : murmullo de cafetería con tintineo de tazas
//   - "lluvia" : lluvia constante
//   - "archivo": un audio que elijas tú (no se guarda; hay que elegirlo cada vez)
//
// Los navegadores solo dejan sonar audio después de que el usuario hace clic en algo,
// por eso Sonido.preparar() se llama al pulsar "Iniciar".

const Sonido = (function () {
  let ctx = null;            // el "estudio de sonido" del navegador
  let maestro = null;        // el control de volumen general
  let volumen = 0.4;         // de 0 a 1
  let ambiente = null;       // el ambiente generado que suena ahora
  let audioArchivo = null;   // el audio que eligió el usuario
  let urlArchivo = null;
  let reproduciendoArchivo = false;

  // El oído percibe mejor el volumen con esta curva que en línea recta
  function curva(v) {
    return v * v;
  }

  // Crea el estudio de sonido la primera vez (y lo despierta si estaba dormido)
  function contexto() {
    if (!ctx) {
      const Clase = window.AudioContext || window.webkitAudioContext;
      if (!Clase) return null;
      ctx = new Clase();
      maestro = ctx.createGain();
      maestro.gain.value = curva(volumen);
      maestro.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  // Ruido de "segundos" de largo que se repite sin cortes.
  // "marron" es un ruido grave y suave; "blanco" es un siseo parejo.
  function bufferRuido(tipo, segundos) {
    const mezcla = Math.floor(ctx.sampleRate * 0.5); // medio segundo de empalme
    const largo = Math.floor(ctx.sampleRate * segundos);
    const x = new Float32Array(largo + mezcla);
    let ultimo = 0;
    for (let i = 0; i < largo + mezcla; i++) {
      const blanco = Math.random() * 2 - 1;
      if (tipo === "marron") {
        ultimo = (ultimo + 0.02 * blanco) / 1.02;
        x[i] = ultimo * 3.5;
      } else {
        x[i] = blanco;
      }
    }
    // el final se mezcla con el principio para que al repetirse no suene un "clic"
    const buffer = ctx.createBuffer(1, largo, ctx.sampleRate);
    const d = buffer.getChannelData(0);
    for (let i = 0; i < largo; i++) {
      d[i] = i < mezcla ? x[i] * (i / mezcla) + x[largo + i] * (1 - i / mezcla) : x[i];
    }
    return buffer;
  }

  function fuenteRuido(tipo, segundos) {
    const fuente = ctx.createBufferSource();
    fuente.buffer = bufferRuido(tipo, segundos);
    fuente.loop = true;
    return fuente;
  }

  function filtro(tipo, frecuencia, q) {
    const f = ctx.createBiquadFilter();
    f.type = tipo;
    f.frequency.value = frecuencia;
    if (q !== undefined) f.Q.value = q;
    return f;
  }

  function ganancia(valor) {
    const g = ctx.createGain();
    g.gain.value = valor;
    return g;
  }

  // Conecta varios nodos en fila: el primero al segundo, el segundo al tercero, etc.
  function conectar() {
    for (let i = 0; i < arguments.length - 1; i++) {
      arguments[i].connect(arguments[i + 1]);
    }
  }

  // Cada ambiente tiene su propio "canal": sube suave al empezar y baja suave al parar
  function nuevoBus() {
    const nodo = ctx.createGain();
    nodo.gain.setValueAtTime(0, ctx.currentTime);
    nodo.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.5);
    nodo.connect(maestro);

    const fuentes = [];
    const temporizadores = [];

    function detener() {
      const ahora = ctx.currentTime;
      nodo.gain.cancelScheduledValues(ahora);
      nodo.gain.setValueAtTime(nodo.gain.value, ahora);
      nodo.gain.linearRampToValueAtTime(0, ahora + 0.4);
      for (const id of temporizadores) {
        clearTimeout(id);
        clearInterval(id);
      }
      setTimeout(function () {
        for (const fuente of fuentes) {
          try { fuente.stop(); } catch (error) { /* ya estaba detenida */ }
        }
        nodo.disconnect();
      }, 500);
    }

    return { nodo: nodo, fuentes: fuentes, temporizadores: temporizadores, detener: detener };
  }

  // ---------- CAFÉ ----------
  function crearCafe() {
    const bus = nuevoBus();

    // murmullo grave constante
    const grave = fuenteRuido("marron", 8);
    conectar(grave, filtro("bandpass", 450, 0.6), ganancia(1.6), bus.nodo);
    grave.start();
    bus.fuentes.push(grave);

    // voces lejanas: un ruido medio que sube y baja despacio
    const voces = fuenteRuido("blanco", 6);
    const gVoces = ganancia(0.07);
    conectar(voces, filtro("bandpass", 1400, 0.8), gVoces, bus.nodo);
    const lento = ctx.createOscillator();
    lento.frequency.value = 0.23;
    const alcance = ganancia(0.05);
    lento.connect(alcance);
    alcance.connect(gVoces.gain);
    voces.start();
    lento.start();
    bus.fuentes.push(voces, lento);

    // tintineo de tazas, de vez en cuando
    function tintineo() {
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = 2200 + Math.random() * 1400;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.045, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.connect(g);
      g.connect(bus.nodo);
      o.start(t);
      o.stop(t + 0.4);
      programar();
    }
    function programar() {
      bus.temporizadores.push(setTimeout(tintineo, 2500 + Math.random() * 6000));
    }
    programar();

    return bus;
  }

  // ---------- LLUVIA ----------
  function crearLluvia() {
    const bus = nuevoBus();

    // el siseo de las gotas: ruido blanco sin graves ni agudos extremos
    const lluvia = fuenteRuido("blanco", 6);
    conectar(lluvia, filtro("highpass", 900), filtro("lowpass", 7000), ganancia(0.13), bus.nodo);
    lluvia.start();
    bus.fuentes.push(lluvia);

    // un fondo grave, como el viento
    const viento = fuenteRuido("marron", 8);
    conectar(viento, filtro("lowpass", 250), ganancia(1.2), bus.nodo);
    viento.start();
    bus.fuentes.push(viento);

    return bus;
  }

  // ---------- LOFI ----------
  function crearLofi() {
    const bus = nuevoBus();

    // todo lo musical pasa por este filtro, que le quita lo "brillante" (sonido de cinta vieja)
    const suave = filtro("lowpass", 2200);
    suave.connect(bus.nodo);

    // crujido de vinilo: clics muy espaciados
    const largoCrujido = ctx.sampleRate * 4;
    const bufferCrujido = ctx.createBuffer(1, largoCrujido, ctx.sampleRate);
    const datosCrujido = bufferCrujido.getChannelData(0);
    for (let i = 0; i < largoCrujido; i++) {
      if (Math.random() < 0.0002) datosCrujido[i] = (Math.random() * 2 - 1) * 0.8;
    }
    const crujido = ctx.createBufferSource();
    crujido.buffer = bufferCrujido;
    crujido.loop = true;
    const gCrujido = ganancia(0.06);
    crujido.connect(gCrujido);
    gCrujido.connect(bus.nodo);
    crujido.start();
    bus.fuentes.push(crujido);

    const blanco = bufferRuido("blanco", 2); // para el platillo y la caja

    const BPM = 72;
    const corchea = 60 / BPM / 2; // lo que dura medio tiempo
    // 4 acordes (Do mayor 7, La menor 7, Re menor 7, Sol 7), uno por compás
    const acordes = [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [293.66, 349.23, 440.0, 523.25],
      [196.0, 246.94, 293.66, 349.23]
    ];
    const bajos = [130.81, 110.0, 146.83, 98.0];
    const pentatonica = [523.25, 587.33, 659.25, 783.99, 880.0]; // notas que siempre suenan bien

    // Una nota: sube, se sostiene un rato (sostener = parte de la duración) y se apaga
    function nota(frecuencia, inicio, duracion, tipo, vol, ataque, sostener) {
      const o = ctx.createOscillator();
      o.type = tipo;
      o.frequency.value = frecuencia;
      o.detune.value = (Math.random() - 0.5) * 14; // un poco desafinado, como cinta vieja
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, inicio);
      g.gain.linearRampToValueAtTime(vol, inicio + ataque);
      g.gain.setValueAtTime(vol, inicio + duracion * sostener);
      g.gain.exponentialRampToValueAtTime(0.0001, inicio + duracion);
      o.connect(g);
      g.connect(suave);
      o.start(inicio);
      o.stop(inicio + duracion + 0.05);
    }

    function bombo(t) {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.setValueAtTime(130, t);
      o.frequency.exponentialRampToValueAtTime(45, t + 0.15);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.35, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      o.connect(g);
      g.connect(suave);
      o.start(t);
      o.stop(t + 0.35);
    }

    function ruido(t, duracion, tipoFiltro, frecuencia, vol) {
      const fuente = ctx.createBufferSource();
      fuente.buffer = blanco;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duracion);
      conectar(fuente, filtro(tipoFiltro, frecuencia), g, suave);
      fuente.start(t, Math.random() * 1.5, duracion + 0.05);
    }

    // Programa lo que suena en el "paso" número p (cada paso es media pulsación)
    function programar(p, t) {
      const compas = Math.floor(p / 8) % 4;
      const paso = p % 8;
      const tarde = (paso % 2 === 1) ? t + corchea * 0.18 : t; // los pasos impares se retrasan un poco: ritmo "balanceado"

      if (paso === 0) {
        for (const f of acordes[compas]) nota(f, t, corchea * 8 * 0.98, "triangle", 0.035, 0.25, 0.6);
        nota(bajos[compas], t, corchea * 4, "sine", 0.1, 0.02, 0.5);
      }
      if (paso === 4) nota(bajos[compas], t, corchea * 3.5, "sine", 0.08, 0.02, 0.5);

      if (paso === 0 || paso === 5) bombo(tarde);
      if (paso === 2 || paso === 6) ruido(tarde, 0.18, "bandpass", 1800, 0.1);
      ruido(tarde, 0.05, "highpass", 7000, paso % 2 ? 0.012 : 0.02);

      // de vez en cuando, una nota suelta de melodía
      if (paso % 2 === 0 && Math.random() < 0.28) {
        nota(pentatonica[Math.floor(Math.random() * pentatonica.length)], tarde, 1.4, "sine", 0.035, 0.01, 0);
      }
    }

    // Programa con 2 segundos de ventaja. Así sigue sonando aunque el navegador
    // retrase el temporizador (pasa con las pestañas en segundo plano).
    let paso = 0;
    let proximo = ctx.currentTime + 0.1;
    bus.temporizadores.push(setInterval(function () {
      while (proximo < ctx.currentTime + 2) {
        programar(paso, proximo);
        proximo += corchea;
        paso++;
      }
    }, 250));

    return bus;
  }

  // ---------- AVISOS ----------
  // Una campanita: un tono con un armónico que se apaga solo
  function campana(frecuencia, t) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    g.connect(ctx.destination);
    for (const [multiplo, vol] of [[1, 1], [2, 0.25]]) {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = frecuencia * multiplo;
      const gp = ctx.createGain();
      gp.gain.value = vol;
      o.connect(gp);
      gp.connect(g);
      o.start(t);
      o.stop(t + 1.3);
    }
  }

  // tipo: "descanso" (baja), "estudio" (sube) o "fin" (melodía más larga)
  function aviso(tipo) {
    if (!contexto()) return;
    const secuencias = {
      descanso: [[784, 0], [659, 0.18], [523, 0.36]],
      estudio: [[523, 0], [659, 0.18], [784, 0.36]],
      fin: [[523, 0], [659, 0.15], [784, 0.3], [1047, 0.45], [784, 0.7], [1047, 0.85]],
      // al subir de nivel: un arpegio que sube. Empieza un poco después, para no pisar la campanita del bloque.
      nivel: [[523, 0.8], [659, 0.9], [784, 1.0], [1047, 1.12]]
    };
    const ahora = ctx.currentTime;
    for (const [frecuencia, retraso] of secuencias[tipo] || secuencias.estudio) {
      campana(frecuencia, ahora + retraso);
    }
  }

  // ---------- CONTROL ----------
  function detener() {
    if (ambiente) {
      ambiente.detener();
      ambiente = null;
    }
    if (audioArchivo && reproduciendoArchivo) {
      audioArchivo.pause();
      reproduciendoArchivo = false;
    }
  }

  // Empieza a sonar un ambiente. Devuelve false si no pudo (por ejemplo, "archivo" sin elegir).
  function reproducir(tipo) {
    detener();
    if (tipo === "archivo") {
      if (!audioArchivo) return false;
      audioArchivo.volume = volumen;
      audioArchivo.play().catch(function () { /* el navegador lo bloqueó */ });
      reproduciendoArchivo = true;
      return true;
    }
    if (!contexto()) return false;
    if (tipo === "lofi") ambiente = crearLofi();
    else if (tipo === "cafe") ambiente = crearCafe();
    else if (tipo === "lluvia") ambiente = crearLluvia();
    return ambiente !== null;
  }

  function sonando() {
    return ambiente !== null || reproduciendoArchivo;
  }

  // v va de 0 a 1
  function ponerVolumen(v) {
    volumen = v;
    if (maestro) maestro.gain.setTargetAtTime(curva(v), ctx.currentTime, 0.05);
    if (audioArchivo) audioArchivo.volume = v;
  }

  // Guarda el audio elegido por el usuario (queda listo; se reproduce con reproducir("archivo"))
  function usarArchivo(archivo) {
    const estabaSonando = reproduciendoArchivo;
    if (audioArchivo) audioArchivo.pause();
    if (urlArchivo) URL.revokeObjectURL(urlArchivo);
    urlArchivo = URL.createObjectURL(archivo);
    audioArchivo = new Audio(urlArchivo);
    audioArchivo.loop = true;
    audioArchivo.volume = volumen;
    reproduciendoArchivo = false;
    return estabaSonando;
  }

  return {
    preparar: contexto,
    reproducir: reproducir,
    detener: detener,
    sonando: sonando,
    ponerVolumen: ponerVolumen,
    usarArchivo: usarArchivo,
    aviso: aviso
  };
})();
