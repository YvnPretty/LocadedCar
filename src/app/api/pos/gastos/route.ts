import { NextRequest,NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { SELLER_COOKIE,getSellerSession,posOriginGuard } from '@/lib/pos/session';
import { centavos,resumenTurno } from '@/lib/pos/turno';
export async function POST(req:NextRequest){
 const denied=posOriginGuard(req);if(denied)return denied;
 const token=req.cookies.get(SELLER_COOKIE)?.value;if(!await getSellerSession(token))return NextResponse.json({error:'Vendedor no autorizado.'},{status:401});
 try{
  const {turnoId,concepto,categoria,metodo,monto,referencia}=await req.json();
  if(typeof turnoId!=='string'||typeof concepto!=='string'||!concepto.trim()||concepto.length>200||typeof categoria!=='string'||!categoria.trim()||categoria.length>60||!['efectivo','tarjeta','spei'].includes(metodo)||referencia!=null&&(typeof referencia!=='string'||referencia.length>100))return NextResponse.json({error:'Completa los datos del gasto.'},{status:400});
  const montoCentavos=centavos(monto);if(montoCentavos<=BigInt(0))return NextResponse.json({error:'El importe debe ser mayor que cero.'},{status:400});
  const gasto=await prisma.$transaction(async tx=>{
   const v=await getSellerSession(token,tx);if(!v)throw Error('Sesión no válida.');
   const lock=await tx.turnoCaja.updateMany({where:{id:turnoId,activoKey:v.id,cierre:null},data:{activoKey:v.id}});if(lock.count!==1)throw Error('Turno cerrado o no autorizado.');
   const turno=await tx.turnoCaja.findUniqueOrThrow({where:{id:turnoId},include:{transacciones:{select:{montoTotal:true,metodoPago:true}},gastos:true}});
   if(metodo==='efectivo'&&montoCentavos>centavos(resumenTurno(turno.fondoCentavos,turno.transacciones,turno.gastos).esperado))throw Error('No hay efectivo suficiente en caja.');
   return tx.gastoCaja.create({data:{turnoId,concepto:concepto.trim(),categoria:categoria.trim(),metodo,montoCentavos,referencia:referencia?.trim()||null},select:{id:true}});
  });return NextResponse.json({gasto},{status:201});
 }catch(e){const msg=e instanceof Error?e.message:'';return NextResponse.json({error:['No hay efectivo suficiente en caja.','Turno cerrado o no autorizado.','Sesión no válida.'].includes(msg)?msg:'No se pudo registrar el gasto. Revisa los datos.'},{status:409});}
}
