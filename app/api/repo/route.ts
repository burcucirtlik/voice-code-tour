import { loadRepo, parseRepoName } from "@/lib/github";
import type { Repo } from "@/lib/types";

// Each repository is fetched from GitHub once per server run, then served from memory.
const cache = new Map<string, Repo>();

export async function GET(request: Request) {
  const name = parseRepoName(new URL(request.url).searchParams.get("name") ?? "");
  if (!name) {
    return Response.json({ error: "Enter a repository as owner/repo or a GitHub URL." }, { status: 400 });
  }

  try {
    if (!cache.has(name)) cache.set(name, await loadRepo(name));
    return Response.json(cache.get(name));
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Could not load the repository." },
      { status: 502 },
    );
  }
}
