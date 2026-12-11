/* corteygrabado.js — lista de Corte y Grabado (filtros: A medida / En serie, según el campo "tipo" de cada producto) */
Lista.iniciar({
  datos: 'data/corteygrabado.json',
  detalle: 'detallescorteygrabado.html',
  claveEstado: 'corteygrabado_estado',
  filtros: true,
  campoFiltro: 'tipo'
});
