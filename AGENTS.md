# Metrik: agent instructions (frontend)

Read this whole file before every task. It is the spec for this project. Do not edit AGENTS.md or API_CONTRACT.md unless asked.

## Product

Metrik is "the AI Customer Brain" for go-to-market (GTM) teams at AI products that sell on credits. It connects customer behaviour, profitability, retention and employee-led outbound.

Core insight: the same credit burn can mean opposite things. Some customers burn credits because they get real value. Others burn credits on failing workflows and are about to churn. Metrik tells them apart and recommends what to do, grouped in four pillars: Protect, Recover, Grow and Data check.

This repo is the frontend. A teammate (Emaan) builds the backend, the AI agent and the data. We build against:
- `data/metrik-intelligence-v3.json`: the default preview snapshot. `data/metrik-demo.json` is the legacy fallback.
- `handoff/docs/`: the current data and chat integration contracts. `API_CONTRACT.md` is obsolete.

All data is synthetic. UI copy is in English.

## Stack

- Next.js (latest, App Router, `src/` directory), TypeScript strict, Tailwind CSS, shadcn/ui, Recharts through the shadcn `chart` component, lucide-react icons.
- npm. This is a Windows machine: use commands that work in PowerShell.
- No database, no auth, no calls to external services.

## Working rules

- Do only the phase you were asked for. Do not start the next phase.
- Before you finish a phase, `npm run lint` and `npm run build` must pass with zero errors. Fix problems properly: no `any`, no `@ts-ignore`, no disabled lint rules.
- Commit with git at the end of each phase: `git add -A`, then `git commit -m "phase N: short description"`.
- End each phase with a short summary: what you built, files changed, anything not done, and what to check at http://localhost:3000.
- Never rename or remove fields from the JSON. Never invent data fields. Derive values only from fields that exist.
- Any field can be null. Never show "NaN", "null", "undefined", "$0.00" or "0%" for a missing value. Show a small "Missing data" badge instead.
- Use these skills when relevant: vercel-react-best-practices, vercel-composition-patterns, web-design-guidelines, frontend-design.

## Data layer (`src/lib/metrik/`)

### `types.ts`
- Types for the envelope `{ success, data, error, meta }` and every key in `data`: customers, discovery, usage, profitability, recommendations, evidence, employees, prospects, relationships, outreach, events, segments, assumptions.
- Mark nullable fields as `| null`. Use string literal unions for known enums (customer_status, action, pillar, priority, impact_type, event type, segment_type, approval_status, delivery_status), but handle unknown strings without crashing.

### `data.ts` (server only)

- Default to `data/metrik-intelligence-v3.json`, with the legacy demo as the offline fallback. `METRIK_DATA_URL` remains an explicit server-side override.
- Check success and errors. Keep dataset scopes separate and include scope in live read cache keys.

### `selectors.ts`

- Join customers to `data.part5.accounts` by customer_id within preview_v2. Use value, matrix, time_to_value, diagnosis and workflows directly.
- Always display value_evidence_type alongside value_classification. Confidence is qualitative. Show missing information and limitations. Technical success and vendor contribution cannot establish customer ROI.
- Show null as unavailable. Rates in Part 5 use percentage points. Matrix low consumption is below 20% and high starts at 70%.
- Workflows are hypothetical suggestions. Keep supporting evidence IDs and source URLs visible. Public references describe external precedents and remain separate from customer measurements.
- Use part5.recurring for active MRR and counts. Keep cancelled historical payments separate. Format cents once at display.
- Use part5.segments for cohorts, success_patterns for exploratory comparisons and negative_icp for investigations. Rank only with at least three financially matched accounts and 75% coverage in a common currency and period. Negative ICP warrants investigation.
- `getCustomerView` joins legacy records and the scoped Part 5 account. `getValueRealisation` exposes the supplied Part 5 assessment and evidence. Missing assessments remain unavailable.
- `projectCredits` uses credits_consumed / active_users * expected_users * target_adoption_pct / 100 * (1 - credit_reduction_pct / 100). Capacity is total_credits * plan_capacity_multiplier. Return null for missing inputs or zero active users.

