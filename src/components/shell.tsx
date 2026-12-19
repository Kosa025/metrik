"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, Layers, Target, Send, SlidersHorizontal, Sparkles } from "lucide-react";
import type { Meta } from "@/lib/metrik/types";
import { SidebarProvider, Sidebar, SidebarHeader, SidebarContent, SidebarFooter, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";

const links = [
  ["/","Overview",LayoutDashboard],["/customers","Customer Brain",Users],["/intelligence","Intelligence",Layers],
  ["/reverse-icp","Reverse ICP",Target],["/outbound","Outbound",Send],["/simulator","Simulator",SlidersHorizontal]
] as const;

export function Shell({children,meta}:{children:React.ReactNode;meta:Meta}) {
  const path = usePathname();
  const [open,setOpen] = useState(false);
  useEffect(() => {
    const handleKey = (event:KeyboardEvent) => {
      if (event.ctrlKey && event.key.toLowerCase() === "j") { event.preventDefault(); setOpen(v=>!v); }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);
  const title = links.find(([href])=>href === path || (href !== "/" && path.startsWith(href+"/")))?.[1] ?? "Overview";
  return <SidebarProvider style={{"--sidebar-width":"220px"} as React.CSSProperties}>
    <a href="#main-content" className="sr-only focus:not-sr-only">Skip to content</a>
    <Sidebar collapsible="offcanvas">
      <SidebarHeader><Link href="/" className="flex items-center gap-2 px-2 py-2 font-semibold"><Layers className="size-4 shrink-0"/>Metrik</Link></SidebarHeader>
      <SidebarContent><SidebarMenu className="px-2">{links.map(([href,label,Icon]) => {
        const active = path === href || (href !== "/" && path.startsWith(href+"/"));
        return <SidebarMenuItem key={href}><SidebarMenuButton asChild isActive={active} className="data-[active=true]:border-l-2 data-[active=true]:border-foreground">
          <Link href={href} aria-current={active?"page":undefined}><Icon aria-hidden="true"/><span>{label}</span></Link>
        </SidebarMenuButton></SidebarMenuItem>;
      })}</SidebarMenu></SidebarContent>
      <SidebarFooter className="border-t p-3 text-xs text-muted-foreground">
        <span>Period <span className="text-foreground">{meta.period ?? "Missing data"}</span></span>
        <span>Data source <span className="text-foreground">{meta.data_origin ?? "Missing data"}</span></span>
      </SidebarFooter>
    </Sidebar>
    <SidebarInset className="min-w-0">
      <header className="flex min-h-14 items-center justify-between gap-3 border-b px-6">
        <div className="flex items-center gap-2"><SidebarTrigger/><h1 className="text-base font-semibold">{title}</h1></div>
        <div className="flex items-center gap-2"><span className="hidden text-xs text-muted-foreground md:inline">{meta.period}</span><Badge variant="outline" className="text-muted-foreground"><span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-muted-foreground"/>Synthetic demo</Badge>
          <Button variant="outline" size="sm" onClick={()=>setOpen(true)}><Sparkles data-icon="inline-start"/>Ask Metrik</Button></div>
      </header>
      <main id="main-content" className="mx-auto w-full max-w-[1400px] p-6">{children}</main>
    </SidebarInset>
    <Sheet open={open} onOpenChange={setOpen}><SheetContent side="right">
      <SheetHeader><SheetTitle>Ask Metrik</SheetTitle><SheetDescription>Assistant panel</SheetDescription></SheetHeader>
      <p className="px-4 text-sm text-muted-foreground">The assistant will be available in a later phase.</p>
    </SheetContent></Sheet>
  </SidebarProvider>;
}
