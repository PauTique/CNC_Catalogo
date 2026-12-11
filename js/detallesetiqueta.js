/* detallesetiqueta.js — detalle de una etiqueta (se abre con detallesetiqueta.html?id=3) */
(() => {
  'use strict';

  const { esc, num, money, round2, imgSrc, ICONOS } = Comun;
  const vista = document.getElementById('vista');
  const $ = (sel) => document.querySelector(sel);

  /* ---------- Opciones fijas de las etiquetas ---------- */
  const FORMAS = ['Cuadrado', 'Redondo', 'Rectangular', 'Ovalado', 'Tiracierres', 'Otro'];   // Tiracierres se comporta como Rectangular
  const MEDIDA_MINIMA_DETALLE = 1.5;                    // el precio puede definirse desde 1x1, pero se elige desde 1,5
  const FORMAS_CUADRADAS = ['Cuadrado', 'Redondo'];     // alto = ancho (alto deshabilitado)
  const FORMAS_BORDES = ['Cuadrado', 'Rectangular'];     // sólo con estas formas se habilitan los bordes redondeados
  const PERFORACIONES = [
    '1 de cada lado', '2 de cada lado', '1 arriba',
    '1 arriba y 1 abajo', '1 en el medio', 'Pasa cinta', 'Guía de costura'
  ];
  const REMACHE_SIZES = [1, 2, 3, 4];                   // milímetros
  const DEFAULT_REMACHE = 2;

  const yn = (b) => (b ? 'Sí' : 'No');
  const ynRadios = (name) => `<div class="radio-row">
      <label class="radio"><input type="radio" name="${name}" value="si"> Sí</label>
      <label class="radio"><input type="radio" name="${name}" value="no" checked> No</label>
    </div>`;

  Comun.listo.then(async (ok) => {
    if (!ok) return;

    let datos;
    try {
      datos = await Comun.cargarJson('data/etiquetas.json');
    } catch (err) {
      console.error(err);
      Comun.errorCarga('data/etiquetas.json');
      return;
    }

    const id = new URLSearchParams(location.search).get('id');
    const p = (datos.productos || []).find((x) => String(x.id) === String(id));
    if (!p || p.sinStock) { location.replace('etiquetas.html'); return; }
    document.title = p.nombre;

    const MIN_UNITS = Number(datos.minimoUnidades) || 25;
    const MIN_SIZE = Math.max(MEDIDA_MINIMA_DETALLE, Number(datos.medidaMinima) || 0);
    const MAX_SIZE = Number(datos.medidaMaxima) || 10;
    const SIZE_OPTIONS = Array.from({ length: Math.round((MAX_SIZE - MIN_SIZE) / 0.5) + 1 }, (_, k) => MIN_SIZE + k * 0.5);
    const sizeSelect = (sid) => `<select id="${sid}">${SIZE_OPTIONS.map((v) =>
      `<option value="${v}" ${v === MIN_SIZE ? 'selected' : ''}>${num(v)} cm</option>`).join('')}</select>`;

    /* Precio = ancho x alto x precio por cm² x unidades */
    /* Precio = MROUND(const1 + const2*alto + const3*ancho + const4*alto*ancho; redondeo), con las constantes del material
       (data/etiquetas.json > materialesPrecio). Si el producto no tiene "materialPrecio", usa precioCm2 como antes. */
    const consts = (datos.materialesPrecio || {})[p.materialPrecio];
    const unitPrice = (ancho, alto) => consts
      ? Comun.precioFormula(consts, alto, ancho, datos.redondeo)
      : round2(ancho * alto * (Number(p.precioCm2) || 0));
    const lineTotal = (ancho, alto, qty) => round2(unitPrice(ancho, alto) * qty);

    let qty = MIN_UNITS;

    vista.innerHTML = `
      ${Comun.barra(Comun.botonVolver('etiquetas.html'), p.nombre)}

      <div class="detail">
        <div class="detail-galeria">${Comun.carrusel(Comun.imagenesDe(p), p.nombre)}</div>
        <h1>${esc(p.nombre)}</h1>
        <p class="desc">${esc(p.descripcionCompleta || p.descripcionBreve)}</p>
        <p class="unit-price"><span id="unitPrice"></span> <small style="font-weight:400;color:var(--muted)">por unidad</small></p>

        <div class="field"><label for="selForma">Forma</label>
          <select id="selForma">${FORMAS.map((f) => `<option>${esc(f)}</option>`).join('')}</select>
          <input type="text" id="formaOtro" class="forma-otro" placeholder="Ejemplo: Flor, Corazon, Estrella, etc" maxlength="60" hidden>
        </div>

        <div class="size-row">
          <div class="field"><label for="selAncho">Ancho</label>${sizeSelect('selAncho')}</div>
          <div class="field"><label for="selAlto">Alto</label>${sizeSelect('selAlto')}</div>
        </div>

        <fieldset class="field" id="bordesField"><legend>Con bordes redondeados</legend>${ynRadios('bordes')}</fieldset>

        <fieldset class="field"><legend>Perforación/Remache</legend>
          <div class="perf-cols">
            <div class="perf-col">
              <label class="radio"><input type="radio" name="perfRem" value="perforacion" checked> Perforación</label>
              <select id="selPerf" aria-label="Tipo de perforación">${PERFORACIONES.map((o, i) => `<option ${i === 0 ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>
            </div>
            <div class="perf-col" id="remacheTamField">
              <label class="radio"><input type="radio" name="perfRem" value="remache"> Remache</label>
              <div class="inline-row">
                <select id="remacheTam" aria-label="Tamaño del remache en milímetros">${REMACHE_SIZES.map((v) => `<option value="${v}" ${v === DEFAULT_REMACHE ? 'selected' : ''}>${v}</option>`).join('')}</select>
                <span>mm</span>
              </div>
            </div>
          </div>
        </fieldset>

        <div class="field"><label for="qtyInput">Cantidad de unidades</label>
          <div class="qty">
            <button type="button" id="qtyMinus" aria-label="Menos">−</button>
            <input id="qtyInput" type="number" inputmode="numeric" min="${MIN_UNITS}" value="${qty}">
            <button type="button" id="qtyPlus" aria-label="Más">+</button>
          </div>
          <p class="hint">Pedido mínimo: ${MIN_UNITS} unidades.</p>
        </div>
      </div>

      <div class="add-bar"><button type="button" id="detailAdd">
        <span>Presupuestar</span><span id="detailTotal"></span>
      </button></div>`;

    const input = $('#qtyInput');
    const minus = $('#qtyMinus');
    const selForma = $('#selForma');
    const selAncho = $('#selAncho');
    const selAlto = $('#selAlto');
    const formaOtro = $('#formaOtro');
    const radioVal = (name) => vista.querySelector(`input[name="${name}"]:checked`)?.value;

    // Cuadrado / Redondo: el alto toma siempre el valor del ancho
    const isSquare = () => FORMAS_CUADRADAS.includes(selForma.value);
    const sizes = () => {
      const ancho = Number(selAncho.value);
      return { ancho, alto: isSquare() ? ancho : Number(selAlto.value) };
    };
    const formaLabel = () => {
      if (selForma.value !== 'Otro') return selForma.value;
      const t = formaOtro.value.trim();
      return t ? `Otro: ${t}` : 'Otro';
    };

    const refresh = () => {
      input.value = qty;
      minus.disabled = qty <= MIN_UNITS;
      const { ancho, alto } = sizes();
      $('#unitPrice').textContent = money(unitPrice(ancho, alto));
      $('#detailTotal').textContent = `${qty} u. · ${money(lineTotal(ancho, alto, qty))}`;
    };
    const syncShape = () => {
      const sq = isSquare();
      if (sq) selAlto.value = selAncho.value;
      selAlto.disabled = sq;
      formaOtro.hidden = selForma.value !== 'Otro';
      // Bordes redondeados: sólo con forma cuadrada o rectangular (si no, se deshabilitan y quedan en "No")
      const bordesOk = FORMAS_BORDES.includes(selForma.value);
      if (!bordesOk) vista.querySelector('input[name="bordes"][value="no"]').checked = true;
      vista.querySelectorAll('input[name="bordes"]').forEach((r) => { r.disabled = !bordesOk; });
      refresh();
    };
    selForma.addEventListener('change', syncShape);
    selAncho.addEventListener('change', syncShape);
    selAlto.addEventListener('change', refresh);

    const setQty = (v) => {
      v = parseInt(v, 10);
      qty = Number.isFinite(v) ? Math.max(MIN_UNITS, v) : MIN_UNITS;
      refresh();
    };
    minus.addEventListener('click', () => setQty(qty - 1));
    $('#qtyPlus').addEventListener('click', () => setQty(qty + 1));
    input.addEventListener('change', () => setQty(input.value));
    syncShape();

    // Perforación o Remache: se habilita el desplegable de perforaciones o el tamaño del remache
    const syncPerfRem = () => {
      const esRemache = radioVal('perfRem') === 'remache';
      $('#selPerf').disabled = esRemache;
      $('#remacheTam').disabled = !esRemache;
    };
    vista.querySelectorAll('input[name="perfRem"]').forEach((r) => r.addEventListener('change', syncPerfRem));
    syncPerfRem();

    $('#detailAdd').addEventListener('click', () => {
      setQty(input.value);
      const { ancho, alto } = sizes();
      const conRemache = radioVal('perfRem') === 'remache';
      const tamRemache = Number($('#remacheTam').value) || DEFAULT_REMACHE;

      Comun.carrito.agregar({
        seccion: 'etiquetas',
        id: p.id,
        nombre: p.nombre,
        imagen: Comun.imagenesDe(p)[0],        // el carrito muestra la primera foto
        opciones: [
          ['Forma', formaLabel()],
          ['Ancho x Alto', `${num(ancho)} x ${num(alto)} cm`],
          conRemache ? ['Remache', `${tamRemache} mm`] : ['Perforación', $('#selPerf').value],
          ['Bordes redondeados', yn(radioVal('bordes') === 'si')]
        ],
        cantidad: qty,
        precioUnitario: unitPrice(ancho, alto),
        tipo: 'Personalizado'                   // las etiquetas se presupuestan como productos personalizados
      });

      Comun.toastDiferido('Agregado al presupuesto');
      location.href = 'etiquetas.html';        // el foco vuelve a la lista de Etiquetas
    });

    Comun.actualizarBadge();
  });
})();
