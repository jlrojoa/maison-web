// src/admin/plantas/planta.js
//
// Vista de planta (desde arriba) de un sofá, en el estilo de los isométricos de Brendell: línea negra, fondo blanco, cotas.
// Todo se calcula a partir de unas pocas medidas y conteos; cada valor tiene un estándar y se puede cambiar:
//   tipo 'sofa' (loveseat, sofá, gran sofá) · 'chaise' · 'escuadra'
//   largo, fondo, asientos y respaldos (del tramo recto), brazos, ancho del chaise, lado, etc.
// Unidades en metros; el respaldo va arriba. Lógica pura (sin pantalla) para poder probarla con `npm test`.

export const TIPOS = [
  { id: 'sofa', nombre: 'Sofá recto (loveseat, sofá, gran sofá)' },
  { id: 'chaise', nombre: 'Chaise lounge' },
  { id: 'escuadra', nombre: 'Escuadra (en L)' },
]

// Valores estándar por tipo. Todo lo de aquí se puede cambiar en el editor.
export const ESTANDAR = {
  sofa: { tipo: 'sofa', largo: 2.4, fondo: 1.0 },
  chaise: { tipo: 'chaise', largo: 3.1, fondo: 1.0, fondoTotal: 1.8, lado: 'izquierda', anchoChaise: 1.0 },
  escuadra: { tipo: 'escuadra', largo: 3.5, fondo: 1.0, fondoTotal: 3.5, anchoChaise: 1.0 },
}
export const PRESETS = [
  { id: 'loveseat', nombre: 'Loveseat 1.90', cfg: { ...ESTANDAR.sofa, largo: 1.9 } },
  { id: 'sofa', nombre: 'Sofá 2.40', cfg: { ...ESTANDAR.sofa, largo: 2.4 } },
  { id: 'gran', nombre: 'Gran sofá 2.90', cfg: { ...ESTANDAR.sofa, largo: 2.9 } },
  { id: 'chaise', nombre: 'Chaise lounge 3.10 × 1.80', cfg: { ...ESTANDAR.chaise } },
  { id: 'escuadra', nombre: 'Escuadra 3.50 × 3.50', cfg: { ...ESTANDAR.escuadra } },
]

// Grosores (en m), tomados del dibujo de referencia.
const BRAZO = 0.2         // brazo (bloque)
const ESPALDAR = 0.09     // cuerpo del respaldo
const COJIN_RESPALDO = 0.15
const FRANJA = 0.15       // cojín delgado del brazo izquierdo en la escuadra
const GAP = 0.012
const PX = 280            // píxeles por metro
const M = { l: 190, t: 95, r: 175, b: 45 }
const SW = 3

const f2 = (n) => Math.round(n * 100) / 100
const m = (v) => f2(v * PX)
const num = (v) => `${(Number(v) || 0).toFixed(2)} m`
const pos = (v, def) => { const n = parseFloat(v); return Number.isFinite(n) && n > 0 ? n : def }
const entero = (v, def) => { const n = Math.round(parseFloat(v)); return Number.isFinite(n) && n >= 1 ? Math.min(n, 12) : def }

// Cuántos asientos lleva por estándar un tramo recto de ese ancho (uno por cada ~0.85 m).
export const asientosEstandar = (ancho) => Math.max(1, Math.round(ancho / 0.85))

// Valores completos (con estándares) de una configuración parcial.
export function normalizar(cfg = {}) {
  const tipo = TIPOS.some((t) => t.id === cfg.tipo) ? cfg.tipo : 'sofa'
  const base = ESTANDAR[tipo]
  const largo = pos(cfg.largo, base.largo)
  const fondo = pos(cfg.fondo, base.fondo)
  const brazoIzq = cfg.brazoIzq !== false, brazoDer = cfg.brazoDer !== false
  const grosorBrazo = pos(cfg.grosorBrazo, BRAZO)
  const anchoChaise = tipo === 'sofa' ? 0 : pos(cfg.anchoChaise, 1.0)
  const lado = cfg.lado === 'derecha' ? 'derecha' : 'izquierda'
  const fondoTotal = tipo === 'sofa' ? fondo : Math.max(pos(cfg.fondoTotal, base.fondoTotal ?? fondo), fondo + 0.3)
  // tramo recto: lo que queda entre brazos, sin el chaise / esquinero
  let x0, x1
  if (tipo === 'sofa') { x0 = brazoIzq ? grosorBrazo : 0; x1 = largo - (brazoDer ? grosorBrazo : 0) }
  else if (tipo === 'chaise') { x0 = brazoIzq ? grosorBrazo : 0; x1 = largo - (brazoDer ? grosorBrazo : 0) }
  else { x0 = ESPALDAR + FRANJA + 0.02; x1 = largo - grosorBrazo }
  // ancho del tramo recto (donde van los asientos del sofá)
  const tramo = tipo === 'sofa' ? x1 - x0 : Math.max(0.3, x1 - x0 - anchoChaise)
  // Estándar: el chaise lleva un solo asiento a su lado (el resto del sofá, en una pieza); los demás, uno por cada ~0.85 m.
  const asientos = entero(cfg.asientos, tipo === 'chaise' ? 1 : asientosEstandar(tramo))
  const respaldos = entero(cfg.respaldos, asientos)
  return {
    tipo, largo, fondo, fondoTotal, lado, anchoChaise, brazoIzq, brazoDer, grosorBrazo, asientos, respaldos,
    cotas: cfg.cotas !== false, x0, x1, tramo,
  }
}

