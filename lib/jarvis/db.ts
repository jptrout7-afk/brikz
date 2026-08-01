import fs from "node:fs";
import path from "node:path";
import { createClient, type Client } from "@libsql/client";

// libSQL 기반 메모 저장소.
//  - 기본값: 로컬 파일 DB (JARVIS_DATA_DIR/jarvis.db) — 자체 호스팅/개발용
//  - 서버리스(Vercel 등)에서 영구 저장하려면 원격 URL 지정:
//      JARVIS_DB_URL=libsql://<db>.turso.io
//      JARVIS_DB_AUTH_TOKEN=<token>
// Turso 무료 티어로 손쉽게 영구 저장이 가능하며, 로컬/원격 모두 같은 코드로 동작한다.

export type Note = { id: string; text: string; createdAt: string };

const DATA_DIR = process.env.JARVIS_DATA_DIR || path.join(process.cwd(), ".jarvis-data");

function resolveUrl(): string {
  const url = process.env.JARVIS_DB_URL;
  if (url) return url;
  // 로컬 파일 URL — 부모 디렉터리 보장
  fs.mkdirSync(DATA_DIR, { recursive: true });
  return `file:${path.join(DATA_DIR, "jarvis.db")}`;
}

let clientPromise: Promise<Client> | null = null;

// 공유 libSQL 클라이언트. 최초 호출 시 스키마(notes, events)를 생성한다.
export async function getDb(): Promise<Client> {
  if (!clientPromise) {
    clientPromise = (async () => {
      const client = createClient({
        url: resolveUrl(),
        authToken: process.env.JARVIS_DB_AUTH_TOKEN,
      });
      await client.batch(
        [
          `CREATE TABLE IF NOT EXISTS notes (
             id         TEXT PRIMARY KEY,
             text       TEXT NOT NULL,
             created_at TEXT NOT NULL
           )`,
          `CREATE TABLE IF NOT EXISTS events (
             id         TEXT PRIMARY KEY,
             title      TEXT NOT NULL,
             starts_at  TEXT NOT NULL,
             ends_at    TEXT,
             notes      TEXT,
             created_at TEXT NOT NULL
           )`,
        ],
        "write",
      );
      return client;
    })().catch((err) => {
      clientPromise = null; // 실패 시 다음 호출에서 재시도 가능하도록
      throw err;
    });
  }
  return clientPromise;
}

const getClient = getDb;

export async function addNote(text: string): Promise<number> {
  const client = await getClient();
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  await client.execute({
    sql: "INSERT INTO notes (id, text, created_at) VALUES (?, ?, ?)",
    args: [id, text, new Date().toISOString()],
  });
  const { rows } = await client.execute("SELECT COUNT(*) AS c FROM notes");
  return Number(rows[0]?.c ?? 0);
}

export async function listNotes(): Promise<Note[]> {
  const client = await getClient();
  const { rows } = await client.execute(
    "SELECT id, text, created_at FROM notes ORDER BY created_at ASC",
  );
  return rows.map((r) => ({
    id: String(r.id),
    text: String(r.text),
    createdAt: String(r.created_at),
  }));
}

// 1-기반 순번(사용자가 보는 번호) 또는 id로 삭제. 삭제 성공 시 삭제된 메모 텍스트 반환.
export async function deleteNote(ref: string): Promise<string | null> {
  const notes = await listNotes();
  let target: Note | undefined;

  const asIndex = Number(ref);
  if (Number.isInteger(asIndex) && asIndex >= 1 && asIndex <= notes.length) {
    target = notes[asIndex - 1];
  } else {
    target = notes.find((n) => n.id === ref);
  }
  if (!target) return null;

  const client = await getClient();
  await client.execute({ sql: "DELETE FROM notes WHERE id = ?", args: [target.id] });
  return target.text;
}
