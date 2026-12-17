// src/admin/cotizaciones/telasAdmin.js
//
// Agregar una tela o un color al catálogo desde el editor de una cotización o venta, sin ir al admin de telas.
// Escribe en las mismas tablas (telas, tela_colores, tela_grados) que usa el configurador, así lo que se agrega aquí
// aparece en todo el sitio. Solo puede el admin (las políticas RLS ya lo exigen).
import { supabase } from '../../lib/supabase'
import { slug } from '../ventas/logica'

export async function listarGrados() {
  const { data } = await supabase.from('tela_grados').select('codigo, nombre, orden').eq('activo', true).order('orden')
  return data ?? []
}

const sufijo = () => Math.random().toString(36).slice(2, 6)

// Inserta tolerando que el slug ya exista (es único): si choca, reintenta una vez con un sufijo.
async function insertarConSlug(tabla, fila, base) {
  let r = await supabase.from(tabla).insert({ ...fila, slug: base }).select().single()
  if (r.error && /slug/i.test(r.error.message ?? '')) r = await supabase.from(tabla).insert({ ...fila, slug: `${base}-${sufijo()}` }).select().single()
  if (r.error) throw r.error
  return r.data
}

// { telaId } agrega un color a una tela existente; sin telaId crea la tela (con su categoría) y su primer color.
export async function agregarTelaOColor({ telaId, telaNombre, grado, colorNombre, hex }) {
  const color = (colorNombre ?? '').trim()
  if (!color) throw new Error('Escribe el nombre del color.')
  let tela = null
  if (telaId) {
    const { data, error } = await supabase.from('telas').select('id, nombre, grado').eq('id', telaId).single()
    if (error) throw error
    tela = data
  } else {
    const nombre = (telaNombre ?? '').trim()
    const g = (grado ?? '').trim().toUpperCase()
    if (!nombre) throw new Error('Escribe el nombre de la tela (catálogo).')
    if (!g) throw new Error('Elige o escribe la categoría de la tela.')
    const existentes = await listarGrados()
    if (!existentes.some((x) => x.codigo === g)) {
      const orden = (existentes.reduce((m, x) => Math.max(m, x.orden ?? 0), 0)) + 1
      const { error } = await supabase.from('tela_grados').insert({ codigo: g, nombre: `${g} — Nueva`, orden, activo: true })
      if (error) throw error
    }
    const { count } = await supabase.from('telas').select('id', { count: 'exact', head: true })
    tela = await insertarConSlug('telas', { nombre, grado: g, activo: true, orden: (count ?? 0) + 1 }, slug(`${nombre}-${g}`))
  }
  const { count: nColores } = await supabase.from('tela_colores').select('id', { count: 'exact', head: true }).eq('tela_id', tela.id)
  const fila = await insertarConSlug('tela_colores', {
    tela_id: tela.id, nombre: color, codigo_hex: /^#[0-9a-f]{6}$/i.test(hex ?? '') ? hex : null, activo: true, orden: (nColores ?? 0) + 1, es_portada: false,
  }, slug(`${tela.nombre}-${tela.grado}-${color}`))
  return { tela, color: fila }
}