const rect = (x, y, w, h, r = 0.03) => `<rect x="${m(x)}" y="${m(y)}" width="${m(Math.max(0, w))}" height="${m(Math.max(0, h))}" rx="${m(r)}" ry="${m(r)}" fill="#fff" stroke="#000" stroke-width="${SW}"/>`
const caja = (x, y, w, h) => `<rect x="${m(x)}" y="${m(y)}" width="${m(Math.max(0, w))}" height="${m(Math.max(0, h))}" fill="#fff" stroke="#000" stroke-width="${SW}"/>`
const FUENTE = 'font-family="Arial, Helvetica, sans-serif" font-size="25"'

function cotaH(x1, x2, y, texto) {
  const a = m(x1), b = m(x2), yy = m(y)
  return `<line x1="${a}" y1="${yy}" x2="${b}" y2="${yy}" stroke="#000" stroke-width="2.5"/><line x1="${a}" y1="${yy - 9}" x2="${a}" y2="${yy + 9}" stroke="#000" stroke-width="2.5"/><line x1="${b}" y1="${yy - 9}" x2="${b}" y2="${yy + 9}" stroke="#000" stroke-width="2.5"/><text x="${(a + b) / 2}" y="${yy - 14}" text-anchor="middle" ${FUENTE}>${texto}</text>`
}
function cotaV(x, y1, y2, texto, lado = 'i') {
  const xx = m(x), a = m(y1), b = m(y2), tx = lado === 'i' ? xx - 14 : xx + 14
  return `<line x1="${xx}" y1="${a}" x2="${xx}" y2="${b}" stroke="#000" stroke-width="2.5"/><line x1="${xx - 9}" y1="${a}" x2="${xx + 9}" y2="${a}" stroke="#000" stroke-width="2.5"/><line x1="${xx - 9}" y1="${b}" x2="${xx + 9}" y2="${b}" stroke="#000" stroke-width="2.5"/><text x="${tx}" y="${(a + b) / 2 + 9}" text-anchor="${lado === 'i' ? 'end' : 'start'}" ${FUENTE}>${texto}</text>`
}

// n piezas iguales entre x0 y x1, con un hueco entre ellas.
export function reparto(x0, x1, n) {
  const w = (x1 - x0 - GAP * (n - 1)) / n
  return Array.from({ length: n }, (_, i) => ({ x: x0 + i * (w + GAP), w }))
}
// Respaldos de un tramo: si hay tantos como asientos quedan justo arriba de cada asiento; si no, se reparten parejos.
export function respaldosDe(x0, x1, nAsientos, nRespaldos) {
  return nRespaldos === nAsientos ? reparto(x0, x1, nAsientos) : reparto(x0, x1, nRespaldos)
}

