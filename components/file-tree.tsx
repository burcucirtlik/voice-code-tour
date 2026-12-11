"use client";

import { useMemo } from "react";

type Node = { name: string; path: string; children: Node[]; isFile: boolean };

function buildTree(paths: string[]): Node[] {
  const root: Node = { name: "", path: "", children: [], isFile: false };
  for (const path of paths) {
    let current = root;
    path.split("/").forEach((part, i, parts) => {
      const isFile = i === parts.length - 1;
      let child = current.children.find((c) => c.name === part);
      if (!child) {
        child = { name: part, path: parts.slice(0, i + 1).join("/"), children: [], isFile };
        current.children.push(child);
      }
      current = child;
    });
  }
  const sort = (nodes: Node[]) => {
    nodes.sort((a, b) => Number(a.isFile) - Number(b.isFile) || a.name.localeCompare(b.name));
    nodes.forEach((n) => sort(n.children));
  };
  sort(root.children);
  return root.children;
}

export function FileTree({
  paths,
  activePath,
  onSelect,
}: {
  paths: string[];
  activePath: string | null;
  onSelect: (path: string) => void;
}) {
  const tree = useMemo(() => buildTree(paths), [paths]);

  return (
    <nav className="h-full overflow-y-auto py-3 text-[13px]">
      {tree.map((node) => (
        <TreeNode key={node.path} node={node} depth={0} activePath={activePath} onSelect={onSelect} />
      ))}
    </nav>
  );
}

function TreeNode({
  node,
  depth,
  activePath,
  onSelect,
}: {
  node: Node;
  depth: number;
  activePath: string | null;
  onSelect: (path: string) => void;
}) {
  const padding = { paddingLeft: 12 + depth * 14 };

  if (!node.isFile) {
    return (
      <div>
        <div className="truncate py-0.5 text-zinc-500" style={padding}>
          {node.name}/
        </div>
        {node.children.map((child) => (
          <TreeNode key={child.path} node={child} depth={depth + 1} activePath={activePath} onSelect={onSelect} />
        ))}
      </div>
    );
  }

  const active = node.path === activePath;
  return (
    <button
      onClick={() => onSelect(node.path)}
      className={`block w-full truncate py-0.5 text-left transition-colors ${
        active ? "bg-violet-500/20 text-violet-200" : "text-zinc-300 hover:bg-white/5"
      }`}
      style={padding}
    >
      {node.name}
    </button>
  );
}
