"use client";

import { useState } from "react";
import { ConversationProvider } from "@elevenlabs/react";
import { CodeViewer } from "@/components/code-viewer";
import { FileTree } from "@/components/file-tree";
import { TourTools } from "@/components/tour-tools";
import { VoicePanel, type TranscriptLine } from "@/components/voice-panel";
import { loadRepo, parseRepoName } from "@/lib/github";
import type { Highlight, Repo } from "@/lib/types";

const DEFAULT_REPO = "elevenlabs/elevenlabs-nextjs-starter";

export default function Home() {
  const [repoInput, setRepoInput] = useState(DEFAULT_REPO);
  const [repo, setRepo] = useState<Repo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openPath, setOpenPath] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<Highlight | null>(null);
  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);

  const openFile = repo?.files.find((f) => f.path === openPath) ?? null;

  async function handleLoad(e: React.FormEvent) {
    e.preventDefault();
    const name = parseRepoName(repoInput);
    if (!name) return setError("Enter a repository as owner/repo or a GitHub URL.");
    setLoading(true);
    setError(null);
    try {
      setRepo(await loadRepo(name));
      setOpenPath(null);
      setHighlight(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the repository.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ConversationProvider
      onConnect={() => setTranscript([])}
      onMessage={({ role, message }) => setTranscript((t) => [...t, { role, text: message }])}
    >
      <div className="flex h-screen flex-col bg-zinc-950 text-zinc-100">
        <header className="flex items-center gap-4 border-b border-white/10 px-5 py-3">
          <h1 className="font-semibold tracking-tight">Voice Code Tour</h1>
          <form onSubmit={handleLoad} className="flex flex-1 items-center gap-2">
            <input
              value={repoInput}
              onChange={(e) => setRepoInput(e.target.value)}
              placeholder="owner/repo or GitHub URL"
              className="w-96 rounded-md border border-white/10 bg-white/5 px-3 py-1.5 font-mono text-sm outline-none focus:border-violet-400"
            />
            <button
              disabled={loading}
              className="rounded-md bg-white/10 px-3 py-1.5 text-sm hover:bg-white/15 disabled:opacity-50"
            >
              {loading ? "Loading…" : "Load repo"}
            </button>
            {repo && <span className="text-sm text-zinc-500">{repo.files.length} files</span>}
            {error && <span className="text-sm text-red-400">{error}</span>}
          </form>
        </header>

        <main className="grid min-h-0 flex-1 grid-cols-[260px_1fr_360px]">
          <aside className="min-h-0 border-r border-white/10">
            {repo ? (
              <FileTree
                paths={repo.files.map((f) => f.path)}
                activePath={openPath}
                onSelect={(path) => {
                  setOpenPath(path);
                  setHighlight(null);
                }}
              />
            ) : (
              <p className="p-4 text-sm text-zinc-500">Load a public GitHub repository to begin.</p>
            )}
          </aside>

          <section className="min-h-0 min-w-0">
            <CodeViewer path={openPath} content={openFile?.content ?? null} highlight={highlight} />
          </section>

          <aside className="min-h-0 border-l border-white/10">
            <VoicePanel repo={repo} transcript={transcript} />
          </aside>
        </main>
      </div>

      {repo && (
        <TourTools
          repo={repo}
          onOpen={(path) => {
            setOpenPath(path);
            setHighlight(null);
          }}
          onHighlight={(path, lines) => {
            setOpenPath(path);
            setHighlight(lines);
          }}
        />
      )}
    </ConversationProvider>
  );
}
