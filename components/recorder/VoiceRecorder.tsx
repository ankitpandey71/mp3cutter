"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import AudioProcessor from "@/components/processor/AudioProcessor";
import AdSlot from "@/components/ads/AdSlot";
import ErrorBanner from "@/components/ui/ErrorBanner";
import { formatTime } from "@/lib/utils/formatTime";

const METER_BARS = 32;

/** Best first: Opus in WebM (Chrome, Firefox, Edge), AAC in MP4 (Safari), then anything. */
const MIME_PREFERENCE = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus", "audio/webm"];

const pickMimeType = (): string | undefined =>
  MIME_PREFERENCE.find((type) => {
    try {
      return MediaRecorder.isTypeSupported(type);
    } catch {
      return false;
    }
  });

const extensionFor = (mimeType: string): string => {
  if (mimeType.includes("ogg")) return "ogg";
  if (mimeType.includes("mp4") || mimeType.includes("aac")) return "m4a";
  return "webm";
};

/** Turns getUserMedia / MediaRecorder failures into something a visitor can act on. */
const microphoneErrorMessage = (error: unknown): string => {
  const name = error instanceof DOMException || error instanceof Error ? error.name : "";
  switch (name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
      return "Microphone access was blocked. Click the camera/microphone icon in the address bar, allow access for this site, and try again.";
    case "NotFoundError":
    case "DevicesNotFoundError":
    case "OverconstrainedError":
      return "No microphone was found. Plug one in (or check it's enabled in your system's sound settings) and try again.";
    case "NotReadableError":
    case "TrackStartError":
    case "AbortError":
      return "Your microphone is busy or unavailable — another app (a call, a recorder) may be using it. Close it and try again.";
    case "SecurityError":
      return "The browser blocked the microphone on this page. Recording needs a secure (https) connection.";
    default:
      return "We couldn't start recording. Check your microphone and browser permissions, then try again.";
  }
};

type RecorderState = "idle" | "starting" | "recording" | "paused";

