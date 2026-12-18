import test from 'node:test'
import assert from 'node:assert/strict'
import { conTelaExterna, costoTela, totalLinea } from '../src/admin/cotizaciones/calc.js'
import { medidasConTela, telaDeMedidas } from '../src/admin/cotizaciones/telaExterna.js'

const LINEA_VACIA = () => ({ medidas_cm: { ancho: 200, fondo: 90, alto: 80 }, tela_ext: false, tela_pm: '', tela_m: '', precio_base: '' })

const base = () => ({ ...LINEA_VACIA(), producto_nombre: 'Sofá', precio: 10000, precio_lista: 5000, cantidad: 1 })

test('precio por metro × metros se suma al mueble', () => {
  let l = base()
  l = { ...l, ...conTelaExterna(l, { tela_pm: '850' }) }
  assert.equal(l.tela_ext, true); assert.equal(l.precio, 10000)
  l = { ...l, ...conTelaExterna(l, { tela_m: '6.5' }) }
  assert.equal(costoTela(l), 5525); assert.equal(l.precio_base, 10000); assert.equal(l.precio, 15525)
  l = { ...l, ...conTelaExterna(l, { tela_m: '7' }) }
  assert.equal(l.precio, 15950)
})

test('al quitar la tela vuelve al precio del mueble', () => {
  let l = base()
  l = { ...l, ...conTelaExterna(l, { tela_pm: '500', tela_m: '4' }) }
  assert.equal(l.precio, 12000)
  l = { ...l, ...conTelaExterna(l, { tela_pm: '', tela_m: '' }) }
  assert.equal(l.tela_ext, false); assert.equal(l.precio, 10000)
})

test('cambiar de medida (nuevo precio de lista) conserva la tela', () => {
  let l = base()
  l = { ...l, ...conTelaExterna(l, { tela_pm: '500', tela_m: '4' }) }
  l = { ...l, ...conTelaExterna(l, { precio: 11500, precio_lista: 11500 }) }
  assert.equal(l.precio_base, 11500); assert.equal(l.precio, 13500)
})

test('el precio del mueble se captura libre, aunque la lista diga otra cosa', () => {
  let l = base()
  l = { ...l, ...conTelaExterna(l, { tela_pm: '500', tela_m: '4' }) }
  l = { ...l, ...conTelaExterna(l, { precio_base: '14000' }) }
  assert.equal(l.precio_base, '14000'); assert.equal(l.precio, 16000)
  l = { ...l, ...conTelaExterna(l, { precio_base: '' }) }
  assert.equal(l.precio, 2000)
})

test('se guarda y se vuelve a abrir igual', () => {
  let l = base()
  l = { ...l, ...conTelaExterna(l, { tela_pm: '850', tela_m: '6.5' }) }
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

test('con 2 piezas la tela se multiplica en el total de la línea', () => {
  let l = { ...base(), cantidad: 2 }
  l = { ...l, ...conTelaExterna(l, { precio_base: '5000', tela_pm: '584.35', tela_m: '30' }) }
  assert.equal(l.precio, 22530.5)
  assert.equal(totalLinea(l), 45061)
})
