import test from 'node:test'
import assert from 'node:assert/strict'
import { montoDeAnticipo, pctDeAnticipo } from '../src/admin/cotizaciones/calc.js'

test('el monto del anticipo sale del porcentaje', () => {
  assert.equal(montoDeAnticipo(50, 105676), 52838)
  assert.equal(montoDeAnticipo('30', 10000), 3000)
  assert.equal(montoDeAnticipo('', 10000), null)
  assert.equal(montoDeAnticipo(50, 0), null)
})

test('el porcentaje sale del monto y regresa al mismo monto', () => {
  for (const [monto, total] of [[52838, 105676], [3000, 10000], [12345.67, 98765.43]]) {
    const pct = pctDeAnticipo(monto, total)
    assert.equal(montoDeAnticipo(pct, total), Math.round(monto * 100) / 100)
  }
})

test('monto vacío, cero o mayor al total no rompe', () => {
  assert.equal(pctDeAnticipo('', 1000), '')
  assert.equal(pctDeAnticipo('0', 1000), '')
  assert.equal(pctDeAnticipo('abc', 1000), '')
  assert.equal(pctDeAnticipo(5000, 1000), '100')
  assert.equal(pctDeAnticipo(100, 0), '')
})
