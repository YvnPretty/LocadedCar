import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { SELLER_COOKIE, SELLER_TTL, getSellerSession, hashSellerToken, loginSeller, posOriginGuard } from '@/lib/pos/session';
import { ADMIN_COOKIE,revokeAdminSession } from '@/lib/admin/session';
export const runtime='nodejs';
const headers={'Cache-Control':'no-store'};
const opts={httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict' as const,path:'/'};
export async function GET(req:NextRequest){
 const seller=await getSellerSession(req.cookies.get(SELLER_COOKIE)?.value);
 return NextResponse.json({seller},{status:seller?200:401,headers});
}
export async function POST(req:NextRequest){
 const denied=posOriginGuard(req);if(denied)return denied;
 try{
  const raw=await req.text();if(raw.length>2048)return NextResponse.json({error:'Datos inválidos.'},{status:400,headers});
  const {usuario,password}=JSON.parse(raw);
  if(typeof usuario!=='string'||typeof password!=='string'||!usuario.trim()||usuario.length>64||!password||password.length>256)return NextResponse.json({error:'Ingresa usuario y contraseña.'},{status:400,headers});
  const result=await loginSeller(usuario.trim().toLowerCase(),password,req.cookies.get(SELLER_COOKIE)?.value);
  if(result.status!==200)return NextResponse.json({error:result.error},{status:result.status,headers});
  await revokeAdminSession(req.cookies.get(ADMIN_COOKIE)?.value);
  const response=NextResponse.json({success:true},{headers});response.cookies.set(ADMIN_COOKIE,'',{...opts,maxAge:0});response.cookies.set(SELLER_COOKIE,result.token,{...opts,maxAge:SELLER_TTL});return response;
 }catch{return NextResponse.json({error:'No se pudo iniciar sesión.'},{status:400,headers});}
}
export async function DELETE(req:NextRequest){
 const denied=posOriginGuard(req);if(denied)return denied;
 const token=req.cookies.get(SELLER_COOKIE)?.value;if(token)await prisma.vendedorSession.deleteMany({where:{tokenHash:hashSellerToken(token)}});
 const response=NextResponse.json({success:true},{headers});response.cookies.set(SELLER_COOKIE,'',{...opts,maxAge:0});return response;
}
