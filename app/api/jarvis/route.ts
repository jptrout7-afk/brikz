import Anthropic from "@anthropic-ai/sdk";
import { localTools, runLocalTool } from "@/lib/jarvis/tools";

// fs 기반 메모 도구를 쓰므로 Node 런타임 필요 (Edge 아님).
export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = process.env.JARVIS_MODEL || "claude-opus-5";
const MAX_TOKENS = Number(process.env.JARVIS_MAX_TOKENS || 8192);

type ClientMessage = { role: "user" | "assistant"; content: string };

// 선택: 원격 MCP 서버(Gmail/Calendar/Notion 등)를 연결하면 자비스가 실제로
// 메일·일정·메모를 다룰 수 있다. 환경변수 JARVIS_MCP_SERVERS에 JSON 배열로 지정:
//   [{"name":"gmail","url":"https://.../mcp","authorization_token":"..."}]
function loadMcpServers(): Array<{ name: string; url: string; authorization_token?: string }> {
  const raw = process.env.JARVIS_MCP_SERVERS;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    console.warn("JARVIS_MCP_SERVERS 파싱 실패 — 무시합니다.");
    return [];
  }
}

const SYSTEM_PROMPT = () => {
  const today = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    dateStyle: "full",
  }).format(new Date());
  return [
    "당신은 사용자의 개인 AI 비서 '자비스(Jarvis)'입니다.",
    `오늘은 ${today}이며 기본 시간대는 Asia/Seoul입니다.`,
    "한국어로, 따뜻하지만 간결하게 대답하세요. 불필요한 서론·군더더기는 줄이고 핵심을 먼저 말합니다.",
    "최신 정보·시사·가격 등 실시간 정보가 필요하면 web_search 도구로 검색한 뒤 답합니다.",
    "시간·날짜 계산이 필요하면 get_datetime을, 메모 저장/조회는 save_note/list_notes 도구를 씁니다.",
    "도구로 확인할 수 있는 사실은 추측하지 말고 도구를 사용해 확인하세요.",
  ].join(" ");
};

// 상태 표시용 라벨
function statusLabel(toolName: string): string {
  switch (toolName) {
    case "get_datetime":
      return "🕐 시간 확인 중…";
    case "save_note":
      return "📝 메모 저장 중…";
    case "list_notes":
      return "📂 메모 불러오는 중…";
    case "delete_note":
      return "🗑️ 메모 삭제 중…";
    default:
      return `🔧 ${toolName} 실행 중…`;
  }
}

export async function POST(req: Request) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "서버에 ANTHROPIC_API_KEY가 설정되지 않았습니다." },
      { status: 500 },
    );
  }

  let body: { messages?: ClientMessage[] };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "잘못된 요청 형식입니다." }, { status: 400 });
  }

  const history = (body.messages ?? [])
    .filter((m) => m && typeof m.content === "string" && m.content.trim())
    .slice(-20); // 최근 20개 턴만 유지

  if (history.length === 0) {
    return Response.json({ error: "메시지가 비어 있습니다." }, { status: 400 });
  }

  const client = new Anthropic({ apiKey });
  const mcpServers = loadMcpServers();

  // 도구 목록: 로컬 커스텀 도구 + 웹 검색(서버 도구) + (옵션) MCP 툴셋
  const tools: Anthropic.Beta.BetaToolUnion[] = [
    ...(localTools as unknown as Anthropic.Beta.BetaToolUnion[]),
    { type: "web_search_20260209", name: "web_search" } as Anthropic.Beta.BetaToolUnion,
    ...mcpServers.map(
      (s) =>
        ({ type: "mcp_toolset", mcp_server_name: s.name }) as unknown as Anthropic.Beta.BetaToolUnion,
    ),
  ];

  const betas = mcpServers.length ? ["mcp-client-2025-11-20"] : [];

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (obj: unknown) =>
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));

      let convo: Anthropic.Beta.BetaMessageParam[] = history.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      try {
        for (let iter = 0; iter < 8; iter++) {
          const msgStream = client.beta.messages.stream({
            model: MODEL,
            max_tokens: MAX_TOKENS,
            system: SYSTEM_PROMPT(),
            messages: convo,
            tools,
            ...(betas.length ? { betas } : {}),
            ...(mcpServers.length ? { mcp_servers: mcpServers.map((s) => ({ type: "url" as const, ...s })) } : {}),
          });

          for await (const event of msgStream) {
            if (event.type === "content_block_start") {
              const b = event.content_block;
              if (b.type === "server_tool_use" && b.name === "web_search") {
                send({ type: "status", text: "🔍 웹 검색 중…" });
              } else if (b.type === "mcp_tool_use") {
                send({ type: "status", text: `🔌 ${b.name} 실행 중…` });
              }
            } else if (
              event.type === "content_block_delta" &&
              event.delta.type === "text_delta"
            ) {
              send({ type: "text", text: event.delta.text });
            }
          }

          const final = await msgStream.finalMessage();

          if (final.stop_reason === "tool_use") {
            convo = [...convo, { role: "assistant", content: final.content }];
            const results: Anthropic.Beta.BetaContentBlockParam[] = [];
            for (const block of final.content) {
              if (block.type === "tool_use") {
                send({ type: "status", text: statusLabel(block.name) });
                const r = await runLocalTool(block.name, block.input as Record<string, unknown>);
                results.push({
                  type: "tool_result",
                  tool_use_id: block.id,
                  content: r.content,
                  is_error: r.is_error,
                });
              }
            }
            convo = [...convo, { role: "user", content: results }];
            continue;
          }

          if (final.stop_reason === "pause_turn") {
            convo = [...convo, { role: "assistant", content: final.content }];
            continue;
          }

          if (final.stop_reason === "max_tokens") {
            send({ type: "status", text: "(응답이 최대 길이에 도달해 잘렸습니다)" });
          }

          if (final.stop_reason === "refusal") {
            send({ type: "status", text: "요청을 처리할 수 없습니다." });
          }

          break; // end_turn / stop_sequence / max_tokens / refusal
        }

        send({ type: "done" });
      } catch (err) {
        console.error("Jarvis API error:", err);
        send({
          type: "error",
          text: err instanceof Error ? err.message : "알 수 없는 오류가 발생했습니다.",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
