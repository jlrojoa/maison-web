// src/admin/ventas/OrdenProduccionPdf.jsx
//
// Orden de producción de una venta. La ve el taller, así que NO lleva precios, descuentos, IVA, totales ni datos fiscales
// (datosOrdenProduccion ni siquiera los entrega). Cada renglón: modelo, medidas, tela y color, foto, isométrico con cotas,
// cantidad y requisitos especiales. Al final, notas de producción y firmas.
import { Document, Page, View, Text, Image, Svg, Line, StyleSheet } from '@react-pdf/renderer'
import { registrarFuentesPdf } from '../../pages/configurador/cotizacionPdf/pdfFonts'
import { COLORS } from '../../pages/configurador/cotizacionPdf/pdfTheme'
import { fmtFecha } from '../../pages/configurador/cotizacionPdf/fmtPdf'
import { DimLineH, DimLineV } from '../../pages/configurador/cotizacionPdf/DimLinePdf'
import { num } from '../cotizaciones/calc'

registrarFuentesPdf()

const PAD = 28
// Suman el ancho útil de la hoja Carta: 612 − 2 × 28 = 556
const COL = { n: 18, modelo: 112, img: 96, tela: 80, iso: 106, cant: 44, check: 100 }

const s = StyleSheet.create({
  page: { padding: PAD, paddingBottom: 48, fontFamily: 'Poppins', fontSize: 8, color: COLORS.ink },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  wordmark: { fontSize: 24, fontWeight: 400, letterSpacing: 7 },
  uso: { fontSize: 7, color: COLORS.inkMuted, marginTop: 4 },
  titulo: { fontSize: 13, fontWeight: 500, letterSpacing: 2.6, textAlign: 'right' },
  meta: { flexDirection: 'row', marginTop: 5 },
  metaK: { width: 62, fontSize: 8, fontWeight: 600 },
  metaV: { fontSize: 8, color: COLORS.inkMuted },
  partes: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16, marginBottom: 12 },
  parteBox: { width: '48%' },
  parteLabel: { fontSize: 9, fontWeight: 600, marginBottom: 2 },
  parteTxt: { fontSize: 8, color: COLORS.inkMuted, lineHeight: 1.45 },
  proyecto: { fontSize: 10, fontWeight: 700, marginBottom: 6 },
  th: { flexDirection: 'row', backgroundColor: COLORS.panelBg, borderTopWidth: 1, borderBottomWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
  thCell: { paddingVertical: 6, paddingHorizontal: 3, fontSize: 7, fontWeight: 600, textAlign: 'center', lineHeight: 1.25 },
  tr: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: COLORS.border, minHeight: 78, alignItems: 'stretch' },
  td: { paddingVertical: 5, paddingHorizontal: 4, justifyContent: 'center', borderLeftWidth: 0.5, borderLeftColor: COLORS.border },
  modelo: { fontSize: 9.5, fontWeight: 700 },
  modeloSub: { fontSize: 7.5, color: COLORS.inkMuted, marginTop: 1, lineHeight: 1.3 },
  modeloOri: { fontSize: 8, fontWeight: 700, marginTop: 2, lineHeight: 1.3 },
  medidasTxt: { fontSize: 7.5, marginTop: 3, lineHeight: 1.3 },
  req: { marginTop: 4, backgroundColor: COLORS.accentBg, borderRadius: 3, paddingVertical: 2, paddingHorizontal: 4 },
  reqL: { fontSize: 5.5, fontWeight: 700, color: COLORS.copperText, letterSpacing: 0.6 },
  reqT: { fontSize: 7, lineHeight: 1.3 },
  notaFila: { fontSize: 7, color: COLORS.inkMuted, marginTop: 3, lineHeight: 1.3 },
  imgFoto: { width: COL.img - 8, height: 64, objectFit: 'contain' },
  telaCaja: { width: 34, height: 34, borderWidth: 1, borderColor: COLORS.border, borderRadius: 2, padding: 1.5, backgroundColor: '#fff', marginBottom: 3 },
  telaTxt: { fontSize: 7, color: COLORS.ink, lineHeight: 1.3 },
  cant: { fontSize: 13, fontWeight: 600 },
  caja: { width: 11, height: 11, borderWidth: 0.8, borderColor: COLORS.ink, marginBottom: 4 },
  cajaTxt: { fontSize: 6.5, color: COLORS.inkMuted },
  notasBox: { marginTop: 14, borderWidth: 1, borderColor: COLORS.border, borderRadius: 3, padding: 8, minHeight: 64 },
  notasTit: { fontSize: 7.5, fontWeight: 700, letterSpacing: 1 },
  notasTxt: { fontSize: 8, marginTop: 3, lineHeight: 1.45 },
  firmas: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 34 },
  firma: { width: 160, borderTopWidth: 1, borderTopColor: COLORS.ink, paddingTop: 3 },
  firmaTxt: { fontSize: 7, color: COLORS.inkMuted },
  footer: { position: 'absolute', left: PAD, right: PAD, bottom: 20, borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 5, flexDirection: 'row', justifyContent: 'space-between' },
  footerTxt: { fontSize: 6.5, color: COLORS.inkMuted },
})

