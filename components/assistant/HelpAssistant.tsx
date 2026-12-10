"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { AssistantReply } from "@/lib/assistant";

type Engine = typeof import("@/lib/assistant");

interface Message {
  id: number;
  role: "user" | "assistant";
  text: string;
  reply?: AssistantReply;
}

const LABELS = {
  en: {
    open: "Help — ask about MP3 Cut Karo",
    close: "Close help",
    title: "MP3 Cut Karo help",
    placeholder: "Ask how to cut, join, convert…",
    send: "Send",
    reset: "Start over",
    loading: "Loading…",
    privacy: "Answers come from MP3 Cut Karo's own help pages — nothing you type leaves your browser.",
  },
  hi: {
    open: "मदद — MP3 Cut Karo के बारे में पूछें",
    close: "मदद बंद करें",
    title: "MP3 Cut Karo मदद",
    placeholder: "अपना सवाल लिखें…",
    send: "भेजें",
    reset: "फिर से शुरू करें",
    loading: "लोड हो रहा है…",
    privacy: "जवाब MP3 Cut Karo के अपने हेल्प पेजों से आते हैं — आप जो लिखते हैं वह आपके ब्राउज़र से बाहर नहीं जाता।",
  },
};

const hasDevanagari = (text: string) => /[ऀ-ॿ]/.test(text);

/**
 * The floating help chat. The answer engine (lib/assistant, which carries the
 * whole tool registry) is loaded the first time the panel opens, so it costs
 * pages nothing until someone asks. The conversation lives in memory only and
 * survives moving between tools, because the root layout keeps this mounted.
 */
