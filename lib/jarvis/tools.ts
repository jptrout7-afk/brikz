import { addNote, listNotes, deleteNote } from "@/lib/jarvis/db";

// 자비스가 실제로 실행하는 로컬 도구 모음.
// 웹 검색은 Anthropic 서버 도구라 여기서 실행하지 않는다(라우트에서 정의만 추가).
// 메모는 libSQL DB(lib/jarvis/db.ts)에 저장 — 로컬 파일 또는 원격(Turso) 모두 지원.

export type ToolResult = { content: string; is_error?: boolean };

// ── 도구 정의 (Claude에게 노출되는 스키마) ──────────────────────────────────
export const localTools = [
  {
    name: "get_datetime",
    description:
      "현재 날짜와 시간을 알려준다. '지금 몇 시', '오늘 며칠', '이번 주' 등 시간에 관련된 질문이나 일정 계산이 필요할 때 호출한다.",
    input_schema: {
      type: "object" as const,
      properties: {
        timezone: {
          type: "string",
          description: "IANA 시간대(예: Asia/Seoul). 생략하면 Asia/Seoul.",
        },
      },
    },
  },
  {
    name: "save_note",
    description:
      "사용자가 기억해 달라고 부탁한 내용(메모, 할 일, 아이디어 등)을 저장한다. 사용자가 '메모해줘', '기억해줘', '적어둬'라고 하면 호출한다.",
    input_schema: {
      type: "object" as const,
      properties: {
        text: { type: "string", description: "저장할 메모 내용" },
      },
      required: ["text"],
    },
  },
  {
    name: "list_notes",
    description:
      "저장된 모든 메모를 불러온다. 사용자가 '메모 보여줘', '뭐 적어놨지', '내 메모' 등을 물으면 호출한다.",
    input_schema: {
      type: "object" as const,
      properties: {},
    },
  },
  {
    name: "delete_note",
    description:
      "저장된 메모 하나를 삭제한다. 사용자가 '3번 메모 지워줘' 또는 특정 메모를 지워 달라고 하면 호출한다. 먼저 list_notes로 번호를 확인한 뒤 사용하는 것이 좋다.",
    input_schema: {
      type: "object" as const,
      properties: {
        ref: {
          type: "string",
          description: "삭제할 메모의 순번(list_notes에서 보이는 1-기반 번호) 또는 메모 id",
        },
      },
      required: ["ref"],
    },
  },
];

// ── 도구 실행기 ────────────────────────────────────────────────────────────
export async function runLocalTool(
  name: string,
  input: Record<string, unknown>,
): Promise<ToolResult> {
  try {
    switch (name) {
      case "get_datetime": {
        const tz = (input.timezone as string) || "Asia/Seoul";
        const formatted = new Intl.DateTimeFormat("ko-KR", {
          timeZone: tz,
          dateStyle: "full",
          timeStyle: "medium",
        }).format(new Date());
        return { content: `${formatted} (${tz})` };
      }
      case "save_note": {
        const text = String(input.text ?? "").trim();
        if (!text) return { content: "저장할 내용이 비어 있습니다.", is_error: true };
        const count = await addNote(text);
        return { content: `메모를 저장했습니다: "${text}" (총 ${count}개)` };
      }
      case "list_notes": {
        const notes = await listNotes();
        if (notes.length === 0) return { content: "저장된 메모가 없습니다." };
        const lines = notes.map(
          (n, i) =>
            `${i + 1}. ${n.text}  (${new Intl.DateTimeFormat("ko-KR", {
              timeZone: "Asia/Seoul",
              dateStyle: "medium",
            }).format(new Date(n.createdAt))})`,
        );
        return { content: `저장된 메모 ${notes.length}개:\n${lines.join("\n")}` };
      }
      case "delete_note": {
        const ref = String(input.ref ?? "").trim();
        if (!ref) return { content: "삭제할 메모 번호나 id가 필요합니다.", is_error: true };
        const removed = await deleteNote(ref);
        if (removed === null)
          return { content: `해당 메모를 찾지 못했습니다: "${ref}"`, is_error: true };
        return { content: `메모를 삭제했습니다: "${removed}"` };
      }
      default:
        return { content: `알 수 없는 도구: ${name}`, is_error: true };
    }
  } catch (err) {
    return {
      content: `도구 실행 오류(${name}): ${err instanceof Error ? err.message : String(err)}`,
      is_error: true,
    };
  }
}