// Isométrico completo (nunca recortado) con sus cotas, en grande para el taller.
function IsoMini({ img, m }) {
  const W = COL.iso - 8, H = 74, IX = 2, IY = 2, IW = 66, IH = 44
  if (img?.planta) return <View style={{ width: W, height: H, justifyContent: 'center' }}><Image src={img.src} style={{ width: W, height: H - 4, objectFit: 'contain' }} /></View>   // vista de planta: ya trae sus cotas
  const ancho = num(m?.ancho), fondo = num(m?.fondo), alto = num(m?.alto)
  return (
    <View style={{ width: W, height: H }}>
      {img ? <Image src={img.src} style={{ position: 'absolute', left: IX, top: IY, width: IW, height: IH, objectFit: 'contain' }} /> : null}
      <Svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
        {ancho > 0 ? <DimLineH x={IX} y={IY + IH + 11} width={IW} label={`${ancho}`} /> : null}
        {alto > 0 ? <DimLineV x={IX + IW + 8} y={IY} height={IH} label={`${alto}`} /> : null}
        {ancho > 0 ? <Line x1={IX} y1={IY + IH + 3} x2={IX} y2={IY + IH + 11} stroke={COLORS.copperLine} strokeWidth={0.4} strokeOpacity={0.5} /> : null}
        {ancho > 0 ? <Line x1={IX + IW} y1={IY + IH + 3} x2={IX + IW} y2={IY + IH + 11} stroke={COLORS.copperLine} strokeWidth={0.4} strokeOpacity={0.5} /> : null}
      </Svg>
      {fondo > 0 ? <Text style={{ position: 'absolute', left: IX, width: IW, bottom: 0, textAlign: 'center', fontSize: 6.5, color: COLORS.inkMuted }}>fondo {fondo}</Text> : null}
    </View>
  )
}

function Fila({ f, i }) {
  const celda = (w, extra) => [s.td, { width: w }, extra]
  return (
    <View style={s.tr} wrap={false}>
      <View style={celda(COL.n, { borderLeftWidth: 0, alignItems: 'center', paddingHorizontal: 0 })}><Text style={{ fontSize: 8.5 }}>{i + 1}</Text></View>
      <View style={celda(COL.modelo)}>
        <Text style={s.modelo}>{f.producto}</Text>
        {f.configuracion ? <Text style={s.modeloSub}>{f.configuracion}</Text> : null}
        {f.orientacion ? <Text style={s.modeloOri}>Orientación: {f.orientacion}</Text> : null}
        {f.medidas ? <Text style={s.medidasTxt}>{f.medidas}</Text> : null}
        {f.requisito ? <View style={s.req}><Text style={s.reqL}>REQUISITO ESPECIAL</Text><Text style={s.reqT}>{f.requisito}</Text></View> : null}
        {f.notas ? <Text style={s.notaFila}>{f.notas}</Text> : null}
      </View>
      <View style={celda(COL.img, { alignItems: 'center' })}>{f.foto ? <Image src={f.foto.src} style={s.imgFoto} /> : null}</View>
      <View style={celda(COL.tela, { alignItems: 'flex-start' })}>
        {f.telaCatalogo ? (
          <>
            <View style={s.telaCaja}>
              {f.tela?.imagen ? <Image src={f.tela.imagen.src} style={{ width: 31, height: 31, objectFit: 'cover' }} /> : <View style={{ width: 31, height: 31, backgroundColor: f.tela?.hex || COLORS.panelBg }} />}
            </View>
            <Text style={s.telaTxt}>{f.telaCatalogo}{f.telaGrado ? `\nCategoría ${f.telaGrado}` : ''}{f.telaColor ? `\n${f.telaColor}` : ''}</Text>
          </>
        ) : null}
      </View>
      <View style={celda(COL.iso, { alignItems: 'center' })}>{!f.esLibre && (f.iso || num(f.medidasCm?.ancho) || num(f.medidasCm?.alto)) ? <IsoMini img={f.iso} m={f.medidasCm} /> : null}</View>
      <View style={celda(COL.cant, { alignItems: 'center', paddingHorizontal: 0 })}><Text style={s.cant}>{f.cantidad}</Text></View>
      <View style={celda(COL.check, { alignItems: 'flex-start' })}>
        {f.esLibre ? null : (
          <>
            <View style={s.caja} /><Text style={s.cajaTxt}>Corte / estructura</Text>
            <View style={s.caja} /><Text style={s.cajaTxt}>Tapizado</Text>
            <View style={s.caja} /><Text style={s.cajaTxt}>Revisado</Text>
          </>
        )}
      </View>
    </View>
  )
}

