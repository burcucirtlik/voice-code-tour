import type { RepoFile } from "./types";

const MAX_LINES = 400;
const MAX_MATCHES = 30;

/** "12: const x = 1" per line, so the agent can highlight exact line numbers. */
export function withLineNumbers(content: string): string {
  const lines = content.split("\n");
  const numbered = lines.slice(0, MAX_LINES).map((line, i) => `${i + 1}: ${line}`);
  if (lines.length > MAX_LINES) numbered.push(`... (${lines.length - MAX_LINES} more lines not shown)`);
  return numbered.join("\n");
}

/** Case-insensitive search across every file. Returns "path:line: text" per match. */
export function searchFiles(files: RepoFile[], query: string): string {
  const needle = query.toLowerCase();
  const matches: string[] = [];
  for (const file of files) {
    file.content.split("\n").forEach((line, i) => {
      if (matches.length < MAX_MATCHES && line.toLowerCase().includes(needle)) {
        matches.push(`${file.path}:${i + 1}: ${line.trim().slice(0, 160)}`);
      }
    });
  }
  return matches.length ? matches.join("\n") : `No matches for "${query}".`;
}
