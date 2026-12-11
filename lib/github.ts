import type { Repo, RepoFile } from "./types";

const MAX_FILES = 200;
const MAX_FILE_BYTES = 60_000;
const SKIP = [
  /(^|\/)node_modules\//,
  /(^|\/)(dist|build|\.next)\//,
  /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb?)$/,
  /\.min\.(js|css)$/,
  /\.(png|jpe?g|gif|webp|avif|ico|svg|mp3|mp4|wav|woff2?|ttf|otf|pdf|zip|gz)$/i,
];

/** Accepts "owner/repo" or a github.com URL. */
export function parseRepoName(input: string): string | null {
  const match = input.trim().match(/(?:github\.com\/)?([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/);
  return match ? `${match[1]}/${match[2]}` : null;
}

/**
 * Loads a public GitHub repository into memory: the file tree from the GitHub API,
 * then every text file from raw.githubusercontent.com. Keeping the files in memory
 * makes the agent's read_file and search_code tools answer instantly.
 */
export async function loadRepo(name: string): Promise<Repo> {
  const meta = await getJson(`https://api.github.com/repos/${name}`);
  const branch: string = meta.default_branch;

  const tree = await getJson(`https://api.github.com/repos/${name}/git/trees/${branch}?recursive=1`);
  const paths: string[] = tree.tree
    .filter((item: { type: string; size?: number; path: string }) =>
      item.type === "blob" && (item.size ?? 0) <= MAX_FILE_BYTES && !SKIP.some((re) => re.test(item.path)),
    )
    .map((item: { path: string }) => item.path)
    .slice(0, MAX_FILES);

  const files: RepoFile[] = await Promise.all(
    paths.map(async (path) => {
      const res = await fetch(`https://raw.githubusercontent.com/${name}/${branch}/${encodeURI(path)}`);
      return { path, content: res.ok ? await res.text() : "" };
    }),
  );

  return { name, branch, files };
}

async function getJson(url: string) {
  const res = await fetch(url, { headers: { Accept: "application/vnd.github+json" } });
  if (!res.ok) {
    throw new Error(res.status === 404 ? "Repository not found (is it public?)" : `GitHub returned ${res.status}`);
  }
  return res.json();
}
