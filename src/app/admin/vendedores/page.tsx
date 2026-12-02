import { getAdminSession } from '@/lib/admin/access';
import { prisma } from '@/lib/prisma';
import VendedoresClient from './VendedoresClient';
export const dynamic='force-dynamic';
export default async function Page(){
 if(!await getAdminSession())return null;
 const [vendedores,turnos]=await Promise.all([prisma.vendedor.findMany({select:{id:true,nombre:true,usuario:true,autorizado:true},orderBy:{nombre:'asc'}}),prisma.turnoCaja.findMany({include:{vendedor:{select:{nombre:true}},_count:{select:{transacciones:true}}},orderBy:{apertura:'desc'},take:100})]);
 return <VendedoresClient vendedores={vendedores} turnos={turnos.map(t=>({id:t.id,vendedor:t.vendedor.nombre,apertura:t.apertura.toISOString(),cierre:t.cierre?.toISOString()??null,operaciones:t._count.transacciones,corte:t.corteJson?JSON.parse(t.corteJson):null}))}/>;
}
