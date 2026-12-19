"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard } from "lucide-react";
import { Users } from "lucide-react";
import { Layers } from "lucide-react";
import { Target } from "lucide-react";
import { Send } from "lucide-react";
import { SlidersHorizontal } from "lucide-react";
import { Sparkles } from "lucide-react";
import { X } from "lucide-react";
import type { Meta } from "@/lib/metrik/types";
const links = [
  ["/","Overview",LayoutDashboard],["/customers","Customer Brain",Users],["/intelligence","Intelligence",Layers],
  ["/reverse-icp","Reverse ICP",Target],["/outbound","Outbound",Send],["/simulator","Simulator",SlidersHorizontal]
] as const;
export function Shell({children,meta}:{children:React.ReactNode;meta:Meta}) {
  const path = usePathname();
  const [open,setOpen] = useState(false);
  const title = links.find(([href]) => href === path)?.[1] ?? "Customer Brain";
  return <div className="shell">
    <aside className="sidebar">
      <Link href="/" className="flex items-center gap-3 px-2 mb-9"><span className="flex items-center justify-center bg-indigo-600 text-white rounded-xl w-9 h-9"><Layers size={21}/></span><span className="text-xl font-bold tracking-tight">Metrik</span></Link>
      <div className="px-3 text-xs font-semibold uppercase tracking-widest muted mb-3">Workspace</div>
      <nav aria-label="Main navigation">{links.map(([href,label,Icon]) => <Link key={href} href={href} className={`navlink ${path === href || (href !== "/" && path.startsWith(href+"/")) ? "active" : ""}`}><Icon size={18}/>{label}</Link>)}</nav>
      <div className="mt-12 px-3 text-xs muted">AI Customer Brain</div>
    </aside>
    <div className="workspace">
      <header className="topbar"><h1 className="font-semibold text-lg">{title}</h1><div className="flex items-center gap-3 flex-wrap">
        <span className="text-sm muted">{meta.period ?? "Missing data"}</span>
        {meta.data_origin === "synthetic" && <span className="pill bg-zinc-100 text-zinc-600">Synthetic data</span>}
        <button className="primary" onClick={()=>setOpen(!open)}><Sparkles size={16}/> Ask Metrik</button>
      </div></header>
      <main className="content">{children}</main>
    </div>
    {open && <aside className="ask-panel"><div className="flex justify-between items-center"><h2 className="font-semibold">Ask Metrik</h2><button aria-label="Close panel" onClick={()=>setOpen(false)}><X size={18}/></button></div><p className="muted text-sm mt-4">The assistant will be available in a later phase.</p></aside>}
  </div>;
}
