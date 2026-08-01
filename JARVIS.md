# JARVIS — 폰에서 바로 쓰는 개인 AI 비서 (PWA)

이 저장소에 얹은 개인 AI 비서입니다. `/jarvis` 경로의 채팅 앱을 **홈 화면에 추가**하면
네이티브 앱처럼 폰에서 바로 실행할 수 있습니다. 두뇌는 Claude API를 사용합니다.

## 기능

- 💬 **대화/질문** — Claude(기본 `claude-opus-5`)와 자연어 대화
- 🔍 **웹 검색** — 실시간 정보가 필요하면 자동으로 검색 후 답변 (Anthropic 웹 검색 서버 도구)
- 🕐 **시간 확인** — "지금 몇 시", "이번 주 며칠" 등
- 📝 **메모** — "메모해줘 / 뭐 적어놨지 / N번 지워줘"로 저장·조회·삭제 (libSQL DB)
- 🎤 **음성 입력** — 폰 마이크로 말해서 입력 (Web Speech API, 크롬/사파리)
- 📅 **일정 (내장 MCP)** — 앱에 캘린더 MCP 서버(`/api/mcp`)가 내장. 배포 후 연결하면
  "일정 잡아줘 / 오늘 일정 / N번 지워줘"로 일정 추가·조회·삭제
- 📧 **메일 등 외부 계정 (선택)** — 원격 MCP 서버 연결로 Gmail/Notion 등 실제 연동

## 실행 방법

```bash
cp .env.example .env.local        # ANTHROPIC_API_KEY 입력
npm install
npm run dev                       # http://localhost:3000/jarvis
```

배포(예: Vercel, 또는 개인 서버에서 `npm run build && npm start`) 후,
폰 브라우저로 `.../jarvis`에 접속 → 브라우저 메뉴의 **"홈 화면에 추가"** → 아이콘 생성.

- iPhone(사파리): 공유 버튼 → "홈 화면에 추가"
- Android(크롬): 메뉴 → "앱 설치" / "홈 화면에 추가"

> HTTPS에서만 서비스워커(오프라인·설치)가 동작합니다. localhost는 예외로 허용됩니다.

## 환경변수

| 변수 | 필수 | 설명 |
|---|---|---|
| `ANTHROPIC_API_KEY` | ✅ | Anthropic API 키 |
| `JARVIS_MODEL` | | 모델 (기본 `claude-opus-5`; `claude-sonnet-5`/`claude-haiku-4-5`로 절약 가능) |
| `JARVIS_MAX_TOKENS` | | 응답 최대 토큰 (기본 8192) |
| `JARVIS_DATA_DIR` | | 로컬 파일 DB 경로 (기본 `./.jarvis-data`) |
| `JARVIS_DB_URL` | | 원격 libSQL/Turso URL (서버리스 영구 저장용) |
| `JARVIS_DB_AUTH_TOKEN` | | 원격 DB 인증 토큰 |
| `JARVIS_MCP_CALENDAR_TOKEN` | | 내장 캘린더 MCP(`/api/mcp`) Bearer 토큰(배포 시 권장) |
| `JARVIS_MCP_SERVERS` | | MCP 서버 연결(JSON 배열) — 일정·메일 등 실제 연동 |

## 일정 연동 — 내장 캘린더 MCP 서버

이 앱에는 **캘린더 MCP 서버가 `/api/mcp`에 내장**되어 있습니다 (Streamable HTTP / JSON-RPC 2.0).
배포하면 공개 HTTPS 엔드포인트가 되어 Anthropic MCP 커넥터가 접속할 수 있습니다.
배포 후 아래처럼 **자기 자신을 연결**하면 자비스가 실제 일정 도구를 사용합니다.

```
JARVIS_MCP_CALENDAR_TOKEN=아무거나-긴-비밀문자열
JARVIS_MCP_SERVERS=[{"name":"calendar","url":"https://<배포주소>/api/mcp","authorization_token":"위와-같은-값"}]
```

- 노출 도구: `create_event`(일정 추가), `list_events`(조회), `delete_event`(삭제)
- 데이터는 앱과 같은 libSQL DB(events 테이블)에 저장됩니다.
- `JARVIS_MCP_CALENDAR_TOKEN`을 설정하면 Bearer 토큰을 검사합니다(배포 시 권장).

> ⚠️ MCP 커넥터는 Anthropic 서버에서 URL로 접속하므로, MCP 서버는 **공개 HTTPS**여야 합니다.
> localhost는 커넥터에서 접근 불가(배포하거나 터널링 필요).

### 프로토콜 직접 확인

```bash
curl -s -X POST http://localhost:3000/api/mcp \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

## 메일 등 외부 계정 연동 (MCP)

Gmail·Notion 등 외부 계정은 각 서비스의 OAuth를 거친 **원격 MCP 서버**가 필요합니다.
동일한 형식으로 `JARVIS_MCP_SERVERS` 배열에 추가하면 대화 중 자동으로 사용됩니다.

```
JARVIS_MCP_SERVERS=[
  {"name":"calendar","url":"https://<배포주소>/api/mcp","authorization_token":"CAL_TOKEN"},
  {"name":"gmail","url":"https://your-gmail-mcp/mcp","authorization_token":"GMAIL_TOKEN"}
]
```

## 구조

```
app/jarvis/page.tsx      채팅 UI (음성 입력 포함, 클라이언트)
app/jarvis/layout.tsx    PWA 메타데이터/뷰포트 (iOS 포함)
app/api/jarvis/route.ts  Claude 스트리밍 + 도구 루프 (SSE)
app/manifest.ts          PWA 매니페스트 (start_url=/jarvis)
lib/jarvis/tools.ts      로컬 도구(시간·메모) 정의·실행
lib/jarvis/db.ts         libSQL 저장소 (notes/events, 로컬 파일 또는 원격 Turso)
lib/jarvis/calendar.ts   일정(events) CRUD
app/api/mcp/route.ts     내장 캘린더 MCP 서버 (JSON-RPC)
public/sw.js             서비스워커 (설치·오프라인 폴백)
public/icon.svg          앱 아이콘
```

## 참고

- 메모는 libSQL DB에 저장됩니다. **로컬/자체 호스팅**은 파일 DB(`.jarvis-data/jarvis.db`)로
  바로 동작하고, **서버리스(Vercel 등)**에서 영구 저장하려면 `JARVIS_DB_URL`+`JARVIS_DB_AUTH_TOKEN`에
  원격 libSQL/Turso DB를 지정하세요(무료 티어로 충분).
- 대화 기록은 브라우저 세션 동안만 유지됩니다(서버에 저장하지 않음).
