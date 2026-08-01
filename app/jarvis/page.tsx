"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Msg = { role: "user" | "assistant"; content: string };

export default function JarvisPage() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<unknown>(null);

  // 서비스워커 등록 (PWA 설치 가능하게)
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  // 음성 인식 준비 (Web Speech API)
  useEffect(() => {
    const w = window as unknown as {
      SpeechRecognition?: new () => unknown;
      webkitSpeechRecognition?: new () => unknown;
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) return;
    setVoiceSupported(true);
    const rec = new SR() as {
      lang: string;
      interimResults: boolean;
      continuous: boolean;
      onresult: (e: unknown) => void;
      onend: () => void;
      onerror: () => void;
      start: () => void;
      stop: () => void;
    };
    rec.lang = "ko-KR";
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (e: unknown) => {
      const ev = e as { results: ArrayLike<ArrayLike<{ transcript: string }>> };
      const text = ev.results[0][0].transcript;
      setInput((prev) => (prev ? prev + " " : "") + text);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognitionRef.current = rec;
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, status]);

  const toggleVoice = () => {
    const rec = recognitionRef.current as { start: () => void; stop: () => void } | null;
    if (!rec) return;
    if (listening) {
      rec.stop();
      setListening(false);
    } else {
      try {
        rec.start();
        setListening(true);
      } catch {
        setListening(false);
      }
    }
  };

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || busy) return;

    const next: Msg[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setBusy(true);
    setStatus("생각 중…");

    // 스트리밍 응답을 담을 자리 미리 추가
    setMessages((m) => [...m, { role: "assistant", content: "" }]);

    try {
      const res = await fetch("/api/jarvis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });

      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({ error: "요청 실패" }));
        throw new Error(err.error || "요청에 실패했습니다.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() ?? "";
        for (const part of parts) {
          const line = part.trim();
          if (!line.startsWith("data:")) continue;
          const payload = JSON.parse(line.slice(5).trim());
          if (payload.type === "text") {
            setStatus("");
            setMessages((m) => {
              const copy = [...m];
              copy[copy.length - 1] = {
                role: "assistant",
                content: copy[copy.length - 1].content + payload.text,
              };
              return copy;
            });
          } else if (payload.type === "status") {
            setStatus(payload.text);
          } else if (payload.type === "error") {
            setStatus("");
            setMessages((m) => {
              const copy = [...m];
              copy[copy.length - 1] = {
                role: "assistant",
                content: `⚠️ 오류: ${payload.text}`,
              };
              return copy;
            });
          } else if (payload.type === "done") {
            setStatus("");
          }
        }
      }
    } catch (e) {
      setMessages((m) => {
        const copy = [...m];
        copy[copy.length - 1] = {
          role: "assistant",
          content: `⚠️ ${e instanceof Error ? e.message : "오류가 발생했습니다."}`,
        };
        return copy;
      });
    } finally {
      setBusy(false);
      setStatus("");
    }
  }, [input, busy, messages]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="cyber-grid flex h-[100dvh] flex-col">
      {/* 헤더 */}
      <header className="neon-border-purple flex items-center gap-3 border-x-0 border-t-0 px-4 py-3">
        <div className="animate-neon-pulse text-2xl">🤖</div>
        <div>
          <h1 className="neon-purple text-lg font-bold tracking-widest">JARVIS</h1>
          <p className="text-[10px] tracking-wider text-white/40">개인 AI 비서</p>
        </div>
        <span className="ml-auto text-[10px] tracking-wider text-white/30">
          {busy ? "● ONLINE" : "○ IDLE"}
        </span>
      </header>

      {/* 대화 영역 */}
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <div className="mt-16 text-center text-white/40">
            <div className="mb-3 text-5xl">🤖</div>
            <p className="tracking-wider">무엇을 도와드릴까요?</p>
            <p className="mt-2 text-xs text-white/25">
              날씨·뉴스 검색, 메모 저장, 시간 확인 등을 부탁해 보세요.
            </p>
          </div>
        )}

        {messages.map((m, i) => (
          <div
            key={i}
            className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                m.role === "user"
                  ? "neon-border-green rounded-br-sm text-white"
                  : "neon-border-purple rounded-bl-sm text-white/90"
              }`}
            >
              {m.content || (
                <span className="animate-neon-pulse text-white/40">…</span>
              )}
            </div>
          </div>
        ))}

        {status && (
          <div className="flex justify-start">
            <div className="animate-neon-pulse rounded-full px-3 py-1 text-xs text-white/50">
              {status}
            </div>
          </div>
        )}
      </div>

      {/* 입력 영역 */}
      <div className="neon-border-green flex items-end gap-2 border-x-0 border-b-0 px-3 py-3">
        {voiceSupported && (
          <button
            onClick={toggleVoice}
            aria-label="음성 입력"
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xl transition ${
              listening
                ? "neon-border-red animate-neon-pulse"
                : "neon-border-purple"
            }`}
          >
            🎤
          </button>
        )}
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={listening ? "듣고 있어요…" : "메시지를 입력하세요"}
          rows={1}
          className="max-h-32 flex-1 resize-none rounded-2xl border border-white/15 bg-black/40 px-4 py-2.5 text-sm text-white outline-none focus:border-[var(--neon-green)]"
        />
        <button
          onClick={send}
          disabled={busy || !input.trim()}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xl transition disabled:opacity-30 neon-border-green"
          aria-label="전송"
        >
          ➤
        </button>
      </div>
    </div>
  );
}
