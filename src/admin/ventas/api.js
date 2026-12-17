// src/admin/ventas/api.js
//
// Lectura y escritura de ventas del admin (tablas ventas + venta_items, ver supabase/migrations/20261217000000_ventas.sql).
// Las líneas usan el mismo formato que las de las cotizaciones, así el editor de muebles, telas y colores es el mismo.
import { supabase } from '../../lib/supabase'
import { cambiarEstado, itemDeLinea, leerCotizacion } from '../cotizaciones/api'
import { num, totales } from '../cotizaciones/calc'
import { ventaDesdeCotizacion } from './logica'

export * from './logica'

export async function listarVentas() {
  const { data, error } = await supabase.from('ventas')
    .select('id, folio, cotizacion_id, cliente_nombre, cliente_datos, nombre_proyecto, estado, fecha_venta, fecha_entrega, total, created_at, items:venta_items(id, cantidad, es_libre)')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function leerVenta(id) {
  const { data, error } = await supabase.from('ventas').select('*, items:venta_items(*)').eq('id', id).single()
  if (error) throw error
  data.items = [...(data.items ?? [])].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0) || new Date(a.created_at) - new Date(b.created_at))
  return data
}

// ¿Esta cotización ya se convirtió en venta? (para no duplicarla por error)
export async function ventaDeCotizacion(cotizacionId) {
  const { data } = await supabase.from('ventas').select('id, folio, estado').eq('cotizacion_id', cotizacionId).order('created_at').limit(1)
  return data?.[0] ?? null
}

const itemDeVenta = (l, i, ventaId) => {
  const { cotizacion_id, ...resto } = itemDeLinea(l, i, ventaId) // eslint-disable-line no-unused-vars
  return { ...resto, venta_id: ventaId }
}
const textoOrNull = (v) => (typeof v === 'string' ? (v.trim() || null) : v ?? null)

const camposDeVenta = ({ proyecto, cliente, clienteId, ajustes, lineas, fechaVenta, fechaEntrega, notasProduccion, notasInternas, estado }) => {
  const t = totales(lineas, ajustes)
  return {
    nombre_proyecto: textoOrNull(proyecto), cliente_id: clienteId ?? null, cliente_datos: cliente, cliente_nombre: textoOrNull(cliente?.nombre),
    ajustes, subtotal: t.subtotal, descuento: t.descuento, iva: t.iva, total: t.total,
    fecha_venta: fechaVenta || new Date().toISOString().slice(0, 10), fecha_entrega: fechaEntrega || null,
    notas_produccion: textoOrNull(notasProduccion), notas_internas: textoOrNull(notasInternas),
    ...(estado ? { estado } : {}), updated_at: new Date().toISOString(),
  }
}

// Guarda (inserta o actualiza) una venta con sus líneas. Mismo orden que en las cotizaciones para no perder nada si algo
// falla a medias: primero se insertan las líneas nuevas, luego se retiran las anteriores y al final el encabezado.
export async function guardarVenta({ id, adminEmail, ...datos }) {
  const campos = camposDeVenta(datos)
  const { lineas } = datos
  if (id) {
    const { data: previas, error: e1 } = await supabase.from('venta_items').select('id').eq('venta_id', id)
    if (e1) throw e1
    if (lineas.length) {
      const { data: nuevas, error: e2 } = await supabase.from('venta_items').insert(lineas.map((l, i) => itemDeVenta(l, i, id))).select('id')
      if (e2) throw e2
      if (previas.length) {
        const { error: e3 } = await supabase.from('venta_items').delete().in('id', previas.map((r) => r.id))
        if (e3) { await supabase.from('venta_items').delete().in('id', nuevas.map((r) => r.id)); throw e3 }
      }
    } else if (previas.length) {
      const { error: e3 } = await supabase.from('venta_items').delete().in('id', previas.map((r) => r.id))
      if (e3) throw e3
    }
    const { data, error } = await supabase.from('ventas').update(campos).eq('id', id).select().single()
    if (error) throw error
    return data
  }
  const { data, error } = await supabase.from('ventas').insert({ ...campos, creado_por: adminEmail ?? null, cotizacion_id: datos.cotizacionId ?? null }).select().single()
  if (error) throw error
  if (lineas.length) {
    const { error: ei } = await supabase.from('venta_items').insert(lineas.map((l, i) => itemDeVenta(l, i, data.id)))
    if (ei) { await supabase.from('ventas').delete().eq('id', data.id); throw ei }
  }
  return data
}

// Botón "Convertir en venta": copia la cotización a una venta editable y marca la cotización como Pedido.
// La cotización no se toca más: lo que se cambie en la venta no altera lo que se cotizó.
export async function convertirEnVenta(cotizacionId, adminEmail) {
  const cot = await leerCotizacion(cotizacionId)
  const { cabecera, items } = ventaDesdeCotizacion(cot)
  const { data: venta, error } = await supabase.from('ventas').insert({ ...cabecera, creado_por: adminEmail ?? null }).select().single()
  if (error) throw error
  if (items.length) {
    const { error: ei } = await supabase.from('venta_items').insert(items.map((it) => ({ ...it, venta_id: venta.id })))
    if (ei) { await supabase.from('ventas').delete().eq('id', venta.id); throw ei }
  }
  if (cot.status !== 'orden') { try { await cambiarEstado(cot, 'orden') } catch (e) { console.warn('[ventas] la venta se creó, pero no se pudo marcar la cotización como Pedido:', e?.message) } }
  return venta
}

export async function cambiarEstadoVenta(id, estado) {
  const { data, error } = await supabase.from('ventas').update({ estado, updated_at: new Date().toISOString() }).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function borrarVenta(id) {
  const { error } = await supabase.from('ventas').delete().eq('id', id) // las líneas se borran solas (ON DELETE CASCADE)
  if (error) throw error
}

export { num }

// Manda la venta al Maestro (Producción). Se manda una sola vez: el Maestro no duplica el mismo folio.
// Devuelve { ok } | { omitido: true } (envío apagado: faltan las claves) | { error }.
export async function enviarVentaAlMaestro(id) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session?.access_token) return { error: 'Tu sesión venció. Entra de nuevo.' }
  const r = await fetch('/api/pedido-al-maestro', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ id, tipo: 'venta' }) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) return { error: j.error || `Error ${r.status}` }
  return j
}
