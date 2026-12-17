// src/admin/ventas/logica.js
//
// Lógica pura de las ventas (sin base de datos ni pantalla, para poder probarla con `npm test`).
//  - ventaDesdeCotizacion: copia una cotización a una venta (cabecera + líneas), lista para editarse.
//  - datosOrdenProduccion: arma lo que lleva la orden de producción. NUNCA incluye precios, descuentos, IVA ni totales.
import { num, textoMedidas } from '../cotizaciones/calc.js'

export const ESTADOS_VENTA = [
  { key: 'nueva', label: 'Nueva', color: '#6B7280', bg: '#F3F4F6' },
  { key: 'en_produccion', label: 'En producción', color: '#B45309', bg: '#FFFBEB' },
  { key: 'lista', label: 'Lista', color: '#047857', bg: '#ECFDF5' },
  { key: 'enviada', label: 'Enviada', color: '#1D4ED8', bg: '#EFF6FF' },
  { key: 'entregada', label: 'Entregada', color: '#7C3AED', bg: '#F5F3FF' },
  { key: 'cancelada', label: 'Cancelada', color: '#B91C1C', bg: '#FEF2F2' },
]
export const estadoVenta = (v) => ESTADOS_VENTA.find((e) => e.key === v?.estado) ?? ESTADOS_VENTA[0]
// Folios: la venta es VTA-n (V-n es de las órdenes de Veka) y la orden de producción de Brendell es B-n.
export const folioVenta = (v) => (v?.folio ? `VTA-${v.folio}` : 'NUEVA')
export const folioOrden = (v) => (v?.folio ? `B-${v.folio}` : 'BORRADOR')

const txt = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null)
const porOrden = (a, b) => (a.orden ?? 0) - (b.orden ?? 0)

// Cotización (con sus items) -> { cabecera, items } de una venta nueva. Las líneas se copian tal cual: después se editan
// en la venta sin tocar la cotización.
export function ventaDesdeCotizacion(cot) {
  const datos = cot.cliente_datos ?? { nombre: cot.cliente_nombre ?? '', email: cot.cliente_email ?? '', telefono: cot.cliente_telefono ?? '' }
  const cabecera = {
    cotizacion_id: cot.id,
    cliente_id: cot.cliente_id ?? null,
    cliente_nombre: txt(datos.nombre) ?? txt(cot.cliente_nombre),
    cliente_datos: datos,
    nombre_proyecto: txt(cot.nombre_proyecto),
    ajustes: cot.ajustes ?? {},
    subtotal: cot.subtotal ?? null, descuento: cot.descuento ?? null, iva: cot.iva ?? null, total: cot.total ?? null,
    notas_internas: txt(cot.notas_internas),
  }
  const items = [...(cot.items ?? [])].sort(porOrden).map((it, i) => ({
    producto_id: it.producto_id ?? null, producto_nombre: it.producto_nombre ?? 'Concepto', imagen_url: it.imagen_url ?? null,
    configuracion_nombre: it.configuracion_nombre ?? null, medidas: it.medidas ?? null, medidas_cm: it.medidas_cm ?? null,
    isometrico_url: it.isometrico_url ?? null, textil_nombre: it.textil_nombre ?? null,
    precio_unitario: it.precio_unitario ?? 0, precio_cliente: it.precio_cliente ?? null,
    cantidad: Math.max(1, Math.round(num(it.cantidad)) || 1), descuento_pct: it.descuento_pct ?? 0, es_libre: !!it.es_libre,
    orientacion: it.orientacion ?? null, requisito_especial: it.requisito_especial ?? null,
    // El armado de Modulares es un dato interno del configurador: en la venta no tiene lugar.
    notas: it.notas && /"armado"/.test(it.notas) ? null : (it.notas ?? null),
    orden: i,
  }))
  return { cabecera, items }
}

// "Bouclé (B) · Crema" -> { catalogo, grado, color }.
export function telaDeTexto(t) {
  const m = /^(.+) \(([^)]+)\) · (.+)$/.exec(t ?? '')
  if (m) return { catalogo: m[1], grado: m[2], color: m[3] }
  const l = /^(.+) · (.+)$/.exec(t ?? '')
  return l ? { catalogo: l[1], grado: '', color: l[2] } : { catalogo: t ?? '', grado: '', color: '' }
}

// Todo lo que lleva la orden de producción. A propósito NO se copia ningún precio, descuento, IVA, total ni dato fiscal
// del cliente: la orden la ve el taller.
export function datosOrdenProduccion(venta, items) {
  const c = venta.cliente_datos ?? {}
  const filas = [...(items ?? [])].sort(porOrden).map((it) => {
    const t = telaDeTexto(it.textil_nombre)
    const cm = it.medidas_cm ?? {}
    return {
      esLibre: !!it.es_libre,
      producto: it.producto_nombre || 'Concepto',
      configuracion: it.configuracion_nombre || '',
      orientacion: it.orientacion || '',
      medidas: txt(it.medidas) ?? textoMedidas(cm),
      medidasCm: { ancho: cm.ancho ?? '', fondo: cm.fondo ?? '', alto: cm.alto ?? '' },
      cantidad: Math.max(1, Math.round(num(it.cantidad)) || 1),
      telaCatalogo: t.catalogo, telaGrado: t.grado, telaColor: t.color,
      requisito: txt(it.requisito_especial) ?? '',
      notas: it.notas && !/"armado"/.test(it.notas) ? it.notas.trim() : '',
      imagenUrl: it.imagen_url ?? null, isometricoUrl: it.isometrico_url ?? null, productoId: it.producto_id ?? null,
    }
  })
  return {
    folio: folioOrden(venta), folioVenta: folioVenta(venta),
    fechaVenta: venta.fecha_venta ?? null, fechaEntrega: venta.fecha_entrega ?? null,
    cliente: { nombre: txt(c.nombre) ?? txt(venta.cliente_nombre) ?? '', empresa: txt(c.empresa) ?? '', telefono: txt(c.telefono) ?? '', direccionEntrega: txt(c.direccion_entrega) ?? '' },
    proyecto: txt(venta.nombre_proyecto) ?? '',
    notasProduccion: txt(venta.notas_produccion) ?? '',
    piezas: filas.reduce((s, f) => s + (f.esLibre ? 0 : f.cantidad), 0),
    filas,
  }
}

// Texto de la tela de una línea del editor (misma forma que usa la cotización).
export const slug = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
