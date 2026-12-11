/* ============================================================
   comun.js — lo que comparten todas las páginas:
   configuración, carrito, header, menú hamburguesa y WhatsApp.
   Cada página lo carga primero y espera con:  Comun.listo.then((ok) => { ... })
   ============================================================ */
(() => {
  'use strict';

  /* ---------- Secciones: el menú y el inicio salen de esta lista (orden alfabético; Navidad siempre al final) ----------
     Cada una se configura en data/config.json > paginas.<id>  (ver LEEME.txt) */
  const SECCIONES = [
    { id: 'carteleria',    label: 'Cartelería',                  lista: 'carteleria.html',    detalle: 'detallescarteleria.html' },
    { id: 'premios',       label: 'Menciones y Reconocimientos', lista: 'premios.html',       detalle: 'detallespremios.html' },
    { id: 'corteygrabado', label: 'Corte y Grabado',             lista: 'corteygrabado.html', detalle: 'detallescorteygrabado.html' },
    { id: 'juegos',        label: 'Juegos',                      lista: 'juegos.html',        detalle: 'detallesjuegos.html' },
    { id: 'etiquetas',     label: 'Etiquetas',                   lista: 'etiquetas.html',     detalle: 'detallesetiqueta.html' },
    { id: 'navidad',       label: '🎄 Especial Navidad',         lista: 'navidad.html',       detalle: 'detallesnavidad.html' }
  ].sort((a, b) => (a.id === 'navidad') - (b.id === 'navidad') || a.label.localeCompare(b.label, 'es'));

  const ICONOS = {
    atras: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    menu: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    cerrar: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    carrito: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h18l-2 10a2 2 0 0 1-2 1.6H7A2 2 0 0 1 5 19L3 9z"/><path d="M8 9l3-5M16 9l-3-5"/><path d="M9 13v3M12 13v3M15 13v3"/></svg>',
    info: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="7.8" r=".6" fill="currentColor"/></svg>',
    izquierda: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>',
    derecha: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
    basura: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>'
  };

  const PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#e9eef3"/><text x="50%" y="52%" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#8a97a5">Sin imagen</text></svg>'
  );

  /* ---------- Utilidades ---------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
  const num = (n) => Number(n).toLocaleString('es-AR', { maximumFractionDigits: 2 });
  const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
  const imgSrc = (name) => (!name ? PLACEHOLDER : /^(https?:|data:|\/)/.test(name) || name.includes('/') ? name : `images/${name}`);

  const Comun = { SECCIONES, ICONOS, PLACEHOLDER, config: {}, esc, num, round2, imgSrc };
  window.Comun = Comun;

  // Precio por fórmula: MROUND(const1 + const2*alto + const3*ancho + const4*alto*ancho; redondeo)
  Comun.precioFormula = (c, alto, ancho, redondeo = 5) => {
    const v = (Number(c.const1) || 0) + (Number(c.const2) || 0) * alto + (Number(c.const3) || 0) * ancho + (Number(c.const4) || 0) * alto * ancho;
    return redondeo > 0 ? Math.round(v / redondeo) * redondeo : round2(v);
  };
  Comun.unidades = (n) => `${n} ${Number(n) === 1 ? 'unidad' : 'unidades'}`;
  Comun.money = (n) => `${Comun.config.simboloMoneda || '$'} ${num(n)}`;

  Comun.cargarJson = async (ruta) => {
    const res = await fetch(ruta, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`${ruta}: ${res.status}`);
    return res.json();
  };

  Comun.errorCarga = (archivo) => {
    const p = document.createElement('p');
    p.className = 'placeholder';
    p.innerHTML = `No se pudo cargar <b>${esc(archivo)}</b>.<br>Si abriste la página con doble clic, usá un servidor local (ver LEEME.txt).`;
    document.body.prepend(p);
  };

  // Si una imagen no carga, se muestra un reemplazo
  document.addEventListener('error', (e) => {
    const t = e.target;
    if (t.tagName === 'IMG' && !t.dataset.fallback) {
      t.dataset.fallback = '1';
      t.src = PLACEHOLDER;
    }
  }, true);

  /* ---------- Imágenes de un producto (una o varias) ----------
     En los .json se puede usar  "imagenes": ["a.jpg", "b.jpg"]  o el campo anterior  "imagen": "a.jpg".
     Con una sola imagen se muestra sin controles; con varias, un carrusel (deslizar, flechas, contador y puntos). */
  Comun.imagenesDe = (p) => {
    const lista = Array.isArray(p.imagenes) ? p.imagenes : (p.imagen ? [p.imagen] : []);
    return lista.filter(Boolean);
  };

  Comun.carrusel = (imagenes, alt) => {
    const lista = imagenes.length ? imagenes : [null];
    const n = lista.length;
    const imgs = lista.map((src, i) =>
      `<img src="${esc(imgSrc(src))}" alt="${esc(alt)}${n > 1 ? ` (${i + 1} de ${n})` : ''}" loading="lazy" draggable="false">`).join('');
    if (n === 1) return `<div class="carrusel"><div class="carrusel-pista">${imgs}</div></div>`;
    return `
      <div class="carrusel">
        <div class="carrusel-pista" tabindex="0" role="group" aria-label="Imágenes de ${esc(alt)}">${imgs}</div>
        <span class="carrusel-contador" aria-hidden="true">1/${n}</span>
        <button type="button" class="carrusel-btn carrusel-prev" data-carrusel="-1" aria-label="Imagen anterior" hidden>${ICONOS.izquierda}</button>
        <button type="button" class="carrusel-btn carrusel-next" data-carrusel="1" aria-label="Imagen siguiente">${ICONOS.derecha}</button>
        <div class="carrusel-puntos" aria-hidden="true">${lista.map((_, i) => `<span class="${i === 0 ? 'activo' : ''}"></span>`).join('')}</div>
      </div>`;
  };

  // Mantiene contador, puntos y flechas al día mientras se desliza (el evento scroll no "burbujea": se escucha en captura)
  const actualizarCarrusel = (pista) => {
    const total = pista.children.length;
    const i = Math.min(total - 1, Math.max(0, Math.round(pista.scrollLeft / (pista.clientWidth || 1))));
    const c = pista.parentElement;
    const contador = c.querySelector('.carrusel-contador');
    if (!contador) return;
    contador.textContent = `${i + 1}/${total}`;
    c.querySelector('.carrusel-prev').hidden = i === 0;
    c.querySelector('.carrusel-next').hidden = i === total - 1;
    c.querySelectorAll('.carrusel-puntos span').forEach((d, k) => d.classList.toggle('activo', k === i));
  };
  document.addEventListener('scroll', (e) => {
    if (e.target.classList && e.target.classList.contains('carrusel-pista')) actualizarCarrusel(e.target);
  }, true);
  document.addEventListener('keydown', (e) => {          // con el carrusel enfocado: flechas del teclado
    const t = e.target;
    if (!t.classList || !t.classList.contains('carrusel-pista')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      t.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * t.clientWidth, behavior: 'smooth' });
    }
  });

  /* ---------- Toast ---------- */
  let toastTimer;
  Comun.toast = (msg) => {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 1400);
  };
  // Para mostrar un aviso en la página siguiente (por ejemplo, tras agregar y volver a la lista)
  Comun.toastDiferido = (msg) => { try { sessionStorage.setItem('catalogo_toast', msg); } catch { /* ignorar */ } };

  /* ---------- Popup (ventana emergente) ----------
     Comun.popup({ titulo, parrafos: [..], textoBoton, alCerrar })
     Se cierra con la X, con el botón de abajo, tocando afuera o con Escape. */
  Comun.popup = ({ titulo, parrafos = [], textoBoton = 'Cerrar', alCerrar } = {}) => {
    if (document.querySelector('.modal-fondo')) return () => {};     // ya hay uno abierto
    const previo = document.activeElement;
    const fondo = document.createElement('div');
    fondo.className = 'modal-fondo';
    fondo.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitulo">
        <div class="modal-head">
          <h2 id="modalTitulo">${esc(titulo)}</h2>
          <button type="button" class="icon-btn" data-cerrar aria-label="Cerrar">${ICONOS.cerrar}</button>
        </div>
        <div class="modal-cuerpo">${parrafos.map((t) => `<p class="modal-parrafo">${esc(t)}</p>`).join('')}</div>
        <button type="button" class="modal-btn" data-cerrar>${esc(textoBoton)}</button>
      </div>`;
    document.body.appendChild(fondo);
    document.body.classList.add('modal-abierto');

    const onTecla = (e) => { if (e.key === 'Escape') cerrar(); };
    function cerrar() {
      fondo.remove();
      document.body.classList.remove('modal-abierto');
      document.removeEventListener('keydown', onTecla);
      if (previo && previo.focus) previo.focus();
      if (alCerrar) alCerrar();
    }
    fondo.addEventListener('click', (e) => {
      if (e.target === fondo || e.target.closest('[data-cerrar]')) cerrar();
    });
    document.addEventListener('keydown', onTecla);
    fondo.querySelector('.modal-btn').focus();
    return cerrar;
  };

  /* ---------- Configuración de cada página (data/config.json > paginas) ----------
     paginas.<id> = { modo: "contenido" | "proximamente", mostrarEnMenu: true|false, mostrarEnInicio: true|false }
     Lo que no esté definido se considera: contenido, visible en menú y en inicio. */
  const ajustes = (id) => Object.assign({ modo: 'contenido', mostrarEnMenu: true, mostrarEnInicio: true }, (Comun.config.paginas || {})[id]);
  Comun.seccionesVisibles = (donde) => SECCIONES.filter((s) => ajustes(s.id)[donde === 'menu' ? 'mostrarEnMenu' : 'mostrarEnInicio'] !== false);

  /* ---------- Carrito (localStorage, compartido por todas las páginas) ----------
     Cada línea se guarda completa, así el carrito no necesita conocer la lógica de cada sección:
     { key, seccion, id, nombre, imagen, material?, opciones: [[etiqueta, valor], ...],
       cantidad, precioUnitario, aCotizar?, subtotal }
     aCotizar: true => la línea no tiene precio (se cotiza aparte) y no suma al total.            */
  const CLAVE_CARRITO = 'catalogo_carrito_v3';
  const lineaValida = (l) => l && l.nombre && Array.isArray(l.opciones) && Number(l.cantidad) > 0;

  Comun.carrito = {
    leer() {
      try {
        const c = JSON.parse(localStorage.getItem(CLAVE_CARRITO));
        return Array.isArray(c) ? c.filter(lineaValida) : [];
      } catch { return []; }
    },
    guardar(lineas) {
      try { localStorage.setItem(CLAVE_CARRITO, JSON.stringify(lineas)); } catch { /* ignorar */ }
      Comun.actualizarBadge();
    },
    agregar(linea) {
      const lineas = this.leer();
      const aCotizar = !!linea.aCotizar;
      const precioUnitario = aCotizar ? 0 : (Number(linea.precioUnitario) || 0);
      const key = [linea.seccion, linea.id, ...linea.opciones.map((o) => o[1]), aCotizar ? 'cotizar' : precioUnitario].join('|');
      const existente = lineas.find((l) => l.key === key);
      if (existente) {
        existente.cantidad += linea.cantidad;
        existente.subtotal = round2(existente.precioUnitario * existente.cantidad);
      } else {
        lineas.push({ ...linea, aCotizar, precioUnitario, key, subtotal: round2(precioUnitario * linea.cantidad) });
      }
      this.guardar(lineas);
    },
    eliminar(key) { this.guardar(this.leer().filter((l) => l.key !== key)); },
    vaciar() { this.guardar([]); },
    // Suma sólo las líneas con precio
    total(lineas = this.leer()) { return round2(lineas.filter((l) => !l.aCotizar).reduce((s, l) => s + l.subtotal, 0) - Comun.descuentos(lineas).reduce((s, d) => s + d.ahorro, 0)); }
  };

  // Descuento por cantidad total de un producto (l.descuentos = [{cantidad, precio}], precio total para esa cantidad
  // exacta, sumando todas las líneas del mismo producto). Sólo cuenta en el presupuesto y en el mensaje.
  Comun.descuentos = (lineas) => {
    const grupos = {};
    lineas.forEach((l) => {
      if (l.aCotizar || !(l.descuentos || []).length) return;
      const g = (grupos[`${l.seccion}|${l.id}`] ||= { primera: l.key, nombre: l.nombre, descuentos: l.descuentos, cantidad: 0, normal: 0 });
      g.cantidad += l.cantidad; g.normal = round2(g.normal + l.subtotal);
    });
    return Object.values(grupos).map((g) => {
      const d = g.descuentos.find((x) => Number(x.cantidad) === g.cantidad);
      const ahorro = d ? round2(g.normal - Number(d.precio)) : 0;
      return ahorro > 0 ? { primera: g.primera, nombre: g.nombre, cantidad: g.cantidad, total: Number(d.precio), normal: g.normal, ahorro } : null;
    }).filter(Boolean);
  };

  // Texto del total: "$ 1.100" · "$ 1.100 + a cotizar" · "a cotizar" (si ninguna línea tiene precio)
  Comun.textoTotal = (lineas) => {
    const hayCotizar = lineas.some((l) => l.aCotizar);
    const hayPrecio = lineas.some((l) => !l.aCotizar);
    if (!hayCotizar) return Comun.money(Comun.carrito.total(lineas));
    return hayPrecio ? `${Comun.money(Comun.carrito.total(lineas))} + a cotizar` : 'a cotizar';
  };

  // El contador muestra cantidad de productos (líneas), no de unidades
  Comun.actualizarBadge = () => {
    const n = Comun.carrito.leer().length;
    document.querySelectorAll('.cart-count').forEach((el) => {
      el.textContent = n;
      el.hidden = n === 0;
    });
  };

  /* ---------- Piezas de header ---------- */
  Comun.botonMenu = () => `<button class="icon-btn" data-menu aria-label="Abrir menú">${ICONOS.menu}</button>`;
  Comun.botonCarrito = () => `<button class="icon-btn cart-btn" data-go-cart aria-label="Ver presupuesto">${ICONOS.carrito}<span class="badge cart-count" hidden>0</span></button>`;
  Comun.botonVolver = (url) => `<button class="icon-btn" data-back-to="${esc(url)}" aria-label="Volver">${ICONOS.atras}</button>`;
  Comun.barra = (izquierda, titulo) =>
    `<div class="topbar"><div class="topbar-row">${izquierda}<h2>${esc(titulo)}</h2>${Comun.botonCarrito()}</div></div>`;

  /* ---------- Menú hamburguesa ---------- */
  const abrirMenu = () => {
    document.body.classList.add('menu-open');
    document.getElementById('menuDrawer')?.setAttribute('aria-hidden', 'false');
  };
  const cerrarMenu = () => {
    document.body.classList.remove('menu-open');
    document.getElementById('menuDrawer')?.setAttribute('aria-hidden', 'true');
  };

  function construirMenu() {
    const actual = document.body.dataset.seccion || '';
    document.body.insertAdjacentHTML('beforeend', `
      <div class="menu-backdrop" data-menu-close></div>
      <nav class="menu-drawer" id="menuDrawer" aria-label="Secciones" aria-hidden="true">
        <div class="menu-head">
          <span>Menú</span>
          <button class="icon-btn" data-menu-close aria-label="Cerrar menú">${ICONOS.cerrar}</button>
        </div>
        <ul>
          <li><a class="menu-item ${actual === 'inicio' ? 'active' : ''}" href="index.html">Home</a></li>
          <li class="menu-grupo" id="menuGrupoProductos">
            <button type="button" class="menu-grupo-btn" data-menu-grupo aria-expanded="true" aria-controls="menuProductos">
              <span>Productos</span>${ICONOS.chevron}
            </button>
            <ul class="menu-sub" id="menuProductos">${Comun.seccionesVisibles('menu').map((s) =>
              `<li><a class="menu-item menu-subitem ${s.id === actual ? 'active' : ''}" href="${s.lista}">${esc(s.label)}</a></li>`).join('')}</ul>
          </li>
        </ul>
      </nav>
      <div class="toast" id="toast" role="status" aria-live="polite"></div>`);
  }

  document.addEventListener('click', (e) => {
    const flecha = e.target.closest('[data-carrusel]');
    if (flecha) {
      const pista = flecha.parentElement.querySelector('.carrusel-pista');
      pista.scrollBy({ left: Number(flecha.dataset.carrusel) * pista.clientWidth, behavior: 'smooth' });
      return;
    }
    if (e.target.closest('[data-go-cart]')) { location.href = 'carrito.html'; return; }
    if (e.target.closest('[data-menu]')) { abrirMenu(); return; }
    if (e.target.closest('[data-menu-close]')) { cerrarMenu(); return; }
    const grupo = e.target.closest('[data-menu-grupo]');
    if (grupo) {                                  // Productos: se pliega / despliega la lista de secciones
      const cerrado = grupo.parentElement.classList.toggle('cerrado');
      grupo.setAttribute('aria-expanded', String(!cerrado));
      return;
    }
    const volver = e.target.closest('[data-back-to]');
    if (volver) location.href = volver.dataset.backTo;
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrarMenu(); });

  // Al volver con "atrás" el navegador puede devolver la página tal como estaba (menú abierto, contador viejo)
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) { cerrarMenu(); Comun.actualizarBadge(); }
  });

  /* ---------- WhatsApp ---------- */
  // Presupuesto en dos grupos: Personalizado / De catálogo (las líneas sin "tipo" cuentan como Personalizado)
  Comun.esPersonalizado = (l) => String(l.tipo || 'Personalizado').trim().toLowerCase() === 'personalizado';
  Comun.agruparLineas = (lineas) => [
    { titulo: 'Personalizado', lineas: lineas.filter(Comun.esPersonalizado) },
    { titulo: 'De catálogo', lineas: lineas.filter((l) => !Comun.esPersonalizado(l)) }
  ].filter((g) => g.lineas.length);

  Comun.mensajeWhatsApp = (lineas, { nombre, notas, tengoDiseno }) => {
    let n = 0;
    const grupos = Comun.agruparLineas(lineas);
    const hayPersonalizado = lineas.some(Comun.esPersonalizado);
    const fmt = (l) => {
      const partes = [
        l.nombre,
        ...l.opciones.map(([k, v]) => `${k}: ${v}`),
        Comun.unidades(l.cantidad),
        ...(l.seccion === 'etiquetas' && !l.aCotizar ? [`subtotal ${Comun.money(l.subtotal)}`] : [])
      ].join(', ');
      return `${++n}. ${partes}`;
    };
    const filas = grupos.map((g) => `${g.titulo}:\n${g.lineas.map(fmt).join('\n')}`).join('\n\n');

    let msg = `Hola! Soy ${nombre}, quiero consultar por el siguiente trabajo:\n${filas}`;
    Comun.descuentos(lineas).forEach((d) => { msg += `\nDescuento ${d.nombre} (${d.cantidad} unidades): −${Comun.money(d.ahorro)}`; });
    msg += `\nTotal estimado: ${Comun.textoTotal(lineas)}`;
    if (hayPersonalizado) msg += `\nTengo el diseño (para productos personalizados): ${tengoDiseno ? 'Sí' : 'No'}`;
    if (notas) msg += `\nAdemás, tengo la siguiente consulta: ${notas}`;
    return msg;
  };
  Comun.enviarWhatsApp = (mensaje) => {
    const tel = String(Comun.config.whatsapp || '').replace(/\D/g, '');
    window.open(`https://wa.me/${tel}?text=${encodeURIComponent(mensaje)}`, '_blank');
  };

  /* ---------- Arranque ---------- */
  const alListo = (fn) => (document.readyState === 'loading'
    ? document.addEventListener('DOMContentLoaded', fn)
    : fn());

  /* Página en modo "Próximamente" (config.json > paginas.<id>.modo): se reemplaza su contenido por la leyenda */
  function mostrarProximamente(sec) {
    ['appHeader', 'grid', 'vista'].forEach((id) => { const el = document.getElementById(id); if (el) el.hidden = true; });
    const esDetalle = !!document.getElementById('vista');
    const barra = Comun.barra(esDetalle ? Comun.botonVolver(sec.lista) : Comun.botonMenu(), sec.label);
    document.body.insertAdjacentHTML('afterbegin', `<div id="proximamente">${barra}<main class="placeholder"><p>Próximamente</p></main></div>`);
    document.title = sec.label;
  }

  // Resuelve true cuando la configuración y el header automático están listos
  // (false si falló la carga o si la página está en modo "Próximamente")
  Comun.listo = new Promise((resolve) => alListo(async () => {
    try {
      Comun.config = await Comun.cargarJson('data/config.json');
    } catch (err) {
      console.error(err);
      construirMenu();
      Comun.errorCarga('data/config.json');
      resolve(false);
      return;
    }
    construirMenu();

    try {
      const aviso = sessionStorage.getItem('catalogo_toast');
      if (aviso) { sessionStorage.removeItem('catalogo_toast'); setTimeout(() => Comun.toast(aviso), 50); }
    } catch { /* ignorar */ }

    const sec = SECCIONES.find((x) => x.id === document.body.dataset.seccion);
    if (sec && ajustes(sec.id).modo === 'proximamente' && (document.getElementById('appHeader') || document.getElementById('vista'))) {
      mostrarProximamente(sec);
      Comun.actualizarBadge();
      resolve(false);
      return;
    }

    // Header automático para páginas simples (inicio, secciones y sus detalles)
    const cab = document.getElementById('cabecera');
    const modo = document.body.dataset.cabecera;
    const titulo = document.body.dataset.titulo || (Comun.config.titulo || Comun.config.empresa) || 'Catálogo';
    if (cab && modo === 'menu') cab.innerHTML = Comun.barra(Comun.botonMenu(), titulo);
    if (cab && modo === 'volver') cab.innerHTML = Comun.barra(Comun.botonVolver(document.body.dataset.volver || 'index.html'), titulo);
    if (!document.body.dataset.titulo) document.title = (Comun.config.titulo || Comun.config.empresa) || 'Catálogo';

    Comun.actualizarBadge();
    resolve(true);
  }));
})();
