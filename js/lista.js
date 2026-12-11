/* lista.js — lista de tarjetas reutilizable (Etiquetas, Cartelería, ...).
   Cada página la usa así:
     Lista.iniciar({ datos: 'data/x.json', detalle: 'detallesx.html', claveEstado: 'x_estado', filtros: true|false })
   El archivo de datos aporta: titulo, subtitulo, medidaMinima y productos. */
(() => {
  'use strict';

  const { esc, money, round2, imgSrc, ICONOS } = Comun;

  function iniciar({ datos: archivo, detalle, claveEstado, filtros = false, campoFiltro = 'material' }) {
    const header = document.getElementById('appHeader');
    const grid = document.getElementById('grid');

    let productos = [];
    let filtro = 'Todos';
    let datosPrecio = {};                   // etiquetas: tabla materialesPrecio + redondeo
    let aCotizarGlobal = false;             // data: "aCotizar": true => ninguna tarjeta muestra precio
    let medidaMinima = 1;                   // el precio "desde" es el de la pieza más chica

    const precioDesde = (p) => (p.materialPrecio && (datosPrecio.materialesPrecio || {})[p.materialPrecio])
      ? Comun.precioFormula(datosPrecio.materialesPrecio[p.materialPrecio], 1, 1, datosPrecio.redondeo)   // etiqueta de 1 x 1
      : p.precioCm2 ? round2(medidaMinima * medidaMinima * (Number(p.precioCm2) || 0)) : round2(Number(p.precio) || 0);

    function pintarCabecera(d) {
      const cfg = Comun.config;
      const titulo = d.titulo || cfg.titulo || cfg.empresa || 'Catálogo';
      header.innerHTML = `
        <div class="title-row">
          ${Comun.botonMenu()}
          <h1>${esc(titulo)}</h1>
          ${Comun.botonCarrito()}
        </div>
        <div class="collapsible"><div><p class="tagline">${esc(d.subtitulo || '')}</p></div></div>
        ${filtros ? '<nav class="filters" id="filters" aria-label="Filtros por material"></nav>' : ''}`;
      document.title = titulo;
    }

    function pintarFiltros() {
      if (!filtros) return;
      const valores = Array.isArray(filtros) ? filtros : [...new Set(productos.map((p) => p[campoFiltro]).filter(Boolean))];
      document.getElementById('filters').innerHTML = ['Todos', ...valores].map((m) =>
        `<button class="chip ${m === filtro ? 'active' : ''}" data-filter="${esc(m)}">${esc(m === 'Todos' ? 'Ver todo' : m)}</button>`
      ).join('');
    }

    function pintarGrilla() {
      const lista = productos.filter((p) => filtro === 'Todos' || p[campoFiltro] === filtro);
      if (!lista.length) {
        grid.innerHTML = '<p class="empty-msg">No hay productos para mostrar.</p>';
        return;
      }
      grid.innerHTML = lista.map((p) => `
        <article class="card ${p.sinStock ? 'agotado' : ''}" data-id="${esc(p.id)}">
          <div class="card-img">
            ${Comun.carrusel(Comun.imagenesDe(p), p.nombre)}
            ${p.sinStock ? '<span class="ribbon">Sin stock</span>' : ''}
          </div>
          <h3 class="card-name">${esc(p.nombre)}</h3>
          ${p.etiqueta ? `<span class="tag-etiqueta">${esc(p.etiqueta)}</span>` : ''}
          ${(p.aCotizar ?? aCotizarGlobal) ? '' : `<div class="card-foot">
            <span class="price"><small class="per-cm">desde</small> ${money(precioDesde(p))}</span>
          </div>`}
        </article>`).join('');
    }

    /* ---------- Estado (filtro + scroll) ---------- */
    function guardarEstado() {
      try { sessionStorage.setItem(claveEstado, JSON.stringify({ filtro, scroll: window.scrollY })); } catch { /* ignorar */ }
    }
    // Se restaura sólo al volver desde el detalle o el carrito (o con "atrás"); desde el menú se empieza de cero
    const paginasDeVuelta = new RegExp(`/(${detalle.replace('.html', '')}|carrito)\\.html`);
    function leerEstadoAnterior() {
      const nav = performance.getEntriesByType('navigation')[0];
      const vuelve = (nav && nav.type === 'back_forward') || paginasDeVuelta.test(document.referrer);
      if (!vuelve) return null;
      try { return JSON.parse(sessionStorage.getItem(claveEstado)); } catch { return null; }
    }
    window.addEventListener('pagehide', guardarEstado);

    /* ---------- Eventos ---------- */
    header.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-filter]');
      if (!btn) return;
      filtro = btn.dataset.filter;
      pintarFiltros();
      pintarGrilla();
    });

    // Clic en la tarjeta o en su botón de info: abre el detalle
    grid.addEventListener('click', (e) => {
      if (e.target.closest('.carrusel-btn')) return;       // las flechas de las fotos no abren el detalle
      const card = e.target.closest('.card');
      if (!card || card.classList.contains('agotado')) return;
      guardarEstado();
      location.href = `${detalle}?id=${encodeURIComponent(card.dataset.id)}`;
    });

    // Banner y texto se ocultan al scrollear; reaparecen sólo al volver arriba del todo
    window.addEventListener('scroll', () => {
      if (window.scrollY > 20) header.classList.add('compact');
      else if (window.scrollY <= 0) header.classList.remove('compact');
    }, { passive: true });

    /* ---------- Arranque ---------- */
    Comun.listo.then(async (ok) => {
      if (!ok) return;
      let d;
      try {
        d = await Comun.cargarJson(archivo);
      } catch (err) {
        console.error(err);
        Comun.errorCarga(archivo);
        return;
      }
      productos = d.productos || [];
      medidaMinima = Number(d.medidaMinima) || 1;
      aCotizarGlobal = !!d.aCotizar;
      datosPrecio = { materialesPrecio: d.materialesPrecio, redondeo: d.redondeo };

      const anterior = leerEstadoAnterior();
      if (anterior && (anterior.filtro === 'Todos' || productos.some((p) => p[campoFiltro] === anterior.filtro))) {
        filtro = filtros ? anterior.filtro : 'Todos';
      }

      pintarCabecera(d);
      pintarFiltros();
      pintarGrilla();
      Comun.actualizarBadge();

      if (anterior) {
        history.scrollRestoration = 'manual';
        header.classList.toggle('compact', anterior.scroll > 20);
        window.scrollTo(0, anterior.scroll || 0);
      }
    });
  }

  window.Lista = { iniciar };
})();