const VoiceRecorder = () => {
  const [state, setState] = useState<RecorderState>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [levels, setLevels] = useState<number[]>(() => Array(METER_BARS).fill(0));
  const [recording, setRecording] = useState<File | null>(null);
  const [rawInput, setRawInput] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const meterContextRef = useRef<AudioContext | null>(null);
  const frameRef = useRef(0);
  /** Recorded time banked before the latest resume, so pauses don't count */
  const bankedRef = useRef(0);
  const segmentStartRef = useRef(0);
  /** Set when leaving the page mid-recording: the result is thrown away */
  const discardRef = useRef(false);

  const releaseDevices = useCallback((): void => {
    cancelAnimationFrame(frameRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    const meter = meterContextRef.current;
    meterContextRef.current = null;
    if (meter && meter.state !== "closed") void meter.close().catch(() => {});
  }, []);

  useEffect(() => {
    discardRef.current = false;
    return () => {
      discardRef.current = true;
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== "inactive") recorder.stop();
      releaseDevices();
    };
  }, [releaseDevices]);

  const startMeter = (stream: MediaStream): void => {
    // A separate context at the device's own rate: Firefox refuses to connect a
    // microphone to a context running at a different sample rate
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    try {
      const ctx = new Ctor();
      meterContextRef.current = ctx;
      void ctx.resume().catch(() => {});
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = (): void => {
        analyser.getByteTimeDomainData(data);
        let peak = 0;
        for (const v of data) peak = Math.max(peak, Math.abs(v - 128) / 128);
        const paused = recorderRef.current?.state === "paused";
        setLevels((prev) => [...prev.slice(1), paused ? 0 : Math.min(1, peak * 1.8)]);
        if (!paused) setElapsed(bankedRef.current + (performance.now() - segmentStartRef.current) / 1000);
        frameRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // The meter is decoration; recording carries on without it
    }
  };

  const startRecording = async (): Promise<void> => {
    setError(null);
    if (!window.isSecureContext) {
      setError("Recording needs a secure (https) connection. Open this page over https and try again.");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("This browser can't record audio. Try a current version of Chrome, Edge, Firefox or Safari.");
      return;
    }

    setState("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: rawInput
          ? { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
          : { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      streamRef.current = stream;

      const mimeType = pickMimeType();
      const recorder = new MediaRecorder(stream, {
        ...(mimeType ? { mimeType } : {}),
        audioBitsPerSecond: 128_000,
      });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        releaseDevices();
        recorderRef.current = null;
        if (discardRef.current) return;
        setState("idle");
        const type = recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunks, { type });
        if (blob.size === 0) {
          setError("Nothing was recorded — check that the right microphone is selected and try again.");
          return;
        }
        const stamp = new Date().toISOString().slice(0, 19).replace(/[T:]/g, "-");
        setRecording(new File([blob], `recording-${stamp}.${extensionFor(type)}`, { type }));
      };
      recorder.onerror = () => {
        setError("Recording stopped unexpectedly. Anything captured so far has been kept.");
        if (recorder.state !== "inactive") recorder.stop();
      };
      // Unplugging the mic ends the track: finish with what we have
      stream.getAudioTracks().forEach((track) => {
        track.onended = () => {
          if (recorder.state !== "inactive") recorder.stop();
        };
      });
      recorderRef.current = recorder;

      bankedRef.current = 0;
      segmentStartRef.current = performance.now();
      setElapsed(0);
      // Hand over data every second, so a long take isn't one giant blob at the end
      recorder.start(1000);
      startMeter(stream);
      setState("recording");
    } catch (err) {
      releaseDevices();
      setState("idle");
      setError(microphoneErrorMessage(err));
    }
  };

  const stopRecording = (): void => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") recorder.stop();
  };

  const togglePause = (): void => {
    const recorder = recorderRef.current;
    if (!recorder) return;
    if (recorder.state === "recording") {
      recorder.pause();
      bankedRef.current += (performance.now() - segmentStartRef.current) / 1000;
      setState("paused");
    } else if (recorder.state === "paused") {
      segmentStartRef.current = performance.now();
      recorder.resume();
      setState("recording");
    }
  };

  if (recording) {
    return (
      <AudioProcessor
        effect="convert"
        initialFile={recording}
        onReset={() => {
          setRecording(null);
          setElapsed(0);
          setLevels(Array(METER_BARS).fill(0));
        }}
      />
    );
  }

  const active = state === "recording" || state === "paused";

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="glass-card flex flex-col items-center gap-8 rounded-[2rem]! p-10 sm:p-16">
        <div aria-hidden className="flex h-20 w-full max-w-md items-center justify-center gap-1">
          {levels.map((level, i) => (
            <span
              key={i}
              className="w-1.5 rounded-full bg-linear-to-t from-violet-600 to-fuchsia-400 transition-[height] duration-75"
              style={{ height: `${Math.max(6, level * 100)}%`, opacity: state === "recording" ? 1 : 0.35 }}
            />
          ))}
        </div>

        <p className="font-mono text-4xl font-semibold tabular-nums text-zinc-900 dark:text-white" aria-hidden>
          {formatTime(elapsed)}
        </p>

        <div className="flex items-center gap-4">
          {active && (
            <button
              type="button"
              onClick={togglePause}
              aria-label={state === "paused" ? "Resume recording" : "Pause recording"}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-zinc-900/10 text-zinc-700 transition hover:bg-zinc-900/5 dark:border-white/10 dark:text-zinc-200 dark:hover:bg-white/5"
            >
              {state === "paused" ? (
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className="ml-0.5 h-5 w-5">
                  <path d="M8 5v14l11-7z" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className="h-5 w-5">
                  <rect x="6" y="5" width="4" height="14" rx="1" />
                  <rect x="14" y="5" width="4" height="14" rx="1" />
                </svg>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={active ? stopRecording : () => void startRecording()}
            disabled={state === "starting"}
            aria-label={active ? "Stop recording" : "Start recording"}
            className={`relative flex h-20 w-20 items-center justify-center rounded-full text-white shadow-xl transition active:scale-95 disabled:opacity-70 ${
              active
                ? "bg-red-500 shadow-red-500/40 hover:bg-red-600"
                : "bg-linear-to-br from-violet-500 to-fuchsia-600 shadow-violet-600/40 hover:brightness-110"
            }`}
          >
            {state === "recording" && <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-red-500/40" />}
            {active ? (
              <span aria-hidden className="relative h-7 w-7 rounded-md bg-white" />
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden className="relative h-9 w-9">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 0 0 6-6v-1.5m-6 7.5a6 6 0 0 1-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 0 1-3-3V4.5a3 3 0 1 1 6 0v8.25a3 3 0 0 1-3 3Z" />
              </svg>
            )}
          </button>

          {active && <span aria-hidden className="h-12 w-12" />}
        </div>

        <p className="text-sm text-zinc-500 dark:text-zinc-400" role="status">
          {state === "starting"
            ? "Waiting for microphone permission…"
            : state === "recording"
              ? "Recording… press the square to finish"
              : state === "paused"
                ? "Paused — resume, or press the square to finish"
                : "Press the mic to start recording"}
        </p>

        {!active && (
          <div className="flex items-start gap-3 text-left">
            <button
              id="raw-input"
              type="button"
              role="switch"
              aria-checked={rawInput}
              aria-describedby="raw-input-hint"
              disabled={state === "starting"}
              onClick={() => setRawInput((v) => !v)}
              className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition ${
                rawInput ? "bg-linear-to-r from-violet-500 to-fuchsia-500" : "bg-zinc-900/10 dark:bg-white/10"
              }`}
            >
              <span
                aria-hidden
                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${rawInput ? "translate-x-5" : ""}`}
              />
            </button>
            <div>
              <label htmlFor="raw-input" className="block cursor-pointer text-sm font-medium text-zinc-900 dark:text-white">
                Music mode
              </label>
              <span id="raw-input-hint" className="block max-w-xs text-xs text-zinc-500 dark:text-zinc-400">
                Turns off noise suppression and auto-volume — better for singing and instruments, worse in a noisy room.
              </span>
            </div>
          </div>
        )}
      </div>

      <ErrorBanner message={error} onDismiss={() => setError(null)} />
      <AdSlot slot="recorder-empty-state" />
    </div>
  );
};

export default VoiceRecorder;
