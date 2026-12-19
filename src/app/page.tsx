import Link from "next/link";
import { getMetrikData } from "@/lib/metrik/data";
import { getAllCustomerViews, getOverviewTotals } from "@/lib/metrik/selectors";
import { formatMoney, formatNumber, formatPercent } from "@/lib/metrik/format";
import { Value, Pillar } from "@/components/common";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { AttentionTabs, ChartDisclosure, AnimatedPercent } from "@/components/overview-interactions";

export default async function Overview() {
  const {data,meta} = await getMetrikData();
  const views = getAllCustomerViews(data);
  const totals = getOverviewTotals(data);
  const money = (n:number|null|undefined)=>formatMoney(n,meta);
  const compact = (n:number|null|undefined) => {
    if (n == null || !meta.currency) return null;
    return new Intl.NumberFormat("en-US",{style:"currency",currency:meta.currency,notation:"compact",maximumFractionDigits:1}).format(n/(meta.money_unit==="cents"?100:1));
  };
  const pair = ["C1","C2"].map(id=>views.find(v=>v.customer.customer_id===id));
  const same = pair[0]?.usage?.credits_consumed != null && pair[0]?.usage?.credits_consumed === pair[1]?.usage?.credits_consumed;
  const verdict = same && pair.every(v=>v?.profitability?.contribution_amount != null)
    ? `Same ${formatNumber(pair[0]?.usage?.credits_consumed)} credits. Different outcomes.`
    : "Compare credit consumption with customer contribution.";
  const metrics = [
    ["Active monthly revenue",compact(totals.revenue),"Active subscriptions"],
    ["Total contribution",compact(totals.contribution),`${totals.skipped} missing records skipped`],
    ["Revenue at risk",compact(totals.risk),"Monthly exposure"],
    ["Data checks",formatNumber(totals.checks),"Accounts with missing signals"]
  ];
  const order = meta.priority_order ?? ["high","medium","low"];
  const rank = (p:string|null)=>{const i=order.indexOf(p??"");return i<0?order.length:i;};
  const seen = new Set<string>();
  const actions = [...data.recommendations].sort((a,b)=>rank(a.priority)-rank(b.priority) || (b.estimated_impact??-Infinity)-(a.estimated_impact??-Infinity))
    .filter(r=>{if(seen.has(r.customer_id)) return false;seen.add(r.customer_id);return true;});
  const groups = ["All","Grow","Protect","Recover","Data check"].map(name=>{
    const records = name==="All"?actions:actions.filter(r=>r.pillar===name);
    const amounts = records.flatMap(r=>r.estimated_impact==null?[]:[r.estimated_impact]);
    return {name,count:records.length,amount:compact(amounts.length?amounts.reduce((a,b)=>a+b,0):null),
      table: records.length ? <Table><TableHeader><TableRow>{["Customer","Pillar","Credits","Success rate","Contribution","Suggested action"].map(h=><TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
      <TableBody>{records.slice(0,8).map(r=>{
        const v=views.find(x=>x.customer.customer_id===r.customer_id);
        return <TableRow key={r.recommendation_id}>
          <TableCell><Link className="font-medium underline-offset-4 hover:underline" href={`/customers/${r.customer_id}`}>{v?.customer.display_name ?? r.customer_id}</Link></TableCell>
          <TableCell><Pillar pillar={r.pillar}/></TableCell><TableCell><Value value={formatNumber(v?.usage?.credits_consumed)}/></TableCell>
          <TableCell><Value value={formatPercent(v?.successRate)}/></TableCell>
          <TableCell className={(v?.profitability?.contribution_amount??0)<0?"text-rose-400/80":undefined}><Value value={money(v?.profitability?.contribution_amount)}/></TableCell>
          <TableCell><span className="block max-w-64 truncate text-muted-foreground" title={r.reasoning??undefined}>{r.reasoning ?? "Missing data"}</span></TableCell>
        </TableRow>;
      })}</TableBody></Table> : <p className="p-4 text-muted-foreground">No recommendations yet.</p>};
  });
  return <div className="flex flex-col gap-6">
    <Card className="gap-4 py-4 shadow-none">
      <CardHeader className="px-5"><CardTitle className="text-base">Same credit burn, opposite meaning</CardTitle><CardDescription>{verdict}</CardDescription></CardHeader>
      <CardContent className="grid gap-4 px-5 md:grid-cols-2 md:gap-0">{pair.map((v,i)=>v ?
        <Link key={v.customer.customer_id} href={`/customers/${v.customer.customer_id}`} className={`min-w-0 rounded-sm transition-colors duration-200 ease-out hover:bg-accent/40 ${i?"md:border-l md:pl-5":"md:pr-5"}`}>
          <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{v.customer.display_name ?? "Missing data"}</h3>
            <Badge variant="outline" className="text-muted-foreground"><span className={`size-2 shrink-0 rounded-full bg-current ${i?"text-amber-400/80":"text-emerald-400/80"}`}/>{v.customer.customer_status ?? "Missing data"}</Badge></div>
          <p className="mt-1 text-xs text-muted-foreground">Value <Value value={v.part5?.value?.value_classification}/> · Evidence <Value value={v.part5?.value?.value_evidence_type}/></p>
          <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground"><span>Success rate</span><span className="font-medium text-foreground"><AnimatedPercent value={v.successRate}/></span></div>
          {v.successRate!=null && <Progress className="mt-1 h-1.5 bg-muted [&_[data-slot=progress-indicator]]:bg-foreground/65" value={Math.min(100,v.successRate*100)} aria-label="Success rate"/>}
          <div className="mt-3 grid grid-cols-2 gap-3"><div><p className="text-xs text-muted-foreground">Credits per success</p><p className="mt-1 font-medium"><Value value={formatNumber(v.creditsPerSuccess)}/></p></div>
            <div><p className="text-xs text-muted-foreground">Contribution</p><p className={`mt-1 font-medium ${(v.profitability?.contribution_amount??0)<0?"text-rose-400/80":"text-emerald-400/80"}`}><Value value={money(v.profitability?.contribution_amount)}/></p></div></div>
        </Link> : <Value key={i} value={null}/>)}</CardContent>
    </Card>
    <section aria-label="Portfolio metrics" className="grid grid-cols-2 gap-y-4 sm:grid-cols-4">
      {metrics.map(([label,value,sub],i)=><div key={label} className={`min-w-0 px-4 ${i?"sm:border-l":""} ${i===0?"pl-0":""}`}>
        <p className="text-xs text-muted-foreground">{label}</p><p className="my-1 text-xl font-semibold"><Value value={value}/></p><p className="text-xs text-muted-foreground">{sub}</p>
      </div>)}
    </section>
    <section className="rounded-lg border">
      <div className="flex items-center justify-between gap-2 px-4 py-3"><h2 className="text-base font-semibold">Needs attention</h2><Link href="/intelligence" className="text-xs text-muted-foreground underline-offset-4 hover:underline">View intelligence</Link></div>
      <AttentionTabs groups={groups}/>
    </section>
    <ChartDisclosure rows={views.map(v=>({id:v.customer.customer_id,name:v.customer.display_name ?? v.customer.customer_id,
      credits:v.usage?.credits_consumed??null,rate:v.successRate==null?null:v.successRate*100,
      pillar:v.recommendations[0]?.pillar??null,contribution:v.profitability?.contribution_amount==null?null:v.profitability.contribution_amount/(meta.money_unit==="cents"?100:1)}))} currency={meta.currency}/>
  </div>;
}
