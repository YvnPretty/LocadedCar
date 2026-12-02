import { prisma } from "@/lib/prisma";
import { currentSeller } from "@/lib/pos/session";
import POSClient from "./POSClient";
import POSAccess from "./POSAccess";
export const dynamic="force-dynamic";
export default async function POSPage(){
 const seller=await currentSeller();
 if(!seller)return <POSAccess seller={null}/>;
 const turno=await prisma.turnoCaja.findUnique({where:{activoKey:seller.id},select:{id:true}});
 if(!turno)return <POSAccess seller={{nombre:seller.nombre}}/>;
 const [cars,clients]=await Promise.all([prisma.vehiculo.findMany({include:{colores:true},orderBy:{createdAt:"desc"}}),prisma.cliente.findMany({take:20,orderBy:{createdAt:"desc"}})]);
 return <POSClient key={turno.id} initialCars={cars} initialClients={clients} defaultVendedor={{id:seller.id,nombre:seller.nombre}}/>;
}
