"use client";

import { useConversationClientTool } from "@elevenlabs/react";
import type { ToolCall } from "@/components/tool-log";
import { searchFiles, withLineNumbers } from "@/lib/code-text";
import type { Highlight, Repo } from "@/lib/types";

/**
 * Registers the agent's client tools. Each name must match a tool in agent/tool_configs/.
 * Renders nothing: it only connects the agent to the UI state it controls.
 */
export function TourTools({
  repo,
  onOpen,
  onHighlight,
  onToolCall,
}: {
  repo: Repo;
  onOpen: (path: string) => void;
  onHighlight: (path: string, lines: Highlight) => void;
  onToolCall: (call: Omit<ToolCall, "id">) => void;
}) {
  // Agents sometimes add "./" or a leading slash. Match paths the way the file tree shows them.
  const findFile = (path: string) => repo.files.find((f) => f.path === path.replace(/^\.?\//, ""));

  // Wraps a handler so every call shows up in the debug panel.
  type Params = Record<string, unknown>;
  const logged = (name: string, handler: (params: Params) => string | void) => (params: Params) => {
    const result = handler(params);
    onToolCall({ name, params, result: result ?? undefined });
    return result;
  };

  // Tool parameters come from the LLM, so treat them as untrusted input: String() and Number().

  // ── UI tools ──────────────────────────────────────────────
  // "expects_response": false. The agent fires these and keeps talking.

  useConversationClientTool(
    "open_file",
    logged("open_file", ({ path }) => {
      const file = findFile(String(path));
      if (file) onOpen(file.path);
    }),
  );

  useConversationClientTool(
    "highlight_lines",
    logged("highlight_lines", ({ path, start_line, end_line }) => {
      const file = findFile(String(path));
      if (file) onHighlight(file.path, { start: Number(start_line), end: Number(end_line) });
    }),
  );

  // ── Data tools ────────────────────────────────────────────
  // "expects_response": true. The agent waits, and whatever we return becomes its context.

  useConversationClientTool(
    "read_file",
    logged("read_file", ({ path }) => {
      const file = findFile(String(path));
      if (!file) return `No file at "${path}". Use a path from the file tree.`;
      return withLineNumbers(file.content);
    }),
  );

  useConversationClientTool(
    "search_code",
    logged("search_code", ({ query }) => {
      return searchFiles(repo.files, String(query));
    }),
  );

  return null;
}
