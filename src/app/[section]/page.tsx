import { notFound } from "next/navigation";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { OutboundView } from "@/components/outbound-view";
import { ImpactSimulator } from "@/components/impact-simulator";
const sections: Record<string,string> = { customers:"Customer Brain", intelligence:"Intelligence", "reverse-icp":"Reverse ICP", outbound:"Outbound", simulator:"Simulator" };
export default async function Placeholder({params}:{params:Promise<{section:string}>}) {
  const {section} = await params;
  if (!sections[section]) notFound();
  if (section === "outbound") return <OutboundView/>;
  if (section === "simulator") return <ImpactSimulator/>;
  return <Card className="shadow-none"><CardHeader><CardTitle className="text-base">{sections[section]}</CardTitle><CardDescription>This page is planned for a later phase.</CardDescription></CardHeader></Card>;
}
