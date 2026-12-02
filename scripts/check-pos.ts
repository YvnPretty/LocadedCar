import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { NextRequest } from 'next/server';
import { prisma } from '../src/lib/prisma';
import { hashPassword } from '../src/lib/admin/password';
import { POST as login } from '../src/app/api/pos/session/route';
import { POST as openShift, GET as getShift, PATCH as closeShift } from '../src/app/api/pos/turno/route';
import { POST as sell } from '../src/app/api/pos/transaccion/route';
import { POST as tap } from '../src/app/api/payments/contactless/route';
import { SELLER_COOKIE } from '../src/lib/pos/session';
import { POST as expense } from '../src/app/api/pos/gastos/route';
import { GET as report } from '../src/app/api/reportes/route';

async function main(){
 const prevRender=process.env.RENDER_EXTERNAL_URL, prevRailway=process.env.RAILWAY_PUBLIC_DOMAIN;
 delete process.env.RENDER_EXTERNAL_URL;delete process.env.RAILWAY_PUBLIC_DOMAIN;
 const suffix=randomUUID(),usuario='test-'+suffix,password='POS-test-password-2026!',correo=suffix+'@example.invalid';
 let vendedorId:string|undefined,vehiculoId:string|undefined;
 let token='';
 const req=(method:string,path:string,body?:unknown,auth=true)=>new NextRequest('http://localhost:3000'+path,{method,headers:{origin:'http://localhost:3000','Content-Type':'application/json',...(auth&&token?{cookie:SELLER_COOKIE+'='+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const check=async(r:Response,status:number)=>{const data=await r.json();assert.equal(r.status,status,JSON.stringify(data));return data;};
 try{
  await prisma.adminLoginLimit.deleteMany({where:{key:'seller-login'}});
  const vendedor=await prisma.vendedor.create({data:{nombre:'Vendedor de prueba',usuario,contrasena:await hashPassword(password),autorizado:false}});vendedorId=vendedor.id;
  const car=await prisma.vehiculo.create({data:{marca:'Toyota',modelo:'Supra',anio:2024,precio:100000,tipo:'deportivo'}});vehiculoId=car.id;
  const payload={vehiculoId:car.id,cliente:{nombre:'Cliente de prueba',correo},modalidad:'contado',metodoPago:'efectivo',montoTotal:100000,montoRecibido:100500,descuento:0,vendedorNombre:'Impostor'};
  await check(await sell(req('POST','/api/pos/transaccion',payload,false)),401);
  await check(await login(req('POST','/api/pos/session',{usuario,password},false)),401);
  await prisma.vendedor.update({where:{id:vendedor.id},data:{autorizado:true}});
  const signed=await login(req('POST','/api/pos/session',{usuario,password},false));
  const signedCookie=signed.headers.get('set-cookie')?.match(/locaded_vendedor=([a-f0-9]{64})/);
  await check(signed,200);assert.ok(signedCookie);token=signedCookie[1];
  await check(await sell(req('POST','/api/pos/transaccion',payload)),422);
  const opened=await check(await openShift(req('POST','/api/pos/turno',{fondo:500})),201);
  await check(await openShift(req('POST','/api/pos/turno',{fondo:0})),409);
  await check(await tap(req('POST','/api/payments/contactless',{amount:0,vehicle:'Auto',vehicleId:car.id})),422);
  const simulated=await check(await tap(req('POST','/api/payments/contactless',{amount:100000,vehicle:'Auto',vehicleId:car.id})),200);
  assert.equal(simulated.data.turnoId,opened.turno.id);
  const sale=await check(await sell(req('POST','/api/pos/transaccion',payload)),200);
  assert.equal(sale.data.vendedor.id,vendedor.id);assert.equal(sale.data.cambio,500);
  const stored=await prisma.transaccion.findUniqueOrThrow({where:{id:sale.data.transaccionId}});
  assert.equal(stored.turnoId,opened.turno.id);assert.equal(stored.metodoPago,'efectivo');
  await check(await sell(req('POST','/api/pos/transaccion',payload)),409);
  const gasto={turnoId:opened.turno.id,concepto:'Limpieza demo',categoria:'Servicios',metodo:'efectivo',monto:250};
  await check(await expense(req('POST','/api/pos/gastos',gasto,false)),401);
  await check(await expense(req('POST','/api/pos/gastos',{...gasto,monto:200000})),409);
  await check(await expense(req('POST','/api/pos/gastos',gasto)),201);
  await check(await expense(req('POST','/api/pos/gastos',{...gasto,metodo:'tarjeta',monto:100})),201);
  await check(await report(req('GET','/api/reportes',undefined,false)),401);
  const day=await check(await report(req('GET','/api/reportes?periodo=dia')),200);
  assert.equal(day.resumen.total,100000);assert.equal(day.resumen.gastos,350);
  const summary=await check(await getShift(req('GET','/api/pos/turno')),200);
  assert.equal(summary.turno.resumen.esperado,100250);
  const result=await check(await closeShift(req('PATCH','/api/pos/turno',{turnoId:opened.turno.id,contado:100240})),200);
  assert.equal(result.corte.diferencia,-10);assert.equal(result.corte.operaciones,1);
  assert.equal((await prisma.turnoCaja.findUniqueOrThrow({where:{id:opened.turno.id}})).diferenciaCentavos,-BigInt(1000));
  await check(await closeShift(req('PATCH','/api/pos/turno',{turnoId:opened.turno.id,contado:100240})),409);
  await check(await sell(req('POST','/api/pos/transaccion',payload)),422);
  await check(await expense(req('POST','/api/pos/gastos',gasto)),409);
  const week=await check(await report(req('GET','/api/reportes?periodo=semana')),200);
  assert.equal(week.turnos.length,1);assert.equal(week.turnos[0].diferencia,-10);
  await prisma.vendedor.update({where:{id:vendedor.id},data:{autorizado:false}});
  await check(await getShift(req('GET','/api/pos/turno')),401);
  console.log('POS E2E PASS: authorization, shift, sale, receipt, cash variance, closed-shift and duplicate rejection.');
 }finally{
  if(vehiculoId){await prisma.transaccion.deleteMany({where:{vehiculoId}});await prisma.vehiculo.deleteMany({where:{id:vehiculoId}});}
  await prisma.cliente.deleteMany({where:{correo}});
  if(vendedorId){await prisma.gastoCaja.deleteMany({where:{turno:{vendedorId}}});await prisma.turnoCaja.deleteMany({where:{vendedorId}});await prisma.vendedorSession.deleteMany({where:{vendedorId}});await prisma.vendedor.deleteMany({where:{id:vendedorId}});}
  await prisma.adminLoginLimit.deleteMany({where:{key:'seller-login'}});
  await prisma.$disconnect();
  if(prevRender!==undefined)process.env.RENDER_EXTERNAL_URL=prevRender;if(prevRailway!==undefined)process.env.RAILWAY_PUBLIC_DOMAIN=prevRailway;
 }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
