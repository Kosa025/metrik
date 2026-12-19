import type { Assumptions, MetrikData, ValueItem } from "./types";

function divide(a: number | null | undefined, b: number | null | undefined) {
  return a == null || b == null || b === 0 ? null : a / b;
}
export function getCustomerView(data: MetrikData, id: string) {
  const customer = data.customers.find(x => x.customer_id === id);
  if (!customer) return null;
  const discovery = data.discovery.find(x => x.customer_id === id);
  const usage = data.usage.find(x => x.customer_id === id);
  const profitability = data.profitability.find(x => x.customer_id === id);
  const recommendations = data.recommendations.filter(x => x.customer_id === id);
  const evidence = data.evidence.filter(x => x.customer_id === id);
  const events = data.events.filter(x => x.customer_id === id).sort((a,b) => (a.date ?? "").localeCompare(b.date ?? ""));
  const segment = data.segments.find(x => x.customer_ids?.includes(id));
  const records = [customer, discovery, usage, profitability, ...recommendations, ...evidence, ...events, segment];
  const missingFields = [...new Set(records.flatMap(record => record ? Object.entries(record).filter(([,v]) => v === null).map(([k]) => k) : []))];
  return { customer, discovery, usage, profitability, recommendations, evidence, events, segment, missingFields,
    creditUtilisation: divide(usage?.credits_consumed, usage?.total_credits),
    successRate: divide(usage?.tasks_successful, usage?.tasks_attempted),
    creditsPerSuccess: divide(usage?.credits_consumed, usage?.tasks_successful),
    adoption: divide(usage?.active_users, discovery?.expected_users),
    contributionMargin: divide(profitability?.contribution_amount, profitability?.subscription_revenue)
  };
}
export type CustomerView = NonNullable<ReturnType<typeof getCustomerView>>;
export function getAllCustomerViews(data: MetrikData) {
  return data.customers.flatMap(c => { const view = getCustomerView(data, c.customer_id); return view ? [view] : []; });
}
export function burnSignal(view: CustomerView) {
  return view.successRate == null ? "unknown" : view.successRate >= 0.85 ? "value" : view.successRate < 0.5 ? "struggle" : "mixed";
}
export function getValueRealisation(view: CustomerView, data: MetrikData) {
  const entry = data.value_realisation?.find(x => x.customer_id === view.customer.customer_id);
  if (entry) return { reasonsToStay: entry.reasons_to_stay, reasonsToLeave: entry.reasons_to_leave, valueIndicators: entry.value_indicators, unresolvedFriction: entry.unresolved_friction, workflowSuggestions: entry.workflow_suggestions, nextActions: entry.next_actions, source: "backend" as const };
  const reasonsToStay: ValueItem[] = [], reasonsToLeave: ValueItem[] = [], valueIndicators: ValueItem[] = [], unresolvedFriction: ValueItem[] = [], workflowSuggestions: ValueItem[] = [], nextActions: ValueItem[] = [];
  const evidence_ids = view.evidence.map(x => x.evidence_id);
  const item = (text: string): ValueItem => ({ text, evidence_ids });
  const u = view.usage;
  if (view.successRate != null && view.successRate >= .85) reasonsToStay.push(item(`${u?.tasks_successful} of ${u?.tasks_attempted} tasks succeed`));
  if (view.profitability?.contribution_amount != null && view.profitability.contribution_amount > 0) reasonsToStay.push(item("Positive contribution"));
  if (view.creditUtilisation != null && view.creditUtilisation >= .7 && view.successRate != null && view.successRate >= .85) reasonsToStay.push(item("High credit utilisation with successful tasks"));
  if (view.successRate != null && view.successRate < .5 && u?.tasks_failed != null) reasonsToLeave.push(item(`${u.tasks_failed} of ${u.tasks_attempted} tasks fail`));
  if (view.adoption != null && view.adoption < .5) reasonsToLeave.push(item(`${u?.active_users} of ${view.discovery?.expected_users} planned users active`));
  if (view.customer.customer_status === "cancelled") view.evidence.forEach(e => { if (e.claim) reasonsToLeave.push({text: e.claim, evidence_ids: [e.evidence_id]}); });
  for (const [label, value, percent] of [["Success rate",view.successRate,true],["Credits per success",view.creditsPerSuccess,false],["Adoption",view.adoption,true],["Credit utilisation",view.creditUtilisation,true],["Contribution margin",view.contributionMargin,true]] as const) {
    if (value != null) valueIndicators.push(item(`${label}: ${(percent ? value * 100 : value).toFixed(1)}${percent ? "%" : ""}`));
  }
  if (u?.tasks_failed != null && u.tasks_failed > 0) unresolvedFriction.push(item(`${u.tasks_failed} failed tasks`));
  if (view.missingFields.length) unresolvedFriction.push(item(`Missing fields: ${view.missingFields.join(", ")}`));
  view.evidence.forEach(e => { if (e.claim && /integration/i.test(e.claim)) unresolvedFriction.push({text:e.claim,evidence_ids:[e.evidence_id]}); });
  if (evidence_ids.length) {
    const suggestion = view.customer.customer_status === "cancelled" ? "Check the new integration against the original requirement" : burnSignal(view) === "struggle" ? "Fix the failing workflow before expanding" : burnSignal(view) === "value" ? "Roll out the working workflow to the remaining planned users" : null;
    if (suggestion) workflowSuggestions.push(item(suggestion));
  }
  view.recommendations.forEach(r => { if (r.reasoning) nextActions.push(item(r.reasoning)); });
  return { reasonsToStay, reasonsToLeave, valueIndicators, unresolvedFriction, workflowSuggestions, nextActions, source: "derived" as const };
}
export function getPortfolioValueRealisation(data: MetrikData) {
  const stay = new Map<string,string[]>(), leave = new Map<string,string[]>();
  for (const view of getAllCustomerViews(data)) {
    const value = getValueRealisation(view,data);
    const add = (map: Map<string,string[]>, items: ValueItem[]) => items.forEach(item => map.set(item.text,[...(map.get(item.text) ?? []),view.customer.customer_id]));
    if (burnSignal(view) === "value") add(stay,value.reasonsToStay);
    if (burnSignal(view) === "struggle" || view.customer.customer_status === "cancelled") add(leave,value.reasonsToLeave);
  }
  const ranked = (map: Map<string,string[]>) => [...map].map(([text,ids]) => ({text,count:ids.length,customer_ids:ids})).sort((a,b) => b.count-a.count);
  return { reasonsToStay: ranked(stay), reasonsToLeave: ranked(leave) };
}
export function projectCredits(view: CustomerView, assumptions: Assumptions, overrides: Partial<Assumptions> = {}) {
  const { target_adoption_pct: t, credit_reduction_pct: r, plan_capacity_multiplier: m } = { ...assumptions, ...overrides };
  const u = view.usage, expected = view.discovery?.expected_users;
  if (u?.credits_consumed == null || !u.active_users || u.total_credits == null || expected == null || t == null || r == null || m == null) return null;
  return { projected: u.credits_consumed / u.active_users * expected * t / 100 * (1-r/100), capacity: u.total_credits * m };
}
export function getOverviewTotals(data: MetrikData) {
  const active = getAllCustomerViews(data).filter(v => v.customer.customer_status === "active");
  const sum = (values: (number | null | undefined)[]) => values.some(v => v != null) ? values.reduce<number>((a,v) => a+(v ?? 0),0) : null;
  const contributions = active.map(v => v.profitability?.contribution_amount);
  return {
    revenue: sum(active.map(v => v.profitability?.subscription_revenue)),
    contribution: sum(contributions), skipped: contributions.filter(v => v == null).length,
    risk: sum(data.recommendations.filter(r => r.impact_type === "risk").map(r => r.estimated_impact)),
    recover: sum(data.recommendations.filter(r => r.pillar === "Recover").map(r => r.estimated_impact)),
    grow: sum(data.recommendations.filter(r => r.pillar === "Grow").map(r => r.estimated_impact)),
    checks: data.recommendations.filter(r => r.pillar === "Data check").length
  };
}
