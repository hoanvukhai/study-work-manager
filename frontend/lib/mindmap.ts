/**
 * Mô hình dữ liệu và thuật toán bố cục tự động cho Sơ đồ tư duy (Mindmap).
 * Lưu gọn dưới dạng JSON trong `object.body` của mục NOTE có `metadata: { kind: 'diagram', diagramType: 'mindmap' }`.
 */
export type MindmapLayoutMode = 'balanced' | 'right';

export interface MindmapNode {
  id: string;
  text: string;
  color?: string;
  collapsed?: boolean;
  children: MindmapNode[];
}

export interface MindmapDoc {
  v: 1;
  layout: MindmapLayoutMode;
  root: MindmapNode;
}

export const MINDMAP_COLORS = ['#1a73e8', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'] as const;

let seq = 0;
export function nextNodeId(): string {
  seq += 1;
  return `n_${Date.now().toString(36)}_${seq.toString(36)}`;
}

export function createDefaultMindmap(rootTitle = 'Chủ đề chính'): MindmapDoc {
  return {
    v: 1,
    layout: 'balanced',
    root: {
      id: 'root',
      text: rootTitle.trim() || 'Chủ đề chính',
      children: [
        { id: nextNodeId(), text: 'Ý chính 1', color: MINDMAP_COLORS[0], children: [] },
        { id: nextNodeId(), text: 'Ý chính 2', color: MINDMAP_COLORS[1], children: [] },
        { id: nextNodeId(), text: 'Ý chính 3', color: MINDMAP_COLORS[2], children: [] },
      ],
    },
  };
}

function sanitizeNode(raw: unknown, fallbackId: string): MindmapNode {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id : fallbackId;
  const text = typeof obj.text === 'string' ? obj.text : 'Nhánh mới';
  const color = typeof obj.color === 'string' && obj.color.trim() ? obj.color : undefined;
  const collapsed = obj.collapsed === true ? true : undefined;
  const children = Array.isArray(obj.children) ? obj.children.map((c, i) => sanitizeNode(c, `${id}_${i}`)) : [];
  return { id, text, ...(color ? { color } : {}), ...(collapsed ? { collapsed } : {}), children };
}

export function parseMindmap(raw: string | null | undefined, fallbackTitle = 'Chủ đề chính'): MindmapDoc {
  if (!raw?.trim()) return createDefaultMindmap(fallbackTitle);
  try {
    const parsed = JSON.parse(raw) as Partial<MindmapDoc> & { id?: string; text?: string; children?: unknown[] };
    const layout: MindmapLayoutMode = parsed.layout === 'right' ? 'right' : 'balanced';
    const rootRaw = parsed.root ?? (parsed.text ? parsed : null);
    if (!rootRaw) return createDefaultMindmap(fallbackTitle);
    return { v: 1, layout, root: sanitizeNode(rootRaw, 'root') };
  } catch {
    return createDefaultMindmap(fallbackTitle);
  }
}

export function serializeMindmap(doc: MindmapDoc): string {
  return JSON.stringify(doc);
}

/** Chuyển cây sơ đồ sang dàn ý Markdown để xuất tệp `.md`. */
export function mindmapToMarkdown(doc: MindmapDoc): string {
  const lines: string[] = [`# ${doc.root.text || 'Sơ đồ tư duy'}`, ''];
  const walk = (nodes: MindmapNode[], depth: number) => {
    for (const n of nodes) {
      lines.push(`${'  '.repeat(depth)}- ${n.text || '(trống)'}`);
      walk(n.children, depth + 1);
    }
  };
  walk(doc.root.children, 0);
  return lines.join('\n');
}

/** Trích toàn bộ chữ trong sơ đồ để gợi ý nối mục (`NoteLinks`). */
export function mindmapPlainText(doc: MindmapDoc): string {
  const out: string[] = [];
  const walk = (n: MindmapNode) => {
    if (n.text.trim()) out.push(n.text.trim());
    n.children.forEach(walk);
  };
  walk(doc.root);
  return out.join('\n');
}

// ---------- Các phép biến đổi bất biến trên cây ----------

export function findNode(root: MindmapNode, id: string): MindmapNode | null {
  if (root.id === id) return root;
  for (const c of root.children) {
    const hit = findNode(c, id);
    if (hit) return hit;
  }
  return null;
}

export function findParent(root: MindmapNode, id: string): MindmapNode | null {
  for (const c of root.children) {
    if (c.id === id) return root;
    const hit = findParent(c, id);
    if (hit) return hit;
  }
  return null;
}

function mapTree(node: MindmapNode, fn: (n: MindmapNode) => MindmapNode): MindmapNode {
  const mappedChildren = node.children.map((c) => mapTree(c, fn));
  return fn({ ...node, children: mappedChildren });
}

export function updateNodeText(doc: MindmapDoc, id: string, text: string): MindmapDoc {
  return { ...doc, root: mapTree(doc.root, (n) => (n.id === id ? { ...n, text } : n)) };
}

export function updateNodeColor(doc: MindmapDoc, id: string, color: string): MindmapDoc {
  return { ...doc, root: mapTree(doc.root, (n) => (n.id === id ? { ...n, color } : n)) };
}

export function toggleNodeCollapse(doc: MindmapDoc, id: string): MindmapDoc {
  if (id === doc.root.id) return doc;
  return { ...doc, root: mapTree(doc.root, (n) => (n.id === id ? { ...n, collapsed: !n.collapsed } : n)) };
}

export function addChildNode(doc: MindmapDoc, parentId: string): { doc: MindmapDoc; newId: string } {
  const newId = nextNodeId();
  const colorIdx = doc.root.children.length % MINDMAP_COLORS.length;
  const nextRoot = mapTree(doc.root, (n) => {
    if (n.id !== parentId) return n;
    const branchColor = n.id === doc.root.id ? MINDMAP_COLORS[colorIdx] : n.color;
    return {
      ...n,
      collapsed: false,
      children: [...n.children, { id: newId, text: 'Nhánh mới', ...(branchColor ? { color: branchColor } : {}), children: [] }],
    };
  });
  return { doc: { ...doc, root: nextRoot }, newId };
}

export function addSiblingNode(doc: MindmapDoc, nodeId: string): { doc: MindmapDoc; newId: string } {
  if (nodeId === doc.root.id) return addChildNode(doc, doc.root.id);
  const parent = findParent(doc.root, nodeId);
  if (!parent) return addChildNode(doc, doc.root.id);
  const newId = nextNodeId();
  const nextRoot = mapTree(doc.root, (n) => {
    if (n.id !== parent.id) return n;
    const idx = n.children.findIndex((c) => c.id === nodeId);
    const branchColor = n.id === doc.root.id ? MINDMAP_COLORS[n.children.length % MINDMAP_COLORS.length] : n.color;
    const nextChild: MindmapNode = { id: newId, text: 'Nhánh mới', ...(branchColor ? { color: branchColor } : {}), children: [] };
    const nextChildren = [...n.children];
    nextChildren.splice(idx >= 0 ? idx + 1 : nextChildren.length, 0, nextChild);
    return { ...n, children: nextChildren };
  });
  return { doc: { ...doc, root: nextRoot }, newId };
}

export function removeNode(doc: MindmapDoc, id: string): { doc: MindmapDoc; fallbackSelectId: string } {
  if (id === doc.root.id) return { doc, fallbackSelectId: doc.root.id };
  const parent = findParent(doc.root, id);
  const fallbackSelectId = parent?.id ?? doc.root.id;
  const filter = (n: MindmapNode): MindmapNode => ({
    ...n,
    children: n.children.filter((c) => c.id !== id).map(filter),
  });
  return { doc: { ...doc, root: filter(doc.root) }, fallbackSelectId };
}

// ---------- Thuật toán bố cục cây tự động (không bao giờ chồng chéo) ----------

export interface LayoutNode {
  node: MindmapNode;
  x: number;
  y: number;
  w: number;
  h: number;
  depth: number;
  side: 'center' | 'left' | 'right';
  color: string;
}

export interface LayoutEdge {
  id: string;
  from: LayoutNode;
  to: LayoutNode;
  color: string;
}

export interface MindmapLayoutResult {
  nodes: LayoutNode[];
  edges: LayoutEdge[];
  bounds: { minX: number; minY: number; maxX: number; maxY: number; width: number; height: number };
}

const GAP_X = 64;
const GAP_Y = 18;

function estimateSize(text: string, depth: number): { w: number; h: number } {
  const clean = text.trim() || 'Nhánh mới';
  const charW = depth === 0 ? 8.8 : depth === 1 ? 8.0 : 7.4;
  const maxW = depth === 0 ? 250 : 220;
  const minW = depth === 0 ? 136 : 96;
  const padX = depth === 0 ? 36 : 28;
  const rawW = Math.ceil(clean.length * charW + padX);
  const w = Math.max(minW, Math.min(maxW, rawW));
  const charsPerLine = Math.max(10, Math.floor((w - padX) / charW));
  const lines = Math.max(1, Math.ceil(clean.length / charsPerLine));
  const lineH = depth === 0 ? 22 : 19;
  const padY = depth === 0 ? 22 : 16;
  return { w, h: Math.max(depth === 0 ? 48 : 36, lines * lineH + padY) };
}

export function layoutMindmap(doc: MindmapDoc): MindmapLayoutResult {
  const nodes: LayoutNode[] = [];
  const edges: LayoutEdge[] = [];
  const heightCache = new Map<string, number>();

  const subtreeHeight = (n: MindmapNode, depth: number): number => {
    const { h } = estimateSize(n.text, depth);
    if (n.collapsed || n.children.length === 0) {
      heightCache.set(n.id, h);
      return h;
    }
    const childrenH = n.children.reduce((acc, c, i) => acc + subtreeHeight(c, depth + 1) + (i > 0 ? GAP_Y : 0), 0);
    const total = Math.max(h, childrenH);
    heightCache.set(n.id, total);
    return total;
  };

  const placeBranch = (
    n: MindmapNode,
    parentLayout: LayoutNode,
    centerY: number,
    depth: number,
    side: 'left' | 'right',
    inheritedColor: string,
  ) => {
    const color = n.color ?? inheritedColor;
    const { w, h } = estimateSize(n.text, depth);
    const x =
      side === 'right'
        ? parentLayout.x + parentLayout.w / 2 + GAP_X + w / 2
        : parentLayout.x - parentLayout.w / 2 - GAP_X - w / 2;
    const cur: LayoutNode = { node: n, x, y: centerY, w, h, depth, side, color };
    nodes.push(cur);
    edges.push({ id: `${parentLayout.node.id}->${n.id}`, from: parentLayout, to: cur, color });

    if (n.collapsed || n.children.length === 0) return;
    const childrenTotal = n.children.reduce((acc, c, i) => acc + (heightCache.get(c.id) ?? 36) + (i > 0 ? GAP_Y : 0), 0);
    let cursorY = centerY - childrenTotal / 2;
    for (const c of n.children) {
      const ch = heightCache.get(c.id) ?? 36;
      placeBranch(c, cur, cursorY + ch / 2, depth + 1, side, color);
      cursorY += ch + GAP_Y;
    }
  };

  const rootSize = estimateSize(doc.root.text, 0);
  const rootLayout: LayoutNode = {
    node: doc.root,
    x: 0,
    y: 0,
    w: rootSize.w,
    h: rootSize.h,
    depth: 0,
    side: 'center',
    color: doc.root.color ?? '#1a73e8',
  };
  nodes.push(rootLayout);

  const rightKids: MindmapNode[] = [];
  const leftKids: MindmapNode[] = [];
  doc.root.children.forEach((c, idx) => {
    subtreeHeight(c, 1);
    if (doc.layout === 'right' || idx % 2 === 0) rightKids.push(c);
    else leftKids.push(c);
  });

  const placeSide = (kids: MindmapNode[], side: 'left' | 'right') => {
    if (kids.length === 0) return;
    const total = kids.reduce((acc, c, i) => acc + (heightCache.get(c.id) ?? 40) + (i > 0 ? GAP_Y + 8 : 0), 0);
    let cursorY = -total / 2;
    kids.forEach((c, idx) => {
      const ch = heightCache.get(c.id) ?? 40;
      const defaultColor = MINDMAP_COLORS[idx % MINDMAP_COLORS.length];
      placeBranch(c, rootLayout, cursorY + ch / 2, 1, side, c.color ?? defaultColor);
      cursorY += ch + GAP_Y + 8;
    });
  };

  placeSide(rightKids, 'right');
  placeSide(leftKids, 'left');

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const ln of nodes) {
    minX = Math.min(minX, ln.x - ln.w / 2);
    maxX = Math.max(maxX, ln.x + ln.w / 2);
    minY = Math.min(minY, ln.y - ln.h / 2);
    maxY = Math.max(maxY, ln.y + ln.h / 2);
  }
  const pad = 60;
  return {
    nodes,
    edges,
    bounds: {
      minX: minX - pad,
      minY: minY - pad,
      maxX: maxX + pad,
      maxY: maxY + pad,
      width: Math.max(400, maxX - minX + pad * 2),
      height: Math.max(280, maxY - minY + pad * 2),
    },
  };
}

