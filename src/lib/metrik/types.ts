type OpenEnum<T extends string> = T | (string & {});
export interface Customer {
  customer_id: string;
  display_name: string | null;
  industry: string | null;
  customer_status: OpenEnum<"active" | "cancelled"> | null;
}
export interface Discovery {
  customer_id: string;
  expected_users: number | null;
}
export interface Usage {
  customer_id: string;
  active_users: number | null;
  total_credits: number | null;
  credits_consumed: number | null;
  tasks_attempted: number | null;
  tasks_successful: number | null;
  tasks_failed: number | null;
}
export interface Profitability {
  customer_id: string;
  currency: string | null;
  subscription_revenue: number | null;
  infrastructure_cost: number | null;
  support_cost: number | null;
  contribution_amount: number | null;
}
export interface Recommendation {
  customer_id: string;
  recommendation_id: string;
  action: OpenEnum<"EXPAND" | "OPTIMISE" | "INVESTIGATE" | "RECOVER"> | null;
  evidence_ids: string[];
  reasoning: string | null;
  pillar: OpenEnum<"Grow" | "Protect" | "Recover" | "Data check"> | null;
  estimated_impact: number | null;
  priority: OpenEnum<"high" | "medium" | "low"> | null;
  impact_type: OpenEnum<"risk" | "opportunity" | "unknown"> | null;
}
export interface Evidence {
  customer_id: string;
  evidence_id: string;
  claim: string | null;
  data_origin: string | null;
}
export interface Employee {
  employee_id: string;
  display_name: string | null;
  network_authorised: boolean | null;
}
export interface Prospect {
  prospect_id: string;
  display_name: string | null;
  company_name: string | null;
  industry: string | null;
  contact_status: string | null;
}
export interface Relationship {
  relationship_id: string;
  employee_id: string;
  prospect_id: string;
  relationship_type: string | null;
}
export interface Outreach {
  outreach_id: string;
  employee_id: string;
  prospect_id: string;
  approval_status: OpenEnum<"pending" | "approved" | "rejected"> | null;
  delivery_status: OpenEnum<"draft" | "sent"> | null;
  message: string | null;
}
export interface MetrikEvent {
  customer_id: string;
  date: string | null;
  type: OpenEnum<"discovery" | "usage" | "evidence" | "recommendation"> | null;
  description: string | null;
}
export interface Segment {
  segment_id: string;
  segment_name: string | null;
  segment_type: OpenEnum<"reverse_icp" | "negative_icp" | "recovery_candidate"> | null;
  customer_ids: string[];
  sample_size: number | null;
  margin_sample_size: number | null;
  average_revenue: number | null;
  average_contribution_margin: number | null;
  limitations: string | null;
}
export interface Assumptions {
  target_adoption_pct: number | null;
  credit_reduction_pct: number | null;
  plan_capacity_multiplier: number | null;
  period: string | null;
  formula: string | null;
}
export interface ValueItem { text: string; evidence_ids: string[] }
export interface ValueRealisationRecord { customer_id: string; reasons_to_stay: ValueItem[]; reasons_to_leave: ValueItem[]; value_indicators: ValueItem[]; unresolved_friction: ValueItem[]; workflow_suggestions: ValueItem[]; next_actions: ValueItem[] }
export interface MetrikData {
  customers: Customer[];
  discovery: Discovery[];
  usage: Usage[];
  profitability: Profitability[];
  recommendations: Recommendation[];
  evidence: Evidence[];
  employees: Employee[];
  prospects: Prospect[];
  relationships: Relationship[];
  outreach: Outreach[];
  events: MetrikEvent[];
  segments: Segment[];
  assumptions: Assumptions;
  value_realisation?: ValueRealisationRecord[];
}
export interface Meta { schema_version?: string; data_origin?: string; period?: string; money_unit?: string; currency?: string; impact_period?: string; impact_basis?: string; priority_order?: string[] }
export interface Envelope { success: boolean; data: MetrikData | null; error: { code: string; message: string } | null; meta: Meta }

