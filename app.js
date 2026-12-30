'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const COLUMNAS = 10;
  const FUNDIDO = 0.5; // segundos que tarda en apagarse con la barra espaciadora
  const COLORES = [['Amarillo', '#f5c84c'], ['Azul', '#62aef2'], ['Violeta', '#cfa6f7'], ['Verde', '#7ddb98'], ['Naranja', '#ff9d5c'], ['Rosa', '#ff94bd'], ['Celeste', '#7fe0e6'], ['Gris', '#c4c9d3']];

  let items = [];          // [{id, archivo?, nombre, color, volumen, ganancia, oculto}]
  let elegido = null;
  let edicion = false;
  let sinExportar = false;
  const datos = new Map(); // id -> Blob con el audio
  const nodos = new Map(); // id -> botón

  /* ---------- Guardado en este navegador ---------- */
  let base = null;
  const abrirBase = () => new Promise((ok, mal) => {
    const p = indexedDB.open('botonera', 1);
    p.onupgradeneeded = () => { p.result.createObjectStore('config'); p.result.createObjectStore('audios'); };
    p.onsuccess = () => ok(p.result);
    p.onerror = () => mal(p.error);
  });
  const operar = (modo, fn) => new Promise((ok, mal) => {
    if (!base) return mal(new Error('sin base'));
    const t = base.transaction(['config', 'audios'], modo);
    const r = fn(t.objectStore('config'), t.objectStore('audios'));
    t.oncomplete = () => ok(r && r.result);
    t.onerror = t.onabort = () => mal(t.error);
  });
  const falloGuardado = () => avisar('No se pudo guardar en este navegador. Exportá una copia antes de cerrar.');
  const estadoActual = () => ({ items, sinExportar });
  let espera = 0;
  function guardar(cambio = true) {
    clearTimeout(espera);
    if (cambio) sinExportar = true;
    pintarAvisoCopia();
    return operar('readwrite', (c) => c.put(estadoActual(), 'actual')).then(() => true, () => { falloGuardado(); return false; });
  }
  const guardarPronto = () => { clearTimeout(espera); espera = setTimeout(guardar, 250); };

  /* ---------- Sonido ---------- */
  let ctx = null, salida = null, actual = null, turno = 0;
  const decodificados = new Map();
  function audio() {
    if (!ctx) { ctx = new AudioContext({ latencyHint: 'interactive' }); salida = ctx.destination; }
    if (ctx.state !== 'running') ctx.resume();
    return ctx;
  }
  async function decodificar(id) {
    if (decodificados.has(id)) {
      const b = decodificados.get(id);
      decodificados.delete(id); decodificados.set(id, b);
      return b;
    }
    const blob = datos.get(id);
    if (!blob) throw new Error('sin audio');
    const b = await audio().decodeAudioData(await blob.arrayBuffer());
    decodificados.set(id, b);
    if (decodificados.size > 20) decodificados.delete(decodificados.keys().next().value);
    return b;
  }
  const nivel = (it) => (it.ganancia || 1) * (it.volumen / 80);

  function apagar(s, segundos) {
    if (!s || (s.apagando && segundos >= 0.1)) return;
    s.apagando = true;
    const g = s.gan.gain, t = ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0, t + segundos);
    s.fuente.stop(t + segundos + 0.02);
  }
  function cortar(segundos) {
    turno++;
    if (actual) { const s = actual; apagar(s, segundos); if (segundos < 0.1) soltar(s); }
  }
  function soltar(s) {
    if (actual !== s) return;
    const n = nodos.get(s.id);
    if (n) n.classList.remove('suena');
    actual = null;
    pintarVisor();
  }
  async function tocar(id) {
    const it = items.find((x) => x.id === id);
    if (!it) return;
    audio();
    cortar(0.03);
    const mio = turno;
    let buffer;
    try { buffer = await decodificar(id); } catch (e) { avisar(datos.has(id) ? `No se pudo reproducir "${it.nombre}".` : `"${it.nombre}" todavía no terminó de cargar.`); return; }
    if (mio !== turno) return;
    const fuente = ctx.createBufferSource(), gan = ctx.createGain();
    fuente.buffer = buffer;
    gan.gain.value = nivel(it);
    fuente.connect(gan).connect(salida);
    const s = { id, fuente, gan, inicio: ctx.currentTime, dura: buffer.duration, apagando: false };
    fuente.onended = () => { gan.disconnect(); soltar(s); };
    fuente.start();
    actual = s;
    const n = nodos.get(id);
    if (n) n.classList.add('suena');
    pintarVisor();
    requestAnimationFrame(avanzar);
  }
  const reloj = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  function avanzar() {
    if (!actual) return;
    const p = Math.min(1, (ctx.currentTime - actual.inicio) / actual.dura);
    const n = nodos.get(actual.id);
    if (n) n.style.setProperty('--p', p);
    $('resta').textContent = `Faltan ${reloj(Math.max(0, Math.ceil(actual.dura * (1 - p))))}`;
    requestAnimationFrame(avanzar);
  }
  function pintarVisor() {
    const it = actual && items.find((x) => x.id === actual.id);
    $('estado').textContent = it ? 'Sonando' : 'En silencio';
    $('sonando').textContent = it ? it.nombre : '';
    if (!it) $('resta').textContent = '';
  }

  /* ---------- Grilla ---------- */
  const visibles = () => items.filter((x) => !x.oculto);
  function crearBoton(it) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sonido';
    b.dataset.id = it.id;
    b.append(document.createElement('span'), document.createElement('i'));
    b.addEventListener('click', () => {
      if (!edicion) tocar(it.id);
      else if (!recienArrastro) elegir(it.id);
    });
    b.addEventListener('pointerdown', empezarArrastre);
    nodos.set(it.id, b);
    return b;
  }
  function pintarBoton(it) {
    const b = nodos.get(it.id);
    b.style.setProperty('--c', it.color);
    b.firstChild.textContent = it.nombre || 'Sin nombre';
    b.classList.toggle('elegido', edicion && it.id === elegido);
    b.classList.toggle('suena', !!actual && actual.id === it.id);
  }
  const mas = document.createElement('button');
  mas.type = 'button';
  mas.className = 'agregar';
  mas.textContent = 'Agregar audio';
  mas.addEventListener('click', () => $('archivoAudio').click());

  function pintar() {
    const lista = visibles();
    const vivos = new Set(lista.map((x) => x.id));
    for (const [id, n] of nodos) if (!vivos.has(id)) { n.remove(); nodos.delete(id); }
    const hijos = lista.map((it) => { const b = nodos.get(it.id) || crearBoton(it); pintarBoton(it); return b; });
    if (edicion) hijos.push(mas);
    // Solo se tocan los que cambiaron de lugar, para no perder el foco
    hijos.forEach((h, i) => { if ($('grilla').children[i] !== h) $('grilla').insertBefore(h, $('grilla').children[i] || null); });
    if (!edicion) mas.remove();
    acomodar();
  }
  function acomodar() {
    const g = $('grilla'), n = Math.max(1, visibles().length + (edicion ? 1 : 0));
    const col = g.clientWidth >= 620 ? COLUMNAS : Math.max(3, Math.floor(g.clientWidth / 90));
    g.style.setProperty('--col', col);
    g.style.setProperty('--fil', Math.ceil(n / col));
    ajustarLetras();
  }
  // Cada nombre usa la letra más grande que entra en su botón
  function ajustarLetras() {
    const uno = $('grilla').querySelector('.sonido');
    if (!uno) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const tope = Math.min(rem * 1.6, uno.clientWidth * 0.15, uno.clientHeight * 0.3);
    for (const b of nodos.values()) {
      const s = b.firstChild, cs = getComputedStyle(b);
      const alto = b.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const ancho = b.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const palabra = s.textContent.split(/\s+/).reduce((a, w) => (w.length > a.length ? w : a), '');
      let t = Math.max(9, tope);
      for (;;) {
        s.style.fontSize = t + 'px';
        if (t <= 9 || (s.offsetHeight <= alto && medir(palabra, t) <= ancho)) break;
        t -= 1;
      }
    }
  }
  const lienzo = document.createElement('canvas').getContext('2d');
  const medir = (txt, px) => { lienzo.font = `700 ${px}px Barlow, "Arial Narrow", sans-serif`; return lienzo.measureText(txt).width; };

  /* ---------- Arrastrar para ordenar ---------- */
  let recienArrastro = false;
  function empezarArrastre(e) {
    if (!edicion || e.button !== 0) return;
    const b = e.currentTarget, id = b.dataset.id, caja = b.getBoundingClientRect();
    const x0 = e.clientX, y0 = e.clientY;
    let fantasma = null;
    const mover = (m) => {
      if (m.pointerId !== e.pointerId) return;
      if (!fantasma) {
        if (Math.hypot(m.clientX - x0, m.clientY - y0) < 8) return;
        fantasma = b.cloneNode(true);
        fantasma.classList.add('fantasma');
        fantasma.style.width = caja.width + 'px';
        fantasma.style.height = caja.height + 'px';
        document.body.append(fantasma);
        b.classList.add('hueco');
        elegir(id);
      }
      fantasma.style.left = caja.left + m.clientX - x0 + 'px';
      fantasma.style.top = caja.top + m.clientY - y0 + 'px';
      const bajo = document.elementFromPoint(m.clientX, m.clientY);
      const destino = bajo && bajo.closest('.sonido');
      if (destino && destino !== b) {
        const a = items.findIndex((x) => x.id === id), d = items.findIndex((x) => x.id === destino.dataset.id);
        items.splice(d, 0, items.splice(a, 1)[0]);
        pintar();
      }
    };
    const fin = (m) => {
      if (m.pointerId !== e.pointerId) return;
      removeEventListener('pointermove', mover);
      removeEventListener('pointerup', fin);
      removeEventListener('pointercancel', fin);
      if (!fantasma) return;
      fantasma.remove();
      b.classList.remove('hueco');
      recienArrastro = true;
      setTimeout(() => { recienArrastro = false; }, 0);
      pintarPanel();
      guardar();
    };
    addEventListener('pointermove', mover);
    addEventListener('pointerup', fin);
    addEventListener('pointercancel', fin);
  }
  function correr(paso) {
    const v = visibles(), i = v.findIndex((x) => x.id === elegido), otro = v[i + paso];
    if (i < 0 || !otro) return;
    const a = items.indexOf(v[i]), d = items.indexOf(otro);
    items.splice(d, 0, items.splice(a, 1)[0]);
    pintar(); pintarPanel(); guardar();
  }

  /* ---------- Edición ---------- */
  const itemElegido = () => items.find((x) => x.id === elegido && !x.oculto);
  function elegir(id) {
    elegido = id;
    visibles().forEach(pintarBoton);
    pintarPanel();
  }
  function pintarPanel() {
    const it = itemElegido(), v = visibles(), i = it ? v.indexOf(it) : -1;
    for (const id of ['nombre', 'volumen', 'probar', 'ocultar']) $(id).disabled = !it;
    $('moverAntes').disabled = i <= 0;
    $('moverDespues').disabled = i < 0 || i === v.length - 1;
    if ($('nombre').value !== (it ? it.nombre : '')) $('nombre').value = it ? it.nombre : '';
    $('volumen').value = it ? it.volumen : 0;
    $('textoVolumen').textContent = it ? it.volumen + '%' : '';
    [...$('colores').children].forEach((b) => { b.disabled = !it; b.setAttribute('aria-pressed', String(!!it && b.dataset.hex === it.color)); });
    const n = items.length - v.length;
    $('verOcultos').textContent = `Audios ocultos (${n})`;
    $('verOcultos').disabled = !n;
    pintarAvisoCopia();
  }
  function pintarAvisoCopia() {
    $('avisoCopia').textContent = sinExportar ? 'Tenés cambios que todavía no exportaste.' : 'No hay cambios sin exportar.';
  }
  function modo(si) {
    edicion = si;
    document.body.classList.toggle('edicion', si);
    cortar(0.1);
    if (si && !itemElegido()) elegido = (visibles()[0] || {}).id || null;
    pintar();
    if (si) pintarPanel();
  }
  for (const [nombre, hex] of COLORES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.hex = hex;
    b.title = nombre;
    b.setAttribute('aria-label', nombre);
    b.style.setProperty('--c', hex);
    b.addEventListener('click', () => { const it = itemElegido(); if (!it) return; it.color = hex; pintarBoton(it); pintarPanel(); guardar(); });
    $('colores').append(b);
  }
  $('nombre').addEventListener('input', (e) => { const it = itemElegido(); if (!it) return; it.nombre = e.target.value; pintarBoton(it); ajustarLetras(); guardarPronto(); });
  $('nombre').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === 'Escape') e.target.blur(); });
  $('volumen').addEventListener('input', (e) => {
    const it = itemElegido(); if (!it) return;
    it.volumen = Number(e.target.value);
    $('textoVolumen').textContent = it.volumen + '%';
    if (actual && actual.id === it.id && !actual.apagando) actual.gan.gain.setTargetAtTime(nivel(it), ctx.currentTime, 0.02);
    guardarPronto();
  });
  $('probar').addEventListener('click', () => elegido && tocar(elegido));
  $('ocultar').addEventListener('click', () => {
    const it = itemElegido(); if (!it) return;
    const v = visibles(), i = v.indexOf(it);
    if (actual && actual.id === it.id) cortar(0.03);
    it.oculto = true;
    elegido = (v[i + 1] || v[i - 1] || {}).id || null;
    pintar(); pintarPanel(); guardar();
    avisar(`"${it.nombre}" quedó oculto.`, 'Deshacer', () => { it.oculto = false; elegido = it.id; pintar(); pintarPanel(); guardar(); });
  });
  $('moverAntes').addEventListener('click', () => correr(-1));
  $('moverDespues').addEventListener('click', () => correr(1));
  $('editar').addEventListener('click', () => modo(true));
  $('listo').addEventListener('click', async () => {
    const habia = sinExportar;
    modo(false);
    if (await guardar(false)) avisar(habia ? 'Guardado en esta compu. Para llevarlo a otra, exportá una copia desde Editar.' : 'Guardado en esta compu.');
  });

  function pintarOcultos() {
    const caja = $('listaOcultos');
    caja.replaceChildren(...items.filter((x) => x.oculto).map((it) => {
      const f = document.createElement('div'), n = document.createElement('span'), m = document.createElement('button');
      n.textContent = it.nombre;
      m.type = 'button'; m.className = 'linea'; m.textContent = 'Mostrar';
      m.addEventListener('click', () => { it.oculto = false; elegido = it.id; pintar(); pintarPanel(); guardar(); pintarOcultos(); });
      f.append(n, m);
      if (!it.archivo) {
        const x = document.createElement('button');
        x.type = 'button'; x.className = 'linea'; x.textContent = 'Borrar';
        x.addEventListener('click', async () => {
          if (!await preguntar('¿Borrar este audio?', `"${it.nombre}" se borra de esta compu y no se puede recuperar.`, 'Borrar')) return;
          items = items.filter((y) => y !== it);
          datos.delete(it.id); decodificados.delete(it.id);
          operar('readwrite', (c, a) => { a.delete(it.id); }).catch(falloGuardado);
          pintar(); pintarPanel(); guardar(); pintarOcultos();
        });
        f.append(x);
      }
      return f;
    }));
    if (!caja.children.length) $('ventanaOcultos').close();
  }
  $('verOcultos').addEventListener('click', () => { $('ventanaOcultos').showModal(); pintarOcultos(); });
  $('cerrarOcultos').addEventListener('click', () => $('ventanaOcultos').close());

  /* ---------- Agregar audios ---------- */
  function prolijo(archivo) {
    let n = archivo.replace(/\.[^.]+$/, '').normalize('NFC');
    n = n.replace(/_(?=\w*[A-Z0-9])[A-Za-z0-9]{7}$/, ''); // código que agregan algunas páginas de sonidos
    n = n.replace(/[-_.]+/g, ' ').replace(/\bmp3\b/gi, ' ').replace(/\s+/g, ' ').trim();
    return n ? (n[0].toUpperCase() + n.slice(1)).slice(0, 60) : 'Audio nuevo';
  }
  // Empareja el volumen de lo que se agrega con el resto
  function emparejar(b) {
    let pico = 0, suma = 0, n = 0;
    for (let c = 0; c < b.numberOfChannels; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < d.length; i += 4) { const v = Math.abs(d[i]); if (v > pico) pico = v; if (v > 0.003) { suma += v * v; n++; } }
    }
    if (!n || !pico) return 1;
    return Number(Math.max(0.15, Math.min(0.13 / Math.sqrt(suma / n), 0.8 / pico, 3)).toFixed(3));
  }
  async function agregar(archivos) {
    const nuevos = [], mal = [];
    for (const f of archivos) {
      try {
        const bytes = await f.arrayBuffer();
        const b = await audio().decodeAudioData(bytes.slice(0));
        const id = 'propio-' + crypto.randomUUID();
        const blob = new Blob([bytes], { type: f.type || 'audio/mpeg' });
        const it = { id, nombre: prolijo(f.name), color: '#ff9d5c', volumen: 80, ganancia: emparejar(b), oculto: false };
        datos.set(id, blob);
        await operar('readwrite', (c, a) => { a.put(blob, id); }).catch(falloGuardado);
        items.push(it); nuevos.push(it);
      } catch (e) { mal.push(f.name); }
    }
    if (nuevos.length) {
      elegido = nuevos[nuevos.length - 1].id;
      if (!edicion) modo(true); else { pintar(); pintarPanel(); }
      const ok = await guardar();
      if (ok && !mal.length) avisar(nuevos.length === 1 ? `Se agregó "${nuevos[0].nombre}".` : `Se agregaron ${nuevos.length} audios.`);
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    }
    if (mal.length) avisar(`No se pudo leer: ${mal.join(', ')}. Probá con un MP3.`);
  }
  $('archivoAudio').addEventListener('change', (e) => { const f = [...e.target.files]; e.target.value = ''; agregar(f); });
  let sobre = 0;
  const traeArchivos = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  addEventListener('dragenter', (e) => { if (traeArchivos(e)) { sobre++; $('soltar').hidden = false; } });
  addEventListener('dragleave', (e) => { if (traeArchivos(e) && --sobre <= 0) { sobre = 0; $('soltar').hidden = true; } });
  addEventListener('dragover', (e) => { if (traeArchivos(e)) e.preventDefault(); });
  addEventListener('drop', (e) => { if (!traeArchivos(e)) return; e.preventDefault(); sobre = 0; $('soltar').hidden = true; agregar([...e.dataTransfer.files]); });

  /* ---------- Exportar, importar, restablecer ---------- */
  const aTexto = (blob) => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => mal(r.error); r.readAsDataURL(blob); });
  $('exportar').addEventListener('click', async () => {
    const audios = {};
    for (const it of items) if (!it.archivo && datos.has(it.id)) audios[it.id] = await aTexto(datos.get(it.id));
    const url = URL.createObjectURL(new Blob([JSON.stringify({ botonera: 1, items, audios })], { type: 'application/json' }));
    const a = document.createElement('a');
    const h = new Date(), dos = (n) => String(n).padStart(2, '0');
    a.href = url;
    a.download = `mi-botonera-${h.getFullYear()}-${dos(h.getMonth() + 1)}-${dos(h.getDate())}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    sinExportar = false;
    guardar(false);
    avisar('Copia exportada. Buscala en Descargas.');
  });
  const limpio = (x) => ({
    id: String(x.id),
    ...(x.archivo ? { archivo: String(x.archivo) } : {}),
    nombre: String(x.nombre || '').slice(0, 60),
    color: /^#[0-9a-f]{6}$/i.test(x.color) ? x.color : '#c4c9d3',
    volumen: Number.isFinite(x.volumen) ? Math.max(0, Math.min(100, Math.round(x.volumen))) : 80,
    ganancia: Number.isFinite(x.ganancia) ? Math.max(0, Math.min(4, x.ganancia)) : 1,
    oculto: !!x.oculto
  });
  // Suma los sonidos de fábrica que falten y saca los que ya no existen
  function combinar(lista, fabrica) {
    const deFabrica = new Map(fabrica.map((x) => [x.id, x]));
    const r = [], vistos = new Set();
    for (const x of lista.map(limpio)) {
      if (vistos.has(x.id)) continue;
      const f = deFabrica.get(x.id);
      if (f) x.archivo = f.archivo; else if (x.archivo) continue;
      vistos.add(x.id); r.push(x);
    }
    for (const f of fabrica) if (!vistos.has(f.id)) r.push(limpio(f));
    return r;
  }
  $('importar').addEventListener('click', () => $('archivoConfig').click());
  $('archivoConfig').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    let d;
    const nuevos = new Map();
    try {
      d = JSON.parse(await f.text());
      if (d.botonera !== 1 || !Array.isArray(d.items)) throw new Error('formato');
      for (const [id, t] of Object.entries(d.audios || {})) if (/^data:/.test(t)) nuevos.set(id, await (await fetch(t)).blob());
    } catch (err) { avisar('Ese archivo no es una copia de la botonera.'); return; }
    if (!await preguntar('¿Importar esta copia?', 'Reemplaza los nombres, colores, orden y audios agregados que tenés en esta compu.', 'Importar')) return;
    cortar(0.03);
    const lista = combinar(d.items, fabrica).filter((x) => x.archivo || nuevos.has(x.id));
    for (const x of items) if (!x.archivo) { datos.delete(x.id); decodificados.delete(x.id); }
    for (const [id, b] of nuevos) if (!lista.some((x) => x.id === id && x.archivo)) { datos.set(id, b); decodificados.delete(id); }
    items = lista; elegido = null; sinExportar = false;
    try {
      await operar('readwrite', (c, a) => { a.clear(); for (const x of items) if (!x.archivo) a.put(datos.get(x.id), x.id); c.put(estadoActual(), 'actual'); });
      avisar('Copia importada.');
    } catch (err) { falloGuardado(); }
    elegido = (visibles()[0] || {}).id || null;
    pintar(); pintarPanel();
  });
  $('restablecer').addEventListener('click', async () => {
    if (!await preguntar('¿Volver a la botonera original?', 'Se borran los cambios y los audios que agregaste en esta compu. Si querés conservarlos, exportá una copia antes.', 'Volver a la original')) return;
    cortar(0.03);
    for (const x of items) if (!x.archivo) { datos.delete(x.id); decodificados.delete(x.id); }
    items = fabrica.map(limpio); sinExportar = false;
    elegido = (visibles()[0] || {}).id || null;
    pintar(); pintarPanel();
    operar('readwrite', (c, a) => { c.clear(); a.clear(); }).then(() => avisar('Listo, quedó como la original.'), falloGuardado);
  });

  /* ---------- Avisos y preguntas ---------- */
  let relojAviso = 0;
  function avisar(texto, boton, accion) {
    const a = $('aviso'), b = a.lastElementChild;
    a.firstElementChild.textContent = texto;
    b.hidden = !boton;
    b.textContent = boton || '';
    b.onclick = () => { a.hidden = true; accion(); };
    a.hidden = false;
    clearTimeout(relojAviso);
    relojAviso = setTimeout(() => { a.hidden = true; }, boton ? 8000 : 5000);
  }
  function preguntar(titulo, texto, si) {
    const v = $('ventanaPregunta');
    $('tituloPregunta').textContent = titulo;
    $('textoPregunta').textContent = texto;
    $('si').textContent = si;
    return new Promise((ok) => {
      let r = false;
      $('si').onclick = () => { r = true; v.close(); };
      $('no').onclick = () => v.close();
      v.onclose = () => ok(r);
      v.showModal();
      $('no').focus();
    });
  }

  /* ---------- Barra espaciadora y pantalla ---------- */
  const escribiendo = () => document.activeElement === $('nombre');
  addEventListener('keydown', (e) => {
    if (e.code !== 'Space' || escribiendo()) return;
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat) cortar(FUNDIDO);
  }, true);
  addEventListener('keyup', (e) => { if (e.code === 'Space' && !escribiendo()) { e.preventDefault(); e.stopPropagation(); } }, true);
  $('parar').addEventListener('click', () => cortar(FUNDIDO));
  $('pantalla').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => avisar('Apretá F11 para poner pantalla completa.'));
  });
  new ResizeObserver(acomodar).observe($('grilla'));

  /* ---------- Arranque ---------- */
  let fabrica = [];
  const conexion = (estado, texto) => { $('conexion').dataset.estado = estado; $('textoConexion').textContent = texto; };

  async function cargarSonidos() {
    let hechos = 0, mal = 0;
    const cola = fabrica.filter((x) => !datos.has(x.id));
    const total = cola.length;
    const tomar = async () => {
      for (let it; (it = cola.shift());) {
        try {
          const r = await fetch(it.archivo);
          if (!r.ok) throw new Error(r.status);
          datos.set(it.id, await r.blob());
        } catch (e) { mal++; }
        conexion('cargando', `Cargando sonidos: ${++hechos} de ${total}`);
      }
    };
    await Promise.all(Array.from({ length: 6 }, tomar));
    return mal;
  }
  async function guardadoSinInternet() {
    if (!('serviceWorker' in navigator)) return false;
    await navigator.serviceWorker.ready;
    const faltan = await Promise.all(['./', 'app.js', 'estilos.css', 'config.json', ...fabrica.map((x) => x.archivo)].map((u) => caches.match(u).then((r) => !r)));
    return !faltan.includes(true);
  }
  async function preparar() {
    conexion('cargando', 'Cargando sonidos…');
    const mal = await cargarSonidos();
    if (mal) { conexion('error', `Faltan ${mal} sonidos. Reintentando…`); setTimeout(preparar, 5000); return; }
    conexion('cargando', 'Preparando uso sin internet…');
    const limite = new Promise((ok) => setTimeout(() => ok(false), 30000));
    const ok = await Promise.race([guardadoSinInternet().catch(() => false), limite]);
    if (ok) conexion('listo', 'Listo para usar sin internet');
    else { conexion('error', 'Todavía necesita internet'); setTimeout(preparar, 10000); }
  }
  function vigilarVersion() {
    if (!('serviceWorker' in navigator)) return;
    const habia = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (habia) avisar('Hay una versión nueva de la botonera.', 'Actualizar', () => location.reload());
    });
  }

  (async () => {
    vigilarVersion();
    try { fabrica = (await (await fetch('config.json')).json()).items; }
    catch (e) { conexion('error', 'No se pudo cargar. Revisá internet y recargá.'); return; }
    let guardado = null;
    try {
      base = await abrirBase();
      guardado = await operar('readonly', (c) => c.get('actual'));
      if (guardado) {
        const claves = await operar('readonly', (c, a) => a.getAllKeys());
        const valores = await operar('readonly', (c, a) => a.getAll());
        claves.forEach((k, i) => datos.set(k, valores[i]));
      }
    } catch (e) { base = base || null; }
    if (guardado && Array.isArray(guardado.items)) {
      sinExportar = !!guardado.sinExportar;
      items = combinar(guardado.items, fabrica).filter((x) => x.archivo || datos.has(x.id));
      for (const f of fabrica) datos.delete(f.id); // los de fábrica salen siempre de la página
    } else items = fabrica.map(limpio);
    await document.fonts.load('700 20px Barlow').catch(() => {});
    pintar();
    preparar();
  })();
})();
