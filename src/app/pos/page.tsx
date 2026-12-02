import { prisma } from "@/lib/prisma";
import { currentSeller } from "@/lib/pos/session";
import POSClient from "./POSClient";
import POSAccess from "./POSAccess";
import { redirect } from "next/navigation";
export const dynamic="force-dynamic";
export default async function POSPage(){
 const seller=await currentSeller();if(!seller)redirect("/acceso");
 const turno=await prisma.turnoCaja.findUnique({where:{activoKey:seller.id},select:{id:true,apertura:true,fondoCentavos:true}});
 if(!turno)return <POSAccess seller={{nombre:seller.nombre}}/>;
 const [cars,clients]=await Promise.all([prisma.vehiculo.findMany({include:{colores:true},orderBy:{createdAt:"desc"}}),prisma.cliente.findMany({take:20,orderBy:{createdAt:"desc"}})]);
 return <POSClient key={turno.id} initialCars={cars} initialClients={clients} defaultVendedor={{id:seller.id,nombre:seller.nombre}} apertura={turno.apertura.toISOString()} fondo={Number(turno.fondoCentavos)/100}/>;
}
