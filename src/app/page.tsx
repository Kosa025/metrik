import Link from "next/link";
import { getMetrikData } from "@/lib/metrik/data";
import { getAllCustomerViews, getOverviewTotals } from "@/lib/metrik/selectors";
import { formatMoney, formatNumber, formatPercent } from "@/lib/metrik/format";
import { Value, Pillar } from "@/components/common";
import { OverviewCharts } from "@/components/overview-charts";

export default async function Overview() {
  const {data,meta} = await getMetrikData();
  const views = getAllCustomerViews(data);
  const totals = getOverviewTotals(data);
  const money = (n:number|null|undefined)=>formatMoney(n,meta);
  const compact = (n:number|null|undefined) => {
    if (n == null || !meta.currency) return null;
    return new Intl.NumberFormat("en-US",{style:"currency",currency:meta.currency,notation:"compact",maximumFractionDigits:1}).format(n/(meta.money_unit==="cents"?100:1));
  };
  const signed = (n:number|null|undefined) => n == null ? null : (n>0?"+":"") + (money(n)?.replace(/\.00$/,"") ?? "Missing data");
  const pair = ["C1","C2"].map(id=>views.find(v=>v.customer.customer_id===id));
  const same = pair[0]?.usage?.credits_consumed != null && pair[0]?.usage?.credits_consumed === pair[1]?.usage?.credits_consumed;
  const verdict = same && pair.every(v=>v?.profitability?.contribution_amount != null)
    ? `Same ${formatNumber(pair[0]?.usage?.credits_consumed)} credits. ${signed(pair[0]?.profitability?.contribution_amount)} vs ${signed(pair[1]?.profitability?.contribution_amount)}.`
    : "Compare credit consumption with customer contribution.";
  const metrics = [
    ["Active monthly revenue",compact(totals.revenue),"Active subscriptions"],
    ["Total contribution",compact(totals.contribution),`${totals.skipped} missing records skipped`],
    ["Revenue at risk",compact(totals.risk),"Monthly exposure"],
    ["Data checks",formatNumber(totals.checks),"Accounts with missing signals"]
  ];
  const pillars = [
    ["Grow","grow","Expand successful workflows"],
    ["Protect","protect","Address revenue risk"],
    ["Recover","recover","Revisit cancelled accounts"],
    ["Data check","data-check","Resolve missing signals"]
  ];
  const order = meta.priority_order ?? ["high","medium","low"];
  const rank = (p:string|null)=>{const i=order.indexOf(p??"");return i<0?order.length:i;};
  const seen = new Set<string>();
  const actions = [...data.recommendations].sort((a,b)=>rank(a.priority)-rank(b.priority) || (b.estimated_impact??-Infinity)-(a.estimated_impact??-Infinity))
    .filter(r=>{if(seen.has(r.customer_id)) return false;seen.add(r.customer_id);return true;}).slice(0,8);
  return <div className="overview">
    <section className="panel hero">
      <h2>Same credit burn, opposite meaning</h2>
      <p className="verdict">{verdict}</p>
      <div className="hero-pair">{pair.map((v,i)=>v ? <Link key={v.customer.customer_id} href={`/customers/${v.customer.customer_id}`} className="hero-account">
        <div className="flex items-center gap-2 flex-wrap"><h3>{v.customer.display_name ?? "Missing data"}</h3><span className="pill status-badge">{v.customer.customer_status ?? "Missing data"}</span></div>
        <div className="value-evidence">Value: {v.part5?.value?.value_classification ?? "Unavailable"} · Evidence: {v.part5?.value?.value_evidence_type ?? "Unavailable"}</div>
        <div className="rate-line"><span>Success rate</span><strong><Value value={formatPercent(v.successRate)}/></strong></div>
        <RateBar rate={v.successRate}/>
        <div className="hero-stats"><div><span>Credits per success</span><strong><Value value={formatNumber(v.creditsPerSuccess)}/></strong></div>
          <div><span>Contribution</span><strong className={`money-${(v.profitability?.contribution_amount??0)<0?"negative":"positive"}`}><Value value={money(v.profitability?.contribution_amount)}/></strong></div></div>
      </Link> : <div key={i} className="hero-account"><Value value={null}/></div>)}</div>
    </section>
    <section className="panel metric-strip" aria-label="Portfolio metrics">{metrics.map(([label,value,sub])=><Link key={label} href="/intelligence" className="metric-item">
      <span>{label}</span><strong><Value value={value}/></strong><small>{sub}</small>
    </Link>)}</section>
    <section className="panel pillar-row" aria-label="Pillar summary">{pillars.map(([name,cls,meaning])=>{
      const records=data.recommendations.filter(r=>r.pillar===name);
      const amounts=records.flatMap(r=>r.estimated_impact==null?[]:[r.estimated_impact]);
      const amount=amounts.length?amounts.reduce((a,b)=>a+b,0):null;
      return <Link key={name} href={`/intelligence?pillar=${cls}`} className="pillar-item">
        <div className="flex items-center gap-2"><i className={`dot ${cls}`}/><strong>{name}</strong></div>
        <div className="pillar-amount"><Value value={compact(amount)}/> <small>{new Set(records.map(r=>r.customer_id)).size} customers</small></div>
        <small>{meaning}</small>
      </Link>;
    })}</section>
    <section className="panel attention">
      <div className="section-heading"><h2>Needs attention</h2><Link href="/intelligence">View intelligence</Link></div>
      {actions.length ? <div className="table-scroll"><table><thead><tr>{["Customer","Pillar","Credits","Success rate","Contribution","Suggested action"].map(h=><th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{actions.map(r=>{
          const v=views.find(x=>x.customer.customer_id===r.customer_id);
          return <tr key={r.recommendation_id}>
            <td><Link className="row-link" href={`/customers/${r.customer_id}`}>{v?.customer.display_name ?? r.customer_id}</Link></td>
            <td><Pillar pillar={r.pillar}/></td><td><Value value={formatNumber(v?.usage?.credits_consumed)}/></td>
            <td><div className="table-rate"><RateBar rate={v?.successRate ?? null}/><span><Value value={formatPercent(v?.successRate)}/></span></div></td>
            <td className={(v?.profitability?.contribution_amount??0)<0?"money-negative":""}><Value value={money(v?.profitability?.contribution_amount)}/></td>
            <td className="action-text">{r.reasoning ?? "Missing data"}</td>
          </tr>;
        })}</tbody></table></div> : <p className="muted p-4">No recommendations yet.</p>}
    </section>
    <OverviewCharts currency={meta.currency} rows={views.map(v=>({id:v.customer.customer_id,name:v.customer.display_name ?? v.customer.customer_id,
      credits:v.usage?.credits_consumed??null,rate:v.successRate==null?null:v.successRate*100,
      pillar:v.recommendations[0]?.pillar??null,contribution:v.profitability?.contribution_amount==null?null:v.profitability.contribution_amount/(meta.money_unit==="cents"?100:1)}))}/>
  </div>;
}
function RateBar({rate}:{rate:number|null}) {
  return rate==null ? <Value value={null}/> : <span className="rate-track" role="meter" aria-label="Success rate" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(rate*100)}><span className={rate>=.85?"healthy":rate<.5?"at-risk":"recoverable"} style={{width:Math.min(100,Math.max(0,rate*100))+"%"}}/></span>;
}