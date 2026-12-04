'use strict';

const config = window.CASITA;
const porId = (id) => document.getElementById(id);
const dialogo = porId('detalle');
const escena = porId('escena');
const cuerpo = porId('panelCuerpo');
const volver = porId('volver');
const zona = 'America/Bogota';
const formatoFecha = new Intl.DateTimeFormat('es-CO', {
  timeZone: zona, weekday: 'long', day: 'numeric', month: 'long'
});
let panelActivo = '';
let disparador = null;
let relojAnterior = '';
let versionPanel = 0;
const api = '/.netlify/functions/cartas';

async function servicio(dia, opciones) {
  const respuesta = await fetch(api + (dia ? '?dia=' + dia : ''), { cache: 'no-store', ...opciones });
  if (!respuesta.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Abre el enlace publicado en Netlify para conectar las cartas.');
  }
  const datos = await respuesta.json();
  if (!respuesta.ok) throw new Error(datos.error || 'No se pudo conectar con la casita.');
  return datos;
}

function elemento(etiqueta, texto, clase) {
  const nodo = document.createElement(etiqueta);
  if (texto) nodo.textContent = texto;
  if (clase) nodo.className = clase;
  return nodo;
}

function boton(texto, accion, clase = 'accion') {
  const nodo = elemento('button', texto, clase);
  nodo.type = 'button';
  nodo.addEventListener('click', accion);
  return nodo;
}

function panel(clave, etiqueta, titulo, regresar) {
  panelActivo = clave;
  versionPanel += 1;
  porId('panelEtiqueta').textContent = etiqueta;
  porId('panelTitulo').textContent = titulo;
  detenerAudio(cuerpo);
  cuerpo.replaceChildren();
  dialogo.scrollTop = 0;
  volver.hidden = !regresar;
  volver.onclick = regresar || null;
  if (!dialogo.open) dialogo.showModal();
  porId('cerrar').focus({ preventScroll: true });
}

function imagen(item, clase) {
  const foto = elemento('img', '', clase);
  foto.src = item.archivo;
  foto.alt = item.titulo || 'Nuestro recuerdo';
  foto.loading = 'lazy';
  foto.addEventListener('error', () => foto.replaceWith(elemento('p', 'La fotico no se pudo cargar.')));
  return foto;
}

function mostrarArchivo(item, tipo, destino) {
  if (!item.archivo) return;
  if (tipo === 'foto') {
    const figura = elemento('figure');
    figura.append(imagen(item));
    destino.append(figura);
    return;
  }
  const medio = elemento(tipo);
  medio.src = item.archivo;
  medio.controls = true;
  medio.preload = 'none';
  if (tipo === 'video') medio.playsInline = true;
  medio.addEventListener('error', () => medio.replaceWith(elemento('p', 'Este archivo no se pudo reproducir.')));
  destino.append(medio);
  return medio;
}

