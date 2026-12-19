"use client";
import { ChartContainer } from "@/components/ui/chart";
import { useRouter } from "next/navigation";
import { ScatterChart, Scatter, XAxis, YAxis, ZAxis, Tooltip, CartesianGrid, BarChart, Bar, Cell } from "recharts";
export interface ChartRow { id:string; name:string; credits:number|null; rate:number|null; pillar:string|null; contribution:number|null }
const colors:Record<string,string> = {Grow:"#059669",Protect:"#d97706",Recover:"#0284c7","Data check":"#7c3aed"};
export function OverviewCharts({rows}:{rows:ChartRow[]}) {
  const router = useRouter();
  const known = rows.filter(r=>r.credits!=null && r.rate!=null);
  const unknown = rows.filter(r=>r.rate==null);
  const contributions = rows.filter(r=>r.contribution!=null).sort((a,b)=>(b.contribution ?? 0)-(a.contribution ?? 0));
  return <>
    <div className="panel p-5">
      <h3 className="font-semibold">Credit consumption and success</h3>
      <p className="muted text-sm mt-1">Credit volume alone can conceal failing workflows.</p>
      <div className="h-72 mt-3"><ChartContainer className="h-full">
        <ScatterChart margin={{top:12,right:18,bottom:22,left:5}}>
          <CartesianGrid stroke="#e4e4e7" strokeDasharray="3 3"/>
          <XAxis type="number" dataKey="credits" name="Credits consumed" tick={{fontSize:11}} label={{value:"Credits consumed",position:"bottom",fontSize:11}}/>
          <YAxis type="number" dataKey="rate" name="Success rate" domain={[0,100]} tick={{fontSize:11}} unit="%" label={{value:"Success rate",angle:-90,position:"insideLeft",fontSize:11}}/>
          <ZAxis range={[80,80]}/>
          <Tooltip cursor={{strokeDasharray:"3 3"}} formatter={(v,n)=>[v,n]} labelFormatter={()=>""} content={({active,payload})=>active && payload?.length ? <div className="panel p-3 text-xs">{String(payload[0]?.payload?.name ?? "")}<br/>{String(payload[0]?.payload?.rate ?? "")}% success</div> : null}/>
          <Scatter data={known} onClick={(point)=>{const row=point as unknown as ChartRow; if(row.id) router.push("/customers/"+row.id);}} cursor="pointer">
            {known.map(r=><Cell key={r.id} fill={colors[r.pillar ?? ""] ?? "#71717a"}/>)}
          </Scatter>
        </ScatterChart>
      </ChartContainer></div>
      <div className="flex flex-wrap gap-3 text-xs muted">{Object.entries(colors).map(([k,c])=><span key={k} className="flex items-center gap-1"><i style={{background:c,width:8,height:8,borderRadius:8}}/>{k}</span>)}</div>
      {unknown.length>0 && <div className="border-t border-zinc-100 mt-3 pt-3 text-xs muted">Unknown Â· {unknown.map(r=><a key={r.id} className="mr-3 underline" href={"/customers/"+r.id}>{r.name}</a>)}</div>}
    </div>
    <div className="panel p-5 mt-4">
      <h3 className="font-semibold">Contribution by customer</h3>
      <p className="muted text-sm mt-1">Contribution highlights accounts that cost more to serve than they earn.</p>
      {contributions.length ? <div style={{height:Math.max(260,contributions.length*25)}} className="mt-4"><ChartContainer className="h-full">
        <BarChart data={contributions} layout="vertical" margin={{right:20,bottom:20}}>
          <CartesianGrid stroke="#e4e4e7" horizontal={false}/>
          <XAxis type="number" tick={{fontSize:11}} label={{value:"Contribution",position:"bottom",fontSize:11}}/>
          <YAxis type="category" dataKey="name" width={115} tick={{fontSize:11}}/>
          <Tooltip/>
          <Bar dataKey="contribution" name="Contribution" radius={3}>{contributions.map(r=><Cell key={r.id} fill={(r.contribution ?? 0)<0?"#e11d48":"#6366f1"}/>)}</Bar>
        </BarChart>
      </ChartContainer></div> : <p className="muted mt-4">Missing data</p>}
    </div>
  </>;
}