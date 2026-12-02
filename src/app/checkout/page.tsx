import { redirect } from 'next/navigation';
import { requireStaff } from '@/lib/operacion/access';
import { PrismaClient } from "@prisma/client";
import CheckoutClient from "./CheckoutClient";

const prisma = new PrismaClient();
export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ vehiculoId?: string }>;
}) {
  const staff=await requireStaff();if(staff.role==='seller')redirect('/pos');
  const { vehiculoId } = await searchParams;

  const cars = await prisma.vehiculo.findMany({
    include: { colores: true },
    orderBy: { createdAt: "desc" }
  });

  const selectedCar = cars.find(c => c.id === vehiculoId);

  return <CheckoutClient key={vehiculoId || "resume"} cars={cars} initialCar={selectedCar} />;
}
