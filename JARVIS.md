# JARVIS — 폰에서 바로 쓰는 개인 AI 비서 (PWA)

이 저장소에 얹은 개인 AI 비서입니다. `/jarvis` 경로의 채팅 앱을 **홈 화면에 추가**하면
네이티브 앱처럼 폰에서 바로 실행할 수 있습니다. 두뇌는 Claude API를 사용합니다.

## 기능

- 💬 **대화/질문** — Claude(기본 `claude-opus-5`)와 자연어 대화
- 🔍 **웹 검색** — 실시간 정보가 필요하면 자동으로 검색 후 답변 (Anthropic 웹 검색 서버 도구)
- 🕐 **시간 확인** — "지금 몇 시", "이번 주 며칠" 등
- 📝 **메모** — "메모해줘 / 뭐 적어놨지 / N번 지워줘"로 저장·조회·삭제 (libSQL DB)
- 🎤 **음성 입력** — 폰 마이크로 말해서 입력 (Web Speech API, 크롬/사파리)
- 📧 **메일·일정 (선택)** — 원격 MCP 서버를 연결하면 Gmail/Calendar/Notion 등 실제 연동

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
| `JARVIS_MCP_SERVERS` | | 원격 MCP 서버 연결(JSON 배열) — 메일·일정 실제 연동 |

## 메일·일정 실제 연동 (MCP)

`JARVIS_MCP_SERVERS`에 원격 MCP 서버를 등록하면 자비스가 해당 도구를 직접 호출합니다.

```
JARVIS_MCP_SERVERS=[{"name":"gmail","url":"https://your-mcp-host/mcp","authorization_token":"TOKEN"}]
```

Gmail·Google Calendar·Notion 등은 각 서비스의 OAuth를 거친 원격 MCP 서버가 필요합니다.
서버 URL과 토큰을 위 형식으로 넣으면 대화 중 자동으로 사용됩니다.

## 구조

```
app/jarvis/page.tsx      채팅 UI (음성 입력 포함, 클라이언트)
app/jarvis/layout.tsx    PWA 메타데이터/뷰포트 (iOS 포함)
app/api/jarvis/route.ts  Claude 스트리밍 + 도구 루프 (SSE)
app/manifest.ts          PWA 매니페스트 (start_url=/jarvis)
lib/jarvis/tools.ts      로컬 도구(시간·메모) 정의·실행
lib/jarvis/db.ts         libSQL 메모 저장소 (로컬 파일 또는 원격 Turso)
public/sw.js             서비스워커 (설치·오프라인 폴백)
public/icon.svg          앱 아이콘
```

## 참고

- 메모는 libSQL DB에 저장됩니다. **로컬/자체 호스팅**은 파일 DB(`.jarvis-data/jarvis.db`)로
  바로 동작하고, **서버리스(Vercel 등)**에서 영구 저장하려면 `JARVIS_DB_URL`+`JARVIS_DB_AUTH_TOKEN`에
  원격 libSQL/Turso DB를 지정하세요(무료 티어로 충분).
- 대화 기록은 브라우저 세션 동안만 유지됩니다(서버에 저장하지 않음).