### `format.ts`
- `formatMoney(amount, meta)`: divide by 100 when `meta.money_unit === "cents"`, then format with Intl in `meta.currency`. Null in, null out.
- `formatPercent`, `formatNumber` (thousands separators), `formatDate`. Null in, null out.

### Sanity check
C1 (Cedar Studio) and C2 (Atlas Works) both consumed 28,000 credits with 5 active users. Success rate is 96% vs 32%. Contribution is $210.00 vs -$30.00. If the UI shows anything else, the data layer is wrong.

## Design

- Use shadcn's default neutral dark theme and CSS variables. Use the official components in `src/components/ui` for controls, surfaces, tables, tabs, sheets, sidebar, charts and other primitives. Compose them for product-specific UI.
- Use 12px muted labels, 14px body text, 16px section titles and 20px key numbers. Use tabular numerals, 24px page padding and a 1400px maximum content width.
- Use outline badges with fixed-size, non-shrinking dots. Semantic status colors appear only in dots or text at approximately 80% opacity. Use emerald-400 for healthy, amber-400 for risk, sky-400 for recovery, violet-400 for data issues and rose-400 for losses.
- Lead Overview with the two-customer comparison, a borderless row of four metrics and the Needs attention table. Put All, Grow, Protect, Recover and Data check tabs above the table with counts and amounts. Place both charts in a collapsed Charts section below it.
- Use 150-250ms ease-out transitions for hover and focus feedback. Slide the Ask Metrik sheet in, transition investigation status and streamed text subtly, count up hero numbers once and animate charts once. Avoid looping or decorative motion and respect reduced motion.
- Keep layouts stable, controls keyboard accessible and focus visible. Support 1280px and 768px layouts. Preserve loading, empty and error states.

## Performance (Vercel rules)

- Pages are Server Components. Load data once on the server and pass plain props down. No client-side fetching of dashboard data.
- `"use client"` only for charts, filters, sliders, the Ask Metrik panel and interactive state.
- Lazy-load heavy client components (charts, the chat panel) with `next/dynamic` where it helps.
- No request waterfalls, no barrel files, import icons one by one.

## App shell

- Left sidebar: "Metrik" wordmark and navigation with active state: Overview `/`, Customer Brain `/customers`, Intelligence `/intelligence`, Reverse ICP `/reverse-icp`, Outbound `/outbound`, Simulator `/simulator`.
- Top header: page title, period, synthetic badge, "Ask Metrik" button.
- Right side: the Ask Metrik panel, available on every page.

## Pages

### Overview `/`

- Lead with the Cedar Studio and Atlas Works comparison. Show value classification with its evidence type, success bars, credits per success and contribution.
- Use scoped recurring revenue and counts in the metric strip. Keep historical cancelled revenue separate.
- Use pillar tabs above the priority table and a collapsed Charts section below it. Use Part 5 assessments for value interpretation.

### Customer Brain `/customers` and `/customers/[id]`
- List: table with name, industry, status, segment, burn signal, success rate, credits per success, contribution and pillar. Search box, filters (status, industry, pillar), sortable columns. Clicking a row opens the detail page.
- Detail page:
  - Header: name, id, industry, status badge, segment badge (with segment_type), pillar badge, missing-data badges.
  - "Original intention vs reality": expected users vs active users, adoption bar, credits used out of total.
  - Value signal: success rate, tasks successful and failed, credits per success, burn signal with a plain-language explanation.
  - Profitability: revenue minus infrastructure minus support equals contribution (small waterfall or stacked bar), plus margin.
  - Value Realisation: show the Part 5 value classification and evidence type, indicators, missing information and limitations. Show matrix, time to value, diagnosis and hypothetical workflow suggestions with evidence and source URLs. Display unavailable for missing fields.
  - Behavioural timeline: vertical timeline of events (discovery, usage, evidence, recommendation) with date and icon.
  - Recommendation card: action, pillar, priority, impact, reasoning and evidence. Each evidence item has the anchor `#evidence-{evidence_id}` and is highlighted when the URL targets it.
  - Button "Ask Metrik about this customer" opens the panel with this customer as context.

