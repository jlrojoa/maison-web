// Ejecutar con: npm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { datosOrdenProduccion, estadoVenta, folioOrden, folioVenta, slug, telaDeTexto, ventaDesdeCotizacion } from '../src/admin/ventas/logica.js'

const cot = (o = {}) => ({
  id: '11111111-1111-1111-1111-111111111111', folio: 214, cliente_id: 'cccccccc-cccc-cccc-cccc-cccccccccccc', nombre_proyecto: 'Sala Lomas',
  cliente_nombre: 'Respaldo', cliente_datos: { nombre: 'Nydia Rosa Molina', empresa: 'Calle Veinte', email: 'nrm@calleveinte.com.mx', rfc: 'XAXX010101000', telefono: '999 947 31 61', direccion: '49 #250, Mérida', direccion_entrega: 'Mérida, Yucatán' },
  subtotal: 78000, descuento: 0, iva: 12480, total: 90480, ajustes: { iva_modo: 'sumar', iva_pct: 16, anticipo_pct: 70 }, notas_internas: 'Cliente de Mérida',
  items: [
    { orden: 1, producto_nombre: 'Sofá Lime', configuracion_nombre: 'Sofá', medidas: '2.40 x 0.90 m', textil_nombre: 'Nantes (B) · Beige', precio_unitario: 11500, precio_cliente: 11500, descuento_pct: 0, cantidad: 1, orientacion: 'Izquierda', requisito_especial: 'Patas en nogal', notas: null, medidas_cm: { ancho: 240, fondo: 90, alto: '' } },
    { orden: 0, producto_nombre: 'Sofá Loft', configuracion_nombre: 'Gran sofá', medidas: null, textil_nombre: null, precio_unitario: 14500, precio_cliente: 14500, descuento_pct: 0, cantidad: 2, medidas_cm: { ancho: 290, fondo: 90, alto: '' }, notas: '{"armado":[1]}' },
    { orden: 2, producto_nombre: 'Flete', es_libre: true, precio_unitario: 3000, precio_cliente: 3000, descuento_pct: 0, cantidad: 1 },
  ],
  ...o,
})

test('convierte la cotización en venta: cliente, totales y líneas en orden', () => {
  const { cabecera, items } = ventaDesdeCotizacion(cot())
  assert.equal(cabecera.cotizacion_id, '11111111-1111-1111-1111-111111111111')
  assert.equal(cabecera.cliente_nombre, 'Nydia Rosa Molina')
  assert.equal(cabecera.cliente_datos.direccion_entrega, 'Mérida, Yucatán')
  assert.equal(cabecera.total, 90480)
  assert.equal(cabecera.nombre_proyecto, 'Sala Lomas')
  assert.deepEqual(items.map((i) => i.producto_nombre), ['Sofá Loft', 'Sofá Lime', 'Flete'])
  assert.deepEqual(items.map((i) => i.orden), [0, 1, 2])
  assert.equal(items[0].cantidad, 2)
  assert.equal(items[0].precio_cliente, 14500)
})

test('el armado interno del configurador no pasa a la venta', () => {
  const { items } = ventaDesdeCotizacion(cot())
  assert.equal(items[0].notas, null)
})

test('una cotización sin datos de cliente igual produce una venta válida', () => {
  const { cabecera, items } = ventaDesdeCotizacion(cot({ cliente_datos: null, cliente_nombre: 'Diana Obregon', items: [] }))
  assert.equal(cabecera.cliente_nombre, 'Diana Obregon')
  assert.deepEqual(items, [])
})

test('la orden de producción NO lleva precios, descuentos, IVA, totales ni datos fiscales', () => {
  const venta = { folio: 7, cliente_datos: cot().cliente_datos, nombre_proyecto: 'Sala Lomas', fecha_venta: '2026-12-17', fecha_entrega: '2027-01-30', notas_produccion: 'Entregar con plástico' }
  const op = datosOrdenProduccion(venta, ventaDesdeCotizacion(cot()).items)
  const texto = JSON.stringify(op).toLowerCase()
  for (const prohibida of ['precio', 'total', 'iva', 'descuento', 'subtotal', '11500', '14500', '90480', 'xaxx', 'rfc', 'nrm@', 'anticipo']) {
    assert.ok(!texto.includes(prohibida), `la orden no debe incluir "${prohibida}"`)
  }
})

test('la orden de producción lleva lo que el taller necesita', () => {
  const venta = { folio: 7, cliente_datos: cot().cliente_datos, nombre_proyecto: 'Sala Lomas', fecha_entrega: '2027-01-30', notas_produccion: 'Entregar con plástico' }
  const op = datosOrdenProduccion(venta, ventaDesdeCotizacion(cot()).items)
  assert.equal(op.folio, 'B-7')
  assert.equal(op.cliente.nombre, 'Nydia Rosa Molina')
  assert.equal(op.cliente.direccionEntrega, 'Mérida, Yucatán')
  assert.equal(op.notasProduccion, 'Entregar con plástico')
  assert.equal(op.piezas, 3) // 2 Loft + 1 Lime; el flete es un concepto, no una pieza
  const lime = op.filas.find((f) => f.producto === 'Sofá Lime')
  assert.equal(lime.medidas, '2.40 x 0.90 m')
  assert.equal(lime.orientacion, 'Izquierda')
  assert.deepEqual([lime.telaCatalogo, lime.telaGrado, lime.telaColor], ['Nantes', 'B', 'Beige'])
  assert.equal(lime.requisito, 'Patas en nogal')
  const loft = op.filas.find((f) => f.producto === 'Sofá Loft')
  assert.equal(loft.medidas, '290 × 90 cm') // sin texto de medidas, se arma con las capturadas
  assert.equal(loft.cantidad, 2)
})

test('folios, estados y tela con y sin categoría', () => {
  assert.equal(folioVenta({ folio: 12 }), 'VTA-12'); assert.equal(folioVenta({}), 'NUEVA'); assert.equal(folioOrden({ folio: 12 }), 'B-12')
  assert.equal(estadoVenta({ estado: 'lista' }).label, 'Lista'); assert.equal(estadoVenta({ estado: 'raro' }).key, 'nueva')
  assert.deepEqual(telaDeTexto('Nantes · Beige'), { catalogo: 'Nantes', grado: '', color: 'Beige' })
  assert.deepEqual(telaDeTexto(null), { catalogo: '', grado: '', color: '' })
  assert.equal(slug('Terracota Ámbar'), 'terracota-ambar')
})

import { correoDeOrden, textoDeOrden } from '../src/admin/ventas/compartir.js'
test('el texto y el correo de la orden no llevan precios y sí el folio', () => {
  const d = { folio: 'B-12', proyecto: 'Sala Lomas', cliente: 'Carlos Ruiz', piezas: 3, fechaEntrega: '2027-01-20' }
  const t = textoDeOrden(d)
  assert.match(t, /B-12/); assert.match(t, /Carlos Ruiz/); assert.doesNotMatch(t, /\$|precio|total|iva/i)
  const m = correoDeOrden(d, 'taller@ejemplo.mx')
  assert.ok(m.startsWith('mailto:taller%40ejemplo.mx?subject='))
  assert.match(decodeURIComponent(m), /Orden de producción B-12/)
  assert.doesNotMatch(decodeURIComponent(m), /\$|total|iva|\d,\d{3}/i)   // dice 'sin precios', pero ningún monto
})
