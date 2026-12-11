"use client";

import { useEffect, useRef, useState } from "react";
import { useConversationControls, useConversationMode, useConversationStatus } from "@elevenlabs/react";
import type { Repo } from "@/lib/types";

export type TranscriptLine = { role: "user" | "agent"; text: string };

const MAX_TREE_CHARS = 6000;

export function VoicePanel({ repo, transcript }: { repo: Repo | null; transcript: TranscriptLine[] }) {
  const { startSession, endSession } = useConversationControls();
  const { status } = useConversationStatus();
  const { isSpeaking } = useConversationMode();
  const [error, setError] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript]);

  async function startTour() {
    if (!repo) return;
    setError(null);
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });

      // 1. Ask our own server for a short-lived token (the API key stays on the server).
      const res = await fetch("/api/conversation-token");
      const { token, error } = await res.json();
      if (!res.ok) throw new Error(error);

      // 2. Connect, and tell the agent which repository it is touring.
      await startSession({
        conversationToken: token,
        dynamicVariables: {
          repo_name: repo.name,
          file_tree: repo.files
            .map((f) => f.path)
            .join("\n")
            .slice(0, MAX_TREE_CHARS),
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the tour.");
    }
  }

  const connected = status === "connected";

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-white/10 p-4">
        <span className="flex items-center gap-2 text-sm text-zinc-400">
          <span
            className={`h-2 w-2 rounded-full ${
              connected ? "bg-emerald-400" : status === "connecting" ? "bg-amber-400" : "bg-zinc-600"
            } ${isSpeaking ? "animate-pulse" : ""}`}
          />
          {connected ? (isSpeaking ? "speaking" : "listening") : status}
        </span>
        <button
          onClick={connected ? () => endSession() : startTour}
          disabled={!repo || status === "connecting"}
          className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors disabled:opacity-40 ${
            connected ? "bg-zinc-700 text-white hover:bg-zinc-600" : "bg-violet-500 text-white hover:bg-violet-400"
          }`}
        >
          {connected ? "End tour" : "Start tour"}
        </button>
      </div>
      {error && <p className="border-b border-white/10 p-4 text-sm text-red-400">{error}</p>}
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
        <div ref={end} />
      </div>
    </div>
  );
}
