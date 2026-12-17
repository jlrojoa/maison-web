// src/admin/cotizaciones/AnticipoMonto.jsx
//
// Monto del anticipo ligado a su porcentaje: al cambiar el % se calcula el monto, y al escribir el monto se calcula el %.
// Solo se guarda el porcentaje. El monto es para la persona que captura: NUNCA sale en el PDF de la cotización.
import { useEffect, useRef, useState } from 'react'
import { montoDeAnticipo, pctDeAnticipo } from './calc'

export default function AnticipoMonto({ pct, total, onPct, className, style, inputMode }) {
  const [txt, setTxt] = useState('')
  const enfoque = useRef(false)
  useEffect(() => {
    if (enfoque.current) return          // mientras escribe el monto, no se le pisa lo que teclea
    const m = montoDeAnticipo(pct, total)
    setTxt(m === null ? '' : String(m))
  }, [pct, total])
  return (
    <input
      className={className} style={style} inputMode={inputMode ?? 'decimal'} placeholder="Monto $"
      value={txt}
      onFocus={() => { enfoque.current = true }}
      onBlur={() => { enfoque.current = false; const m = montoDeAnticipo(pct, total); setTxt(m === null ? '' : String(m)) }}
      onChange={(e) => {
        setTxt(e.target.value)
        onPct(pctDeAnticipo(e.target.value, total))
      }}
    />
  )
}
