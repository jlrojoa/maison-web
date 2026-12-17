// src/admin/ventas/generarOrdenPdf.js
//
// Arma la orden de producción (sin precios) de una venta, guardada o en edición, y la renderiza. Las imágenes se bajan y
// convierten a JPEG; si alguna falla, el PDF sale igual con un recuadro neutro.
import { createElement } from 'react'
import { pdf } from '@react-pdf/renderer'
import { supabase } from '../../lib/supabase'
import { fichaTela, imagenParaPdf, fotoProducto } from '../../pages/configurador/cotizacionPdf/imagenesPdf'
import { debeEspejar } from '../cotizaciones/orientacion'
import { datosOrdenProduccion } from './logica'

// Las vistas de planta (public/plantas) ya traen sus cotas y texto: nunca se voltean y se marcan para no encimarles otras cotas.
async function imagenIso(url, espejo) {
  const planta = typeof url === 'string' && url.includes('/plantas/')
  const img = await imagenParaPdf(url, planta ? 1600 : 800, planta ? false : espejo)
  return img && planta ? { ...img, planta: true } : img
}

// `venta` = encabezado (cliente_datos, fechas, notas) y `items` = filas de venta_items o líneas del editor ya convertidas.
export async function generarOrdenPdf({ venta, items }) {
  const op = datosOrdenProduccion(venta, items)
  const { default: OrdenProduccionPdf } = await import('./OrdenProduccionPdf')
  const ids = [...new Set(op.filas.map((f) => f.productoId).filter(Boolean))]
  let productos = []
  if (ids.length) { try { productos = (await supabase.from('productos').select('id, nombre, categoria:categorias(nombre)').in('id', ids)).data ?? [] } catch { /* sin categoría: no se voltea */ } }
  const filas = await Promise.all(op.filas.map(async (f) => {
    const espejo = debeEspejar({ producto_id: f.productoId, orientacion: f.orientacion }, productos)
    const [foto, iso, tela] = await Promise.all([
      f.imagenUrl ? imagenParaPdf(f.imagenUrl, 1000, espejo) : (f.esLibre || !f.productoId ? null : fotoProducto(null, f.productoId, espejo)),
      imagenIso(f.isometricoUrl, espejo),
      f.telaCatalogo ? fichaTela({ catalogo: f.telaCatalogo, grado: f.telaGrado, color: f.telaColor }) : null,
    ])
    return { ...f, foto, iso, tela }
  }))
  const blob = await pdf(createElement(OrdenProduccionPdf, { data: { ...op, filas } })).toBlob()
  return { blob, nombre: `orden-de-produccion-${op.folio}.pdf` }
}
