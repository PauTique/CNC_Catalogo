/* detalle-producto.js — detalle genérico (Cartelería, Corte y Grabado). Se usa así:
     DetalleProducto.iniciar({ datos: 'data/x.json', lista: 'x.html', seccion: 'x' })
   Opciones de cada producto (en el json):
     materiales: [...]      -> desplegable Material
     conObjeto: true        -> campo de texto "Objeto a grabar"
     conForma: true         -> desplegable Forma (cuadrado/redondo => alto = ancho)
     conMedidas: false      -> oculta Alto y Ancho (por defecto se muestran)
     conInstalacion: true   -> opción "Con instalación" (Sí / No)
     cantidadEditable: true -> selector de cantidad
     etiquetaMaterial: "..."-> texto de la etiqueta del Material (por defecto "Material")
     extras: [ {tipo, etiqueta, ...} ] -> opciones extra, debajo del Material:
         { "tipo": "sino",   "etiqueta": "Lleva revestimiento" }                         (radio Sí / No, por defecto No)
         { "tipo": "select", "etiqueta": "Cantidad de capas", "opciones": [0,1,2,3,4], "defecto": 0 }
         { "tipo": "radio",  "etiqueta": "Tipo presentación", "opciones": ["Solo QR","Icono y QR"], "defecto": "Solo QR", "enLinea": true }
         { "tipo": "checks", "etiqueta": "Tipo de regla", "opciones": ["..",".."] }        (casillas, se puede elegir varias)
         { "tipo": "checks", ..., "conTexto": true, "placeholderTexto": "Nombre" }  (campo de texto al lado de cada casilla)
         { "tipo": "texto",  "etiqueta": "Nombre", "placeholder": ".." }                  (opcional)
         { "tipo": "medida", "etiqueta": "Altura", "unidad": "m", "min": 0.5, "max": 1.5, "nota": ".." }   (decimal, coma o punto)
     descuentos: [ {"cantidad": 5, "precio": 12000} ] -> precio total del producto si la cantidad total presupuestada es exacta (sólo se ve en el presupuesto)
     cantidadPorOpciones: true -> la cantidad es la cantidad de casillas tildadas; sin ninguna el botón queda deshabilitado
     otrosDetalles: "..."   -> caja de texto al final, con esa etiqueta
     etiqueta: "Láser"      -> distintivo junto al título
     aCotizar: true         -> sin precios: el botón dice "A cotizar" y el presupuesto suma "+ a cotizar"
                               (se puede poner en el archivo entero o en cada producto)
     precioCm2 | precio     -> precio por cm² (ancho x alto) o precio fijo por unidad */
