import snapshot from "@/mocks/metrik-outbound-v4.json";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export function OutboundView() {
  const network = snapshot.data.part7;
  return <section className="flex flex-col gap-4">
    <div><h2 className="text-base font-semibold">Outbound opportunities</h2>
      <p className="text-sm text-muted-foreground">Ranked synthetic opportunities. Drafts are illustrative only.</p></div>
    <div className="flex flex-col gap-2">{network.ranked_opportunities.map(op=>{
      const prospect=network.prospects.find(p=>p.prospect_id===op.prospect_id);
      const drafts=network.drafts.filter(d=>d.prospect_id===op.prospect_id);
      return <Card key={op.prospect_id} className="gap-2 py-3 shadow-none">
        <CardHeader className="px-4"><div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline"><span className={`size-2 shrink-0 rounded-full bg-current ${op.decision==="CONTACT"?"text-emerald-400/80":op.decision==="DO_NOT_CONTACT"?"text-rose-400/80":"text-amber-400/80"}`}/>{op.decision.replaceAll("_"," ")}</Badge>
          <CardTitle className="text-base">{op.company_name}</CardTitle>
        </div><CardDescription>{prospect?.display_name ?? "Missing data"} · {prospect?.contact_status ?? "Missing data"}</CardDescription></CardHeader>
        <CardContent className="flex flex-col gap-2 px-4 text-sm">
          <p>Recommended sender <span className="text-muted-foreground">· {op.recommended_sender?.name ?? "Unavailable"}</span></p>
          <p>Confidence <span className="text-muted-foreground">· {Math.round(op.confidence*100)}%</span></p>
          <p className="text-muted-foreground">{op.reasons.join(" · ") || "No reasons supplied."}</p>
          <details className="text-muted-foreground"><summary className="cursor-pointer">Review details</summary>
            <div className="mt-2 flex flex-col gap-2">
              <p>Why now · {op.why_now ?? "Unavailable"}</p>
              <p>Risks · {op.risks.join(", ") || "None listed"} · {op.risk_diagnosis}</p>
              <p>Matched · {op.matched.join(", ") || "Unavailable"}</p>
              <p>Missing · {op.missing.join(", ") || "None listed"}</p>
              <p>Contradictions · {op.contradictions.join(", ") || "None listed"}</p>
              {drafts.map(d=><div key={d.outreach_id} className="rounded-md border p-3">
                <p className="font-medium text-foreground">Illustrative draft · {d.delivery_status}</p>
                <p className="mt-1 whitespace-pre-wrap">{d.message}</p>
              </div>)}
            </div>
          </details>
        </CardContent>
      </Card>;
    })}</div>
    <p className="text-xs text-muted-foreground">Source · v4 Part 7. Scores are heuristic and do not predict conversion.</p>
  </section>;
}
