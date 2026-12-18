// Cómo se guarda la tela por fuera del catálogo: dentro de medidas_cm.tela_externa (sin columna nueva).
const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0 }
export const medidasConTela = (l) => l.tela_ext
  ? { ...(l.medidas_cm ?? {}), tela_externa: { pm: num(l.tela_pm), m: num(l.tela_m), base: num(l.precio_base) } }
  : (l.medidas_cm ?? null)
export const telaDeMedidas = (mc) => mc?.tela_externa
  ? { tela_ext: true, tela_pm: mc.tela_externa.pm ?? '', tela_m: mc.tela_externa.m ?? '', precio_base: mc.tela_externa.base ?? '' }
  : { tela_ext: false, tela_pm: '', tela_m: '', precio_base: '' }
