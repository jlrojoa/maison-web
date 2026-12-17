// src/admin/plantas/Plantas.jsx
//
// Editor de vistas de planta (isométricos desde arriba). Cada tipo arranca con sus medidas y conteos estándar; todo se
// puede cambiar (largo, fondo, número de asientos y de respaldos, ancho del chaise, brazos…) y se descarga como imagen.
import { useMemo, useState } from 'react'
import { ESTANDAR, PRESETS, TIPOS, normalizar, plantaSvg } from './planta'
import '../cotizaciones/cotizaciones.css'

const Campo = ({ label, hint, children, style }) => (
  <div className="adm-field" style={{ marginBottom: 12, ...style }}>
    <label className="adm-label">{label}</label>
    {children}
    {hint ? <div className="adm-form-hint">{hint}</div> : null}
  </div>
)
const W = { width: '100%' }

// Un número en metros: vacío = estándar.
function Num({ valor, onChange, placeholder, step = 0.05, min = 0 }) {
  return <input className="adm-input" style={W} type="number" inputMode="decimal" min={min} step={step} value={valor ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value === '' ? undefined : e.target.value)} />
}

function aImagen(svg, nombre, tipo) {
  if (tipo === 'svg') {
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
    descargar(url, `${nombre}.svg`); return
  }
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  const img = new Image()
  img.onload = () => {
    const esc = 2
    const c = document.createElement('canvas'); c.width = img.width * esc; c.height = img.height * esc
    const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height)
    c.toBlob((b) => { descargar(URL.createObjectURL(b), `${nombre}.png`); URL.revokeObjectURL(url) }, 'image/png')
  }
  img.src = url
}
function descargar(url, nombre) { const a = document.createElement('a'); a.href = url; a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(url), 2000) }

