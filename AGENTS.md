# Metrik: agent instructions (frontend)

Read this whole file before every task. It is the spec for this project. Do not edit AGENTS.md or API_CONTRACT.md unless asked.

## Product

Metrik is "the AI Customer Brain" for go-to-market (GTM) teams at AI products that sell on credits. It connects customer behaviour, profitability, retention and employee-led outbound.

Core insight: the same credit burn can mean opposite things. Some customers burn credits because they get real value. Others burn credits on failing workflows and are about to churn. Metrik tells them apart and recommends what to do, grouped in four pillars: Protect, Recover, Grow and Data check.

This repo is the frontend. A teammate (Emaan) builds the backend, the AI agent and the data. We build against:
- `data/metrik-demo.json`: the shared data contract (envelope with success, data, error, meta). Schema 0.2-preview.
- `API_CONTRACT.md`: the data endpoint and the Ask Metrik chat streaming format.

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
- `getMetrikData()`: if `process.env.METRIK_DATA_URL` is set, fetch it (revalidate every 60 seconds) and expect the same envelope. Otherwise import `data/metrik-demo.json`.
- If `success` is false, throw a readable error that the page error boundary shows.

### `selectors.ts` (pure functions)
- `getCustomerView(data, id)`: joins customer, discovery, usage, profitability, recommendations, evidence, events (sorted by date) and segment (the segment whose `customer_ids` include the id).
- `getAllCustomerViews(data)`.
- Derived metrics. Each returns null if any input is null or a divisor is 0:
  - `creditUtilisation` = credits_consumed / total_credits
  - `successRate` = tasks_successful / tasks_attempted
  - `creditsPerSuccess` = credits_consumed / tasks_successful
  - `adoption` = active_users / expected_users
  - `contributionMargin` = contribution_amount / subscription_revenue
  - `missingFields`: names of null fields across the joined records
- `burnSignal(view)`: "value" if successRate >= 0.85, "struggle" if successRate < 0.5, "mixed" otherwise, "unknown" if successRate is null. This powers the "same credit burn, opposite meaning" story.
- Overview totals (see the Overview page).
- `getValueRealisation(view, data)`: returns `{ reasonsToStay, reasonsToLeave, valueIndicators, unresolvedFriction, workflowSuggestions, nextActions, source }`. Each item is `{ text, evidence_ids }`.
  - If `data.value_realisation` exists and has an entry for this customer (see API_CONTRACT.md), use it as is and set `source = "backend"`.
  - Otherwise derive it from existing fields only and set `source = "derived"`:
    - reasonsToStay: success rate >= 0.85 ("96 of 100 tasks succeed"), positive contribution, high credit utilisation together with high success.
    - reasonsToLeave: success rate < 0.5 ("68 of 100 tasks fail"), adoption < 0.5 ("5 of 20 planned users active"), status cancelled plus the evidence claim.
    - valueIndicators: success rate, credits per success, adoption, credit utilisation, contribution margin.
    - unresolvedFriction: failed tasks, missing data fields, integration gaps mentioned in evidence claims.
    - workflowSuggestions: only when evidence exists. Struggle: "Fix the failing workflow before expanding". Value: "Roll out the working workflow to the remaining planned users". Cancelled: "Check the new integration against the original requirement".
    - nextActions: the customer's recommendations.
  - Attach the customer's real evidence_ids to every item. If nothing can be derived, return empty lists, never invented text.
- `getPortfolioValueRealisation(data)`: aggregates across customers: most common reasons to stay among "value" customers, most common reasons to leave among "struggle" and cancelled customers, with counts.
- `projectCredits(view, assumptions, overrides)`: implement `data.assumptions.formula` exactly.
  - projected = credits_consumed / active_users * expected_users * target_adoption_pct / 100 * (1 - credit_reduction_pct / 100)
  - capacity = total_credits * plan_capacity_multiplier
  - Return null if inputs are missing or active_users is 0.

