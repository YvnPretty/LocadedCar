import {requireStaff} from '@/lib/operacion/access';
import {fechaCDMX} from '@/lib/operacion/periodo';
import Reports from './Reports';
export const dynamic='force-dynamic';
export default async function Page(){const staff=await requireStaff();return <Reports role={staff.role} fechaInicial={fechaCDMX()}/>;}
