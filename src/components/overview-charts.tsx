"use client";
import { useRouter } from "next/navigation";
import { ScatterChart, Scatter, XAxis, YAxis, ZAxis, Tooltip, CartesianGrid, BarChart, Bar, Cell } from "recharts";
import { ChartContainer } from "@/components/ui/chart";
import { formatNumber } from "@/lib/metrik/format";
export interface ChartRow { id:string; name:string; currency?:string; credits:number|null; rate:number|null; pillar:string|null; contribution:number|null }
const colors:Record<string,string> = {Grow:"#34d399",Protect:"#fbbf24",Recover:"#38bdf8","Data check":"#a78bfa"};
function Point({cx,cy,row,onOpen}:{cx?:number;cy?:number;row?:ChartRow;onOpen:(id:string)=>void}) {
  if (cx == null || cy == null || !row) return <g/>;
  const featured = row.id === "C1" || row.id === "C2";
  return <g role="link" tabIndex={0} aria-label={`Open ${row.name}`} onClick={()=>onOpen(row.id)} onKeyDown={e=>{if(e.key==="Enter" || e.key===" "){e.preventDefault();onOpen(row.id);}}} style={{cursor:"pointer"}}>
    {featured && <circle cx={cx} cy={cy} r={10} fill="none" stroke="#f4f4f5" strokeWidth={1.5}/>}
    <circle cx={cx} cy={cy} r={5} fill={colors[row.pillar ?? ""] ?? "#a1a1aa"}/>
    {featured && <text x={cx+13} y={cy-9} fill="#f4f4f5" fontSize={11} fontWeight={600}>{row.id}</text>}
  </g>;
}
function TooltipCard({row}:{row:ChartRow}) {
  return <div className="panel px-3 py-2 text-xs">
    <div className="font-semibold text-sm mb-1">{row.name}</div>
    <div className="muted">Credits <span className="text-zinc-100">{formatNumber(row.credits) ?? "Missing data"}</span></div>
    <div className="muted">Success <span className="text-zinc-100">{row.rate == null ? "Missing data" : row.rate+"%"}</span></div>
    <div className="muted">Contribution <span className={(row.contribution ?? 0)<0?"text-rose-400":"text-zinc-100"}>{row.contribution == null || !row.currency ? "Missing data" : new Intl.NumberFormat("en-US",{style:"currency",currency:row.currency}).format(row.contribution)}</span></div>
  </div>;
}
export function OverviewCharts({rows}:{rows:ChartRow[]}) {
  const router = useRouter();
  const known = rows.filter(r=>r.credits!=null && r.rate!=null);
  const unknown = rows.filter(r=>r.rate==null);
  const contributions = rows.filter(r=>r.contribution!=null).sort((a,b)=>(b.contribution ?? 0)-(a.contribution ?? 0));
  const open = (id:string)=>router.push("/customers/"+encodeURIComponent(id));
  const tick = {fontSize:11,fill:"#a1a1aa"};
  return <>
    <div className="panel p-4">
      <h3 className="text-base font-semibold">Credit consumption and success</h3>
      <p className="muted text-xs mt-1">Credit volume alone can conceal failing workflows.</p>
      {known.length ? <div className="h-72 mt-3"><ChartContainer className="h-full">
        <ScatterChart margin={{top:18,right:46,bottom:22,left:8}}>
          <CartesianGrid stroke="#27272a" strokeDasharray="3 3"/>
          <XAxis type="number" dataKey="credits" name="Credits consumed" domain={["dataMin - 1000","dataMax + 1000"]} tick={tick} tickFormatter={v=>Math.round(Number(v)/1000)+"k"} stroke="#71717a" label={{value:"Credits consumed",position:"bottom",fill:"#a1a1aa",fontSize:11}}/>
          <YAxis type="number" dataKey="rate" name="Success rate" domain={[0,100]} tick={tick} unit="%" stroke="#71717a" label={{value:"Success rate",angle:-90,position:"insideLeft",fill:"#a1a1aa",fontSize:11}}/>
          <ZAxis range={[80,80]}/>
          <Tooltip cursor={{stroke:"#52525b",strokeDasharray:"3 3"}} content={({active,payload})=>active && payload?.length ? <TooltipCard row={payload[0].payload as ChartRow}/> : null}/>
          <Scatter data={known}
            shape={(props: {cx?:number;cy?:number;payload?:ChartRow})=><Point cx={props.cx} cy={props.cy} row={props.payload} onOpen={open}/>}/>
        </ScatterChart>
      </ChartContainer></div> : <p className="muted text-sm mt-4">No credit and success data available.</p>}
      <div className="flex flex-wrap gap-3 text-xs muted">{Object.entries(colors).map(([k,c])=><span key={k} className="flex items-center gap-1"><i aria-hidden="true" style={{background:c,width:8,height:8,borderRadius:4}}/>{k}</span>)}</div>
      {unknown.length>0 && <div className="border-t border-zinc-800 mt-3 pt-3 text-xs muted">Unknown ({unknown.length})</div>}
    </div>
    <div className="panel p-4 mt-4">
      <h3 className="text-base font-semibold">Contribution by customer</h3>
      <p className="muted text-xs mt-1">Contribution highlights accounts that cost more to serve than they earn.</p>
      {contributions.length ? <div style={{height:Math.max(260,contributions.length*25)}} className="mt-4"><ChartContainer className="h-full">
        <BarChart data={contributions} layout="vertical" margin={{right:20,bottom:20}}>
          <CartesianGrid stroke="#27272a" horizontal={false}/>
          <XAxis type="number" tick={tick} stroke="#71717a" label={{value:"Contribution",position:"bottom",fill:"#a1a1aa",fontSize:11}}/>
          <YAxis type="category" dataKey="name" width={115} tick={tick} stroke="#71717a"/>
          <Tooltip contentStyle={{background:"#18181b",border:"1px solid #27272a",borderRadius:8}}/>
          <Bar dataKey="contribution" name="Contribution" radius={3}>{contributions.map(r=><Cell key={r.id} fill={(r.contribution ?? 0)<0?"#fb7185":"#818cf8"}/>)}</Bar>
        </BarChart>
      </ChartContainer></div> : <p className="muted mt-4">Missing data</p>}
    </div>
  </>;
}