// Ejecutar con: npm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { PRESETS, asientosEstandar, normalizar, piezasDe, plantaSvg, reparto } from '../src/admin/plantas/planta.js'

const cerca = (a, b, tol = 0.005) => assert.ok(Math.abs(a - b) <= tol, `${a} no es cercano a ${b}`)
const suma = (xs) => xs.reduce((s, x) => s + x.w, 0)

test('estándar: un asiento por cada ~0.85 m del tramo entre brazos', () => {
  assert.equal(piezasDe({ tipo: 'sofa', largo: 1.9 }).meta.asientos.length, 2)
  assert.equal(piezasDe({ tipo: 'sofa', largo: 2.4 }).meta.asientos.length, 2)
  assert.equal(piezasDe({ tipo: 'sofa', largo: 2.9 }).meta.asientos.length, 3)
  assert.equal(asientosEstandar(0.4), 1)
})

test('se puede cambiar: gran sofá con dos asientos y dos respaldos', () => {
  const { meta } = piezasDe({ tipo: 'sofa', largo: 2.9, asientos: 2, respaldos: 2 })
  assert.equal(meta.asientos.length, 2); assert.equal(meta.respaldos.length, 2)
  cerca(meta.asientos[0].w, meta.asientos[1].w)
})

test('si hay tantos respaldos como asientos, cada respaldo queda justo sobre su asiento', () => {
  const { meta } = piezasDe({ tipo: 'sofa', largo: 2.9 })
  meta.asientos.forEach((a, i) => { cerca(a.x, meta.respaldos[i].x); cerca(a.w, meta.respaldos[i].w) })
})

test('asientos y respaldos pueden ser distintos en número', () => {
  const { meta } = piezasDe({ tipo: 'sofa', largo: 2.9, asientos: 3, respaldos: 2 })
  assert.equal(meta.asientos.length, 3); assert.equal(meta.respaldos.length, 2)
})

test('chaise: el respaldo del chaise mide lo mismo que el chaise (alineado), de cualquier lado', () => {
  for (const lado of ['izquierda', 'derecha']) {
    const { meta, c } = piezasDe({ tipo: 'chaise', largo: 3.1, fondoTotal: 1.8, lado, brazoFinal: false })
    cerca(meta.chaise.pieza, c.anchoChaise)            // el ancho de la pieza incluye el brazo
    cerca(meta.chaise.w, c.anchoChaise - c.grosorBrazo - 0.02, 0.001) // el cojín junto al brazo es más angosto
    // la pieza del chaise, el brazo del otro lado y los asientos del sofá llenan el largo total
    const total = suma(meta.asientos) + 0.012 * meta.asientos.length + meta.chaise.pieza + c.grosorBrazo + 0.02
    cerca(total, c.largo, 0.02)
  }
})

test('chaise estándar: chaise a la izquierda y un solo asiento (con su respaldo) a la derecha', () => {
  const { meta, c } = piezasDe({ tipo: 'chaise', largo: 3.1, fondoTotal: 1.8 })
  assert.equal(c.lado, 'izquierda'); assert.equal(meta.asientos.length, 1); assert.equal(meta.respaldos.length, 1)
  assert.ok(meta.asientos[0].x >= meta.chaise.x + meta.chaise.w) // a la derecha del chaise
  cerca(meta.asientos[0].w, meta.respaldos[0].w)
  assert.equal(piezasDe({ tipo: 'chaise', largo: 3.1, fondoTotal: 1.8, asientos: 2 }).meta.asientos.length, 2) // se puede cambiar
})

test('chaise con ancho de 1.20 en el lado derecho', () => {
  const { meta, c } = piezasDe({ tipo: 'chaise', largo: 3.1, fondoTotal: 1.8, lado: 'derecha', anchoChaise: 1.2 })
  assert.equal(c.anchoChaise, 1.2); assert.equal(c.lado, 'derecha')
  cerca(meta.chaise.pieza, 1.2)
  // el chaise queda pegado al brazo derecho: a su derecha ya no hay asientos
  assert.ok(meta.asientos.every((a) => a.x + a.w <= meta.chaise.x + 0.001))
})

