"use client";

import { useEffect, useRef, useState } from "react";
import type { ThemedToken } from "shiki";
import type { Highlight } from "@/lib/types";

const LANGS: Record<string, string> = {
  ts: "ts",
  tsx: "tsx",
  js: "js",
  jsx: "jsx",
  mjs: "js",
  cjs: "js",
  json: "json",
  md: "md",
  css: "css",
  html: "html",
  yml: "yaml",
  yaml: "yaml",
  py: "python",
};

/** Syntax-highlights in the background; renders plain text until the tokens are ready. */
function useTokens(path: string | null, content: string | null) {
  const [result, setResult] = useState<{ key: string; tokens: ThemedToken[][] } | null>(null);
  const key = `${path}\n${content}`;

  useEffect(() => {
    const lang = LANGS[path?.split(".").pop() ?? ""];
    if (!lang || content === null) return;
    let cancelled = false;
    import("shiki/bundle/web").then(({ codeToTokensBase }) =>
      codeToTokensBase(content, { lang: lang as "ts", theme: "github-dark-default" })
        .then((tokens) => !cancelled && setResult({ key, tokens }))
        .catch(() => {}),
    );
    return () => {
      cancelled = true;
    };
  }, [key, path, content]);

  return result?.key === key ? result.tokens : null;
}

export function CodeViewer({
  path,
  content,
  highlight,
}: {
  path: string | null;
  content: string | null;
  highlight: Highlight | null;
}) {
  const firstHighlighted = useRef<HTMLDivElement>(null);
  const tokens = useTokens(path, content);

  // Bring the highlighted lines into view whenever the agent highlights something.
  useEffect(() => {
    firstHighlighted.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [path, highlight]);

  if (!path || content === null) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-zinc-500">
        The agent will open files here.
      </div>
    );
  }

  const lines = content.split("\n");

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-white/10 px-4 py-2 font-mono text-[13px] text-zinc-400">{path}</div>
      <div className="flex-1 overflow-auto py-2 font-mono text-[14px] leading-6">
        {lines.map((line, i) => {
          const n = i + 1;
          const isHighlighted = highlight !== null && n >= highlight.start && n <= highlight.end;
          return (
            <div
              key={n}
              ref={isHighlighted && n === highlight?.start ? firstHighlighted : undefined}
              className={`flex transition-colors duration-500 ${
                isHighlighted ? "bg-violet-500/25 shadow-[inset_3px_0_0_0] shadow-violet-400" : ""
              }`}
            >
              <span className="w-14 shrink-0 select-none pr-4 text-right text-zinc-600">{n}</span>
              <span className="whitespace-pre pr-6 text-zinc-200">
                {tokens?.[i]
                  ? tokens[i].map((t, j) => (
                      <span key={j} style={{ color: t.color }}>
                        {t.content}
                      </span>
                    ))
                  : line || " "}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