export default function OrdenProduccionPdf({ data: d }) {
  const encabezados = [['#', COL.n], ['Modelo y medidas', COL.modelo], ['Imagen', COL.img], ['Tela y color', COL.tela], ['Isométrico (cm)', COL.iso], ['Cant.', COL.cant], ['Avance', COL.check]]
  return (
    <Document title={`Orden de producción ${d.folio}`} author="Brendell">
      <Page size="LETTER" style={s.page}>
        <View style={s.top}>
          <View>
            <Text style={s.wordmark}>BRENDELL</Text>
            <Text style={s.uso}>Uso interno de fábrica · sin precios</Text>
          </View>
          <View style={{ width: 230 }}>
            <Text style={s.titulo}>ORDEN DE PRODUCCIÓN</Text>
            <View style={[s.meta, { marginTop: 8 }]}><Text style={s.metaK}>No.</Text><Text style={s.metaV}>{d.folio}</Text></View>
            <View style={s.meta}><Text style={s.metaK}>Venta</Text><Text style={s.metaV}>{d.folioVenta}</Text></View>
            <View style={s.meta}><Text style={s.metaK}>Fecha venta</Text><Text style={s.metaV}>{d.fechaVenta ? fmtFecha(new Date(`${d.fechaVenta}T12:00:00`)) : '—'}</Text></View>
            <View style={s.meta}><Text style={[s.metaK, { fontWeight: 700 }]}>Entrega</Text><Text style={[s.metaV, { color: COLORS.ink, fontWeight: 700 }]}>{d.fechaEntrega ? fmtFecha(new Date(`${d.fechaEntrega}T12:00:00`)) : 'Por definir'}</Text></View>
            <View style={s.meta}><Text style={s.metaK}>Piezas</Text><Text style={s.metaV}>{d.piezas}</Text></View>
          </View>
        </View>

        <View style={s.partes}>
          <View style={s.parteBox}>
            <Text style={s.parteLabel}>Cliente</Text>
            <Text style={s.parteTxt}>{[d.cliente.nombre, d.cliente.empresa, d.cliente.telefono].filter(Boolean).join('\n')}</Text>
          </View>
          <View style={s.parteBox}>
            {d.cliente.direccionEntrega ? (<><Text style={s.parteLabel}>Dirección de entrega</Text><Text style={s.parteTxt}>{d.cliente.direccionEntrega}</Text></>) : null}
          </View>
        </View>
        {d.proyecto ? <Text style={s.proyecto}>{d.proyecto}</Text> : null}

        <View style={s.th} fixed>
          {encabezados.map(([txt, w], i) => <Text key={i} style={[s.thCell, { width: w }]}>{txt}</Text>)}
        </View>
        {d.filas.map((f, i) => <Fila key={i} f={f} i={i} />)}

        <View style={s.notasBox} wrap={false}>
          <Text style={s.notasTit}>NOTAS DE PRODUCCIÓN</Text>
          {d.notasProduccion ? <Text style={s.notasTxt}>{d.notasProduccion}</Text> : null}
        </View>

        <View style={s.firmas} wrap={false}>
          {['Elaboró', 'Revisó', 'Recibe taller'].map((t) => <View key={t} style={s.firma}><Text style={s.firmaTxt}>{t} · Nombre y firma</Text></View>)}
        </View>

        <View style={s.footer} fixed>
          <Text style={s.footerTxt}>Brendell · Orden de producción · sin precios</Text>
          <Text style={s.footerTxt} render={({ pageNumber, totalPages }) => `${d.folio} · Página ${pageNumber} de ${totalPages}`} />
        </View>
      </Page>
    </Document>
  )
}