### `format.ts`
- `formatMoney(amount, meta)`: divide by 100 when `meta.money_unit === "cents"`, then format with Intl in `meta.currency`. Null in, null out.
- `formatPercent`, `formatNumber` (thousands separators), `formatDate`. Null in, null out.

### Sanity check
C1 (Cedar Studio) and C2 (Atlas Works) both consumed 28,000 credits with 5 active users. Success rate is 96% vs 32%. Contribution is $210.00 vs -$30.00. If the UI shows anything else, the data layer is wrong.

## Design

- Dark theme only. Zinc-950 background, zinc-900 surfaces, 1px zinc-800 borders, zinc-100 text and zinc-400 labels. Geist, 13px base and tabular numerals.
- Use indigo-400 for links and focus. Use emerald for healthy values, amber for risk, sky for recovery, violet for data issues and rose for losses. Keep colour semantic.
- No shadows or gradients. Maximum corner radius 8px. Section titles 15–16px, labels 12–13px, compact inline badges. Use 24px page padding and a 1400px maximum content width.
- Lead the Overview with one story. Use a two-column customer comparison, a shared verdict and thin success bars.
- Group portfolio metrics in a divided strip. Use a four-column pillar row with amounts, customer counts and short descriptions.
- Use dense tables for priority work with 40px rows, visible column headings, keyboard-accessible customer links and row hover states.
- Place compact charts side by side where space permits. Include titles, axis labels, values and accessible data descriptions. Highlight the comparison customers.
- Use a 220px sidebar with a left accent line for the active item and a period and data-source footer. Support 1280px and 768px layouts.
- Keep loading, empty and error states. Use visible focus styles and respect reduced motion.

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
- KPI cards, each linking to the filtered Intelligence view:
  - Active monthly revenue: sum of subscription_revenue for active customers
  - Total contribution: sum of contribution_amount for active customers (skip nulls, show how many were skipped)
  - Revenue at risk: sum of estimated_impact where impact_type = "risk"
  - Recoverable revenue: sum of estimated_impact where pillar = "Recover"
  - Expansion opportunity: sum of estimated_impact where pillar = "Grow"
  - Accounts needing a data check: count where pillar = "Data check"
- Hero "Same credit burn, opposite meaning":
  - Side-by-side comparison of C1 Cedar Studio and C2 Atlas Works: same credits consumed and active users, opposite success rate, credits per success and contribution.
  - Scatter chart of all customers: x = credits consumed, y = success rate, colour = pillar. Customers with unknown success rate appear in a separate "Unknown" strip. Clicking a point opens the customer.
- Contribution by customer: horizontal bar chart, sorted, negative bars in rose.
- Priority actions: recommendations sorted by `meta.priority_order`, then estimated_impact descending, top 8. Each shows pillar badge, customer, reasoning, impact, evidence chip and a link.

### Customer Brain `/customers` and `/customers/[id]`
- List: table with name, industry, status, segment, burn signal, success rate, credits per success, contribution and pillar. Search box, filters (status, industry, pillar), sortable columns. Clicking a row opens the detail page.
- Detail page:
  - Header: name, id, industry, status badge, segment badge (with segment_type), pillar badge, missing-data badges.
  - "Original intention vs reality": expected users vs active users, adoption bar, credits used out of total.
  - Value signal: success rate, tasks successful and failed, credits per success, burn signal with a plain-language explanation.
  - Profitability: revenue minus infrastructure minus support equals contribution (small waterfall or stacked bar), plus margin.
  - Value Realisation (compact, one card with six small groups): reasons to stay, reasons to leave, value indicators, unresolved friction, workflow suggestions (each with evidence chips) and recommended next actions. Uses `getValueRealisation`. Show a small "Derived from usage data" or "From Metrik intelligence" label based on `source`. Empty groups show "Nothing found yet", not invented text.
  - Behavioural timeline: vertical timeline of events (discovery, usage, evidence, recommendation) with date and icon.
  - Recommendation card: action, pillar, priority, impact, reasoning and evidence. Each evidence item has the anchor `#evidence-{evidence_id}` and is highlighted when the URL targets it.
  - Button "Ask Metrik about this customer" opens the panel with this customer as context.

