import { createEvent, listEvents, deleteEvent } from "@/lib/jarvis/calendar";

// 자비스 내장 캘린더 MCP 서버 (Streamable HTTP / JSON-RPC 2.0).
// 배포하면 공개 HTTPS 엔드포인트가 되어 Anthropic MCP 커넥터가 접속할 수 있다.
// 연결: JARVIS_MCP_SERVERS=[{"name":"calendar","url":"https://<배포주소>/api/mcp","authorization_token":"<TOKEN>"}]
// 선택 인증: JARVIS_MCP_CALENDAR_TOKEN 을 설정하면 Bearer 토큰을 검사한다.

export const runtime = "nodejs";

const SERVER_INFO = { name: "jarvis-calendar", version: "1.0.0" };
const DEFAULT_PROTOCOL = "2025-06-18";

const TOOLS = [
  {
    name: "create_event",
    description:
      "캘린더에 새 일정을 추가한다. 사용자가 '일정 잡아줘', '약속 추가', '회의 등록' 등을 요청하면 사용한다. 시간은 ISO8601(예: 2026-08-02T15:00:00+09:00)로 넘긴다.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string", description: "일정 제목" },
        starts_at: { type: "string", description: "시작 시각 (ISO8601)" },
        ends_at: { type: "string", description: "종료 시각 (ISO8601, 선택)" },
        notes: { type: "string", description: "메모/장소 등 (선택)" },
      },
      required: ["title", "starts_at"],
    },
  },
  {
    name: "list_events",
    description:
      "저장된 일정을 조회한다. 사용자가 '오늘 일정', '이번 주 약속', '내 일정 보여줘' 등을 물으면 사용한다. from/to(ISO8601)로 기간을 좁힐 수 있다.",
    inputSchema: {
      type: "object",
      properties: {
        from: { type: "string", description: "조회 시작(ISO8601, 선택)" },
        to: { type: "string", description: "조회 끝(ISO8601, 선택)" },
      },
    },
  },
  {
    name: "delete_event",
    description:
      "일정 하나를 삭제한다. list_events의 순번(1-기반) 또는 일정 id를 ref로 넘긴다.",
    inputSchema: {
      type: "object",
      properties: {
        ref: { type: "string", description: "일정 순번 또는 id" },
      },
      required: ["ref"],
    },
  },
];

function fmt(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}

// 도구 실행 → MCP tool result content 반환
async function callTool(name: string, args: Record<string, unknown>) {
  const text = async (): Promise<string> => {
    switch (name) {
      case "create_event": {
        const title = String(args.title ?? "").trim();
        const startsAt = String(args.starts_at ?? "").trim();
        if (!title || !startsAt) throw new Error("title과 starts_at은 필수입니다.");
        const ev = await createEvent({
          title,
          startsAt,
          endsAt: args.ends_at ? String(args.ends_at) : null,
          notes: args.notes ? String(args.notes) : null,
        });
        return `일정을 추가했습니다: "${ev.title}" — ${fmt(ev.startsAt)}${
          ev.endsAt ? ` ~ ${fmt(ev.endsAt)}` : ""
        }`;
      }
      case "list_events": {
        const events = await listEvents({
          from: args.from ? String(args.from) : undefined,
          to: args.to ? String(args.to) : undefined,
        });
        if (events.length === 0) return "해당 기간에 일정이 없습니다.";
        return events
          .map(
            (e, i) =>
              `${i + 1}. ${e.title} — ${fmt(e.startsAt)}${e.endsAt ? ` ~ ${fmt(e.endsAt)}` : ""}${
                e.notes ? ` (${e.notes})` : ""
              }`,
          )
          .join("\n");
      }
      case "delete_event": {
        const ref = String(args.ref ?? "").trim();
        if (!ref) throw new Error("ref가 필요합니다.");
        const removed = await deleteEvent(ref);
        if (removed === null) throw new Error(`해당 일정을 찾지 못했습니다: "${ref}"`);
        return `일정을 삭제했습니다: "${removed}"`;
      }
      default:
        throw new Error(`알 수 없는 도구: ${name}`);
    }
  };

  try {
    return { content: [{ type: "text", text: await text() }] };
  } catch (err) {
    return {
      content: [{ type: "text", text: err instanceof Error ? err.message : String(err) }],
      isError: true,
    };
  }
}

type RpcReq = { jsonrpc: "2.0"; id?: string | number | null; method: string; params?: unknown };

async function handleRpc(req: RpcReq, protocol: string) {
  const reply = (result: unknown) => ({ jsonrpc: "2.0" as const, id: req.id ?? null, result });
  const fail = (code: number, message: string) => ({
    jsonrpc: "2.0" as const,
    id: req.id ?? null,
    error: { code, message },
  });

  switch (req.method) {
    case "initialize":
      return reply({
        protocolVersion:
          (req.params as { protocolVersion?: string })?.protocolVersion || protocol,
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
      });
    case "tools/list":
      return reply({ tools: TOOLS });
    case "tools/call": {
      const p = (req.params ?? {}) as { name?: string; arguments?: Record<string, unknown> };
      if (!p.name) return fail(-32602, "tools/call: name이 필요합니다.");
      const result = await callTool(p.name, p.arguments ?? {});
      return reply(result);
    }
    case "ping":
      return reply({});
    default:
      return fail(-32601, `지원하지 않는 메서드: ${req.method}`);
  }
}

function authorized(request: Request): boolean {
  const token = process.env.JARVIS_MCP_CALENDAR_TOKEN;
  if (!token) return true; // 토큰 미설정 시 인증 없음(로컬/데모)
  const header = request.headers.get("authorization") || "";
  return header === `Bearer ${token}`;
}

export async function POST(request: Request) {
  if (!authorized(request)) {
    return Response.json(
      { jsonrpc: "2.0", id: null, error: { code: -32001, message: "인증 실패" } },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { jsonrpc: "2.0", id: null, error: { code: -32700, message: "파싱 오류" } },
      { status: 400 },
    );
  }

  const protocol =
    request.headers.get("mcp-protocol-version") || DEFAULT_PROTOCOL;

  // 배열(배치) 또는 단일 요청 지원
  const items = Array.isArray(body) ? body : [body];
  const responses: unknown[] = [];

  for (const item of items) {
    const r = item as RpcReq;
    // 알림(notification: id 없음)은 응답하지 않음
    if (r && typeof r === "object" && r.method && r.id === undefined) {
      continue;
    }
    responses.push(await handleRpc(r, protocol));
  }

  // 알림만 있었으면 202
  if (responses.length === 0) {
    return new Response(null, { status: 202 });
  }

  const payload = Array.isArray(body) ? responses : responses[0];
  return Response.json(payload, {
    headers: { "MCP-Protocol-Version": protocol },
  });
}

// GET(SSE 스트림)은 미지원 — 요청/응답 도구만 제공
export async function GET() {
  return new Response("Method Not Allowed", { status: 405 });
}