export default function Plantas() {
  const [cfg, setCfg] = useState({ ...PRESETS[2].cfg })
  const [preset, setPreset] = useState('gran')
  const c = useMemo(() => normalizar(cfg), [cfg])
  const svg = useMemo(() => plantaSvg(cfg), [cfg])
  const set = (k, v) => { setCfg((x) => ({ ...x, [k]: v })); setPreset('') }
  const nombre = `planta-${c.tipo}-${c.largo.toFixed(2)}${c.tipo === 'sofa' ? '' : `x${c.fondoTotal.toFixed(2)}`}`
  const esChaise = c.tipo === 'chaise', esEscuadra = c.tipo === 'escuadra', esSofa = c.tipo === 'sofa'

  const elegirPreset = (id) => { const p = PRESETS.find((x) => x.id === id); if (p) { setCfg({ ...p.cfg }); setPreset(id) } }
  const cambiarTipo = (tipo) => { setCfg({ ...ESTANDAR[tipo] }); setPreset('') }
  const estandar = () => { const p = PRESETS.find((x) => x.id === preset); setCfg({ ...(p ? p.cfg : ESTANDAR[c.tipo]) }) }

  return (
    <div>
      <div className="adm-topbar">
        <div><div className="adm-page-title">Vistas de planta</div><div className="adm-breadcrumb">Dibuja el isométrico desde arriba de cada configuración y descárgalo</div></div>
      </div>
      <div className="adm-content">
        <div className="adm-card">
          <div className="adm-card-title" style={{ marginBottom: 10 }}>Vista previa</div>
          <div data-testid="vista" style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: 8, display: 'flex', justifyContent: 'center' }} dangerouslySetInnerHTML={{ __html: svg.replace(/width="\d+" height="\d+"/, 'style="max-width:100%;max-height:520px;width:auto;height:auto"') }} />
          <div className="cz-fila-botones" style={{ marginTop: 12 }}>
            <button type="button" className="adm-btn adm-btn-dark" onClick={() => aImagen(svg, nombre, 'png')}>Descargar imagen (PNG)</button>
            <button type="button" className="adm-btn" onClick={() => aImagen(svg, nombre, 'svg')}>Descargar vectorial (SVG)</button>
          </div>
        </div>
          <div className="adm-card">
            <div className="adm-card-title">Configuración</div>
            <div className="adm-card-sub">Elige un modelo estándar y cambia lo que haga falta. Lo que dejes vacío usa el estándar.</div>
            <div className="adm-field-row">
              <Campo label="Empezar desde">
                <select className="adm-select" style={{ ...W, minWidth: 0 }} value={preset} onChange={(e) => elegirPreset(e.target.value)}>
                  <option value="">— Personalizado —</option>
                  {PRESETS.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                </select>
              </Campo>
              <Campo label="Tipo">
                <select className="adm-select" style={{ ...W, minWidth: 0 }} value={c.tipo} onChange={(e) => cambiarTipo(e.target.value)}>
                  {TIPOS.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
                </select>
              </Campo>
            </div>

            <div className="adm-field-row">
              <Campo label="Largo total (m)"><Num valor={cfg.largo} onChange={(v) => set('largo', v)} placeholder={String(ESTANDAR[c.tipo].largo)} /></Campo>
              <Campo label={esSofa ? 'Fondo (m)' : 'Fondo del sofá (m)'}><Num valor={cfg.fondo} onChange={(v) => set('fondo', v)} placeholder="1.00" /></Campo>
              {!esSofa && <Campo label={esChaise ? 'Fondo total con chaise (m)' : 'Largo del brazo / chaise (m)'}><Num valor={cfg.fondoTotal} onChange={(v) => set('fondoTotal', v)} placeholder={String(ESTANDAR[c.tipo].fondoTotal)} /></Campo>}
            </div>

            <div className="adm-field-row">
              <Campo label="Asientos del tramo recto" hint={`Estándar: ${normalizar({ ...cfg, asientos: undefined }).asientos}`}><Num valor={cfg.asientos} onChange={(v) => set('asientos', v)} placeholder={String(normalizar({ ...cfg, asientos: undefined }).asientos)} step={1} min={1} /></Campo>
              <Campo label="Respaldos del tramo recto" hint="Vacío = uno por asiento"><Num valor={cfg.respaldos} onChange={(v) => set('respaldos', v)} placeholder={String(c.asientos)} step={1} min={1} /></Campo>
              {esEscuadra && <Campo label="Asientos de la chaise" hint="Estándar: 2"><Num valor={cfg.asientosChaise} onChange={(v) => set('asientosChaise', v)} placeholder="2" step={1} min={1} /></Campo>}
              {!esSofa && <Campo label="Ancho del chaise (m)" hint="Estándar 1.00"><Num valor={cfg.anchoChaise} onChange={(v) => set('anchoChaise', v)} placeholder="1.00" /></Campo>}
            </div>

            <div className="adm-field-row">
              {esChaise && (
                <Campo label="Lado del chaise">
                  <select className="adm-select" style={{ ...W, minWidth: 0 }} value={c.lado} onChange={(e) => set('lado', e.target.value)}>
                    <option value="izquierda">Izquierda</option><option value="derecha">Derecha</option>
                  </select>
                </Campo>
              )}
              <Campo label="Grosor del brazo (m)" hint="Estándar 0.20"><Num valor={cfg.grosorBrazo} onChange={(v) => set('grosorBrazo', v)} placeholder="0.20" /></Campo>
              {esEscuadra && (
                <Campo label="Brazo al final de la chaise" hint="Brazo horizontal que cierra la chaise">
                  <label className="cz-check"><input type="checkbox" checked={c.brazoFinal} onChange={(e) => set('brazoFinal', e.target.checked)} /> Con brazo al final</label>
                </Campo>
              )}
              {!esEscuadra && (
                <Campo label="Brazos">
                  <label className="cz-check"><input type="checkbox" checked={c.brazoIzq} onChange={(e) => set('brazoIzq', e.target.checked)} /> Brazo izquierdo</label>
                  <label className="cz-check"><input type="checkbox" checked={c.brazoDer} onChange={(e) => set('brazoDer', e.target.checked)} /> Brazo derecho</label>
                </Campo>
              )}
            </div>

            <div className="cz-fila-botones">
              <label className="cz-check"><input type="checkbox" checked={c.cotas} onChange={(e) => set('cotas', e.target.checked)} /> Mostrar cotas</label>
              <button type="button" className="adm-btn-sm" onClick={estandar}>Volver al estándar</button>
            </div>
          </div>

      </div>
    </div>
  )
}
