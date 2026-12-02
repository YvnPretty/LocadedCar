import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ADMIN_COOKIE, findAdminSession, isSameOrigin } from '../admin/session';
import { SELLER_COOKIE, getSellerSession } from '../pos/session';
import { NextResponse, type NextRequest } from 'next/server';
export async function staffFromTokens(admin?:string,seller?:string){
 const a=await findAdminSession(admin);if(a)return {role:'admin' as const,nombre:a.username};
 const v=await getSellerSession(seller);return v?{role:'seller' as const,nombre:v.nombre,id:v.id}:null;
}
export async function currentStaff(){const c=await cookies();return staffFromTokens(c.get(ADMIN_COOKIE)?.value,c.get(SELLER_COOKIE)?.value);}
export async function requireStaff(){const staff=await currentStaff();if(!staff)redirect('/');return staff;}
export async function requestStaff(req:NextRequest){return staffFromTokens(req.cookies.get(ADMIN_COOKIE)?.value,req.cookies.get(SELLER_COOKIE)?.value);}
export function originDenied(req:Request){return isSameOrigin(req)?null:NextResponse.json({error:'Solicitud no permitida.'},{status:403});}
