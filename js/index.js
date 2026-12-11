/* index.js — página de inicio: banner, ¿Quiénes somos?, ¿Dónde estamos? y ¿Qué hacemos?
   Todos los textos, links e imagen salen de data/config.json. */
(() => {
  'use strict';
  const { esc, ICONOS } = Comun;
  const I = (d) => `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = {
    whatsapp: I('<path d="M3 21l1.6-4.8A8.5 8.5 0 1 1 8 19.5L3 21z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.3-1.8-1-.8.6a3.6 3.6 0 0 1-1.7-1.7l.6-.8-1-1.8L9 9.5z"/>'),
    instagram: I('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".6" fill="currentColor"/>'),
    facebook: I('<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8.5c0-.3.2-.5.5-.5z"/>'),
    direccion: I('<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>')
  };

  Comun.listo.then((ok) => {
    if (!ok) return;
    const c = Comun.config;
    const q = c.quienesSomos || {};
    const d = c.dondeEstamos || {};
    const h = c.queHacemos || {};

    if (c.banner) document.getElementById('homeBanner').style.backgroundImage = `url("${c.banner}")`;
    else document.getElementById('homeBanner').hidden = true;

    const tel = String(c.whatsapp || '').replace(/\D/g, '');
    const items = [];
    if (d.whatsapp && tel) items.push(['whatsapp', d.whatsapp.texto || 'WhatsApp', `https://wa.me/${tel}?text=${encodeURIComponent(d.whatsapp.mensaje || '')}`]);
    if (d.instagram && d.instagram.url) items.push(['instagram', d.instagram.texto || 'Instagram', d.instagram.url]);
    if (d.facebook && d.facebook.url) items.push(['facebook', d.facebook.texto || 'Facebook', d.facebook.url]);
    if (d.direccion && d.direccion.texto) items.push(['direccion', d.direccion.texto, d.direccion.url || '']);

    document.getElementById('home').innerHTML = `
      <section class="home-sec">
        <h2>${esc(q.titulo || '¿Quiénes somos?')}</h2>
        ${q.imagen ? `<img class="home-img" src="${esc(q.imagen)}" alt="" onerror="this.hidden=true">` : ''}
        <p>${esc(q.texto || '')}</p>
      </section>

      <section class="home-sec">
        <h2>${esc(h.titulo || '¿Qué hacemos?')}</h2>
        <div class="home-botones">${Comun.seccionesVisibles('inicio').map((s) =>
          `<a class="home-btn" href="${s.lista}">${esc(s.label)}</a>`).join('')}</div>
      </section>

      <section class="home-sec">
        <h2>${esc(d.titulo || '¿Dónde estamos?')}</h2>
        <div class="home-links">${items.map(([k, t, u]) => {
          const inner = `<span class="home-ico">${ICON[k]}</span><span>${esc(t)}</span>`;
          return u ? `<a class="home-link" href="${esc(u)}" target="_blank" rel="noopener">${inner}</a>` : `<div class="home-link">${inner}</div>`;
        }).join('')}</div>
      </section>`;
  });
})();
