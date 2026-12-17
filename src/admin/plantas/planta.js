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
  { id: 'chaise-i100', nombre: 'Chaise izquierda 1.00 · 3.10 × 1.80', cfg: { ...ESTANDAR.chaise, lado: 'izquierda', anchoChaise: 1.0 } },
  { id: 'chaise-d100', nombre: 'Chaise derecha 1.00 · 3.10 × 1.80', cfg: { ...ESTANDAR.chaise, lado: 'derecha', anchoChaise: 1.0 } },
  { id: 'chaise-i120', nombre: 'Chaise izquierda 1.20 · 3.10 × 1.80', cfg: { ...ESTANDAR.chaise, lado: 'izquierda', anchoChaise: 1.2 } },
  { id: 'chaise-d120', nombre: 'Chaise derecha 1.20 · 3.10 × 1.80', cfg: { ...ESTANDAR.chaise, lado: 'derecha', anchoChaise: 1.2 } },
  { id: 'escuadra', nombre: 'Escuadra 3.50 × 3.50', cfg: { ...ESTANDAR.escuadra } },
]

// Grosores (en m), tomados del dibujo de referencia.
const BRAZO = 0.2         // brazo (bloque)
const ESPALDAR = 0.09     // cuerpo del respaldo
const COJIN_RESPALDO = 0.15
const FRANJA = 0.15       // cojín delgado del brazo izquierdo en la escuadra
const GAP = 0.012
const PX = 280            // píxeles por metro
// Márgenes amplios: las cotas llevan números grandes para que se lean aun cuando la imagen se reduce en el PDF.
const M = { l: 300, t: 215, r: 300, b: 130 }
const SW = 4.5

const f2 = (n) => Math.round(n * 100) / 100
const m = (v) => f2(v * PX)
const num = (v) => (Number(v) || 0).toFixed(2)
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
    tipo, largo, fondo, fondoTotal, lado, anchoChaise, brazoIzq, brazoDer, brazoFinal: cfg.brazoFinal ?? (tipo !== 'sofa'), asientosChaise: entero(cfg.asientosChaise, tipo === 'escuadra' ? 2 : 1), grosorBrazo, asientos, respaldos,
    cotas: cfg.cotas !== false, x0, x1, tramo,
  }
}

const rect = (x, y, w, h, r = 0.03) => `<rect x="${m(x)}" y="${m(y)}" width="${m(Math.max(0, w))}" height="${m(Math.max(0, h))}" rx="${m(r)}" ry="${m(r)}" fill="#fff" stroke="#000" stroke-width="${SW}"/>`
// Polígono con las esquinas redondeadas (para el asiento en L del chaise).
const elle = (pts, r) => {
  const n = pts.length
  const d = pts.map((p, k) => {
    const a = pts[(k + n - 1) % n], b = pts[(k + 1) % n]
    const u = (q) => { const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L] }
    const ua = u(a), ub = u(b), rr = Math.min(r, Math.hypot(a[0] - p[0], a[1] - p[1]) / 2, Math.hypot(b[0] - p[0], b[1] - p[1]) / 2)
    const p1 = [p[0] + ua[0] * rr, p[1] + ua[1] * rr], p2 = [p[0] + ub[0] * rr, p[1] + ub[1] * rr]
    return `${k ? 'L' : 'M'}${m(p1[0])} ${m(p1[1])}Q${m(p[0])} ${m(p[1])} ${m(p2[0])} ${m(p2[1])}`
  }).join('')
  return `<path d="${d}Z" fill="#fff" stroke="#000" stroke-width="${SW}" stroke-linejoin="round"/>`
}
const caja = (x, y, w, h) => `<rect x="${m(x)}" y="${m(y)}" width="${m(Math.max(0, w))}" height="${m(Math.max(0, h))}" fill="#fff" stroke="#000" stroke-width="${SW}"/>`
const FUENTE = 'font-family="Arial, Helvetica, sans-serif" font-size="80" font-weight="600"'

