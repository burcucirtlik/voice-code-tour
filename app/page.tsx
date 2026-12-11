"use client";

import { useState } from "react";
import { CodeViewer } from "@/components/code-viewer";
import { FileTree } from "@/components/file-tree";
import { VoicePanel } from "@/components/voice-panel";
import type { Highlight, Repo } from "@/lib/types";

// Placeholder data until we load a real repository (step-2).
const DEMO_REPO: Repo = {
  name: "demo/hello-world",
  branch: "main",
  files: [
    { path: "README.md", content: "# Hello world\n\nA tiny demo repository." },
    { path: "app/page.tsx", content: 'export default function Page() {\n  return <h1>Hello world</h1>;\n}' },
  ],
};

export default function Home() {
  const [repo] = useState<Repo>(DEMO_REPO);
  const [openPath, setOpenPath] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<Highlight | null>(null);

  const openFile = repo.files.find((f) => f.path === openPath) ?? null;

  return (
    <div className="flex h-screen flex-col bg-zinc-950 text-zinc-100">
      <header className="flex items-center gap-4 border-b border-white/10 px-5 py-3">
        <h1 className="font-semibold tracking-tight">Voice Code Tour</h1>
        <span className="font-mono text-sm text-zinc-500">{repo.name}</span>
      </header>

      <main className="grid min-h-0 flex-1 grid-cols-[260px_1fr_360px]">
        <aside className="min-h-0 border-r border-white/10">
          <FileTree
            paths={repo.files.map((f) => f.path)}
            activePath={openPath}
            onSelect={(path) => {
              setOpenPath(path);
              setHighlight(null);
            }}
          />
        </aside>

        <section className="min-h-0 min-w-0">
          <CodeViewer path={openPath} content={openFile?.content ?? null} highlight={highlight} />
        </section>

        <aside className="min-h-0 border-l border-white/10">
          <VoicePanel status="disconnected" transcript={[]} onStart={() => {}} onEnd={() => {}} canStart={false} />
        </aside>
      </main>
    </div>
  );
}
