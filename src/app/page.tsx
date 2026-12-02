import { redirect } from 'next/navigation';
import { currentStaff } from '@/lib/operacion/access';
import AccessPortal from '@/components/AccessPortal';
export const dynamic='force-dynamic';
export default async function Home(){const staff=await currentStaff();if(staff)redirect(staff.role==='admin'?'/admin':'/pos');return <AccessPortal/>;}
