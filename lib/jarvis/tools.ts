import fs from "node:fs";
import path from "node:path";

// 자비스가 실제로 실행하는 클라이언트-사이드(서버 라우트) 도구 모음.
// 웹 검색은 Anthropic 서버 도구라 여기서 실행하지 않는다(라우트에서 정의만 추가).

export type ToolResult = { content: string; is_error?: boolean };

// ── 메모 저장소 (JSON 파일) ────────────────────────────────────────────────
// 상시 켜져 있는 자체 호스팅 환경(예: VPS, 개인 PC의 `next start`)에서는 잘 동작한다.
// 서버리스(Vercel 등)에서는 파일시스템이 휘발성이라 재배포/콜드스타트 시 사라질 수 있다.
// 영구 저장이 필요하면 JARVIS_DATA_DIR을 영구 볼륨으로 지정하거나 DB로 교체할 것.
const DATA_DIR = process.env.JARVIS_DATA_DIR || path.join(process.cwd(), ".jarvis-data");
const NOTES_FILE = path.join(DATA_DIR, "notes.json");

type Note = { id: string; text: string; createdAt: string };

function readNotes(): Note[] {
  try {
    return JSON.parse(fs.readFileSync(NOTES_FILE, "utf8")) as Note[];
  } catch {
    return [];
  }
}

function writeNotes(notes: Note[]): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(NOTES_FILE, JSON.stringify(notes, null, 2), "utf8");
}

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
];

// ── 도구 실행기 ────────────────────────────────────────────────────────────
export function runLocalTool(name: string, input: Record<string, unknown>): ToolResult {
  try {
    switch (name) {
      case "get_datetime": {
        const tz = (input.timezone as string) || "Asia/Seoul";
        const now = new Date();
        const formatted = new Intl.DateTimeFormat("ko-KR", {
          timeZone: tz,
          dateStyle: "full",
          timeStyle: "medium",
        }).format(now);
        return { content: `${formatted} (${tz})` };
      }
      case "save_note": {
        const text = String(input.text ?? "").trim();
        if (!text) return { content: "저장할 내용이 비어 있습니다.", is_error: true };
        const notes = readNotes();
        const note: Note = {
          id: Math.random().toString(36).slice(2, 10),
          text,
          createdAt: new Date().toISOString(),
        };
        notes.push(note);
        writeNotes(notes);
        return { content: `메모를 저장했습니다: "${text}" (총 ${notes.length}개)` };
      }
      case "list_notes": {
        const notes = readNotes();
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
