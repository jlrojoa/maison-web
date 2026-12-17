// src/admin/ventas/VentaEditor.jsx
//
// Capturar / editar una venta (pedido confirmado). Los muebles se editan con el mismo editor de las cotizaciones: se pueden
// quitar, sumar, duplicar, cambiar medida, tela, tono y color, y hasta agregar una tela o color nuevo al catálogo.
// De aquí sale la orden de producción (PDF sin precios).
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAdminAuth } from '../catalogo/AdminAuthContext'
import { useCatalogo } from '../cotizaciones/useCatalogo'
import LineaCard from '../cotizaciones/LineaCard'
import {
  CLIENTE_VACIO, LINEA_VACIA, ajustesIniciales, guardarCliente, itemDeLinea, leerAjustes, lineaDeItem, listarClientes, nuevaClave,
} from '../cotizaciones/api'
import { fmtMx, num, totales } from '../cotizaciones/calc'
import { abrirBlob, abrirPestanaEspera, descargarBlob } from '../../pages/configurador/cotizacionPdf/pdfActions'
import { compartirPdf, correoDeOrden, descargar } from './compartir'
import { folioOrden } from './logica'
import { ESTADOS_VENTA, borrarVenta, estadoVenta, folioVenta, guardarVenta, leerVenta, enviarVentaAlMaestro } from './api'
import '../cotizaciones/cotizaciones.css'

const Campo = ({ label, children, hint, style }) => (
  <div className="adm-field" style={{ marginBottom: 12, ...style }}>
    <label className="adm-label">{label}</label>
    {children}
    {hint ? <div className="adm-form-hint">{hint}</div> : null}
  </div>
)
const W = { width: '100%' }
const hoy = () => new Date().toISOString().slice(0, 10)

