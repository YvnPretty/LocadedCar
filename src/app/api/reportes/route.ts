import {NextRequest,NextResponse} from 'next/server';
import {requestStaff} from '@/lib/operacion/access';
import {fechaCDMX,periodoCDMX} from '@/lib/operacion/periodo';
import {prisma} from '@/lib/prisma';
import {resumenTurno} from '@/lib/pos/turno';
export async function GET(req:NextRequest){
 const staff=await requestStaff(req);if(!staff)return NextResponse.json({error:'Inicia sesión.'},{status:401});
 try{
  const semana=req.nextUrl.searchParams.get('periodo')==='semana',fecha=req.nextUrl.searchParams.get('fecha')||fechaCDMX();
  const {desde,hasta,inicio,fin}=periodoCDMX(fecha,semana);
  const rango={gte:desde,lt:hasta};
  const vendedor=staff.role==='seller'?{vendedorId:staff.id}:{};
  const [ventas,gastos,turnos]=await prisma.$transaction([
   prisma.transaccion.findMany({where:{fecha:rango,...vendedor},select:{id:true,fecha:true,montoTotal:true,metodoPago:true,vehiculo:{select:{marca:true,modelo:true}},vendedor:{select:{nombre:true}},turnoId:true},orderBy:{fecha:'asc'}}),
   prisma.gastoCaja.findMany({where:{fecha:rango,turno:vendedor},include:{turno:{select:{vendedor:{select:{nombre:true}}}}},orderBy:{fecha:'asc'}}),
   prisma.turnoCaja.findMany({where:{cierre:rango,...vendedor},select:{id:true,apertura:true,cierre:true,fondoCentavos:true,esperadoCentavos:true,contadoCentavos:true,diferenciaCentavos:true,vendedor:{select:{nombre:true}}},orderBy:{cierre:'asc'}})
  ]);
  const resumen=resumenTurno(BigInt(0),ventas,gastos);
  return NextResponse.json({inicio,fin,periodo:semana?'Semana':'Día',alcance:staff.role==='admin'?'Todos los vendedores y canal web':staff.nombre,resumen:{operaciones:resumen.operaciones,total:resumen.total,efectivo:resumen.efectivo,tarjeta:resumen.tarjeta,contactless:resumen.contactless,spei:resumen.spei,financiamiento:resumen.financiamiento,otros:resumen.otros,gastos:resumen.gastos,gastosEfectivo:resumen.gastosEfectivo,gastosElectronicos:resumen.gastosElectronicos,netoEfectivo:resumen.efectivo-resumen.gastosEfectivo},ventas,gastos:gastos.map(({montoCentavos,turno,...g})=>({...g,monto:Number(montoCentavos)/100,vendedor:turno.vendedor.nombre})),turnos:turnos.map(t=>({id:t.id,apertura:t.apertura,cierre:t.cierre,vendedor:t.vendedor.nombre,fondo:Number(t.fondoCentavos)/100,esperado:Number(t.esperadoCentavos??0)/100,contado:Number(t.contadoCentavos??0)/100,diferencia:Number(t.diferenciaCentavos??0)/100}))},{headers:{'Cache-Control':'no-store'}});
 }catch(e){return NextResponse.json({error:'No se pudo consultar el periodo. Revisa la fecha.'},{status:400});}
}
