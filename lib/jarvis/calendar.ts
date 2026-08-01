import { getDb } from "@/lib/jarvis/db";

// 일정(캘린더) 저장소 — libSQL DB의 events 테이블을 사용.
// 이 모듈은 MCP 서버(app/api/mcp/route.ts)가 노출하는 도구의 실제 구현이다.

export type CalEvent = {
  id: string;
  title: string;
  startsAt: string; // ISO8601
  endsAt: string | null;
  notes: string | null;
  createdAt: string;
};

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function createEvent(input: {
  title: string;
  startsAt: string;
  endsAt?: string | null;
  notes?: string | null;
}): Promise<CalEvent> {
  const db = await getDb();
  const ev: CalEvent = {
    id: newId(),
    title: input.title,
    startsAt: input.startsAt,
    endsAt: input.endsAt ?? null,
    notes: input.notes ?? null,
    createdAt: new Date().toISOString(),
  };
  await db.execute({
    sql: "INSERT INTO events (id, title, starts_at, ends_at, notes, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    args: [ev.id, ev.title, ev.startsAt, ev.endsAt, ev.notes, ev.createdAt],
  });
  return ev;
}

// from/to (ISO)로 범위 필터. 생략하면 전체.
export async function listEvents(range?: { from?: string; to?: string }): Promise<CalEvent[]> {
  const db = await getDb();
  const clauses: string[] = [];
  const args: string[] = [];
  if (range?.from) {
    clauses.push("starts_at >= ?");
    args.push(range.from);
  }
  if (range?.to) {
    clauses.push("starts_at <= ?");
    args.push(range.to);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const { rows } = await db.execute({
    sql: `SELECT id, title, starts_at, ends_at, notes, created_at FROM events ${where} ORDER BY starts_at ASC`,
    args,
  });
  return rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    startsAt: String(r.starts_at),
    endsAt: r.ends_at == null ? null : String(r.ends_at),
    notes: r.notes == null ? null : String(r.notes),
    createdAt: String(r.created_at),
  }));
}

// 1-기반 순번 또는 id로 삭제. 삭제된 제목 반환(없으면 null).
export async function deleteEvent(ref: string): Promise<string | null> {
  const events = await listEvents();
  let target: CalEvent | undefined;
  const asIndex = Number(ref);
  if (Number.isInteger(asIndex) && asIndex >= 1 && asIndex <= events.length) {
    target = events[asIndex - 1];
  } else {
    target = events.find((e) => e.id === ref);
  }
  if (!target) return null;
  const db = await getDb();
  await db.execute({ sql: "DELETE FROM events WHERE id = ?", args: [target.id] });
  return target.title;
}