export default function VentaEditor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { email: adminEmail } = useAdminAuth()
  const cat = useCatalogo()

  const [cargando, setCargando] = useState(true)
  const [clientes, setClientes] = useState([])
  const [venta, setVenta] = useState(null)
  const [proyecto, setProyecto] = useState('')
  const [cliente, setCliente] = useState({ ...CLIENTE_VACIO })
  const [clienteId, setClienteId] = useState(null)
  const [ajustes, setAjustes] = useState(null)
  const [lineas, setLineas] = useState([])
  const [fechaVenta, setFechaVenta] = useState(hoy())
  const [fechaEntrega, setFechaEntrega] = useState('')
  const [estado, setEstado] = useState('nueva')
  const [notasProduccion, setNotasProduccion] = useState('')
  const [notasInternas, setNotasInternas] = useState('')
  const [sucio, setSucio] = useState(false)
  const [ocupado, setOcupado] = useState(null)
  const [aviso, setAviso] = useState(null)
  const avisoTimer = useRef(null)

  const mostrar = (texto, error = false) => {
    setAviso({ texto, error }); clearTimeout(avisoTimer.current)
    avisoTimer.current = setTimeout(() => setAviso(null), error ? 9000 : 3500)
  }

  useEffect(() => {
    let ignore = false
    ;(async () => {
      setCargando(true)
      try {
        const [fijos, cl] = await Promise.all([leerAjustes(), listarClientes()])
        if (ignore) return
        setClientes(cl)
        if (id) {
          const v = await leerVenta(id)
          if (ignore) return
          setVenta(v)
          setProyecto(v.nombre_proyecto ?? '')
          setCliente({ ...CLIENTE_VACIO, nombre: v.cliente_nombre ?? '', ...(v.cliente_datos ?? {}) })
          setClienteId(v.cliente_id ?? null)
          setAjustes({ ...ajustesIniciales(fijos), ...(v.ajustes ?? {}) })
          setLineas(v.items.map(lineaDeItem))
          setFechaVenta(v.fecha_venta ?? hoy()); setFechaEntrega(v.fecha_entrega ?? '')
          setEstado(v.estado); setNotasProduccion(v.notas_produccion ?? ''); setNotasInternas(v.notas_internas ?? '')
        } else {
          setAjustes(ajustesIniciales(fijos))
          setLineas([LINEA_VACIA()])
        }
        setSucio(false)
      } catch (err) { mostrar(`No se pudo cargar: ${err.message}`, true) } finally { if (!ignore) setCargando(false) }
    })()
    return () => { ignore = true }
  }, [id])

  useEffect(() => {
    if (!sucio) return undefined
    const f = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', f)
    return () => window.removeEventListener('beforeunload', f)
  }, [sucio])

  const t = useMemo(() => (ajustes ? totales(lineas, ajustes) : null), [lineas, ajustes])
  const marcar = (fn) => (...a) => { fn(...a); setSucio(true) }

  const cambiarLinea = marcar((key, patch) => setLineas((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l))))
  const quitarLinea = marcar((key) => setLineas((ls) => ls.filter((l) => l.key !== key)))
  const duplicarLinea = marcar((key) => setLineas((ls) => { const i = ls.findIndex((l) => l.key === key); const c = { ...ls[i], key: nuevaClave(), medidas_cm: { ...ls[i].medidas_cm } }; return [...ls.slice(0, i + 1), c, ...ls.slice(i + 1)] }))
  const moverLinea = marcar((key, d) => setLineas((ls) => { const i = ls.findIndex((l) => l.key === key); const j = i + d; if (j < 0 || j >= ls.length) return ls; const c = [...ls]; [c[i], c[j]] = [c[j], c[i]]; return c }))
  const setAj = marcar((k, v) => setAjustes((a) => ({ ...a, [k]: v })))
  const setCli = marcar((k, v) => setCliente((c) => ({ ...c, [k]: v })))

  const elegirCliente = marcar((cid) => {
    if (!cid) { setClienteId(null); return }
    const c = clientes.find((x) => x.id === cid)
    if (!c) return
    setClienteId(c.id)
    setCliente((prev) => ({ nombre: c.nombre ?? '', empresa: c.empresa ?? '', rfc: c.rfc ?? '', email: c.email ?? '', telefono: c.telefono ?? '', direccion: c.direccion ?? '', notas: c.notas ?? '', direccion_entrega: prev.direccion_entrega ?? '' }))
  })

  const guardarEnDirectorio = async () => {
    try {
      const { direccion_entrega, ...paraDirectorio } = cliente // eslint-disable-line no-unused-vars
      const guardado = await guardarCliente({ ...(clienteId ? { id: clienteId } : {}), ...paraDirectorio })
      setClientes(await listarClientes()); setClienteId(guardado.id)
      mostrar(clienteId ? 'Cliente actualizado en el directorio.' : 'Cliente guardado en el directorio.')
    } catch (err) { mostrar(err.message, true) }
  }

  const guardar = async () => {
    if (!cliente.nombre.trim()) return mostrar('Escribe el nombre del cliente.', true)
    if (!lineas.some((l) => (l.producto_nombre ?? '').trim())) return mostrar('Agrega al menos un mueble.', true)
    setOcupado('guardar')
    try {
      const lineasValidas = lineas.filter((l) => (l.producto_nombre ?? '').trim() || num(l.precio))
      const guardada = await guardarVenta({
        id: venta?.id, adminEmail, cotizacionId: venta?.cotizacion_id ?? null, proyecto, cliente, clienteId, ajustes, lineas: lineasValidas,
        fechaVenta, fechaEntrega, notasProduccion, notasInternas, estado,
      })
      const nueva = !venta?.id
      setVenta({ ...venta, ...guardada }); setSucio(false)
      // Una venta capturada a mano se manda sola a Producción (Maestro) la primera vez que se guarda, igual que las de Veka y Min.
      // Las que nacen de una cotización ya se mandaron al pasarla a Pedido. Si falla, queda el botón "Enviar al Maestro".
      let envio = ''
      if (nueva && guardada.estado !== 'cancelada') {
        try {
          const r = await enviarVentaAlMaestro(guardada.id)
          envio = r.error ? ` No se pudo enviar a Producción (${r.error}): usa "Enviar al Maestro".` : r.omitido ? ' El envío a Producción está apagado.' : ' Enviada a Producción.'
        } catch { envio = ' No se pudo enviar a Producción: usa "Enviar al Maestro".' }
      }
      mostrar(`Venta ${folioVenta(guardada)} guardada.${envio}`, envio.includes('No se pudo'))
      if (!id) navigate(`/admin/ventas/${guardada.id}`, { replace: true })
      else setLineas(lineasValidas)
    } catch (err) { mostrar(`No se pudo guardar: ${err.message}`, true) } finally { setOcupado(null) }
  }

  const alMaestro = async () => {
    if (!venta) return
    setOcupado('maestro')
    try {
      const r = await enviarVentaAlMaestro(venta.id)
      if (r.error) mostrar(`No se pudo enviar al Maestro: ${r.error}`, true)
      else if (r.omitido) mostrar('El envío al Maestro está apagado: faltan sus claves en Vercel.', true)
      else mostrar('Enviada al Maestro. Si ya estaba, no se duplica.')
    } catch (e) { mostrar(`No se pudo enviar al Maestro: ${e.message}`, true) }
    finally { setOcupado(null) }
  }
  const orden = async (accion) => {
    const win = accion === 'pdf' ? abrirPestanaEspera() : null
    setOcupado(accion)
    try {
      const validas = lineas.filter((l) => (l.producto_nombre ?? '').trim())
      const items = validas.map((l, i) => itemDeLinea(l, i, null))
      const { generarOrdenPdf } = await import('./generarOrdenPdf')
      const { blob, nombre } = await generarOrdenPdf({
        venta: { folio: venta?.folio, cliente_datos: cliente, cliente_nombre: cliente.nombre, nombre_proyecto: proyecto, fecha_venta: fechaVenta, fecha_entrega: fechaEntrega || null, notas_produccion: notasProduccion },
        items,
      })
      const datos = { folio: folioOrden({ folio: venta?.folio }), proyecto, cliente: cliente.nombre, piezas: validas.reduce((n, l) => n + (l.es_libre ? 0 : (parseInt(l.cantidad, 10) || 1)), 0), fechaEntrega: fechaEntrega || '' }
      if (accion === 'pdf') abrirBlob(blob, win)
      else if (accion === 'compartir') {
        const r = await compartirPdf(blob, nombre, datos)
        if (r === 'descargado') mostrar('Se descargó el PDF. Compártelo desde tu computadora (WhatsApp Web o correo).')
        else if (r === 'compartido') mostrar('Orden compartida.')
      } else if (accion === 'correo') {
        descargar(blob, nombre)
        window.location.href = correoDeOrden(datos)
        mostrar('Se abrió tu correo y se descargó el PDF: adjúntalo y envía.')
      } else descargarBlob(blob, nombre)
    } catch (err) { win?.close(); mostrar(`No se pudo generar la orden: ${err.message}`, true) } finally { setOcupado(null) }
  }

  const eliminar = async () => {
    if (!window.confirm(`¿Eliminar la venta ${folioVenta(venta)}? No se puede deshacer.`)) return
    try { await borrarVenta(venta.id); setSucio(false); navigate('/admin/ventas', { replace: true }) } catch (err) { mostrar(err.message, true) }
  }

  if (cargando || !ajustes || !cat.listo) return <div className="adm-content"><div className="adm-empty-note">Cargando…</div></div>
  const est = estadoVenta({ estado })

  return (
    <div>
      <div className="adm-topbar">
        <div>
          <div className="adm-page-title">{venta ? `Venta ${folioVenta(venta)}` : 'Nueva venta'}</div>
          <div className="adm-breadcrumb"><Link to="/admin/ventas" style={{ color: 'inherit' }}>Ventas</Link> › {venta ? (cliente.nombre || 'Sin cliente') : 'Nueva'}
            {venta && <span className="cz-estado" style={{ color: est.color, background: est.bg, marginLeft: 10 }}>{est.label}</span>}
            {sucio && <span className="cz-sucio">· cambios sin guardar</span>}
          </div>
        </div>
      </div>
      {aviso && <div className={`cz-aviso ${aviso.error ? 'cz-aviso-error' : ''}`} role="status">{aviso.texto}</div>}

      <div className="adm-content cz-layout">
        <div className="cz-main">
          {venta?.cotizacion_id && (
            <div className="cz-banner">
              Esta venta nació de una cotización. Lo que cambies aquí no modifica la cotización.{' '}
              <Link to={`/admin/cotizaciones/${venta.cotizacion_id}`} className="cz-link">Ver la cotización</Link>
            </div>
          )}

          <div className="adm-card">
            <div className="adm-card-title">Cliente y entrega</div>
            <div className="adm-card-sub">Elige un cliente del directorio o escríbelo; los datos se guardan en esta venta.</div>
            <div className="adm-field-row">
              <Campo label="Proyecto o referencia"><input className="adm-input" style={W} value={proyecto} onChange={(e) => { setProyecto(e.target.value); setSucio(true) }} placeholder="Ej. Sala y recámara principal" /></Campo>
              <Campo label="Cliente del directorio">
                <select className="adm-select" style={{ ...W, minWidth: 0 }} value={clienteId ?? ''} onChange={(e) => elegirCliente(e.target.value)}>
                  <option value="">— Escribir manualmente —</option>
                  {clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}{c.empresa ? ` · ${c.empresa}` : ''}</option>)}
                </select>
              </Campo>
            </div>
            <div className="adm-field-row">
              <Campo label="Nombre"><input className="adm-input" style={W} value={cliente.nombre} onChange={(e) => setCli('nombre', e.target.value)} /></Campo>
              <Campo label="Empresa"><input className="adm-input" style={W} value={cliente.empresa} onChange={(e) => setCli('empresa', e.target.value)} /></Campo>
              <Campo label="RFC"><input className="adm-input" style={W} value={cliente.rfc} onChange={(e) => setCli('rfc', e.target.value)} /></Campo>
            </div>
            <div className="adm-field-row">
              <Campo label="Correo"><input className="adm-input" style={W} type="email" value={cliente.email} onChange={(e) => setCli('email', e.target.value)} /></Campo>
              <Campo label="Teléfono"><input className="adm-input" style={W} value={cliente.telefono} onChange={(e) => setCli('telefono', e.target.value)} /></Campo>
            </div>
            <div className="adm-field-row">
              <Campo label="Dirección del cliente"><input className="adm-input" style={W} value={cliente.direccion} onChange={(e) => setCli('direccion', e.target.value)} /></Campo>
              <Campo label="Dirección de entrega" hint="Sale en la orden de producción."><input className="adm-input" style={W} value={cliente.direccion_entrega ?? ''} onChange={(e) => setCli('direccion_entrega', e.target.value)} /></Campo>
            </div>
            <div className="adm-field-row">
              <Campo label="Fecha de la venta"><input className="adm-input" style={W} type="date" value={fechaVenta} onChange={(e) => { setFechaVenta(e.target.value); setSucio(true) }} /></Campo>
              <Campo label="Fecha de entrega"><input className="adm-input" style={W} type="date" value={fechaEntrega} onChange={(e) => { setFechaEntrega(e.target.value); setSucio(true) }} /></Campo>
              <Campo label="Estado">
                <select className="adm-select" style={{ ...W, minWidth: 0 }} value={estado} onChange={(e) => { setEstado(e.target.value); setSucio(true) }}>
                  {ESTADOS_VENTA.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
                </select>
              </Campo>
            </div>
            <button type="button" className="adm-btn-sm" onClick={guardarEnDirectorio} disabled={!cliente.nombre.trim()}>{clienteId ? 'Actualizar en el directorio' : 'Guardar en el directorio de clientes'}</button>
          </div>

          <div className="adm-card" style={{ background: 'transparent', border: 'none', padding: 0 }}>
            <div className="cz-seccion-titulo">Muebles y conceptos</div>
            {lineas.length === 0 && <div className="adm-empty-note">Aún no hay muebles en esta venta.</div>}
            {lineas.map((l, i) => (
              <LineaCard key={l.key} linea={l} index={i} total={lineas.length} cat={cat}
                onChange={(p) => cambiarLinea(l.key, p)} onDelete={() => quitarLinea(l.key)} onDuplicate={() => duplicarLinea(l.key)} onMove={(d) => moverLinea(l.key, d)} />
            ))}
            <div className="cz-fila-botones" style={{ marginTop: 8 }}>
              <button type="button" className="adm-btn adm-btn-dark" onClick={marcar(() => setLineas((ls) => [...ls, LINEA_VACIA()]))}>+ Agregar mueble del catálogo</button>
              <button type="button" className="adm-btn" onClick={marcar(() => setLineas((ls) => [...ls, { ...LINEA_VACIA(), es_libre: true }]))}>+ Concepto libre (flete, instalación, a la medida…)</button>
            </div>
          </div>

          <div className="adm-card">
            <div className="adm-card-title">Producción y precios</div>
            <div className="adm-card-sub">Las notas de producción salen en la orden de producción; las internas no.</div>
            <Campo label="Notas de producción (salen en la orden)"><textarea className="adm-textarea" style={{ minHeight: 70 }} value={notasProduccion} onChange={(e) => { setNotasProduccion(e.target.value); setSucio(true) }} placeholder="Ej. Entregar con plástico. Revisar el brazo derecho antes de tapizar." /></Campo>
            <Campo label="Notas internas (NO salen en la orden)"><textarea className="adm-textarea" style={{ minHeight: 56 }} value={notasInternas} onChange={(e) => { setNotasInternas(e.target.value); setSucio(true) }} /></Campo>
            <div className="adm-field-row">
              <Campo label="Descuento general %"><input className="adm-input" style={W} type="number" min="0" max="100" step="0.5" value={ajustes.descuento_pct} onChange={(e) => setAj('descuento_pct', e.target.value)} /></Campo>
              <Campo label="Descuento general en pesos"><input className="adm-input" style={W} type="number" min="0" step="1" value={ajustes.descuento_monto} onChange={(e) => setAj('descuento_monto', e.target.value)} /></Campo>
              <Campo label="IVA">
                <select className="adm-select" style={{ ...W, minWidth: 0 }} value={ajustes.iva_modo} onChange={(e) => setAj('iva_modo', e.target.value)}>
                  <option value="ninguno">No mostrar IVA</option>
                  <option value="sumar">Sumar IVA al subtotal</option>
                  <option value="incluido">Precios ya incluyen IVA</option>
                </select>
              </Campo>
              {ajustes.iva_modo !== 'ninguno' && <Campo label="IVA %"><input className="adm-input" style={W} type="number" min="0" step="0.5" value={ajustes.iva_pct} onChange={(e) => setAj('iva_pct', e.target.value)} /></Campo>}
            </div>
          </div>
        </div>

        <aside className="cz-side">
          <div className="adm-card cz-resumen">
            <div className="adm-card-title" style={{ marginBottom: 12 }}>Resumen de la venta</div>
            <div className="cz-tot"><span>Subtotal</span><b>{fmtMx(t.subtotal)}</b></div>
            {t.descuento > 0 && <div className="cz-tot"><span>Descuento</span><b>− {fmtMx(t.descuento)}</b></div>}
            {ajustes.iva_modo === 'sumar' && <div className="cz-tot"><span>IVA {num(ajustes.iva_pct)}%</span><b>{fmtMx(t.iva)}</b></div>}
            {ajustes.iva_modo === 'incluido' && <div className="cz-tot cz-tenue"><span>IVA incluido {num(ajustes.iva_pct)}%</span><b>{fmtMx(t.iva)}</b></div>}
            <div className="cz-tot cz-gran"><span>Total</span><b>{fmtMx(t.total)}</b></div>

            <div className="cz-acciones">
              <button type="button" className="adm-btn adm-btn-dark" disabled={!!ocupado} onClick={guardar}>{ocupado === 'guardar' ? 'Guardando…' : (venta ? 'Guardar cambios' : 'Guardar venta')}</button>
              <button type="button" className="adm-btn" disabled={!!ocupado} onClick={() => orden('pdf')}>{ocupado === 'pdf' ? 'Generando…' : 'Orden de producción (vista previa)'}</button>
              <button type="button" className="adm-btn" disabled={!!ocupado} onClick={() => orden('descargar')}>{ocupado === 'descargar' ? 'Generando…' : 'Descargar orden de producción'}</button>
              <button type="button" className="adm-btn" disabled={!!ocupado} onClick={() => orden('compartir')}>{ocupado === 'compartir' ? 'Preparando…' : 'Compartir orden'}</button>
              <button type="button" className="adm-btn" disabled={!!ocupado} onClick={() => orden('correo')}>{ocupado === 'correo' ? 'Preparando…' : 'Enviar por correo'}</button>
              {venta && <button type="button" className="adm-btn" disabled={!!ocupado} onClick={alMaestro} title="Manda esta venta guardada a Producción (Maestro). Se manda una sola vez.">{ocupado === 'maestro' ? 'Enviando…' : 'Enviar al Maestro'}</button>}
            </div>
            <div className="adm-form-hint" style={{ marginTop: 8 }}>La orden de producción no lleva precios. Usa lo que está en pantalla, aunque no hayas guardado.</div>

            {venta && (
              <div className="cz-fila-botones" style={{ marginTop: 14 }}>
                {venta.cotizacion_id && <Link to={`/admin/cotizaciones/${venta.cotizacion_id}`} className="adm-btn-sm">Ver cotización</Link>}
                <button type="button" className="adm-btn-sm cz-peligro" onClick={eliminar}>Eliminar</button>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
