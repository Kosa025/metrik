import { randomUUID } from "node:crypto";
import { ChatRequest } from "@/types/chat";
import comparison from "@/lib/chat/fixtures/comparison.json";
import onboarding from "@/lib/chat/fixtures/onboarding-recheck.json";
import capacity from "@/lib/chat/fixtures/capacity-recheck.json";
import snapshot from "../../../../data/metrik-intelligence-v3.json";

export const runtime = "nodejs";
const headers = {
  "Content-Type": "text/event-stream; charset=utf-8",
  "Cache-Control": "no-store",
  "x-vercel-ai-ui-message-stream": "v1"
};
function failure(code: string, status: number) {
  return Response.json({mode:"unavailable",error:{code}}, {status});
}
export async function POST(request: Request) {
  const body = await request.text();
  if (new TextEncoder().encode(body).byteLength > 24576) return failure("REQUEST_LIMIT", 413);
  let input: unknown;
  try { input = JSON.parse(body); } catch { return failure("INVALID_REQUEST", 400); }
  const parsed = ChatRequest.safeParse(input);
  if (!parsed.success) return failure("INVALID_REQUEST", 400);
  const turn = parsed.data;
  if (turn.selected_customer_id && (turn.dataset_scope !== "preview_v2" ||
    !snapshot.data.part5.accounts.some(a => a.customer_id === turn.selected_customer_id) ||
    (turn.mode === "customer_consultant" && turn.selected_customer_id !== "C1"))) return failure("INVALID_CUSTOMER", 404);
  if (turn.selected_segment_id && (turn.dataset_scope !== "preview_v2" ||
    !snapshot.data.part5.segments.some(s => s.segment_id === turn.selected_segment_id))) return failure("INVALID_SEGMENT", 404);
  const question = turn.messages.at(-1)?.content ?? "";
  const eligible = turn.dataset_scope === "preview_v2";
  const consultantExample = eligible && (!turn.selected_customer_id || turn.selected_customer_id === "C1");
  const capture = eligible && turn.mode === "internal_analyst" && /compare/i.test(question) ? comparison
    : consultantExample && /capacity|20 employees|support.*employees/i.test(question) ? capacity
    : consultantExample && /automate|onboarding/i.test(question) ? onboarding : null;
  const conversation = turn.conversation_id ?? randomUUID();
  const trace = randomUUID();
  const events: Record<string, unknown>[] = capture ? capture.events.map(event => {
    if (event.type === "start") return {...event, messageId: randomUUID()};
    if (event.type === "data-trace") return {type:"data-trace",data:{trace_id:trace,conversation_id:conversation,dataset_scope:turn.dataset_scope}};
    if (event.type === "data-status") return {type:"data-status",data:{mode:"deterministic_fallback",code:"REPLAYED_CAPTURE",...(turn.mode === "customer_consultant" ? {selected_customer_id:"C1"} : {})}};
    return event;
  }) : [
    {type:"start",messageId:randomUUID()},
    {type:"data-trace",data:{trace_id:trace,conversation_id:conversation,dataset_scope:turn.dataset_scope}},
    {type:"text-start",id:"text-1"},
    {type:"text-delta",id:"text-1",delta:"This synthetic demo can replay a Cedar Studio and Atlas Works comparison, or a customer consultant onboarding or capacity example. Connect the backend for other questions."},
    {type:"text-end",id:"text-1"},
    {type:"data-status",data:{mode:"deterministic_fallback",code:"NO_VERIFIED_RESULT"}},
    {type:"finish"}
  ];
  const encoder = new TextEncoder();
  let cancelled = false;
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for (const event of events) {
          if (cancelled || request.signal.aborted) { controller.close(); return; }
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
          await new Promise(resolve => setTimeout(resolve, event.type === "text-delta" ? 25 : 8));
        }
        if (!cancelled) {
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        }
      } catch {
        if (!cancelled) controller.error(new Error("Stream interrupted"));
      }
    },
    cancel() { cancelled = true; }
  });
  return new Response(stream, {headers});
}