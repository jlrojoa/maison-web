// src/admin/ventas/Ventas.jsx
//
// Lista de ventas (pedidos confirmados): búsqueda, filtro por estado, cambio de estado y la orden de producción (sin
// precios) a un clic. Las ventas se crean con "+ Nueva venta" o con el botón "Convertir en venta" de una cotización.
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ESTADOS_VENTA, borrarVenta, cambiarEstadoVenta, estadoVenta, folioVenta, leerVenta, listarVentas } from './api'
import { fmtMx } from '../cotizaciones/calc'
import { abrirBlob, abrirPestanaEspera } from '../../pages/configurador/cotizacionPdf/pdfActions'
import '../cotizaciones/cotizaciones.css'

const fecha = (d) => (d ? new Date(`${String(d).slice(0, 10)}T12:00:00`).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }) : '—')
const clienteDe = (v) => v.cliente_datos?.nombre || v.cliente_nombre || ''

export default function Ventas() {
  const [filas, setFilas] = useState(null)
  const [error, setError] = useState(null)
  const [q, setQ] = useState('')
  const [estado, setEstado] = useState('')
  const [ocupada, setOcupada] = useState(null)

  const cargar = async () => {
    try { setFilas(await listarVentas()); setError(null) } catch (err) { setError(err.message); setFilas([]) }
  }
  useEffect(() => { cargar() }, [])

  const visibles = useMemo(() => (filas ?? []).filter((v) => {
    if (estado && v.estado !== estado) return false
    if (!q.trim()) return true
    const texto = `${folioVenta(v)} ${v.nombre_proyecto ?? ''} ${clienteDe(v)}`.toLowerCase()
    return q.toLowerCase().split(/\s+/).every((p) => texto.includes(p))
  }), [filas, q, estado])

  const resumen = useMemo(() => {
    const todas = filas ?? []
    const vivas = todas.filter((v) => v.estado !== 'entregada' && v.estado !== 'cancelada')
    return {
      activas: vivas.length,
      produccion: todas.filter((v) => v.estado === 'en_produccion').length,
      porEntregar: todas.filter((v) => v.estado === 'lista' || v.estado === 'enviada').length,
      monto: vivas.reduce((s, v) => s + Number(v.total ?? 0), 0),
    }
  }, [filas])

  const orden = async (v) => {
    const win = abrirPestanaEspera()
    setOcupada(v.id)
    try {
      const full = await leerVenta(v.id)
      const { generarOrdenPdf } = await import('./generarOrdenPdf')
      const { blob } = await generarOrdenPdf({ venta: full, items: full.items })
      abrirBlob(blob, win)
    } catch (err) { win?.close(); alert(`No se pudo generar la orden: ${err.message}`) } finally { setOcupada(null) }
  }
  const cambiar = async (v, nuevo) => { try { await cambiarEstadoVenta(v.id, nuevo); cargar() } catch (err) { alert(err.message) } }
  const eliminar = async (v) => {
    if (!window.confirm(`¿Eliminar la venta ${folioVenta(v)}${clienteDe(v) ? ` de ${clienteDe(v)}` : ''}? No se puede deshacer.`)) return
    try { await borrarVenta(v.id); cargar() } catch (err) { alert(err.message) }
  }

  return (
    <div>
      <div className="adm-topbar">
        <div><div className="adm-page-title">Ventas</div><div className="adm-breadcrumb">Pedidos confirmados y su orden de producción</div></div>
        <div className="adm-topbar-actions">
          <Link to="/admin/cotizaciones" className="adm-btn">Cotizaciones</Link>
          <Link to="/admin/ventas/nueva" className="adm-btn adm-btn-dark">+ Nueva venta</Link>
        </div>
      </div>
      <div className="adm-content">
        <div className="adm-stat-grid" style={{ marginBottom: 20 }}>
          <div className="adm-stat-card"><div className="adm-stat-num">{resumen.activas}</div><div className="adm-stat-label">Ventas activas</div></div>
          <div className="adm-stat-card"><div className="adm-stat-num">{resumen.produccion}</div><div className="adm-stat-label">En producción</div></div>
          <div className="adm-stat-card"><div className="adm-stat-num">{resumen.porEntregar}</div><div className="adm-stat-label">Listas o enviadas</div></div>
          <div className="adm-stat-card"><div className="adm-stat-num">{fmtMx(resumen.monto)}</div><div className="adm-stat-label">Monto de ventas activas</div></div>
        </div>

        <div className="adm-card">
          <div className="cz-filtros">
            <input className="adm-input" style={{ flex: 1, minWidth: 200 }} placeholder="Buscar por folio, proyecto o cliente…" value={q} onChange={(e) => setQ(e.target.value)} />
            <select className="adm-select" style={{ minWidth: 160 }} value={estado} onChange={(e) => setEstado(e.target.value)}>
              <option value="">Todos los estados</option>
              {ESTADOS_VENTA.map((e) => <option key={e.key} value={e.key}>{e.label}</option>)}
            </select>
          </div>
          {error && <div className="cz-aviso cz-aviso-error">No se pudieron leer las ventas: {error}</div>}
          {filas === null ? <div className="adm-empty-note">Cargando…</div> : visibles.length === 0 ? (
            <div className="adm-empty-note">{filas.length === 0 ? 'Todavía no hay ventas. Captura la primera con “+ Nueva venta” o convierte una cotización.' : 'Ninguna venta coincide con los filtros.'}</div>
          ) : (
            <table className="adm-table cz-tabla">
              <thead><tr><th>Venta</th><th>Cliente</th><th>Muebles</th><th>Entrega</th><th>Estado</th><th style={{ textAlign: 'right' }}>Total</th><th /></tr></thead>
              <tbody>
                {visibles.map((v) => {
                  const e = estadoVenta(v)
                  const piezas = (v.items ?? []).filter((i) => !i.es_libre).reduce((s, i) => s + (i.cantidad ?? 1), 0)
                  return (
                    <tr key={v.id}>
                      <td><Link to={`/admin/ventas/${v.id}`} className="cz-folio">{folioVenta(v)}</Link><div className="adm-form-hint">{fecha(v.fecha_venta)}</div></td>
                      <td>{clienteDe(v) || <span style={{ color: '#9CA3AF' }}>Sin cliente</span>}{v.nombre_proyecto ? <div className="adm-form-hint">{v.nombre_proyecto}</div> : null}</td>
                      <td>{piezas} {piezas === 1 ? 'pieza' : 'piezas'}</td>
                      <td>{fecha(v.fecha_entrega)}</td>
                      <td>
                        <select className="adm-select" style={{ minWidth: 0, color: e.color, background: e.bg, fontWeight: 600 }} value={v.estado} onChange={(ev) => cambiar(v, ev.target.value)}>
                          {ESTADOS_VENTA.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
                        </select>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>{fmtMx(v.total)}</td>
                      <td>
                        <div className="adm-cell-actions">
                          <Link to={`/admin/ventas/${v.id}`} className="adm-btn-sm">Editar</Link>
                          <button type="button" className="adm-btn-sm" disabled={ocupada === v.id} onClick={() => orden(v)}>{ocupada === v.id ? '…' : 'Orden de producción'}</button>
                          <button type="button" className="adm-btn-sm cz-peligro" onClick={() => eliminar(v)}>Eliminar</button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
