import {test} from 'node:test';
import assert from 'node:assert/strict';
import {centavos,resumenTurno} from './turno';
test('corte separa efectivo, pagos electrónicos y financiación',()=>{
 const r=resumenTurno(BigInt(100000),[{montoTotal:500,metodoPago:'efectivo'},{montoTotal:1000,metodoPago:'tarjeta'},{montoTotal:250,metodoPago:'financiamiento'}]);
 assert.equal(r.esperado,1500);assert.equal(r.total,1750);assert.equal(r.operaciones,3);assert.equal(r.financiamiento,250);
});
test('corte valida importes y redondeo',()=>{assert.equal(centavos(12.34),BigInt(1234));for(const n of [-1,NaN,1.001,'100'])assert.throws(()=>centavos(n));assert.equal(resumenTurno(BigInt(0),[]).esperado,0);});
