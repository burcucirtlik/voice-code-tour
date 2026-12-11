"use client";

export type TranscriptLine = { role: "user" | "agent"; text: string };

export function VoicePanel({
  status,
  transcript,
  onStart,
  onEnd,
  canStart,
}: {
  status: "disconnected" | "connecting" | "connected";
  transcript: TranscriptLine[];
  onStart: () => void;
  onEnd: () => void;
  canStart: boolean;
}) {
  const connected = status === "connected";

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-white/10 p-4">
        <span className="flex items-center gap-2 text-sm text-zinc-400">
          <span
            className={`h-2 w-2 rounded-full ${
              connected ? "bg-emerald-400" : status === "connecting" ? "bg-amber-400" : "bg-zinc-600"
            }`}
          />
          {status}
        </span>
        <button
          onClick={connected ? onEnd : onStart}
          disabled={!canStart || status === "connecting"}
          className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors disabled:opacity-40 ${
            connected ? "bg-zinc-700 text-white hover:bg-zinc-600" : "bg-violet-500 text-white hover:bg-violet-400"
          }`}
        >
          {connected ? "End tour" : "Start tour"}
        </button>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
        {transcript.length === 0 && <p className="text-zinc-500">The conversation will appear here.</p>}
        {transcript.map((line, i) => (
          <p key={i} className={line.role === "agent" ? "text-zinc-200" : "text-violet-300"}>
            <span className="mr-2 text-xs uppercase tracking-wide text-zinc-500">
              {line.role === "agent" ? "Guide" : "You"}
            </span>
            {line.text}
          </p>
        ))}
      </div>
    </div>
  );
}