### Intelligence `/intelligence`
- Tabs: Protect, Recover, Grow, Data check, each with count and total impact.
- Query params `?pillar=` (slugs: protect, recover, grow, data-check) and `?priority=` (high, medium, low).
- Cards: customer, action, reasoning, priority, estimated impact, evidence chips, link to the customer. Each card can expand to show that customer's compact Value Realisation (top reason to stay or leave, top friction, top workflow suggestion).
- Above the tabs, a compact "Value Realisation" strip from `getPortfolioValueRealisation`: why customers stay vs why they leave, with counts and links to example customers. No separate page.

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

- An expandable right-side panel on every page, not a separate page.
- Open and close from the header button, a floating button and Ctrl+J. Esc closes it. On desktop it pushes the content (about 420px wide). Below 1024px it overlays as a sheet. Open state persists across navigation. The dashboard stays usable while an answer streams.
- Context awareness: derive context from the current route (page name, customer_id from `/customers/[id]`, pillar from the query). Show a chip such as "Viewing: Atlas Works (C2)" that the user can clear. Send the context with every request.
- Suggested questions: 3 or 4 per page. On a customer page they use the customer name, for example "Why is Atlas Works flagged?", "Is Atlas Works getting value from its credits?", "What should Atlas Works automate first?", "Draft a note for the account owner". On Overview, Intelligence and Reverse ICP include "Why do our best customers stay?" and "Why do customers leave?".
- Messages: user and assistant bubbles, streaming text with a cursor, Stop button, error state with Retry, auto-scroll that pauses when the user scrolls up.
- Evidence references: chips under an answer, for example "V1 · 68 of 100 tasks failed." Clicking one goes to `/customers/{customer_id}#evidence-{evidence_id}` and highlights it.
- Action buttons under an answer:
  - `navigate`: go to `href`
  - `ask`: send `question` as a follow-up
  - `draft_message`: show an editable draft card in the panel with a Copy button. It never sends anything.
- Conversation history: list of past conversations (title from the first question, last updated time), New chat, switch and delete. Store it in localStorage, wrapped in try/catch.
- Components talk only to `src/lib/chat/client.ts`, which POSTs to `/api/chat` and parses the NDJSON stream from `API_CONTRACT.md`.
- `src/app/api/chat/route.ts`: if `process.env.METRIK_AGENT_URL` is set, forward the request body there and stream the response back unchanged. Otherwise use the mock agent.
- `src/lib/chat/mock-agent.ts`: a data-driven mock that answers from the real JSON. It streams text word by word (about 20 ms per word), then sends an evidence event, an actions event and done. Intents:
  - customer in context: explain that customer (burn signal, success rate, contribution, recommendation)
  - "risk" or "churn": top Protect accounts by impact
  - "expand" or "upsell": top Grow accounts
  - "recover" or "win back": Recover accounts
  - "segment" or "ICP": segments summary
  - "prospect", "outbound" or "intro": warm paths
  - "missing" or "data": Data check accounts
  - "stay" or "best customers": reasons to stay from `getPortfolioValueRealisation`
  - "leave": reasons to leave from `getPortfolioValueRealisation`
  - "automate" (with a customer in context): the top workflow suggestion from `getValueRealisation`, with its evidence
  - anything else: portfolio summary
  - Always cite real evidence_ids from the data.

## Demo path (optimise for this)

Overview hero (C1 vs C2) -> click Atlas Works -> Value Realisation, timeline and evidence -> Ask Metrik "Why is Atlas Works flagged?" with a streaming answer and an evidence chip -> Intelligence, Protect tab -> Reverse ICP shows Software as negative ICP -> Outbound draft with warm path and Approve -> Simulator for C2.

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