export function edgePath(edge: LayoutEdge): string {
  const { from, to } = edge;
  const x1 = to.side === 'left' ? from.x - from.w / 2 : from.x + from.w / 2;
  const y1 = from.y;
  const x2 = to.side === 'left' ? to.x + to.w / 2 : to.x - to.w / 2;
  const y2 = to.y;
  const dx = (x2 - x1) * 0.5;
  return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
}

const escXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Xuất sơ đồ thành tệp SVG độc lập đẹp mắt để tải về hoặc chèn vào báo cáo. */
export function mindmapToSvg(doc: MindmapDoc): string {
  const { nodes, edges, bounds } = layoutMindmap(doc);
  const paths = edges
    .map((e) => `<path d="${edgePath(e)}" fill="none" stroke="${escXml(e.color)}" stroke-width="${e.to.depth === 1 ? 2.5 : 1.8}" stroke-opacity="0.72" />`)
    .join('\n  ');
  const boxes = nodes
    .map((ln) => {
      const rx = ln.x - ln.w / 2;
      const ry = ln.y - ln.h / 2;
      const isRoot = ln.depth === 0;
      const fill = isRoot ? ln.color : '#ffffff';
      const stroke = ln.color;
      const textFill = isRoot ? '#ffffff' : '#1f2937';
      const fontSize = isRoot ? 14 : 13;
      const weight = isRoot ? 700 : ln.depth === 1 ? 600 : 500;
      return `<g>
    <rect x="${rx}" y="${ry}" width="${ln.w}" height="${ln.h}" rx="${isRoot ? 14 : 10}" fill="${escXml(fill)}" stroke="${escXml(stroke)}" stroke-width="${isRoot ? 0 : 1.5}" />
    <text x="${ln.x}" y="${ln.y + 4}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="${fontSize}" font-weight="${weight}" fill="${textFill}">${escXml(ln.node.text || 'Nhánh mới')}</text>
  </g>`;
    })
    .join('\n  ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${bounds.minX} ${bounds.minY} ${bounds.width} ${bounds.height}" width="${Math.round(bounds.width)}" height="${Math.round(bounds.height)}" style="background:#f8fafc">
  ${paths}
  ${boxes}
</svg>`;
}
