import test from 'node:test'
import assert from 'node:assert/strict'
import { activarTelaLibre, conTelaExterna, costoTela, resumenTela, totalLinea, volverAlCatalogo } from '../src/admin/cotizaciones/calc.js'
import { medidasConTela, telaDeMedidas } from '../src/admin/cotizaciones/telaExterna.js'

const LINEA_VACIA = () => ({ medidas_cm: { ancho: 200, fondo: 90, alto: 80 }, tela_ext: false, tela_pm: '', tela_m: '', precio_base: '' })

const base = () => ({ ...LINEA_VACIA(), producto_nombre: 'Sofá', precio: 10000, precio_lista: 5000, cantidad: 1 })

test('al activar el modo libre todo empieza vacío (no el precio de lista)', () => {
  let l = base()
  l = { ...l, ...activarTelaLibre(l) }
  assert.equal(l.tela_ext, true); assert.equal(l.precio_base, ''); assert.equal(l.precio, 0)
})

test('sillones, tela y suma, multiplicados por la cantidad', () => {
  let l = { ...base(), cantidad: 2 }
  l = { ...l, ...activarTelaLibre(l) }
  l = { ...l, ...conTelaExterna(l, { precio_base: '5000' }), }
  l = { ...l, ...conTelaExterna(l, { tela_pm: '584.35' }) }
  l = { ...l, ...conTelaExterna(l, { tela_m: '30' }) }
  assert.equal(costoTela(l), 17530.5)
  assert.equal(l.precio, 22530.5)
  const r = resumenTela(l)
  assert.deepEqual(r, { cant: 2, metros: 60, sillones: 10000, tela: 35061, total: 45061 })
  assert.equal(totalLinea(l), 45061)
})

test('cambiar de medida no trae el precio de lista cuando es modo libre', () => {
  let l = { ...base(), cantidad: 1 }
  l = { ...l, ...activarTelaLibre(l) }
  l = { ...l, ...conTelaExterna(l, { precio_base: '8000', tela_pm: '100', tela_m: '5' }) }
  l = { ...l, ...conTelaExterna(l, { precio: 5000, precio_lista: 5000 }) }
  assert.equal(l.precio, 8500)
})

test('volver al catálogo regresa al precio de lista', () => {
  let l = base()
  l = { ...l, ...activarTelaLibre(l) }
  l = { ...l, ...conTelaExterna(l, { precio_base: '8000' }) }
  l = { ...l, ...volverAlCatalogo(l) }
  assert.equal(l.tela_ext, false); assert.equal(l.precio, 5000)
})

test('se guarda y se vuelve a abrir igual', () => {
  let l = base()
  l = { ...l, ...activarTelaLibre(l) }
  l = { ...l, ...conTelaExterna(l, { precio_base: '10000', tela_pm: '850', tela_m: '6.5' }) }
  const mc = medidasConTela(l)
  assert.deepEqual(mc.tela_externa, { pm: 850, m: 6.5, base: 10000 })
  assert.equal(mc.ancho, 200)
  const r = telaDeMedidas(mc)
  assert.deepEqual(r, { tela_ext: true, tela_pm: 850, tela_m: 6.5, precio_base: 10000 })
})

test('una línea sin tela externa no cambia lo que se guarda', () => {
  const l = base()
  assert.deepEqual(medidasConTela(l), l.medidas_cm)
  assert.equal(telaDeMedidas(l.medidas_cm).tela_ext, false)
})
