"use client";

import { useEffect, useRef } from "react";
import highlightLines from "@/agent/tool_configs/highlight_lines.json";
import openFile from "@/agent/tool_configs/open_file.json";
import readFile from "@/agent/tool_configs/read_file.json";
import searchCode from "@/agent/tool_configs/search_code.json";

export type ToolCall = {
  id: number;
  name: string;
  params: Record<string, unknown>;
  result?: string;
};

// Read straight from the agent's tool configs, so the badge always matches what the agent does.
const WAITS_FOR_RESPONSE: Record<string, boolean> = Object.fromEntries(
  [openFile, highlightLines, readFile, searchCode].map((t) => [t.name, t.expects_response]),
);

export function ToolLog({ calls }: { calls: ToolCall[] }) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [calls]);

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-white/10 px-4 py-2 text-xs font-medium uppercase tracking-wide text-zinc-500">
        Client tool calls
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto p-3 font-mono text-[12px]">
        {calls.length === 0 && <p className="font-sans text-sm text-zinc-500">Tool calls will appear here.</p>}
        {calls.map((call) => {
          const waits = WAITS_FOR_RESPONSE[call.name];
          return (
            <div key={call.id} className="rounded-md border border-white/10 bg-white/[0.03] p-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-violet-300">{call.name}</span>
                <span
                  className={`rounded px-1.5 py-0.5 font-sans text-[10px] ${
                    waits ? "bg-emerald-500/15 text-emerald-300" : "bg-zinc-500/20 text-zinc-400"
                  }`}
                >
                  {waits ? "waits for response" : "fire and forget"}
                </span>
              </div>
              <div className="mt-1 truncate text-zinc-400">{formatParams(call.params)}</div>
              {waits && call.result !== undefined && (
                <div className="mt-1 truncate text-emerald-200/70">
                  ↩ {call.result.split("\n").length} lines returned to the agent
                </div>
              )}
            </div>
          );
        })}
        <div ref={end} />
      </div>
    </div>
  );
}

function formatParams(params: Record<string, unknown>) {
  return Object.entries(params)
    .map(([k, v]) => `${k}: ${JSON.stringify(v)}`)
    .join(", ");
}
