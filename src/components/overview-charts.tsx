import type { Meta } from "@/lib/metrik/types";
import { formatMoney, formatNumber } from "@/lib/metrik/format";
export interface ChartRow { id:string; name:string; credits:number|null; rate:number|null; pillar:string|null; contribution:number|null }
const colors:Record<string,string> = {Grow:"#34d399",Protect:"#fbbf24",Recover:"#38bdf8","Data check":"#a78bfa"};
export function OverviewCharts({rows,currency}:{rows:ChartRow[];currency?:string}) {
  const known=rows.filter(r=>r.credits!=null && r.rate!=null);
  const values=rows.filter(r=>r.contribution!=null).sort((a,b)=>(b.contribution??0)-(a.contribution??0));
  const min=Math.max(0,Math.floor(Math.min(...known.map(r=>r.credits??0))/1000)*1000-1000);
  const max=Math.max(min+1000,Math.ceil(Math.max(...known.map(r=>r.credits??0))/1000)*1000+1000);
  const x=(n:number)=>48+(n-min)/(max-min)*438;
  const y=(n:number)=>220-n/100*190;
  const meta:Meta={currency,money_unit:"units"};
  const money=(n:number|null)=>formatMoney(n,meta)??"Missing data";
  const extent=Math.max(1,...values.map(r=>Math.abs(r.contribution??0)));
  const zero=210;
  return <section className="chart-grid" aria-label="Portfolio charts">
    <div className="panel chart-panel"><h2>Credit consumption and success</h2>
      <p className="muted">Each point represents one customer.</p>
      {known.length ? <svg viewBox="0 0 510 260" className="scatter-svg" role="group" aria-label="Credits versus success rate">
        {[0,25,50,75,100].map(n=><g key={n}><line x1={48} x2={486} y1={y(n)} y2={y(n)} className="chart-gridline"/><text x={40} y={y(n)+4} textAnchor="end">{n}%</text></g>)}
        {[0,.25,.5,.75,1].map(t=>{const n=min+(max-min)*t;return <g key={t}><line x1={x(n)} x2={x(n)} y1={30} y2={220} className="chart-gridline"/><text x={x(n)} y={237} textAnchor="middle">{Number((n/1000).toFixed(1))}k</text></g>;})}
        <text x={48} y={16}>Success rate</text>
        <text x={267} y={257} textAnchor="middle">Credits consumed</text>
        {known.map(r=>{const cx=x(r.credits??0),cy=y(r.rate??0),featured=r.id==="C1"||r.id==="C2";
          return <a key={r.id} href={`/customers/${encodeURIComponent(r.id)}`} className="chart-point" aria-label={`${r.name}, ${r.rate}% success`}>
            
            {featured && <circle cx={cx} cy={cy} r={9} fill="none" stroke="#f4f4f5" strokeWidth={1.5}/>}
            <circle cx={cx} cy={cy} r={5} fill={colors[r.pillar??""]??"#a1a1aa"}/>
            {featured && <text x={cx+12} y={cy-8} className="point-label">{r.id}</text>}
            <g className="chart-tooltip" transform={`translate(${Math.min(340,Math.max(48,cx+10))},${Math.max(20,cy-72)})`} pointerEvents="none" aria-hidden="true">
              <rect width={160} height={66} rx={5} fill="#18181b" stroke="#52525b"/>
              <text x={9} y={15} className="point-label">{r.name}</text>
              <text x={9} y={30}>{formatNumber(r.credits)} credits</text>
              <text x={9} y={44}>{r.rate}% success</text>
              <text x={9} y={58}>{money(r.contribution)} contribution</text>
            </g>
          </a>;
        })}
      </svg> : <p className="muted py-8">No credit and success data available.</p>}
      <div className="chart-legend">{Object.entries(colors).map(([name,color])=><span key={name}><i style={{background:color}}/>{name}</span>)}</div>
      {rows.some(r=>r.rate==null) && <p className="muted mt-2">Unknown success rate · {rows.filter(r=>r.rate==null).length} customers</p>}
    </div>
    <div className="panel chart-panel"><h2>Contribution by customer</h2>
      <p className="muted">Customers ranked by contribution.</p>
      {values.length ? <div className="bar-scroll"><svg viewBox={`0 0 510 ${values.length*25+18}`} className="bar-svg" role="img" aria-label="Customer contribution, descending">
        <line x1={zero} x2={zero} y1={4} y2={values.length*25+6} stroke="#71717a"/>
        {values.map((r,i)=>{const n=r.contribution??0, width=Math.abs(n)/extent*125, yy=i*25+7;
          return <g key={r.id}><text x={110} y={yy+12} textAnchor="end">{r.name}</text>
            <rect x={n<0?zero-width:zero} y={yy} width={width} height={15} rx={2} fill={n<0?"#fb7185":"#34d399"}/>
            <text x={n<0?zero-width-5:zero+width+5} y={yy+12} textAnchor={n<0?"end":"start"}>{money(n)}</text></g>;
        })}
      </svg></div> : <p className="muted py-8">Missing data</p>}
    </div>
  </section>;
}