export function piezasDe(cfg) {
  const c = normalizar(cfg)
  const e = ESPALDAR, cr = COJIN_RESPALDO, a = c.grosorBrazo
  const yAsiento = e + cr + GAP, hAsiento = (fondo) => fondo - yAsiento - 0.02
  const partes = [], cotas = []
  const meta = { asientos: [], respaldos: [], chaise: null, franjas: 0 }
  const tramo = (x0, x1) => {
    for (const s of respaldosDe(x0, x1, c.asientos, c.respaldos)) { partes.push(rect(s.x, e, s.w, cr)); meta.respaldos.push(s) }
    for (const s of reparto(x0, x1, c.asientos)) { partes.push(rect(s.x, yAsiento, s.w, hAsiento(c.fondo), 0.04)); meta.asientos.push(s) }
  }
  const colocar = tramo
  let ancho = c.largo, alto = c.fondo

  if (c.tipo === 'sofa') {
    if (c.brazoIzq) partes.push(caja(0, 0, a, c.fondo))
    if (c.brazoDer) partes.push(caja(c.largo - a, 0, a, c.fondo))
    partes.push(caja(c.x0, 0, c.x1 - c.x0, e))
    colocar(c.x0 + 0.02, c.x1 - 0.02)
    cotas.push(cotaH(0, c.largo, -0.16, num(c.largo)), cotaV(c.largo + 0.16, 0, c.fondo, num(c.fondo), 'd'))
  } else if (c.tipo === 'chaise') {
    const izq = c.lado === 'izquierda'
    alto = c.fondoTotal
    if (c.brazoIzq) partes.push(caja(0, 0, a, c.fondo))   // los dos brazos miden lo mismo (el fondo); el chaise sale por delante
    if (c.brazoDer) partes.push(caja(c.largo - a, 0, a, c.fondo))
    partes.push(caja(c.x0, 0, c.x1 - c.x0, e))
    const xc0 = izq ? c.x0 + 0.02 : c.x1 - 0.02 - c.anchoChaise // chaise
    const xs0 = izq ? xc0 + c.anchoChaise + GAP : c.x0 + 0.02   // tramo recto
    const xs1 = izq ? c.x1 - 0.02 : xc0 - GAP
    partes.push(rect(xc0, e, c.anchoChaise, cr))                                           // respaldo del chaise, del mismo ancho
    partes.push(rect(xc0, yAsiento, c.anchoChaise, hAsiento(c.fondoTotal), 0.04))           // asiento del chaise
    meta.chaise = { x: xc0, w: c.anchoChaise }
    tramo(xs0, xs1)
    cotas.push(cotaH(0, c.largo, -0.16, num(c.largo)),
      cotaV(izq ? -0.16 : c.largo + 0.16, 0, c.fondoTotal, num(c.fondoTotal), izq ? 'i' : 'd'),
      cotaV(izq ? c.largo + 0.16 : -0.16, 0, c.fondo, num(c.fondo), izq ? 'd' : 'i'))
  } else {
    // Escuadra: marco y cojines delgados del lado izquierdo, esquinero, chaise larga (pieza izquierda) y pieza derecha.
    alto = c.fondoTotal
    const xi = a, xf = xi + FRANJA            // franja de cojines del brazo izquierdo
    const xe0 = xf + 0.02, xe1 = xe0 + c.anchoChaise - 0.0 // esquinero y chaise
    partes.push(caja(0, 0, a, c.fondo))                                             // brazo izquierdo (corto, igual al derecho)
    partes.push(caja(xi, 0, c.largo - xi - a, e))                                   // cuerpo del respaldo
    partes.push(caja(c.largo - a, 0, a, c.fondo))                                   // brazo derecho
    partes.push(rect(xe0, e, c.anchoChaise, cr))                                    // respaldo del esquinero
    partes.push(rect(xi + 0.02, yAsiento, FRANJA, hAsiento(c.fondo), 0.03))         // cojín del brazo izquierdo (esquinero)
    partes.push(rect(xi + 0.02, c.fondo - 0.012, FRANJA, c.fondoTotal - c.fondo - 0.02 + 0.012, 0.03)) // cojín del brazo izquierdo (chaise larga)
    meta.franjas = 2; meta.chaise = { x: xe0, w: c.anchoChaise }
    partes.push(rect(xe0, yAsiento, c.anchoChaise, hAsiento(c.fondo), 0.04))       // asiento del esquinero
    partes.push(rect(xe0, c.fondo - 0.012, c.anchoChaise, c.fondoTotal - c.fondo - 0.02 + 0.012, 0.04)) // chaise larga
    const xs0 = xe0 + c.anchoChaise + GAP, xs1 = c.largo - a - 0.02
    tramo(xs0, xs1)
    cotas.push(cotaH(0, c.largo, -0.16, num(c.largo)), cotaV(-0.16, 0, c.fondoTotal, num(c.fondoTotal), 'i'), cotaV(c.largo + 0.16, 0, c.fondo, num(c.fondo), 'd'))
  }
  return { c, partes, cotas, ancho, alto, meta }
}

export function plantaSvg(cfg) {
  const { c, partes, cotas, ancho, alto } = piezasDe(cfg)
  const W = Math.round(M.l + m(ancho) + M.r), H = Math.round(M.t + m(alto) + M.b)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" fill="#fff"/><g transform="translate(${M.l},${M.t})">${partes.join('')}${c.cotas ? cotas.join('') : ''}</g></svg>`
}
