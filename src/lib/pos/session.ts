import { cookies } from 'next/headers';
import { createHash, randomBytes } from 'node:crypto';
import { prisma } from '../prisma';
import { verifyPassword } from '../admin/password';
import { isSameOrigin } from '../admin/session';
import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';

export const SELLER_COOKIE='locaded_vendedor';
export const SELLER_TTL=8*60*60;
export const hashSellerToken=(token:string)=>createHash('sha256').update(token).digest('hex');
const dummyHash=`scrypt-v1$${'0'.repeat(32)}$${'0'.repeat(128)}`;
export const posOriginGuard=(request:Request)=>isSameOrigin(request)?null:NextResponse.json({error:'Solicitud no permitida.'},{status:403});
export async function getSellerSession(token?: string, db: Prisma.TransactionClient = prisma) {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const session=await db.vendedorSession.findUnique({where:{tokenHash:hashSellerToken(token)},select:{expiresAt:true,vendedor:{select:{id:true,nombre:true,usuario:true,autorizado:true}}}});
  return session && session.expiresAt>new Date() && session.vendedor.autorizado ? session.vendedor : null;
}
export async function sellerToken(){return (await cookies()).get(SELLER_COOKIE)?.value;}
export async function currentSeller(){return getSellerSession(await sellerToken());}
export async function loginSeller(usuario:string,password:string,previous?:string){
  const now=new Date();
  const limit=await prisma.$transaction(async tx=>{
    await tx.adminLoginLimit.deleteMany({where:{key:'seller-login',resetsAt:{lte:now}}});
    return tx.adminLoginLimit.upsert({where:{key:'seller-login'},create:{key:'seller-login',attempts:1,resetsAt:new Date(now.getTime()+15*60_000)},update:{attempts:{increment:1}}});
  });
  if(limit.attempts>30)return {status:429 as const,error:'Demasiados intentos. Intenta en 15 minutos.'};
  const seller=await prisma.vendedor.findUnique({where:{usuario}});
  const valid=await verifyPassword(password,seller?.contrasena.startsWith('scrypt-v1$')?seller.contrasena:dummyHash);
  if(!valid||!seller?.autorizado)return {status:401 as const,error:'Credenciales incorrectas o vendedor no autorizado.'};
  const token=randomBytes(32).toString('hex');
  await prisma.$transaction(async tx=>{
    const active=await tx.vendedor.findUnique({where:{id:seller.id},select:{autorizado:true,contrasena:true}});
    if(!active?.autorizado||active.contrasena!==seller.contrasena)throw new Error('Vendedor no autorizado.');
    await tx.vendedorSession.deleteMany({where:{OR:[{expiresAt:{lte:now}},...(previous?[{tokenHash:hashSellerToken(previous)}]:[])]}});
    await tx.vendedorSession.create({data:{tokenHash:hashSellerToken(token),vendedorId:seller.id,expiresAt:new Date(now.getTime()+SELLER_TTL*1000)}});
  });
  return {status:200 as const,token};
}