function vinculo(texto, ruta) {
  if (!ruta) return;
  let url;
  try { url = new URL(ruta); } catch { return; }
  if (!['https:', 'http:'].includes(url.protocol)) return;
  const link = elemento('a', texto, 'accion');
  link.href = url.href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

async function calendario() {
  panel('calendario', 'ADVIENTO · ' + config.anio, 'Las 24 puerticas');
  const version = versionPanel;
  const estado = elemento('p', 'Buscando las puerticas…');
  cuerpo.append(estado);
  let fechas;
  try { fechas = await servicio(); }
  catch (error) { estado.textContent = error.message; return; }
  if (version !== versionPanel) return;
  const { hoy, ultimo } = fechas;
  estado.textContent = hoy ? 'La puertica de hoy es la ' + hoy + '. Puedes volver a abrir las anteriores.'
    : ultimo ? 'Vuelve a visitar tus 24 puerticas.' : 'Las puerticas abren en diciembre, hora de Colombia.';
  const lista = elemento('ol', '', 'rejilla');
  for (let dia = 1; dia <= 24; dia++) {
    const casilla = elemento('li');
    const disponible = dia <= ultimo;
    const puerta = boton(String(dia), () => abrirDia(dia), dia === hoy ? 'puerta hoy' : disponible ? 'puerta abierta' : 'puerta');
    puerta.disabled = !disponible;
    puerta.setAttribute('aria-label', dia + ' de diciembre' + (disponible ? ', abrir' : ', cerrado'));
    const icono = elemento('small', disponible ? '✦' : '·');
    icono.setAttribute('aria-hidden', 'true');
    puerta.append(icono);
    casilla.append(puerta);
    lista.append(casilla);
  }
  cuerpo.append(lista);
}

async function abrirDia(dia) {
  panel('dia', dia + ' DE DICIEMBRE', 'Abriendo la puertica…', calendario);
  const version = versionPanel;
  const estado = elemento('p', 'Buscando tu carta…');
  cuerpo.append(estado);
  let item;
  try { item = await servicio(dia); }
  catch (error) { estado.textContent = error.message; return; }
  if (version !== versionPanel) return;
  porId('panelTitulo').textContent = item.titulo;
  cuerpo.replaceChildren();
  if (item.carta.trim()) {
    const carta = elemento('div', item.carta.trim(), 'carta aparece');
    carta.hidden = true;
    const sobre = boton('♡  Abrir mi sobre', () => {
      sobre.hidden = true;
      carta.hidden = false;
      carta.tabIndex = -1;
      carta.focus();
    }, 'sobre');
    cuerpo.append(sobre, carta);
  } else {
    cuerpo.append(elemento('p', 'Tu sobre está por llegar. ♡'));
  }
  const sorpresa = elemento('section');
  sorpresa.append(elemento('h3', 'La sorpresa de este día'));
  mostrarSorpresa(item, sorpresa);
  cuerpo.append(sorpresa);
}

function mostrarSorpresa(item, destino) {
  if (item.nota && !['deseo', 'postal'].includes(item.tipo) && (item.tipo !== 'cupon' || item.aprobado)) destino.append(elemento('p', item.nota));
  switch (item.tipo) {
    case 'postal': {
      const mensaje = elemento('p', item.nota, 'carta aparece');
      mensaje.hidden = true;
      destino.append(boton('Abrir el sobre de la sorpresa', (evento) => {
        mensaje.hidden = false;
        evento.currentTarget.hidden = true;
        mensaje.tabIndex = -1;
        mensaje.focus();
      }, 'sobre'), mensaje);
      return;
    }
    case 'coleccion':
    case 'orden':
    case 'sintoniza':
      detalleInteractivo(item, destino);
      return;
    case 'tesoro':
      tesoro(destino);
      return;
    case 'memoria':
      memoria(destino, item.fichas);
      return;
    case 'pistas':
      pistas(destino, item);
      return;
    case 'eleccion': {
      const opciones = elemento('div', '', 'opciones');
      const estado = elemento('p');
      estado.setAttribute('role', 'status');
      for (const opcion of item.opciones) {
        opciones.append(boton(opcion, () => { estado.textContent = 'Elegiste «' + opcion + '». Cuéntame para que lo planeemos. ♡'; }));
      }
      destino.append(opciones, estado);
      return;
    }
    case 'deseo': {
      const mensaje = elemento('p', '', 'ficha aparece');
      mensaje.hidden = true;
      const estrella = boton('Pedir un deseo ✦', () => {
        mensaje.textContent = item.nota || 'Cierra los ojitos y pide un deseo para ti, uno para mí y uno para los dos.';
        mensaje.hidden = false;
        mensaje.tabIndex = -1;
        mensaje.focus();
      });
      destino.append(estrella, mensaje);
      return;
    }
    case 'cupon':
      if (item.aprobado && item.nota) {
        const estado = elemento('p');
        estado.setAttribute('role', 'status');
        const guardar = boton('Quiero canjearlo', () => { estado.textContent = 'Muéstrame este cupón cuando quieras usarlo. ♡'; });
        const ficha = elemento('div', 'Válido con Migue ♡', 'cupon');
        ficha.append(document.createElement('br'), guardar, estado);
        destino.append(ficha);
        return;
      }
      break;
    case 'cancion':
    case 'mapa': {
      const link = vinculo(item.tipo === 'mapa' ? 'Ver nuestro lugar' : 'Escuchar la canción', item.enlace);
      if (link) { destino.append(link); return; }
      break;
    }
    case 'final':
      if (item.archivo) { mostrarArchivo(item, 'video', destino); return; }
      if (item.nota) return;
      break;
    default:
      if (item.archivo) { mostrarArchivo(item, item.tipo, destino); return; }
  }
  destino.append(elemento('p', 'Esta sorpresa aún está preparándose. ✦'));
}

function detalleInteractivo(item, destino) {
  const botones = elemento('div', '', 'opciones');
  const estado = elemento('p', '', 'ficha');
  estado.setAttribute('role', 'status');
  estado.hidden = true;
  let paso = 0;
  const orden = item.tipo === 'orden' ? [2, 0, 1] : item.opciones.map((_, i) => i);
  orden.forEach((indice) => {
    botones.append(boton(item.opciones[indice], (evento) => {
      estado.hidden = false;
      if (item.tipo === 'coleccion') {
        estado.textContent = item.mensajes[indice];
      } else if (item.tipo === 'sintoniza') {
        estado.textContent = indice === item.correcta ? item.final : 'Por aquí no era. Prueba otra opción. ♡';
      } else if (indice === paso) {
        paso += 1;
        evento.currentTarget.disabled = true;
        estado.textContent = paso === orden.length ? '¡Lo hiciste, mi panqueque! ✦' : '¡Bien! Sigue con el próximo paso.';
        botones.querySelector('button:not(:disabled)')?.focus();
      } else {
        estado.textContent = 'Ese paso va después. Intenta con otro.';
      }
    }));
  });
  destino.append(elemento('p', item.pregunta), botones, estado);
}

function tesoro(destino) {
  const rondas = [
    { pista: 'Para empezar, ¿qué comimos y tomamos juntos?', opciones: ['Panqueques con miel', 'Gomitas con gaseosa', 'Galletas con leche'], correcta: 1 },
    { pista: '¿Qué hicimos mientras íbamos caminando?', opciones: ['Echamos cuentos', 'Cantamos villancicos', 'Buscamos el trineo'], correcta: 0 },
    { pista: 'Última pista. ¿Qué salimos a buscar?', opciones: ['Una estrella', 'Un mapa antiguo', 'El token pirata'], correcta: 2 }
  ];
  let paso = 0;
  const tablero = elemento('div', '', 'ficha');
  const pista = elemento('p');
  pista.tabIndex = -1;
  const opciones = elemento('div', '', 'opciones');
  const estado = elemento('p');
  estado.setAttribute('role', 'status');
  tablero.append(pista, opciones, estado);
  destino.append(tablero);

  function avanzar(enfocar) {
    opciones.replaceChildren();
    if (paso === rondas.length) {
      pista.textContent = '🏴‍☠️ ¡Encontraste el token pirata, mi crespita!';
      opciones.append(elemento('p', 'Premio desbloqueado: tú eliges las gomitas de nuestra próxima caminata de cuentos. ♡', 'cupon aparece'));
      pista.focus();
      return;
    }
    const ronda = rondas[paso];
    pista.textContent = 'Pista ' + (paso + 1) + ' de ' + rondas.length + ' · ' + ronda.pista;
    ronda.opciones.forEach((opcion, indice) => {
      opciones.append(boton(opcion, () => {
        if (indice !== ronda.correcta) {
          estado.textContent = 'Por ahí no está el tesoro. Prueba otra opción. ♡';
          return;
        }
        estado.textContent = '';
        paso += 1;
        avanzar(true);
      }));
    });
    if (enfocar) pista.focus();
  }

  avanzar(false);
}

function pistas(destino, item) {
  const pista = elemento('p', item.pistas[0], 'ficha');
  pista.setAttribute('aria-live', 'polite');
  let indice = 0;
  const siguiente = boton('Otra pista', () => {
    indice += 1;
    pista.textContent = item.pistas[indice];
    siguiente.disabled = indice === item.pistas.length - 1;
    if (siguiente.disabled) revelar.focus();
  });
  const revelar = boton('Ver respuesta', () => {
    pista.textContent = item.respuesta;
    pista.tabIndex = -1;
    pista.focus();
    siguiente.disabled = true;
    revelar.disabled = true;
  });
  destino.append(pista, siguiente, ' ', revelar);
}

function memoria(destino, simbolos = ['🥞','♡','✦','🎁']) {
  destino.append(elemento('p', 'Encuentra las cuatro parejas.'));
  const tablero = elemento('div', '', 'juego');
  const estado = elemento('p');
  estado.setAttribute('role', 'status');
  const fichas = [...simbolos, ...simbolos];
  for (let i = fichas.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [fichas[i], fichas[j]] = [fichas[j], fichas[i]];
  }
  let primera = null;
  let esperando = false;
  let parejas = 0;
  fichas.forEach((simbolo, indice) => {
    const ficha = boton('✧', () => {
      if (esperando) return;
      ficha.textContent = simbolo;
      ficha.setAttribute('aria-label', simbolo);
      ficha.disabled = true;
      if (!primera) { primera = ficha; return; }
      const anterior = primera;
      primera = null;
      if (anterior.textContent === simbolo) {
        parejas += 1;
        estado.textContent = parejas === simbolos.length ? '¡Encontraste todas, mi panqueque! ♡' : '¡Una pareja!';
        return;
      }
      esperando = true;
      setTimeout(() => {
        for (const abierta of [anterior, ficha]) {
          abierta.textContent = '✧';
          abierta.setAttribute('aria-label', abierta.dataset.nombre);
          abierta.disabled = false;
        }
        esperando = false;
      }, 780);
    }, '');
    ficha.dataset.nombre = 'Ficha ' + (indice + 1);
    ficha.setAttribute('aria-label', ficha.dataset.nombre);
    tablero.append(ficha);
  });
  destino.append(tablero, estado);
}

const ramas = [
  [43, 31], [57, 36], [34, 45], [51, 49], [66, 48], [28, 59],
  [43, 62], [58, 60], [71, 64], [23, 74], [45, 76], [65, 77]
];

function arbol(pagina = 0) {
  panel('arbol', 'ÁLBUM DE NOSOTROS', 'Las bolitas del árbol');
  const fotos = config.arbol.slice(pagina * ramas.length, (pagina + 1) * ramas.length);
  cuerpo.append(elemento('p', fotos.length ? 'Toca una bolita para descubrir la foto que guarda.' : 'Aquí colgaremos nuestras foticos. ♡'));
  const pino = elemento('div', '', 'pino aparece');
  ramas.forEach(([x, y], indice) => {
    const foto = fotos[indice];
    const bola = foto
      ? boton('', () => {
          panel('foto', 'UNA BOLITA DEL ÁRBOL', foto.titulo || 'Nuestro recuerdo', () => arbol(pagina));
          mostrarArchivo(foto, 'foto', cuerpo);
          if (foto.nota) cuerpo.append(elemento('p', foto.nota));
        }, 'ornamento')
      : elemento('span', '✦', 'ornamento vacio');
    bola.style.setProperty('--x', x + '%');
    bola.style.setProperty('--y', y + '%');
    bola.style.setProperty('--tono', [348, 35, 155, 280][indice % 4]);
    bola.style.setProperty('--retraso', (-indice * .34) + 's');
    if (foto) {
      bola.setAttribute('aria-label', foto.titulo || 'Fotico ' + (pagina * ramas.length + indice + 1));
      bola.append(imagen(foto));
    } else {
      bola.setAttribute('aria-hidden', 'true');
    }
    pino.append(bola);
  });
  cuerpo.append(pino);
  const navegacion = elemento('div', '', 'opciones');
  if (pagina > 0) navegacion.append(boton('Volver a las anteriores', () => arbol(pagina - 1)));
  if ((pagina + 1) * ramas.length < config.arbol.length) {
    navegacion.append(boton('Ver más bolitas', () => arbol(pagina + 1)));
  }
  if (navegacion.childElementCount) cuerpo.append(navegacion);
}

function detenerAudio(destino) {
  destino.querySelectorAll('audio, video').forEach((medio) => medio.pause());
}

function tocadiscos() {
  panel('disco', 'MÚSICA DE LA SALITA', 'Nuestro tocadiscos');
  cuerpo.append(elemento('p', 'Pasa el cursor o toca un vinilo para ver su título.'));
  const conjunto = elemento('div', '', 'tocadiscos');
  const plato = elemento('div', '', 'plato');
  plato.setAttribute('aria-hidden', 'true');
  const disco = elemento('div', '', 'vinilo');
  disco.append(elemento('span', '♫'));
  plato.append(disco, elemento('span', '', 'brazo'));
  const pila = elemento('ol', '', 'pila');
  const salida = elemento('section', '', 'pista-seleccionada');
  const tonos = [346, 154, 35, 276, 202, 12, 322, 183];

  function seleccionar(cancion, titulo, funda) {
    detenerAudio(salida);
    disco.classList.remove('sonando');
    for (const boton of pila.querySelectorAll('button')) {
      boton.setAttribute('aria-pressed', String(boton === funda));
    }
    salida.replaceChildren(elemento('h3', titulo));
    if (cancion?.archivo) {
      const audio = mostrarArchivo(cancion, 'audio', salida);
      audio.addEventListener('play', () => disco.classList.add('sonando'));
      for (const evento of ['pause', 'ended', 'error']) {
        audio.addEventListener(evento, () => disco.classList.remove('sonando'));
      }
    } else {
      const link = vinculo('Escuchar canción', cancion?.enlace);
      salida.append(link || elemento('p', 'Este espacio espera una canción. ♫'));
    }
  }

  for (let indice = 0; indice < 8; indice++) {
    const cancion = config.canciones[indice];
    const titulo = cancion?.titulo || ('Vinilo ' + (indice + 1));
    const fila = elemento('li');
    fila.style.setProperty('--tono', tonos[indice]);
    fila.style.setProperty('--salida', [5, 0, 8, 2, 10, 4, 0, 6][indice] + 'px');
    const funda = boton('', () => seleccionar(cancion, titulo, funda), 'funda');
    funda.setAttribute('aria-label', titulo);
    funda.setAttribute('aria-pressed', 'false');
    const marca = elemento('span', '♫', 'marca-vinilo');
    marca.setAttribute('aria-hidden', 'true');
    funda.append(marca, elemento('span', titulo, 'nombre-vinilo'));
    fila.append(funda);
    pila.append(fila);
  }
  conjunto.append(plato, pila);
  cuerpo.append(conjunto, salida);
}

function mesa() {
  panel('mesa', 'UN RATICO JUNTOS', 'La mesita de panqueques');
  const mesaInteractiva = elemento('div', '', 'mesa-interactiva');
  const plato = elemento('div', '', 'panqueques');
  plato.setAttribute('role', 'group');
  plato.setAttribute('aria-label', 'Plato de panqueques');
  const frases = [
    'Gracias por existir y colorear mi vida',
    'Losh dosh somosh guaposh y nos vamosh a casar',
    'Eres mi bendiciòn mi niña preciosa, vamos a pasar todas nuestras vidas unas navidades demasiado hermosas, asi como tuuuuuu'
  ];
  const mensaje = elemento('p', '', 'carta');
  mensaje.setAttribute('role', 'status');
  mensaje.hidden = true;
  frases.forEach((frase, indice) => {
    const panqueque = boton('Panqueque ' + (indice + 1), () => {
      mensaje.hidden = false;
      mensaje.textContent = frase;
    }, 'panqueque');
    plato.append(panqueque);
  });
  const taza = boton('☕ Tacita', () => {
    vapor.classList.remove('corazon-activo');
    void vapor.offsetWidth;
    vapor.classList.add('corazon-activo');
    if (!contenidoTaza.hidden) return;
    contenidoTaza.hidden = false;
    if (config.audioTacita) mostrarArchivo({ archivo: config.audioTacita }, 'audio', contenidoTaza);
    else contenidoTaza.append(elemento('p', 'Un abracito calentico para ti, mi crespita. ♡'));
  }, 'tacita');
  const vapor = elemento('span', '♡', 'vapor');
  vapor.setAttribute('aria-hidden', 'true');
  taza.append(vapor);
  const contenidoTaza = elemento('div', '', 'ficha');
  contenidoTaza.hidden = true;
  mesaInteractiva.append(plato, taza);
  cuerpo.append(mesaInteractiva, mensaje, contenidoTaza);
}

async function escribirCarta() {
  disparador = porId('escribirCarta');
  panel('editor', 'PARA MIGUE', 'Escribir carta');
  const version = versionPanel;
  const estado = elemento('p', 'Conectando con la casita…');
  estado.setAttribute('role', 'status');
  cuerpo.append(estado);
  let fechas;
  try { fechas = await servicio(); }
  catch (error) { estado.textContent = error.message; return; }
  if (version !== versionPanel) return;
  if (!fechas.ultimo) { estado.textContent = 'Podrás publicar desde el 1 de diciembre.'; return; }

  const form = elemento('form', '', 'editor-carta');
  const selector = elemento('select');
  selector.id = 'diaCarta';
  for (let dia = fechas.ultimo; dia >= 1; dia--) {
    const opcion = elemento('option', dia + ' de diciembre');
    opcion.value = dia;
    selector.append(opcion);
  }
  const carta = elemento('textarea');
  carta.id = 'textoCarta';
  carta.rows = 9;
  carta.maxLength = 10000;
  carta.required = true;
  const clave = elemento('input');
  clave.id = 'claveCarta';
  clave.type = 'password';
  clave.autocomplete = 'current-password';
  clave.required = true;
  const publicar = elemento('button', 'Publicar carta', 'accion');
  function campo(texto, control) {
    const label = elemento('label', texto);
    label.htmlFor = control.id;
    form.append(label, control);
  }
  campo('Día', selector);
  campo('Carta', carta);
  campo('Contraseña', clave);
  form.append(publicar);
  cuerpo.prepend(form);
  let diaCargado = '';
  let textoCargado = '';
  let estadoCarga = 0;

  async function cargar() {
    const secuencia = ++estadoCarga;
    const dia = selector.value;
    publicar.disabled = true;
    carta.disabled = true;
    estado.textContent = 'Cargando carta…';
    try {
      const item = await servicio(dia);
      if (secuencia !== estadoCarga) return;
      diaCargado = dia;
      textoCargado = item.carta || '';
      carta.value = textoCargado;
      estado.textContent = '';
      carta.disabled = false;
      publicar.disabled = false;
    } catch (error) {
      if (secuencia === estadoCarga) estado.textContent = error.message;
    }
  }

  selector.addEventListener('change', () => {
    if (diaCargado && carta.value !== textoCargado && !confirm('¿Cambiar de día y descartar el texto sin publicar?')) {
      selector.value = diaCargado;
      return;
    }
    cargar();
  });
  form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const texto = carta.value;
    const dia = selector.value;
    publicar.disabled = selector.disabled = carta.disabled = true;
    estado.textContent = 'Publicando…';
    try {
      await servicio(dia, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ carta: texto, clave: clave.value })
      });
      textoCargado = texto;
      clave.value = '';
      estado.textContent = 'Carta publicada. Ya se puede leer en la puerta ' + dia + '. ♡';
    } catch (error) {
      estado.textContent = error.message;
    } finally {
      publicar.disabled = selector.disabled = carta.disabled = false;
    }
  });
  cargar();
}

