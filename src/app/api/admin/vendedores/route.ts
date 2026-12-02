import { NextResponse } from 'next/server';
import { adminApiGuard } from '@/lib/admin/access';
import { hashPassword } from '@/lib/admin/password';
import { prisma } from '@/lib/prisma';
const select={id:true,nombre:true,usuario:true,autorizado:true,createdAt:true} as const;
export async function GET(){
 const denied=await adminApiGuard();if(denied)return denied;
 const vendedores=await prisma.vendedor.findMany({select,orderBy:{nombre:'asc'}});
 return NextResponse.json({vendedores},{headers:{'Cache-Control':'no-store'}});
}
export async function POST(req:Request){
 const denied=await adminApiGuard(req);if(denied)return denied;
 try{
  const body=await req.json();const nombre=typeof body.nombre==='string'?body.nombre.trim():'';const usuario=typeof body.usuario==='string'?body.usuario.trim().toLowerCase():'';const password=body.password;
  if(!nombre||nombre.length>100||!/^([a-z0-9._-]{3,64})$/.test(usuario)||['concierge_vip','pos_terminal_01','web_concierge'].includes(usuario)||typeof password!=='string'||password.length<10||password.length>128)return NextResponse.json({error:'Nombre, usuario válido y contraseña de 10 a 128 caracteres requeridos.'},{status:400});
  const vendedor=await prisma.vendedor.create({data:{nombre,usuario,contrasena:await hashPassword(password),autorizado:true},select});
  return NextResponse.json({vendedor},{status:201});
 }catch(e){return NextResponse.json({error:(e as {code?:string})?.code==='P2002'?'El usuario ya existe.':'No se pudo registrar el vendedor.'},{status:(e as {code?:string})?.code==='P2002'?409:400});}
}
export async function PATCH(req:Request){
 const denied=await adminApiGuard(req);if(denied)return denied;
 try{
  const {id,autorizado}=await req.json();
  if(typeof id!=='string'||typeof autorizado!=='boolean')return NextResponse.json({error:'Datos inválidos.'},{status:400});
  const result=await prisma.$transaction(async tx=>{
   const v=await tx.vendedor.findUnique({where:{id}});
   if(!v||['concierge_vip','pos_terminal_01','web_concierge'].includes(v.usuario)||!v.contrasena.startsWith('scrypt-v1$'))return null;
   if(!autorizado&&await tx.turnoCaja.findUnique({where:{activoKey:id}}))throw new Error('Cierra primero el turno abierto del vendedor.');
   const vendedor=await tx.vendedor.update({where:{id},data:{autorizado},select});
   if(!autorizado)await tx.vendedorSession.deleteMany({where:{vendedorId:id}});
   return vendedor;
  });
  return result?NextResponse.json({vendedor:result}):NextResponse.json({error:'Vendedor no editable.'},{status:404});
 }catch(e){return NextResponse.json({error:e instanceof Error&&e.message.startsWith('Cierra')?e.message:'No se pudo actualizar.'},{status:409});}
}
