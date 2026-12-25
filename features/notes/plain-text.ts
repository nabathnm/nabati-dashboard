interface TextNode {
  type?: unknown;
  text?: unknown;
  content?: unknown;
  children?: unknown;
  rows?: unknown;
  cells?: unknown;
}

function collectInline(node: unknown): string {
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(collectInline).join("");
  if (!node || typeof node !== "object") return "";
  const { text, content, rows, cells } = node as TextNode;
  if (typeof text === "string") return text;
  if (Array.isArray(rows)) return rows.map(collectInline).join("\n");
  if (Array.isArray(cells)) return cells.map(collectInline).join(" ");
  return collectInline(content);
}

/** Teks polos dari blok BlockNote, satu baris per blok. */
export function blocksToPlainText(blocks: readonly unknown[]): string {
  return blocks
    .flatMap(block => {
      const { content, children } = block as TextNode;
      const nested = Array.isArray(children) ? blocksToPlainText(children) : "";
      return [collectInline(content), nested];
    })
    .filter(Boolean)
    .join("\n");
}

/** Potongan teks di sekitar kata yang dicari. */
export function getSnippet(text: string, query: string, length = 80): string {
  const flat = text.replace(/\s+/g, " ").trim();
  const index = flat.toLowerCase().indexOf(query.trim().toLowerCase());
  const start = Math.max(0, index - 24);
  const end = start + length;
  return `${start > 0 ? "…" : ""}${flat.slice(start, end)}${end < flat.length ? "…" : ""}`;
}