function verSala(enSala) {
  const destino = porId(enSala ? 'sala' : 'bienvenida');
  porId('sala').hidden = !enSala;
  porId('afuera').hidden = !enSala;
  porId('bienvenida').hidden = enSala;
  destino.classList.remove('aparece');
  void destino.offsetWidth;
  destino.classList.add('aparece');
  porId(enSala ? 'tituloSala' : 'entrar').focus();
}

function actualizarReloj() {
  const texto = formatoFecha.format(new Date());
  if (texto === relojAnterior) return;
  relojAnterior = texto;
  porId('fecha').textContent = texto.toLocaleUpperCase('es-CO');
  if (dialogo.open && panelActivo === 'calendario') calendario();
}

const salaPaneles = { arbol, calendario, mesa, disco: tocadiscos };
escena.querySelectorAll('[data-panel]').forEach((punto) => {
  punto.addEventListener('click', () => {
    disparador = punto;
    const coordenadas = getComputedStyle(punto);
    escena.style.setProperty('--origen', coordenadas.getPropertyValue('--x') + ' ' + coordenadas.getPropertyValue('--y'));
    escena.classList.add('zoom');
    salaPaneles[punto.dataset.panel]();
  });
});

porId('entrar').addEventListener('click', () => {
  const exterior = document.querySelector('.exterior');
  exterior.classList.add('entrando');
  const entrar = porId('entrar');
  entrar.disabled = true;
  const retardo = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 340;
  setTimeout(() => {
    actualizarReloj();
    verSala(true);
    exterior.classList.remove('entrando');
    entrar.disabled = false;
  }, retardo);
});
porId('escribirCarta').addEventListener('click', escribirCarta);
porId('afuera').addEventListener('click', () => verSala(false));
porId('cerrar').addEventListener('click', () => dialogo.close());
dialogo.addEventListener('click', (evento) => { if (evento.target === dialogo) dialogo.close(); });
dialogo.addEventListener('close', () => {
  detenerAudio(cuerpo);
  cuerpo.replaceChildren();
  escena.classList.remove('zoom');
  disparador?.focus();
  disparador = null;
  panelActivo = '';
  versionPanel += 1;
});
document.addEventListener('visibilitychange', actualizarReloj);
window.addEventListener('pageshow', actualizarReloj);
setInterval(actualizarReloj, 1000);

const nieve = document.querySelector('.nieve');
for (let indice = 0; indice < 34; indice++) {
  const copo = elemento('span', '', 'copo');
  copo.style.setProperty('--left', Math.random() * 100 + '%');
  copo.style.setProperty('--size', (1.5 + Math.random() * 3) + 'px');
  copo.style.setProperty('--dur', (5 + Math.random() * 8) + 's');
  copo.style.setProperty('--delay', -Math.random() * 13 + 's');
  nieve.append(copo);
}
actualizarReloj();
