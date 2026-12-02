import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSellerSession, posOriginGuard, SELLER_COOKIE } from '@/lib/pos/session';
import { centavos, resumenTurno } from '@/lib/pos/turno';
const headers={'Cache-Control':'no-store'};
const fail=(error:string,status=400)=>NextResponse.json({error},{status,headers});
const serializeGastos=(gastos:{id:string;fecha:Date;concepto:string;categoria:string;metodo:string;montoCentavos:bigint;referencia:string|null}[])=>gastos.map(({montoCentavos,...g})=>({...g,monto:Number(montoCentavos)/100}));
const selectVentas={montoTotal:true,metodoPago:true,id:true,fecha:true,vehiculo:{select:{marca:true,modelo:true}}} as const;
export async function GET(req:NextRequest){
 const seller=await getSellerSession(req.cookies.get(SELLER_COOKIE)?.value);if(!seller)return fail('Inicia sesión como vendedor.',401);
 const turno=await prisma.turnoCaja.findUnique({where:{activoKey:seller.id},include:{transacciones:{select:selectVentas,orderBy:{fecha:'desc'}},gastos:{orderBy:{fecha:'desc'}}}});
 if(!turno)return NextResponse.json({turno:null},{headers});
 return NextResponse.json({turno:{id:turno.id,apertura:turno.apertura,resumen:resumenTurno(turno.fondoCentavos,turno.transacciones,turno.gastos),ventas:turno.transacciones,gastos:serializeGastos(turno.gastos)}},{headers});
}
export async function POST(req:NextRequest){
 const denied=posOriginGuard(req);if(denied)return denied;
 const token=req.cookies.get(SELLER_COOKIE)?.value;
 if(!await getSellerSession(token))return fail('Inicia sesión como vendedor.',401);
 try{
  const {fondo}=await req.json();const fondoCentavos=centavos(fondo);
  const turno=await prisma.$transaction(async tx=>{
   const v=await getSellerSession(token,tx);if(!v)throw new Error('Sesión no válida.');
   return tx.turnoCaja.create({data:{vendedorId:v.id,activoKey:v.id,fondoCentavos},select:{id:true,apertura:true}});
  });
  return NextResponse.json({turno},{status:201,headers});
 }catch(e){return fail((e as {code?:string})?.code==='P2002'?'Ya tienes un turno abierto.':'No se pudo abrir el turno. Revisa el fondo inicial.',409);}
}
export async function PATCH(req:NextRequest){
 const denied=posOriginGuard(req);if(denied)return denied;
 const token=req.cookies.get(SELLER_COOKIE)?.value;
 if(!await getSellerSession(token))return fail('Inicia sesión como vendedor.',401);
 try{
  const {turnoId,contado}=await req.json();if(typeof turnoId!=='string')return fail('Turno inválido.');
  const contadoCentavos=centavos(contado);
  const corte=await prisma.$transaction(async tx=>{
   const v=await getSellerSession(token,tx);if(!v)throw new Error('Sesión no válida.');
   const cierre=new Date();
   const changed=await tx.turnoCaja.updateMany({where:{id:turnoId,activoKey:v.id,cierre:null},data:{activoKey:null,cierre}});
   if(changed.count!==1)throw new Error('El turno ya está cerrado o no te pertenece.');
   const turno=await tx.turnoCaja.findUniqueOrThrow({where:{id:turnoId},include:{transacciones:{select:selectVentas},gastos:true}});
   const resumen=resumenTurno(turno.fondoCentavos,turno.transacciones,turno.gastos);
   const esperadoCentavos=centavos(resumen.esperado);
   const diferenciaCentavos=contadoCentavos-esperadoCentavos;
   const result={id:turno.id,vendedor:v.nombre,apertura:turno.apertura,cierre,...resumen,contado:Number(contadoCentavos)/100,diferencia:Number(diferenciaCentavos)/100,ventas:turno.transacciones,gastosDetalle:serializeGastos(turno.gastos)};
   await tx.turnoCaja.update({where:{id:turno.id},data:{contadoCentavos,esperadoCentavos,diferenciaCentavos,corteJson:JSON.stringify(result)}});
   return result;
  });
  return NextResponse.json({corte},{headers});
 }catch(e){return fail(e instanceof Error&&e.message.startsWith('El turno')?e.message:'No se pudo cerrar el turno. Revisa el efectivo contado e intenta de nuevo.',409);}
}