function cotaH(x1, x2, y, texto) {
  const a = m(x1), b = m(x2), yy = m(y)
  return `<line x1="${a}" y1="${yy}" x2="${b}" y2="${yy}" stroke="#000" stroke-width="4.5"/><line x1="${a}" y1="${yy - 16}" x2="${a}" y2="${yy + 16}" stroke="#000" stroke-width="4.5"/><line x1="${b}" y1="${yy - 16}" x2="${b}" y2="${yy + 16}" stroke="#000" stroke-width="4.5"/><text x="${(a + b) / 2}" y="${yy - 16}" text-anchor="middle" ${FUENTE}>${texto}</text>`
}
function cotaV(x, y1, y2, texto, lado = 'i') {
  const xx = m(x), a = m(y1), b = m(y2), tx = lado === 'i' ? xx - 26 : xx + 26
  return `<line x1="${xx}" y1="${a}" x2="${xx}" y2="${b}" stroke="#000" stroke-width="4.5"/><line x1="${xx - 16}" y1="${a}" x2="${xx + 16}" y2="${a}" stroke="#000" stroke-width="4.5"/><line x1="${xx - 16}" y1="${b}" x2="${xx + 16}" y2="${b}" stroke="#000" stroke-width="4.5"/><text x="${tx}" y="${(a + b) / 2 + 28}" text-anchor="${lado === 'i' ? 'end' : 'start'}" ${FUENTE}>${texto}</text>`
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
    cotas.push(cotaH(0, c.largo, -0.40, num(c.largo)), cotaV(c.largo + 0.2, 0, c.fondo, num(c.fondo), 'd'))
  } else if (c.tipo === 'chaise') {
    // La pieza del chaise mide `anchoChaise` en total, brazo incluido: el cojín junto al brazo es más angosto y
    // la parte que sale por delante del brazo ocupa todo el ancho de la pieza.
    const izq = c.lado === 'izquierda', W = c.anchoChaise
    alto = c.fondoTotal
    const pieza0 = izq ? 0 : c.largo - W, pieza1 = izq ? W : c.largo
    const conFin = c.brazoFinal
    // Con "brazo al final": el respaldo continúa por el lado de la chaise (marco delgado) y un brazo horizontal la cierra.
    if (c.brazoIzq && !(conFin && izq)) partes.push(caja(0, 0, a, c.fondo))   // el otro brazo mide el fondo; el chaise sale por delante
    if (c.brazoDer && !(conFin && !izq)) partes.push(caja(c.largo - a, 0, a, c.fondo))
    if (conFin) {
      partes.push(caja(izq ? 0 : c.x0, 0, izq ? c.x1 : c.largo - c.x0, e))                 // respaldo continuo
      partes.push(caja(izq ? 0 : c.largo - e, 0, e, c.fondoTotal))                   // marco del lado de la chaise
      partes.push(caja(pieza0, c.fondoTotal - a, W, a))                              // brazo horizontal al final
      const ux0 = izq ? e + 0.02 : pieza0, ux1 = izq ? pieza1 : pieza1 - e - 0.02
      const y0 = yAsiento, y1 = c.fondoTotal - a - 0.02, n = c.asientosChaise
      const h = (y1 - y0 - GAP * (n - 1)) / n
      partes.push(rect(ux0, e, ux1 - ux0, cr))                                       // respaldo del chaise
      for (let k = 0; k < n; k++) partes.push(rect(ux0, y0 + k * (h + GAP), ux1 - ux0, h, 0.04))
      meta.chaise = { x: ux0, w: ux1 - ux0, pieza: W }
    } else {
      partes.push(caja(c.x0, 0, c.x1 - c.x0, e))
      // La pieza del chaise mide `anchoChaise` en total, brazo incluido: el cojín junto al brazo es más angosto y
      // la parte que sale por delante del brazo ocupa todo el ancho de la pieza.
      const aC = (izq ? c.brazoIzq : c.brazoDer) ? a : 0
      const ux0 = izq ? aC + 0.02 : pieza0, ux1 = izq ? pieza1 : pieza1 - aC - 0.02   // zona junto al brazo
      const lx0 = izq ? 0.02 : pieza0, lx1 = izq ? pieza1 : pieza1 - 0.02            // zona que sale por delante
      partes.push(rect(ux0, e, ux1 - ux0, cr))                                       // respaldo del chaise
      const yF = c.fondo - 0.012, yT = c.fondoTotal - 0.02
      partes.push(elle([[ux0, yAsiento], [ux1, yAsiento], [ux1, yF], [lx1, yF], [lx1, yT], [lx0, yT], [lx0, yF], [ux0, yF]], 0.04)) // asiento del chaise
      meta.chaise = { x: ux0, w: ux1 - ux0, pieza: W }
    }
    const xs0 = izq ? pieza1 + GAP : c.x0 + 0.02
    const xs1 = izq ? c.x1 - 0.02 : pieza0 - GAP
    tramo(xs0, xs1)
    cotas.push(cotaH(0, c.largo, -0.40, num(c.largo)), cotaH(pieza0, pieza1, c.fondoTotal + 0.36, num(W)),
      cotaV(izq ? -0.2 : c.largo + 0.2, 0, c.fondoTotal, num(c.fondoTotal), izq ? 'i' : 'd'),
      cotaV(izq ? c.largo + 0.2 : -0.2, 0, c.fondo, num(c.fondo), izq ? 'd' : 'i'))
  } else {
    // Escuadra (dibujo de referencia): el respaldo da la vuelta y baja por el lado izquierdo como un marco delgado que
    // termina antes del final de la chaise; encima van dos cojines delgados. Brazo derecho corto.
    alto = c.fondoTotal
    const xi = ESPALDAR, xf = xi + FRANJA                    // franja de cojines del lado izquierdo
    const xe0 = xf + 0.02                                    // esquinero y chaise
    const finMarco = c.brazoFinal ? c.fondoTotal : Math.max(c.fondo + 0.3, c.fondoTotal - (c.fondo - 0.07))  // el marco no llega al final de la chaise
    partes.push(caja(0, 0, c.largo - a, e))                                         // respaldo continuo (esquina incluida)
    partes.push(caja(0, 0, ESPALDAR, finMarco))                                     // marco izquierdo
    partes.push(caja(c.largo - a, 0, a, c.fondo))                                   // brazo derecho
    meta.franjas = 2; meta.chaise = { x: xe0, w: c.anchoChaise }
    const yFin = c.brazoFinal ? c.fondoTotal - a : c.fondoTotal                       // brazo horizontal al final de la chaise
    if (c.brazoFinal) partes.push(caja(0, yFin, xe0 + c.anchoChaise, a))
    {                                                                              // chaise larga: uno o varios cojines
      const y0 = c.fondo - 0.012, y1 = yFin - 0.02 + (c.brazoFinal ? 0.02 : 0), n = c.asientosChaise, wC = c.anchoChaise + FRANJA + 0.02
      if (!c.brazoFinal && n === 2) {                  // sin brazo al final: la raya cae donde termina el último cojín del lado izquierdo
        const yc = Math.min(finMarco, y1 - 0.3)
        const mid = (y0 + yc - 0.01) / 2                     // y otra raya a la altura donde se parte el cojín lateral
        partes.push(rect(xi, y0, wC, mid - y0 - GAP / 2, 0.04), rect(xi, mid + GAP / 2, wC, yc - mid - GAP, 0.04), rect(0.02, yc + GAP / 2, wC + xi - 0.02, y1 - yc - GAP / 2, 0.04))  // la isla cubre todo el fondo, hasta el borde del mueble
      } else {
        const h = (y1 - y0 - GAP * (n - 1)) / n
        for (let k = 0; k < n; k++) partes.push(rect(xi, y0 + k * (h + GAP), wC, h, 0.04))
      }
    }
    partes.push(rect(xi, yAsiento, c.anchoChaise + FRANJA + 0.02, hAsiento(c.fondo), 0.04))       // asiento del esquinero
    partes.push(rect(xi, e, c.anchoChaise + FRANJA + 0.02, cr))                     // respaldo del esquinero (llega hasta el marco)
    partes.push(rect(xi, yAsiento, FRANJA, hAsiento(c.fondo), 0.03))                // cojín del lado izquierdo (esquinero)
    {                                                                              // cojín del lado izquierdo (chaise larga), en dos piezas para que no sea tan largo
      const f0 = c.fondo - 0.012, f1 = Math.min(finMarco, yFin) - 0.01, mid = (f0 + f1) / 2
      partes.push(rect(xi, f0, FRANJA, mid - f0 - GAP / 2, 0.03), rect(xi, mid + GAP / 2, FRANJA, f1 - mid - GAP / 2, 0.03))
    }
    const xs0 = xe0 + c.anchoChaise + GAP, xs1 = c.largo - a - 0.02
    tramo(xs0, xs1)
    cotas.push(cotaH(0, c.largo, -0.40, num(c.largo)), cotaV(-0.2, 0, c.fondoTotal, num(c.fondoTotal), 'i'), cotaV(c.largo + 0.2, 0, c.fondo, num(c.fondo), 'd'))
  }
  return { c, partes, cotas, ancho, alto, meta }
}

export function plantaSvg(cfg) {
  const { c, partes, cotas, ancho, alto } = piezasDe(cfg)
  const W = Math.round(M.l + m(ancho) + M.r), H = Math.round(M.t + m(alto) + M.b)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" fill="#fff"/><g transform="translate(${M.l},${M.t})">${partes.join('')}${c.cotas ? cotas.join('') : ''}</g></svg>`
}