'use strict';
window.DetalleProducto = { iniciar({ datos: ARCHIVO, lista: LISTA, seccion: SECCION }) {

  const { esc, num, money, round2, imgSrc } = Comun;
  const vista = document.getElementById('vista');
  const $ = (sel) => document.querySelector(sel);

  Comun.listo.then(async (ok) => {
    if (!ok) return;

    let datos;
    try {
      datos = await Comun.cargarJson(ARCHIVO);
    } catch (err) {
      console.error(err);
      Comun.errorCarga(ARCHIVO);
      return;
    }

    const id = new URLSearchParams(location.search).get('id');
    const p = (datos.productos || []).find((x) => String(x.id) === String(id));
    if (!p || p.sinStock) { location.replace(LISTA); return; }
    document.title = p.nombre;

    const MIN_UNITS = Number(datos.minimoUnidades) || 1;
    const MIN = Number(datos.medidaMinima) || 1;
    const MAX = Number(datos.medidaMaxima) || 100;
    const FORMAS = datos.formas || [];
    const FORMAS_CUADRADAS = datos.formasCuadradas || [];
    const conMedidas = p.conMedidas !== false;
    const materiales = p.materiales || [];
    const conForma = !!p.conForma && conMedidas && FORMAS.length > 0;
    const conInstalacion = !!p.conInstalacion;
    const conObjeto = !!p.conObjeto;
    const aCotizar = !!(p.aCotizar ?? datos.aCotizar);
    const etiquetaMaterial = p.etiquetaMaterial || datos.etiquetaMaterial || 'Material';
    const extras = p.extras || [];
    const otrosDetalles = p.otrosDetalles || datos.otrosDetalles || '';
    const precioFijo = !p.precioCm2;
    // Sólo algunos productos permiten elegir cantidad (hoy: Letras Corpóreas); el resto se agrega de a 1
    const cantidadEditable = !!p.cantidadEditable;
    // cantidadPorOpciones: la cantidad es la cantidad de casillas tildadas (sin ninguna, no se puede presupuestar)
    const porOpciones = !!p.cantidadPorOpciones;
    const etiquetaCantidad = p.etiquetaCantidad || 'Cantidad de unidades';

    /* Precio = ancho x alto x precio por cm² x unidades */
    const unitPrice = (ancho, alto) => precioFijo ? round2(Number(p.precio) || 0) : round2(ancho * alto * (Number(p.precioCm2) || 0));
    const lineTotal = (ancho, alto, qty) => round2(unitPrice(ancho, alto) * qty);

    let qty = cantidadEditable ? MIN_UNITS : 1;

    const medidaField = (fid, etiqueta) => `
      <div class="field"><label for="${fid}">${etiqueta}</label>
        <div class="inline-row">
          <input type="text" id="${fid}" inputmode="numeric" pattern="[0-9]*" maxlength="${String(MAX).length}" value="${MIN}" autocomplete="off">
          <span>cm</span>
        </div>
      </div>`;

    const siNo = (name) => `<div class="radio-row">
        <label class="radio"><input type="radio" name="${name}" value="Sí"> Sí</label>
        <label class="radio"><input type="radio" name="${name}" value="No" checked> No</label>
      </div>`;
    const extraHtml = (x, i) => {
      const op = x.opciones || [];
      const def = String(x.defecto ?? op[0] ?? '');
      if (x.tipo === 'sino') return `<fieldset class="field"><legend>${esc(x.etiqueta)}</legend>${siNo('extra' + i)}</fieldset>`;
      if (x.tipo === 'select') return `<div class="field"><label for="extra${i}">${esc(x.etiqueta)}</label>
        <select id="extra${i}">${op.map((o) => `<option ${String(o) === def ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></div>`;
      if (x.tipo === 'medida') return `<div class="field"><label for="extra${i}">${esc(x.etiqueta)}</label>
        <div class="inline-row medida">
          <input type="text" id="extra${i}" inputmode="decimal" value="${esc(num(x.min))}" maxlength="5" autocomplete="off">
          <span>${esc(x.unidad || '')}</span>
          ${x.nota ? `<small class="nota-medida">${esc(x.nota)}</small>` : ''}
        </div></div>`;
      if (x.tipo === 'texto') return `<div class="field"><label for="extra${i}">${esc(x.etiqueta)}</label>
        <input type="text" id="extra${i}" placeholder="${esc(x.placeholder || '')}" maxlength="80" autocomplete="off"></div>`;
      if (x.tipo === 'checks') return `<fieldset class="field"><legend>${esc(x.etiqueta)}</legend>${op.map((o, k) => x.conTexto ? `
        <div class="check-fila">
          <label class="radio"><input type="checkbox" name="extra${i}" value="${esc(o)}" data-texto="extraT${i}_${k}"> ${esc(o)}</label>
          <input type="text" id="extraT${i}_${k}" class="check-texto" placeholder="${esc(x.placeholderTexto || 'Nombre')}" maxlength="40" autocomplete="off" disabled>
        </div>` : `
        <label class="radio"><input type="checkbox" name="extra${i}" value="${esc(o)}"> ${esc(o)}</label>`).join('')}</fieldset>`;
      const radios = op.map((o) => `
        <label class="radio"><input type="radio" name="extra${i}" value="${esc(o)}" ${String(o) === def ? 'checked' : ''}> ${esc(o)}</label>`).join('');
      return `<fieldset class="field"><legend>${esc(x.etiqueta)}</legend>${x.enLinea ? `<div class="radio-row">${radios}</div>` : radios}</fieldset>`;
    };
    const radioVal = (name) => vista.querySelector(`input[name="${name}"]:checked`)?.value;

    vista.innerHTML = `
      ${Comun.barra(Comun.botonVolver(LISTA), p.nombre)}

      <div class="detail">
        <div class="detail-galeria">${Comun.carrusel(Comun.imagenesDe(p), p.nombre)}</div>
        <h1>${esc(p.nombre)}</h1>
        ${p.etiqueta ? `<span class="tag-etiqueta">${esc(p.etiqueta)}</span>` : ''}
        <p class="desc">${esc(p.descripcionCompleta || p.descripcionBreve)}</p>
        ${aCotizar ? '' : `<p class="unit-price"><span id="unitPrice"></span> <small style="font-weight:400;color:var(--muted)">por unidad</small></p>
        ${precioFijo ? '' : `<p class="hint" style="margin:-8px 0 4px">${money(p.precioCm2)} por cm²</p>`}`}

        ${conObjeto ? `<div class="field"><label for="inObjeto">Objeto a grabar</label>
          <input type="text" id="inObjeto" placeholder="Ej. Vasos, Yerbero, Monedero, Plato" maxlength="80" autocomplete="off"></div>` : ''}

        ${materiales.length ? `<div class="field"><label for="selMaterial">${esc(etiquetaMaterial)}</label>
          <select id="selMaterial">${materiales.map((m) => `<option>${esc(m)}</option>`).join('')}</select></div>` : ''}

        ${extras.map((x, i) => extraHtml(x, i)).join('')}

        ${conForma ? `<div class="field"><label for="selForma">Forma</label>
          <select id="selForma">${FORMAS.map((f) => `<option>${esc(f)}</option>`).join('')}</select>
          <input type="text" id="formaOtro" class="forma-otro" placeholder="Ejemplo: Flor, Corazon, Estrella, etc" maxlength="60" hidden>
        </div>` : ''}

        ${conMedidas ? `<div class="size-row">
          ${medidaField('inAncho', 'Ancho')}
          ${medidaField('inAlto', 'Alto')}
        </div>` : ''}

        ${conInstalacion ? `<fieldset class="field"><legend>Con instalación</legend>${siNo('instalacion')}</fieldset>` : ''}

        ${cantidadEditable ? `<div class="field"><label for="qtyInput">${esc(etiquetaCantidad)}</label>
          <div class="qty">
            <button type="button" id="qtyMinus" aria-label="Menos">−</button>
            <input id="qtyInput" type="number" inputmode="numeric" min="${MIN_UNITS}" value="${qty}">
            <button type="button" id="qtyPlus" aria-label="Más">+</button>
          </div>
        </div>` : ''}

        ${otrosDetalles ? `<div class="field"><label for="inOtros">${esc(otrosDetalles)}</label>
          <textarea id="inOtros" maxlength="500"></textarea></div>` : ''}
      </div>

      <div class="add-bar"><button type="button" id="detailAdd">
        <span>Presupuestar</span><span id="detailTotal"></span>
      </button></div>`;

    const input = $('#qtyInput');
    const minus = $('#qtyMinus');
    const inAncho = $('#inAncho');
    const inAlto = $('#inAlto');
    const selForma = $('#selForma');
    const formaOtro = $('#formaOtro');

    /* ---------- Medidas: sólo números naturales entre MIN y MAX ---------- */
    const entero = (el) => {
      if (!el) return MIN;
      const n = parseInt(el.value, 10);
      return Number.isFinite(n) ? Math.min(MAX, Math.max(MIN, n)) : MIN;
    };
    const limpiar = (el) => {                       // mientras se escribe: sólo dígitos y tope en MAX
      let v = el.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
      if (v !== '' && Number(v) > MAX) v = String(MAX);
      if (el.value !== v) el.value = v;
    };

    // Cuadrado / Redondo: el alto toma siempre el valor del ancho
    const esCuadrada = () => conForma && FORMAS_CUADRADAS.includes(selForma.value);
    const sizes = () => {
      const ancho = entero(inAncho);
      return { ancho, alto: esCuadrada() ? ancho : entero(inAlto) };
    };
    const formaLabel = () => {
      if (selForma.value !== 'Otro') return selForma.value;
      const t = formaOtro.value.trim();
      return t ? `Otro: ${t}` : 'Otro';
    };

    const contarOpciones = () => extras.reduce((n, x, i) =>
      n + (x.tipo === 'checks' ? vista.querySelectorAll(`input[name="extra${i}"]:checked`).length : 0), 0);
    // Medidas decimales de los extras (ej. altura en metros): se aceptan coma o punto, entre min y max
    const medidaExtra = (x, el) => {
      const n = parseFloat(String(el.value).replace(',', '.'));
      return Number.isFinite(n) ? Math.min(x.max, Math.max(x.min, n)) : x.min;
    };

    const refresh = () => {
      if (porOpciones) {
        qty = contarOpciones();
        $('#detailAdd').disabled = qty === 0;
      }
      if (cantidadEditable) {
        input.value = qty;
        minus.disabled = qty <= MIN_UNITS;
      }
      const { ancho, alto } = sizes();
      if (!aCotizar) $('#unitPrice').textContent = money(unitPrice(ancho, alto));   // el precio por unidad se ve siempre
      if (porOpciones && qty === 0) { $('#detailTotal').textContent = 'Elegí una opción'; return; }
      if (aCotizar) { $('#detailTotal').textContent = 'A cotizar'; return; }
      // Sin selector de cantidad se muestra sólo el precio (siempre es 1 unidad)
      $('#detailTotal').textContent = (cantidadEditable || porOpciones)
        ? `${qty} u. · ${money(lineTotal(ancho, alto, qty))}`
        : money(lineTotal(ancho, alto, 1));
    };
    const syncShape = () => {
      const sq = esCuadrada();
      if (sq) inAlto.value = inAncho.value;
      if (inAlto) inAlto.disabled = sq;
      if (formaOtro) formaOtro.hidden = selForma.value !== 'Otro';
      refresh();
    };

    if (conMedidas) {
      inAncho.addEventListener('input', () => { limpiar(inAncho); syncShape(); });
      inAlto.addEventListener('input', () => { limpiar(inAlto); refresh(); });
      inAncho.addEventListener('change', () => { inAncho.value = entero(inAncho); syncShape(); });
      inAlto.addEventListener('change', () => { inAlto.value = entero(inAlto); refresh(); });
    }
    if (selForma) selForma.addEventListener('change', () => {
      if (esCuadrada()) inAncho.value = entero(inAncho);
      syncShape();
    });

    // Casillas (cantidad por opciones) y medidas decimales de los extras
    vista.addEventListener('change', (e) => {
      if (!e.target.matches('input[type="checkbox"]')) return;
      if (e.target.dataset.texto) {                      // el campo de texto de la opción sólo se usa si está tildada
        const t = $('#' + e.target.dataset.texto);
        t.disabled = !e.target.checked;
        if (e.target.checked) t.focus();
      }
      refresh();
    });
    extras.forEach((x, i) => {
      if (x.tipo !== 'medida') return;
      const el = $('#extra' + i);
      el.addEventListener('input', () => { el.value = el.value.replace(/[^0-9.,]/g, ''); });
      el.addEventListener('change', () => { el.value = num(medidaExtra(x, el)); });
    });

    /* ---------- Cantidad ---------- */
    const setQty = (v) => {
      v = parseInt(v, 10);
      qty = Number.isFinite(v) ? Math.max(MIN_UNITS, v) : MIN_UNITS;
      refresh();
    };
    if (cantidadEditable) {
      minus.addEventListener('click', () => setQty(qty - 1));
      $('#qtyPlus').addEventListener('click', () => setQty(qty + 1));
      input.addEventListener('change', () => setQty(input.value));
    }
    syncShape();

    /* ---------- Presupuestar (agrega la línea al presupuesto) ---------- */
    $('#detailAdd').addEventListener('click', () => {
      if (cantidadEditable) setQty(input.value);
      if (porOpciones) { refresh(); if (qty === 0) return; }
      if (conMedidas) {
        inAncho.value = entero(inAncho);
        if (esCuadrada()) inAlto.value = inAncho.value; else inAlto.value = entero(inAlto);
      }
      const { ancho, alto } = sizes();

      const opciones = [];
      if (conObjeto) { const o = $('#inObjeto').value.trim(); if (o) opciones.push(['Objeto a grabar', o]); }
      if (materiales.length) opciones.push([etiquetaMaterial, $('#selMaterial').value]);
      extras.forEach((x, i) => {
        let v;
        if (x.tipo === 'select') v = $('#extra' + i).value;
        else if (x.tipo === 'texto') v = $('#extra' + i).value.trim();
        else if (x.tipo === 'checks') v = [...vista.querySelectorAll(`input[name="extra${i}"]:checked`)].map((c) => {
          const t = c.dataset.texto ? $('#' + c.dataset.texto).value.trim() : '';
          return t ? `${c.value}: ${t}` : c.value;
        }).join(', ');
        else if (x.tipo === 'medida') v = `${num(medidaExtra(x, $('#extra' + i)))} ${x.unidad || ''}`.trim();
        else v = radioVal('extra' + i);
        if (v) opciones.push([x.etiqueta, v]);       // los campos de texto / casillas vacíos no se agregan
      });
      if (conForma) opciones.push(['Forma', formaLabel()]);
      if (conMedidas) opciones.push(['Ancho x Alto', `${num(ancho)} x ${num(alto)} cm`]);
      if (conInstalacion) opciones.push(['Con instalación', radioVal('instalacion')]);
      if (otrosDetalles) { const t = $('#inOtros').value.trim(); if (t) opciones.push([otrosDetalles, t]); }

      Comun.carrito.agregar({
        seccion: SECCION,
        id: p.id,
        nombre: p.nombre,
        imagen: Comun.imagenesDe(p)[0],        // el carrito muestra la primera foto
        opciones,
        cantidad: qty,
        precioUnitario: aCotizar ? 0 : unitPrice(ancho, alto),
        aCotizar,
        descuentos: p.descuentos || undefined,   // sólo se aplican y se muestran en el presupuesto
        tipo: p.tipo || datos.tipo || 'Personalizado'
      });

      Comun.toastDiferido('Agregado al presupuesto');
      location.href = LISTA;                    // vuelve a la lista de Cartelería
    });

    Comun.actualizarBadge();
  });
} };
