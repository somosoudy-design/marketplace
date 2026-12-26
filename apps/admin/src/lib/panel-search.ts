const terms: Record<string, string> = {
  pagos: 'comprobantes validación cobros transferencias',
  pedidos: 'órdenes ventas clientes despachos reembolsos',
  envios: 'despachos logística transporte entregas guía',
  cuotas: 'vencimientos plazos',
  reclamos: 'devoluciones problemas soporte',
  productos: 'catálogo artículos fichas colores precios publicar moderar editar',
  inventario: 'existencias stock cantidad unidades variantes',
  importar: 'enlace enlaces link proveedor',
  contenido: 'inicio banners colecciones portada',
  opiniones: 'comentarios preguntas calificaciones reseñas',
  tasas: 'dólar divisas cambio bcv',
  liquidaciones: 'pagar saldos retiros',
  usuarios: 'clientes personas cuentas permisos solicitudes eliminación',
  tiendas: 'negocios comercios vendedores',
  tarifas: 'costos transporte fletes envíos',
  configuracion: 'métodos de pago planes comisiones ajustes',
  auditoria: 'historial registros cambios',
  tienda: 'identidad logotipo perfil ajustes',
  balance: 'saldo cobros liquidaciones disponible',
  ventas: 'ingresos facturación',
};

function normalized(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
}

/** Match only links already granted to the active area. Searches never leave this tab. */
export function sectionMatches(query: string, group: string, link: { href: string; label: string }) {
  const key = link.href.split('/').pop()!;
  const extra = link.href === '/vendedor/productos' ? 'stock inventario existencias' : '';
  const text = normalized([link.label, group, terms[key], extra].join(' '));
  return normalized(query).split(/\s+/).every(word => text.includes(word));
}

export function sectionHref(href: string, query: string) {
  return href === '/vendedor/productos' && /\b(stock|inventario|existencias?)\b/.test(normalized(query))
    ? href + '?tab=stock' : href;
}
