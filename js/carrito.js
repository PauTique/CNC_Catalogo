/* carrito.js — página del carrito (en pantalla se llama "Presupuesto"). Muestra cualquier línea guardada, sin importar de qué sección viene. */
(() => {
  'use strict';

  const { esc, money, imgSrc, ICONOS } = Comun;
  const vista = document.getElementById('vista');
  let popupDiseno = null;                 // textos del popup (data/carrito.json)
  const $ = (sel) => document.querySelector(sel);

  const ynRadios = (name) => `<div class="radio-row">
      <label class="radio"><input type="radio" name="${name}" value="si"> Sí</label>
      <label class="radio"><input type="radio" name="${name}" value="no" checked> No</label>
    </div>`;

  // Volver a la página de la que se vino (si no se vino de este sitio, a Etiquetas)
  function salir() {
    let mismoSitio = false;
    try { mismoSitio = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch { /* ignorar */ }
    if (mismoSitio && history.length > 1) history.back();
    else location.href = 'etiquetas.html';
  }

  function pintar(conservar = {}) {
    const lineas = Comun.carrito.leer();
    const descs = Comun.descuentos(lineas);

    vista.innerHTML = `
      <div class="topbar">
        <div class="topbar-row">
          <button class="icon-btn" id="btnVolver" aria-label="Volver">${ICONOS.atras}</button>
          <h2>Presupuesto</h2>
        </div>
        <div class="clear-row"><button class="link-btn" id="clearCart" ${lineas.length ? '' : 'disabled'}>Vaciar presupuesto</button></div>
      </div>

      <div class="cart-wrap">
        ${lineas.length ? `
          <div class="cart-list">${Comun.agruparLineas(lineas).map((g) => `
            <h3 class="cart-seccion">${esc(g.titulo)}</h3>${g.lineas.map((l) => `
            <article class="cart-card">
              <img src="${esc(imgSrc(l.imagen))}" alt="${esc(l.nombre)}">
              <div class="cart-info">
                <h3>${esc(l.nombre)}</h3>
                ${l.material && l.seccion !== 'etiquetas' ? `<span class="meta">Material: ${esc(l.material)}</span>` : ''}
                ${l.opciones.map(([k, v]) => `<span class="meta">${esc(k)}: ${esc(v)}</span>`).join('')}
                <div class="line"><span class="price">${Comun.unidades(l.cantidad)}</span></div>
                ${(() => { const d = descs.find((x) => x.primera === l.key); return d ? `<span class="subtotal">Descuento por ${d.cantidad} unidades de este producto: −${money(d.ahorro)}</span>
                  <span class="meta">${money(d.normal)} → ${money(d.total)} (total del producto)</span>` : ''; })()}
                ${l.seccion === 'etiquetas' && !l.aCotizar ? `<span class="subtotal">Subtotal: ${money(l.subtotal)}</span>` : ''}
              </div>
              <button class="cart-del" data-del="${esc(l.key)}" aria-label="Eliminar ${esc(l.nombre)} del presupuesto">${ICONOS.basura}</button>
            </article>`).join('')}`).join('')}</div>
          <p class="cart-total">Total: ${Comun.textoTotal(lineas)}</p>` : '<p class="empty-cart">Tu presupuesto está vacío.</p>'}

        <div class="cart-form">
          <div class="field"><label for="custName">Tu Nombre</label>
            <input type="text" id="custName" autocomplete="name"></div>
          <div class="field"><label for="custNotes">Otras consultas</label>
            <textarea id="custNotes"></textarea></div>
          ${lineas.some(Comun.esPersonalizado) ? `<fieldset class="field"><legend>Tengo el diseño (para productos personalizados)</legend>${ynRadios('diseno')}</fieldset>` : ''}
          <button class="wa-btn" id="sendWa" ${lineas.length ? '' : 'disabled'}>Enviar por WhatsApp</button>
        </div>
      </div>`;

    // Al eliminar un producto se vuelve a dibujar el carrito: se conservan los datos ya escritos
    $('#custName').value = conservar.nombre || '';
    $('#custNotes').value = conservar.notas || '';
    if (conservar.diseno) {
      const r = vista.querySelector(`input[name="diseno"][value="${conservar.diseno}"]`);
      if (r) r.checked = true;
    }

    $('#btnVolver').addEventListener('click', salir);

    vista.querySelectorAll('[data-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const estado = {
          nombre: $('#custName').value,
          notas: $('#custNotes').value,
          diseno: vista.querySelector('input[name="diseno"]:checked')?.value
        };
        Comun.carrito.eliminar(btn.dataset.del);
        pintar(estado);
      });
    });

    $('#clearCart').addEventListener('click', () => {
      Comun.carrito.vaciar();
      salir();
    });

    $('#custName').addEventListener('input', (e) => e.target.classList.remove('error'));

    $('#sendWa').addEventListener('click', () => {
      const inputNombre = $('#custName');
      const nombre = inputNombre.value.trim();
      if (!nombre) {
        inputNombre.classList.add('error');
        inputNombre.focus();
        return;
      }
      const mensaje = Comun.mensajeWhatsApp(Comun.carrito.leer(), {
        nombre,
        notas: $('#custNotes').value.trim(),
        tengoDiseno: vista.querySelector('input[name="diseno"]:checked')?.value === 'si'
      });
      Comun.enviarWhatsApp(mensaje);
    });

    // Al elegir "Tengo el Diseño: Sí" se muestra el popup (no al volver a dibujar el carrito)
    vista.querySelectorAll('input[name="diseno"]').forEach((r) => {
      r.addEventListener('change', () => {
        if (r.value !== 'si' || !r.checked || !popupDiseno) return;
        Comun.popup({
          titulo: popupDiseno.titulo,
          parrafos: popupDiseno.parrafos,
          textoBoton: String(popupDiseno.textoBoton || 'Volver al presupuesto').replace(/carrito/i, 'presupuesto')
        });
      });
    });

    Comun.actualizarBadge();
  }

  Comun.listo.then(async (ok) => {
    if (!ok) return;
    try { popupDiseno = (await Comun.cargarJson('data/carrito.json')).popupDiseno || null; } catch { popupDiseno = null; }
    pintar();
    // Si el navegador devuelve esta página desde su memoria (botón adelante), se refresca el contenido
    window.addEventListener('pageshow', (e) => { if (e.persisted) pintar(); });
  });
})();
