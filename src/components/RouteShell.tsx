"use client";

import WorkflowNavigation from "@/components/WorkflowNavigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { usePathname } from "next/navigation";

export default function RouteShell({ children }: { children: React.ReactNode }) {
  const pathname=usePathname();
  if(pathname==='/'||pathname==='/acceso'||pathname.startsWith('/pos')||pathname.startsWith('/tap/'))return <>{children}</>;
  return (
    <>
      <Navbar />
      <WorkflowNavigation />
      <div className="flex-1">{children}</div>
      <Footer />
    </>
  );
}