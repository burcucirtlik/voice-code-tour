export type RepoFile = {
  path: string;
  content: string;
};

export type Repo = {
  name: string; // "owner/repo"
  branch: string;
  files: RepoFile[];
};

export type Highlight = {
  start: number;
  end: number;
};