test('escuadra: lleva los cojines delgados del lado izquierdo (esquinero y chaise larga)', () => {
  const { meta } = piezasDe({ tipo: 'escuadra', largo: 3.5, fondoTotal: 3.5 })
  assert.equal(meta.franjas, 2)
  assert.ok(meta.asientos.length >= 2)
})

test('valores inválidos o vacíos caen al estándar sin romper', () => {
  const c = normalizar({ tipo: 'raro', largo: 'abc', asientos: 0, respaldos: -3, anchoChaise: '' })
  assert.equal(c.tipo, 'sofa'); assert.equal(c.largo, 2.4); assert.ok(c.asientos >= 1); assert.ok(c.respaldos >= 1)
  assert.equal(normalizar({ tipo: 'chaise', anchoChaise: 0 }).anchoChaise, 1)
  assert.ok(normalizar({ tipo: 'chaise', fondoTotal: 0.5, fondo: 1 }).fondoTotal >= 1.3) // el chaise siempre sobresale
})

test('el SVG sale bien formado, con cotas y sin ellas', () => {
  for (const p of PRESETS) {
    const svg = plantaSvg(p.cfg)
    assert.match(svg, /^<svg [^>]*width="\d+" height="\d+"/); assert.ok(svg.includes('<text')); assert.ok(svg.endsWith('</svg>'))
  }
  assert.ok(!plantaSvg({ tipo: 'sofa', largo: 2.4, cotas: false }).includes('<text'))
  assert.match(plantaSvg({ tipo: 'sofa', largo: 2.4 }), />2\.40</)
})

test('reparto: piezas iguales que llenan el tramo', () => {
  const r = reparto(0, 2, 4)
  assert.equal(r.length, 4); cerca(suma(r) + 0.012 * 3, 2, 0.001)
})

test('escuadra: la chaise va en 2 cojines por estándar y se puede cambiar', () => {
  assert.equal(normalizar({ tipo: 'escuadra' }).asientosChaise, 2)
  assert.equal(normalizar({ tipo: 'escuadra', asientosChaise: 1 }).asientosChaise, 1)
  assert.equal(normalizar({ tipo: 'chaise' }).asientosChaise, 1)
})

test('chaise con brazo al final: el cojín queda entre el marco y el borde de la pieza, y el brazo horizontal cierra', () => {
  for (const lado of ['izquierda', 'derecha']) {
    const { meta, c } = piezasDe({ tipo: 'chaise', largo: 3.1, fondoTotal: 1.8, lado })
    assert.equal(c.brazoFinal, true)
    cerca(meta.chaise.pieza, c.anchoChaise)
    cerca(meta.chaise.w, c.anchoChaise - 0.09 - 0.02, 0.001) // la pieza menos el marco delgado del respaldo
    const total = suma(meta.asientos) + 0.012 * meta.asientos.length + meta.chaise.pieza + c.grosorBrazo + 0.02
    cerca(total, c.largo, 0.02)
  }
})

test('chaise: existen las 4 variantes (izquierda/derecha × 1.00/1.20) y cada una respeta lado y ancho', () => {
  const ids = ['chaise-i100', 'chaise-d100', 'chaise-i120', 'chaise-d120']
  for (const id of ids) {
    const p = PRESETS.find((x) => x.id === id)
    assert.ok(p, id)
    const { meta, c } = piezasDe(p.cfg)
    assert.equal(c.lado, id[7] === 'i' ? 'izquierda' : 'derecha')
    cerca(meta.chaise.pieza, id.endsWith('120') ? 1.2 : 1.0)
    assert.equal(meta.asientos.length, 1)
  }
})
