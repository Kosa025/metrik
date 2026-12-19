"use client";
import { useState } from "react";
import snapshot from "@/mocks/metrik-impact-scenarios.json";
import impact from "@/mocks/metrik-impact-v5.json";
import { accountScenarios, scenarioInputs } from "@/lib/profitability/impact";
import { formatMoney, formatNumber } from "@/lib/metrik/format";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const money=(n:number|null|undefined)=>formatMoney(n,{currency:snapshot.currency,money_unit:"cents"})??"Unavailable";
export function ImpactSimulator() {
  const [inputs,setInputs]=useState(snapshot.assumptions);
  const valid=scenarioInputs.safeParse(inputs);
  let result:ReturnType<typeof accountScenarios>|null=null;
  if(valid.success) {
    try { result=accountScenarios(snapshot.accounts,valid.data); } catch { result=null; }
  }
  const fields=[
    ["infrastructure_reduction","Infrastructure reduction (0–1)"],
    ["expanded_price_cents","Expanded price (cents)"],
    ["recovery_probability","Recovery probability (0–1)"],
    ["monthly_reviews","Monthly reviews"],
    ["manual_minutes","Manual minutes"],
    ["assisted_minutes","Assisted minutes"],
    ["hourly_cents","Hourly cost (cents)"]
  ] as const;
  const measured=impact.data.part8.impact.measurements;
  return <section className="flex flex-col gap-4">
    <div><h2 className="text-base font-semibold">Impact simulator</h2><p className="text-sm text-muted-foreground">All scenario results are hypothetical.</p></div>
    <Card className="gap-4 py-4 shadow-none"><CardHeader className="px-4"><CardTitle className="text-base">Scenario assumptions</CardTitle>
      <CardDescription>Adjust the supplied synthetic inputs locally.</CardDescription></CardHeader>
      <CardContent className="grid gap-3 px-4 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map(([key,label])=><label key={key} className="flex flex-col gap-1 text-xs text-muted-foreground">{label}
          <Input type="number" step={key==="infrastructure_reduction"||key==="recovery_probability"?"0.01":"1"} min="0"
            value={Number.isNaN(inputs[key])?"":inputs[key]} onChange={e=>setInputs(v=>({...v,[key]:e.target.valueAsNumber}))}/>
        </label>)}
      </CardContent>
    </Card>
    {!result?<p className="text-sm text-muted-foreground">Check the assumptions. The scenario cannot be calculated with these inputs.</p>:
      <div className="grid gap-3 lg:grid-cols-3">{result.cases.map(c=><Card key={c.customer_id} className="gap-2 py-4 shadow-none">
        <CardHeader className="px-4"><CardTitle className="text-base">{c.customer_id} · {c.kind}</CardTitle><CardDescription>Hypothetical</CardDescription></CardHeader>
        <CardContent className="flex flex-col gap-1 px-4 text-sm">
          {c.kind==="PROTECT"?<>
            <p>Current contribution · {money(c.current_contribution_cents)}</p>
            <p>Projected contribution · {money(c.projected_contribution_cents)}</p>
            <p>Monthly improvement · {money(c.monthly_improvement_cents)}</p>
            <p>Annual improvement · {money(c.annual_improvement_cents)}</p>
            <p>Projected margin · {c.projected_margin_pct==null?"Unavailable":c.projected_margin_pct.toFixed(2)+"%"}</p>
          </>:c.kind==="GROW"?<>
            <p>Incremental monthly · {money(c.incremental_monthly_cents)}</p>
            <p>Incremental annual · {money(c.annual_incremental_cents)}</p>
          </>:<>
            <p>Historical monthly · {money(c.historical_monthly_cents)}</p>
            <p>Monthly if eligible · {money(c.weighted_monthly_if_eligible_cents)}</p>
            <p className="text-muted-foreground">Eligibility requires verification.</p>
          </>}
        </CardContent></Card>)}</div>}
    {result && <Card className="gap-2 py-4 shadow-none"><CardHeader className="px-4"><CardTitle className="text-base">Operations capacity</CardTitle><CardDescription>Hypothetical capacity value, not payroll savings.</CardDescription></CardHeader>
      <CardContent className="px-4 text-sm"><p>Hours · {formatNumber(result.operations.hours_saved)??"Unavailable"}</p>
        <p>Monthly · {money(result.operations.capacity_value_cents)}</p><p>Annual · {money(result.operations.annual_capacity_value_cents)}</p></CardContent></Card>}
    <div className="text-xs text-muted-foreground">Frozen v5 snapshot · Active MRR {money(measured.active_mrr)} · Historical cancelled payments {money(measured.cancelled_last_paid_revenue)}. Amounts are separate.</div>
  </section>;
}
