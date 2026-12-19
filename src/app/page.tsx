import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getMetrikData } from "@/lib/metrik/data";
import { getAllCustomerViews, getOverviewTotals } from "@/lib/metrik/selectors";
import { formatMoney, formatNumber, formatPercent } from "@/lib/metrik/format";
import { Value, Pillar } from "@/components/common";
import { OverviewCharts } from "@/components/overview-charts";
export default async function Overview() {
  const {data,meta} = await getMetrikData();
  const views = getAllCustomerViews(data), totals = getOverviewTotals(data);
  const money = (n:number|null|undefined)=>formatMoney(n,meta);
  const kpis = [
    ["Active monthly revenue",money(totals.revenue),"","Active subscriptions"],
    ["Total contribution",money(totals.contribution),"",`${totals.skipped} missing records skipped`],
    ["Revenue at risk",money(totals.risk),"protect","Revenue exposure"],
    ["Recoverable revenue",money(totals.recover),"recover","Recovery opportunity"],
    ["Expansion opportunity",money(totals.grow),"grow","Growth opportunity"],
    ["Accounts needing a data check",formatNumber(totals.checks),"data-check","Incomplete signals"]
  ];
  const actions = [...data.recommendations].sort((a,b)=>{
    const order = meta.priority_order ?? ["high","medium","low"];
    const rank = (p:string|null)=>{const i=order.indexOf(p ?? "");return i<0?order.length:i;};
    return rank(a.priority)-rank(b.priority) || (b.estimated_impact ?? -Infinity)-(a.estimated_impact ?? -Infinity);
  }).slice(0,8);
  return <>
    <div className="mb-6"><div className="text-xs font-semibold uppercase tracking-widest text-indigo-600 mb-2">Portfolio intelligence</div>
      <h2 className="text-3xl font-semibold tracking-tight">Customer overview</h2>
      <p className="muted mt-2">Customer value, profitability and the actions that matter most.</p></div>
    <section className="kpis">{kpis.map(([label,value,pillar,caption])=><Link key={label} href={"/intelligence"+(pillar?"?pillar="+pillar:"")} className="panel p-4 hover:border-indigo-300">
      <div className="text-sm font-medium muted">{label}</div><div className="text-2xl font-semibold tracking-tight mt-2"><Value value={value}/></div>
      <div className="text-xs muted mt-2">{caption}</div></Link>)}</section>
    <section className="panel p-5 mt-6">
      <div className="text-xs uppercase tracking-widest text-indigo-600 font-semibold mb-2">Value signal</div>
      <h2 className="text-xl font-semibold">Same credit burn, opposite meaning</h2>
      <p className="muted text-sm mt-1 mb-4">The same consumption can reflect successful work or costly failures.</p>
      <div className="compare">{["C1","C2"].map(id=>{
        const v=views.find(x=>x.customer.customer_id===id);
        if (!v) return <Value key={id} value={null}/>;
        return <Link key={id} href={"/customers/"+id} className="rounded-xl border border-zinc-200 p-4 hover:border-indigo-300">
          <div className="flex justify-between items-center"><span className={`pill ${id==="C1"?"grow":"protect"}`}>{id==="C1"?"Value realised":"Workflow struggle"}</span><ArrowUpRight size={17} className="muted"/></div>
          <h3 className="text-lg font-semibold mt-3">{v.customer.display_name ?? "Missing data"}</h3>
          <div className="grid grid-cols-2 gap-3 mt-4 text-sm">
            {[
              ["Credits consumed",formatNumber(v.usage?.credits_consumed)],
              ["Active users",formatNumber(v.usage?.active_users)],
              ["Success rate",formatPercent(v.successRate)],
              ["Credits per success",formatNumber(v.creditsPerSuccess)],
              ["Contribution",money(v.profitability?.contribution_amount)]
            ].map(([label,value])=><div key={label}><div className="muted text-xs">{label}</div><div className={`font-semibold mt-1 ${label==="Contribution" && (v.profitability?.contribution_amount ?? 0)<0?"text-rose-600":""}`}><Value value={value}/></div></div>)}
          </div>
        </Link>;
      })}</div>
    </section>
    <div className="mt-5"><OverviewCharts rows={views.map(v=>({id:v.customer.customer_id,name:v.customer.display_name ?? v.customer.customer_id,credits:v.usage?.credits_consumed ?? null,rate:v.successRate==null?null:v.successRate*100,pillar:v.recommendations[0]?.pillar ?? null,contribution:v.profitability?.contribution_amount == null?null:v.profitability.contribution_amount/(meta.money_unit==="cents"?100:1)}))}/></div>
    <section className="panel p-5 mt-5"><h2 className="text-xl font-semibold">Priority actions</h2><p className="muted text-sm mt-1 mb-4">Recommended work ordered by priority and estimated impact.</p>
      {actions.length ? actions.map(r=><div key={r.recommendation_id} className="border-t border-zinc-100 py-4 flex justify-between gap-4">
        <div><Pillar pillar={r.pillar}/><Link className="font-semibold ml-2 hover:underline" href={"/customers/"+r.customer_id}>{views.find(v=>v.customer.customer_id===r.customer_id)?.customer.display_name ?? r.customer_id}</Link>
          <p className="text-sm mt-2">{r.reasoning ?? "Missing data"}</p>
          {r.evidence_ids?.map(id=><Link key={id} className="pill bg-zinc-100 mr-1 mt-2" href={`/customers/${r.customer_id}#evidence-${id}`}>{id}</Link>)}
        </div><div className="text-right text-sm"><Value value={money(r.estimated_impact)}/><Link href={"/customers/"+r.customer_id} className="block text-indigo-600 mt-2">View customer ↗</Link></div>
      </div>) : <p className="muted">No recommendations yet.</p>}
    </section>
  </>;
}