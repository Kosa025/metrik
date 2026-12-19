import { notFound } from "next/navigation";
const sections: Record<string,string> = { customers:"Customer Brain", intelligence:"Intelligence", "reverse-icp":"Reverse ICP", outbound:"Outbound", simulator:"Simulator" };
export default async function Placeholder({params}:{params:Promise<{section:string}>}) {
  const {section} = await params;
  if (!sections[section]) notFound();
  return <section className="panel p-8"><h2 className="text-2xl font-semibold">{sections[section]}</h2><p className="muted mt-2">This page is planned for a later phase.</p></section>;
}