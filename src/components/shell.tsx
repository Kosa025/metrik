"use client";
import { useEffect, useState } from "react";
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
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.key.toLowerCase() === "j") { event.preventDefault(); setOpen(v => !v); }
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);
  const title = links.find(([href]) => href === path)?.[1] ?? "Customer Brain";
  return <div className="shell">
    <a href="#main-content" className="sr-only focus:not-sr-only">Skip to content</a>
    <aside className="sidebar">
      <Link href="/" className="flex items-center gap-3 px-2 mb-7"><span className="flex items-center justify-center text-indigo-400 w-7 h-7"><Layers size={21}/></span><span className="text-lg font-semibold tracking-tight">Metrik</span></Link>
      <nav aria-label="Main navigation">{links.map(([href,label,Icon]) => <Link key={href} href={href} className={`navlink ${path === href || (href !== "/" && path.startsWith(href+"/")) ? "active" : ""}`}><Icon size={17} aria-hidden="true"/>{label}</Link>)}</nav>
      <div className="sidebar-footer"><span>Period</span><strong>{meta.period ?? "Missing data"}</strong><span>Data source</span><strong>{meta.data_origin ?? "Missing data"}</strong></div>
    </aside>
    <div className="workspace">
      <header className="topbar"><h1 className="font-semibold text-lg">{title}</h1><div className="flex items-center gap-3 flex-wrap">

        {meta.data_origin === "synthetic" && <span className="pill bg-zinc-800 text-zinc-400">Synthetic data</span>}
        <button className="primary" aria-expanded={open} onClick={()=>setOpen(!open)}><Sparkles size={15} aria-hidden="true"/> Ask Metrik <kbd className="text-xs muted">Ctrl+J</kbd></button>
      </div></header>
      <main id="main-content" className="content">{children}</main>
    </div>
    {open && <aside className="ask-panel"><div className="flex justify-between items-center"><h2 className="font-semibold">Ask Metrik</h2><button aria-label="Close panel" onClick={()=>setOpen(false)}><X size={18}/></button></div><p className="muted text-sm mt-4">The assistant will be available in a later phase.</p></aside>}
  </div>;
}