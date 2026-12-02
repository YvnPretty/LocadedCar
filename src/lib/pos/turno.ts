import { money } from './payment';
export const MAX_CENTAVOS = 100_000_000_000_000;
export function centavos(value: unknown): bigint {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > MAX_CENTAVOS / 100 || Math.abs(value * 100 - Math.round(value * 100)) > 0.001) throw new Error('Importe inválido: usa un número positivo con máximo dos decimales.');
  return BigInt(Math.round(value * 100));
}
export function resumenTurno(fondo: bigint, ventas: { montoTotal: number; metodoPago: string | null }[], gastos: { montoCentavos: bigint; metodo: string }[] = []) {
  const tipos = ['efectivo','tarjeta','contactless','spei','financiamiento','otros'] as const;
  const totales = Object.fromEntries(tipos.map(k=>[k,0])) as Record<typeof tipos[number],number>;
  for (const v of ventas) {
    const tipo = tipos.find(k => k === v.metodoPago) ?? 'otros';
    totales[tipo] += Number(centavos(money(v.montoTotal)));
    if (!Number.isSafeInteger(totales[tipo])) throw new Error('Total excede el límite.');
  }
  const total = Object.values(totales).reduce((a,b)=>a+b,0);
  const gastoTotal = gastos.reduce((a,g)=>a+Number(g.montoCentavos),0);
  const gastoEfectivo = gastos.filter(g=>g.metodo==='efectivo').reduce((a,g)=>a+Number(g.montoCentavos),0);
  const esperado = Number(fondo) + totales.efectivo - gastoEfectivo;
  if (!Number.isSafeInteger(total) || !Number.isSafeInteger(esperado)) throw new Error('Total excede el límite.');
  return { operaciones: ventas.length, fondo: Number(fondo)/100, efectivo: totales.efectivo/100, tarjeta: totales.tarjeta/100, contactless: totales.contactless/100, spei: totales.spei/100, financiamiento: totales.financiamiento/100, otros: totales.otros/100, total: total/100, gastos: gastoTotal/100, gastosEfectivo: gastoEfectivo/100, gastosElectronicos: (gastoTotal-gastoEfectivo)/100, esperado: esperado/100 };
}