### Intelligence `/intelligence`
- Tabs: Protect, Recover, Grow, Data check, each with count and total impact.
- Query params `?pillar=` (slugs: protect, recover, grow, data-check) and `?priority=` (high, medium, low).
- Cards: customer, action, reasoning, priority, estimated impact, evidence chips, link to the customer. Each card can expand to show that customer's compact Value Realisation (top reason to stay or leave, top friction, top workflow suggestion).
- Above the tabs, show scoped Part 5 value indicators with evidence types, counts and links to example customers. Avoid treating indicators as verified retention outcomes.

### Reverse ICP (ideal customer profile) `/reverse-icp`
- Segment cards: name, segment_type badge (reverse_icp = "Target more", negative_icp = "Fix or avoid", recovery_candidate = "Win back"), sample size, average revenue, average contribution margin (this field is already a percentage, 70.53 means 70.53%), and the limitations text shown visibly.
- Bar chart: average contribution margin by segment, negative bars in rose.
- "Success pattern" per segment, computed from member customers: average success rate, average adoption, share of "struggle" burn signals.
- Member customers with links.

### Outbound `/outbound`
- Prospects list with industry and a "Fits ICP" badge when the industry matches a reverse_icp segment.
- Warm paths: for each prospect, the employees connected through relationships, with relationship_type in plain words ("former colleague", "shared education").
- Outreach drafts: message, employee, prospect, approval_status and delivery_status. Approve, Edit and Reject buttons change local state only.
- Show clearly: "Nothing is sent automatically. A human approves every message."

### Simulator `/simulator`
- Customer selector, default C2.
- Sliders: target adoption % (0 to 150), credit reduction % (0 to 80), plan capacity multiplier (0.5 to 3). Defaults come from `data.assumptions`.
- Output: current credits, projected credits, capacity, and headroom or overage, as numbers and as a bar chart. Show a clear message when inputs are missing.
- Show the formula and the note "Linear hypothetical only".

## Ask Metrik panel

- Follow `handoff/docs/chat-wire.md`. Use `src/types/chat.ts` and `chatTransport` from `src/lib/integrations/chat-transport.ts`. POST to /api/chat using AI SDK UI message v1 SSE.
- Send dataset_scope on every request. preview_v2 contains the 24 dashboard accounts, synthetic the separate fixtures and public_research the public evidence. Never merge scopes.
- Start a fresh chat ID and transport when mode or scope changes. Abort the previous stream and clear messages, activity, citations and actions.
- Retain data-trace for correlation. Upsert data-activity by event_id and show status, label, duration and results. Append text-delta as plain text. Handle data-citation, data-action, data-status and finish. Discard interrupted responses and offer retry.
- Show the Synthetic demo badge always. Show Live only after data-status reports live_ai. Label deterministic_fallback and unavailable accurately.
- Resolve citations and action references within their scope. Only link supplied source URLs. Distinguish public precedents, synthetic evidence and hypothetical simulations. Actions require a deliberate click and never execute external operations.
- Consultant mode requires synthetic_demo true and preview_v2, binds C1 and excludes analyst data. See the consultant handoff for estimates and navigation.
- METRIK_API_URL rewrites /api/* to the backend without buffering SSE. Without it, /api/chat replays local captures with deterministic_fallback status and provides a generic fallback.

## Demo path (optimise for this)

Overview hero (C1 vs C2) -> click Atlas Works -> Value Realisation, timeline and evidence -> Ask Metrik "Why is Atlas Works flagged?" with a streaming answer and an evidence chip -> Intelligence, Protect tab -> Reverse ICP shows Software as an investigation candidate -> Outbound draft with warm path and Approve -> Simulator for C2.

## Phases

1. Setup, data layer, app shell (sidebar, header, empty Ask Metrik panel placeholder), Overview page, placeholder pages for the other routes.
2. Customer Brain list and detail.
3. Ask Metrik panel, chat client, mock agent and `/api/chat` route.
4. Intelligence and Reverse ICP.
5. Outbound and Simulator.
6. Polish: consistency across pages, responsive checks, empty and error states, keyboard access, and a README explaining how to run it and how to switch to the real backend (METRIK_DATA_URL, METRIK_AGENT_URL).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->