const HelpAssistant = () => {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [engine, setEngine] = useState<Engine | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [topic, setTopic] = useState<string | undefined>();
  const nextId = useRef(0);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  const labels = LABELS[engine?.pageLanguage(pathname) === "hi" ? "hi" : "en"];

  useEffect(() => {
    if (!open || engine) return;
    let cancelled = false;
    void import("@/lib/assistant").then((module) => {
      if (!cancelled) setEngine(module);
    });
    return () => {
      cancelled = true;
    };
  }, [open, engine]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open, engine]);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, engine]);

  const close = () => {
    setOpen(false);
    launcherRef.current?.focus();
  };

  const send = (text: string) => {
    const question = text.trim();
    if (!question || !engine) return;
    const reply = engine.answer(question, { path: pathname, topic });
    if (reply.topic) setTopic(reply.topic);
    const userId = nextId.current++;
    const replyId = nextId.current++;
    setMessages((previous) => [
      ...previous,
      { id: userId, role: "user", text: question },
      { id: replyId, role: "assistant", text: reply.text, reply },
    ]);
    setInput("");
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    send(input);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      close();
    }
  };

  const reset = () => {
    setMessages([]);
    setTopic(undefined);
    setInput("");
    inputRef.current?.focus();
  };

  const asked = new Set(messages.filter((m) => m.role === "user").map((m) => m.text.toLowerCase()));
  // The greeting adapts to the page until the first question is asked
  const welcome = engine && messages.length === 0 ? engine.welcome(pathname) : null;
  const thread: Message[] = welcome ? [{ id: -1, role: "assistant", text: welcome.text, reply: welcome }] : messages;
  const lastReplyId = [...thread].reverse().find((m) => m.role === "assistant")?.id;

  return (
    <div className="print:hidden">
      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label={labels.title}
          onKeyDown={onKeyDown}
          className="fixed inset-x-3 bottom-20 z-40 flex max-h-[min(36rem,calc(100dvh-7rem))] flex-col overflow-hidden rounded-2xl border border-zinc-900/10 bg-white/95 shadow-2xl backdrop-blur-xl sm:inset-x-auto sm:right-5 sm:w-[24rem] dark:border-white/10 dark:bg-zinc-950/95"
        >
          <div className="flex items-center justify-between gap-2 border-b border-zinc-900/5 px-4 py-3 dark:border-white/10">
            <div className="flex items-center gap-2">
              <span aria-hidden className="h-2 w-2 rounded-full bg-violet-500" />
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">{labels.title}</h2>
            </div>
            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={reset}
                  className="rounded-lg px-2 py-1 text-xs font-medium text-zinc-500 transition hover:bg-zinc-900/5 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
                >
                  {labels.reset}
                </button>
              )}
              <button
                type="button"
                onClick={close}
                aria-label={labels.close}
                className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-900/5 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden className="h-4 w-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          <div ref={logRef} role="log" aria-live="polite" className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {!engine && <p className="text-sm text-zinc-500 dark:text-zinc-400">{labels.loading}</p>}
            {thread.map((message) =>
              message.role === "user" ? (
                <div key={message.id} className="flex justify-end">
                  <p
                    lang={hasDevanagari(message.text) ? "hi" : undefined}
                    className="max-w-[85%] rounded-2xl rounded-br-md bg-violet-600 px-3.5 py-2 text-sm text-white"
                  >
                    {message.text}
                  </p>
                </div>
              ) : (
                <div key={message.id} className="max-w-[92%] space-y-2.5">
                  <div
                    lang={hasDevanagari(message.text) ? "hi" : undefined}
                    className="rounded-2xl rounded-bl-md bg-zinc-900/5 px-3.5 py-2.5 text-sm leading-relaxed text-zinc-800 dark:bg-white/10 dark:text-zinc-100"
                  >
                    <p>{message.text}</p>
                    {message.reply?.steps && (
                      <ol className="mt-2 list-decimal space-y-1 pl-5 text-zinc-700 dark:text-zinc-300">
                        {message.reply.steps.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ol>
                    )}
                  </div>
                  {message.reply && message.reply.links.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {message.reply.links.map((link) => (
                        <Link
                          key={link.href}
                          href={link.href}
                          onClick={() => setOpen(false)}
                          className="rounded-full border border-violet-500/25 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-700 transition hover:border-violet-500/50 dark:text-violet-300"
                        >
                          {link.label}
                        </Link>
                      ))}
                    </div>
                  )}
                  {message.id === lastReplyId && message.reply && (
                    <div className="flex flex-wrap gap-1.5">
                      {message.reply.suggestions
                        .filter((suggestion) => !asked.has(suggestion.toLowerCase()))
                        .map((suggestion) => (
                          <button
                            key={suggestion}
                            type="button"
                            onClick={() => send(suggestion)}
                            lang={hasDevanagari(suggestion) ? "hi" : undefined}
                            className="rounded-full border border-zinc-900/10 px-3 py-1 text-left text-xs text-zinc-600 transition hover:border-violet-500/40 hover:text-violet-700 dark:border-white/15 dark:text-zinc-300 dark:hover:text-violet-300"
                          >
                            {suggestion}
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              )
            )}
          </div>

          <form onSubmit={onSubmit} className="border-t border-zinc-900/5 p-3 dark:border-white/10">
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                maxLength={300}
                disabled={!engine}
                placeholder={labels.placeholder}
                aria-label={labels.placeholder}
                className="min-w-0 flex-1 rounded-xl border border-zinc-900/10 bg-white px-3 py-2 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20 disabled:opacity-60 dark:border-white/10 dark:bg-zinc-900 dark:text-white"
              />
              <button
                type="submit"
                disabled={!engine || !input.trim()}
                aria-label={labels.send}
                className="rounded-xl bg-violet-600 p-2.5 text-white transition hover:bg-violet-500 disabled:opacity-40"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden className="h-4 w-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5" />
                </svg>
              </button>
            </div>
            <p className="mt-2 text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">{labels.privacy}</p>
          </form>
        </div>
      )}

      <button
        ref={launcherRef}
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={open ? labels.close : labels.open}
        className="fixed right-4 bottom-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white shadow-lg shadow-violet-500/30 transition hover:scale-105 focus-visible:ring-4 focus-visible:ring-violet-400/50 focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:scale-100 sm:right-5 sm:bottom-5"
      >
        {open ? (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden className="h-6 w-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden className="h-6 w-6">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M8.625 12a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H8.25m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H12m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 0 1-2.555-.337A5.972 5.972 0 0 1 5.41 20.97a5.969 5.969 0 0 1-.474-.065 4.48 4.48 0 0 0 .978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25Z"
            />
          </svg>
        )}
      </button>
    </div>
  );
};

export default HelpAssistant;
