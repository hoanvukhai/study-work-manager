/**
 * Phân loại hiển thị của một mục trong khu Ghi chú:
 * - `diagram`: Sơ đồ tư duy / sơ đồ trực quan (`metadata.kind === 'diagram'`).
 * - `link`: Ghi chú gắn liên kết ngoài (mọi URL, kể cả YouTube, Google Drive, bài viết…).
 * - `other`: Ghi chú văn bản thuần (không có URL, không phải sơ đồ).
 */
export type LibraryKind = 'link' | 'diagram' | 'other';

export function isDiagramMeta(metadata: unknown): boolean {
  return !!metadata && typeof metadata === 'object' && !Array.isArray(metadata) && (metadata as Record<string, unknown>).kind === 'diagram';
}

export function libraryKind(url: string | null | undefined, metadata?: unknown): LibraryKind {
  if (isDiagramMeta(metadata)) return 'diagram';
  if (url?.trim()) return 'link';
  return 'other';
}

interface RawDiagramNode {
  text?: unknown;
  children?: unknown;
}

/** Trích toàn bộ chữ các nhánh của Sơ đồ tư duy (JSON) để tìm kiếm và tạo đoạn xem trước gọn sạch. */
export function diagramNodeLabels(body: string | null | undefined): string[] {
  if (!body) return [];
  try {
    const parsed = JSON.parse(body) as { root?: RawDiagramNode } | RawDiagramNode;
    const root: RawDiagramNode | undefined =
      parsed && typeof parsed === 'object' && 'root' in parsed && parsed.root && typeof parsed.root === 'object'
        ? parsed.root
        : (parsed as RawDiagramNode);
    const out: string[] = [];
    const walk = (node: RawDiagramNode | undefined, depth: number) => {
      if (!node || typeof node !== 'object' || depth > 20 || out.length >= 200) return;
      if (typeof node.text === 'string' && node.text.trim()) out.push(node.text.trim());
      if (Array.isArray(node.children)) {
        for (const c of node.children) walk(c as RawDiagramNode, depth + 1);
      }
    };
    walk(root, 0);
    return out;
  } catch {
    return [];
  }
}

export function diagramPlainText(body: string | null | undefined): string {
  return diagramNodeLabels(body).join(' · ');
}

export function diagramExcerpt(body: string | null | undefined, max = 180): string {
  const labels = diagramNodeLabels(body);
  if (labels.length === 0) return 'Sơ đồ tư duy';
  const branchCount = Math.max(0, labels.length - 1);
  const preview = labels.slice(0, 6).join(' · ');
  const suffix = branchCount > 0 ? ` (${branchCount} nhánh)` : '';
  const full = `${preview}${suffix}`;
  return full.length <= max ? full : `${full.slice(0, max - 1).trimEnd()}…`;
}
