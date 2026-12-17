// src/admin/ventas/compartir.js
//
// Compartir / enviar la orden de producción (PDF sin precios) con el taller.
//  - compartirPdf: abre la hoja de compartir del celular (WhatsApp, Correo, Mensajes…) con el PDF adjunto. Si el
//    navegador no puede (computadora), descarga el archivo y devuelve 'descargado'.
//  - correoDeOrden: arma el enlace mailto con asunto y texto; los navegadores no pueden adjuntar archivos por mailto,
//    así que el PDF se descarga aparte para adjuntarlo.
// Ninguno de los textos lleva precios.

export const textoDeOrden = ({ folio, proyecto, cliente, piezas, fechaEntrega }) =>
  [`Orden de producción ${folio}`, proyecto || null, cliente ? `Cliente: ${cliente}` : null, piezas ? `${piezas} pieza(s)` : null, fechaEntrega ? `Entrega: ${fechaEntrega}` : null]
    .filter(Boolean).join('\n')

export function correoDeOrden(datos, para = '') {
  const asunto = `Orden de producción ${datos.folio}${datos.proyecto ? ` · ${datos.proyecto}` : ''}`
  const cuerpo = `${textoDeOrden(datos)}\n\nVa adjunta la orden de producción en PDF (sin precios).`
  return `mailto:${encodeURIComponent(para)}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`
}

export async function compartirPdf(blob, nombre, datos) {
  const archivo = new File([blob], nombre, { type: 'application/pdf' })
  if (typeof navigator !== 'undefined' && navigator.canShare?.({ files: [archivo] })) {
    try {
      await navigator.share({ files: [archivo], title: `Orden de producción ${datos.folio}`, text: textoDeOrden(datos) })
      return 'compartido'
    } catch (e) {
      if (e?.name === 'AbortError') return 'cancelado'
    }
  }
  descargar(blob, nombre)
  return 'descargado'
}

export function descargar(blob, nombre) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url; a.download = nombre; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
