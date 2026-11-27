/**
 * Mô hình dữ liệu và thuật toán bố cục tự động cho Sơ đồ tư duy (Mindmap — chuẩn MindMeister).
 * Lưu gọn dưới dạng JSON trong `object.body` của mục NOTE có `metadata: { kind: 'diagram', diagramType: 'mindmap' }`.
 * Tương thích ngược 100% với mọi sơ đồ v1 cũ.
 */
export type MindmapLayoutMode = 'balanced' | 'right';

export interface MindmapNode {
  id: string;
  text: string;
  color?: string;
  collapsed?: boolean;
  /** Hướng đặt chủ động cho nhánh cấp 1 ở bố cục Hai bên (`balanced`). */
  side?: 'left' | 'right';
  /** Đường dẫn tài liệu đính kèm nhanh trên nhánh (http/https). */
  url?: string;
  /** Đánh dấu nhánh đã hoàn thành. */
  done?: boolean;
  children: MindmapNode[];
}

export interface MindmapDoc {
  v: 1;
  layout: MindmapLayoutMode;
  root: MindmapNode;
}

export const MINDMAP_COLORS = [
  '#3b82f6', // Xanh dương
  '#8b5cf6', // Tím
  '#ec4899', // Hồng
  '#ef4444', // Đỏ cam
  '#f59e0b', // Vàng cam
  '#10b981', // Xanh lá
  '#06b6d4', // Ngọc lam
  '#64748b', // Xám đá
] as const;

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
        { id: nextNodeId(), text: 'Ý chính 1', color: MINDMAP_COLORS[0], side: 'right', children: [] },
        { id: nextNodeId(), text: 'Ý chính 2', color: MINDMAP_COLORS[5], side: 'left', children: [] },
        { id: nextNodeId(), text: 'Ý chính 3', color: MINDMAP_COLORS[1], side: 'right', children: [] },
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
  const side = obj.side === 'left' || obj.side === 'right' ? obj.side : undefined;
  const url = typeof obj.url === 'string' && /^https?:\/\//i.test(obj.url.trim()) ? obj.url.trim() : undefined;
  const done = obj.done === true ? true : undefined;
  const children = Array.isArray(obj.children) ? obj.children.map((c, i) => sanitizeNode(c, `${id}_${i}`)) : [];
  return {
    id,
    text,
    ...(color ? { color } : {}),
    ...(collapsed ? { collapsed } : {}),
    ...(side ? { side } : {}),
    ...(url ? { url } : {}),
    ...(done ? { done } : {}),
    children,
  };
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
      const check = n.done ? '[x] ' : '';
      const link = n.url ? ` (${n.url})` : '';
      lines.push(`${'  '.repeat(depth)}- ${check}${n.text || '(trống)'}${link}`);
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

/** Kiểm tra `targetId` có phải chính là `ancestorId` hoặc con cháu của nó không (chống vòng lặp khi kéo thả). */
export function isDescendant(root: MindmapNode, ancestorId: string, targetId: string): boolean {
  const anc = findNode(root, ancestorId);
  if (!anc) return false;
  return findNode(anc, targetId) !== null;
}

function mapTree(node: MindmapNode, fn: (n: MindmapNode) => MindmapNode): MindmapNode {
  const mappedChildren = node.children.map((c) => mapTree(c, fn));
  return fn({ ...node, children: mappedChildren });
}

function recolorSubtree(node: MindmapNode, color: string): MindmapNode {
  return {
    ...node,
    color,
    children: node.children.map((c) => recolorSubtree(c, color)),
  };
}

export function updateNodeText(doc: MindmapDoc, id: string, text: string): MindmapDoc {
  return { ...doc, root: mapTree(doc.root, (n) => (n.id === id ? { ...n, text } : n)) };
}

/** Đổi màu nhánh (mặc định lan xuống toàn bộ nhánh con để giữ đồng bộ cụm màu MindMeister). */
export function updateNodeColor(doc: MindmapDoc, id: string, color: string, cascade = true): MindmapDoc {
  return {
    ...doc,
    root: mapTree(doc.root, (n) => {
      if (n.id !== id) return n;
      if (id === doc.root.id || !cascade) return { ...n, color };
      return recolorSubtree(n, color);
    }),
  };
}

export function updateNodeUrl(doc: MindmapDoc, id: string, url: string | null): MindmapDoc {
  const clean = url?.trim();
  return {
    ...doc,
    root: mapTree(doc.root, (n) => {
      if (n.id !== id) return n;
      if (clean && /^https?:\/\//i.test(clean)) return { ...n, url: clean };
      const next = { ...n };
      delete next.url;
      return next;
    }),
  };
}

export function toggleNodeDone(doc: MindmapDoc, id: string): MindmapDoc {
  if (id === doc.root.id) return doc;
  return {
    ...doc,
    root: mapTree(doc.root, (n) => {
      if (n.id !== id) return n;
      if (n.done) {
        const next = { ...n };
        delete next.done;
        return next;
      }
      return { ...n, done: true };
    }),
  };
}

export function toggleNodeCollapse(doc: MindmapDoc, id: string): MindmapDoc {
  if (id === doc.root.id) return doc;
  return { ...doc, root: mapTree(doc.root, (n) => (n.id === id ? { ...n, collapsed: !n.collapsed } : n)) };
}

function balancedNextSide(root: MindmapNode): 'left' | 'right' {
  let right = 0;
  let left = 0;
  root.children.forEach((c, idx) => {
    const s = c.side ?? (idx % 2 === 0 ? 'right' : 'left');
    if (s === 'left') left += 1;
    else right += 1;
  });
  return right <= left ? 'right' : 'left';
}

export function addChildNode(doc: MindmapDoc, parentId: string, text = 'Nhánh mới'): { doc: MindmapDoc; newId: string } {
  const newId = nextNodeId();
  const colorIdx = doc.root.children.length % MINDMAP_COLORS.length;
  const nextSide = parentId === doc.root.id ? balancedNextSide(doc.root) : undefined;
  const nextRoot = mapTree(doc.root, (n) => {
    if (n.id !== parentId) return n;
    const branchColor = n.id === doc.root.id ? MINDMAP_COLORS[colorIdx] : n.color;
    return {
      ...n,
      collapsed: false,
      children: [
        ...n.children,
        {
          id: newId,
          text,
          ...(branchColor ? { color: branchColor } : {}),
          ...(nextSide ? { side: nextSide } : {}),
          children: [],
        },
      ],
    };
  });
  return { doc: { ...doc, root: nextRoot }, newId };
}

export function addChildrenFromLines(doc: MindmapDoc, parentId: string, lines: string[]): { doc: MindmapDoc; lastId: string | null } {
  const clean = lines
    .map((l) => l.replace(/^\s*(?:[-*•+]|\d+[.)])\s+/, '').trim())
    .filter(Boolean)
    .slice(0, 30);
  if (clean.length === 0) return { doc, lastId: null };
  let cur = doc;
  let lastId: string | null = null;
  for (const line of clean) {
    const res = addChildNode(cur, parentId, line);
    cur = res.doc;
    lastId = res.newId;
  }
  return { doc: cur, lastId };
}

export function addSiblingNode(doc: MindmapDoc, nodeId: string, text = 'Nhánh mới'): { doc: MindmapDoc; newId: string } {
  if (nodeId === doc.root.id) return addChildNode(doc, doc.root.id, text);
  const parent = findParent(doc.root, nodeId);
  if (!parent) return addChildNode(doc, doc.root.id, text);
  const sibling = findNode(parent, nodeId);
  const newId = nextNodeId();
  const nextRoot = mapTree(doc.root, (n) => {
    if (n.id !== parent.id) return n;
    const idx = n.children.findIndex((c) => c.id === nodeId);
    const branchColor = n.id === doc.root.id ? MINDMAP_COLORS[n.children.length % MINDMAP_COLORS.length] : n.color;
    const nextSide = n.id === doc.root.id ? sibling?.side : undefined;
    const nextChild: MindmapNode = {
      id: newId,
      text,
      ...(branchColor ? { color: branchColor } : {}),
      ...(nextSide ? { side: nextSide } : {}),
      children: [],
    };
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

/** Đẩy nhánh lên (-1) hoặc xuống (+1) trong danh sách cùng cha. */
export function shiftSibling(doc: MindmapDoc, nodeId: string, delta: -1 | 1): MindmapDoc {
  if (nodeId === doc.root.id) return doc;
  const parent = findParent(doc.root, nodeId);
  if (!parent) return doc;
  const idx = parent.children.findIndex((c) => c.id === nodeId);
  const nextIdx = idx + delta;
  if (idx < 0 || nextIdx < 0 || nextIdx >= parent.children.length) return doc;
  return {
    ...doc,
    root: mapTree(doc.root, (n) => {
      if (n.id !== parent.id) return n;
      const arr = [...n.children];
      const [item] = arr.splice(idx, 1);
      arr.splice(nextIdx, 0, item);
      return { ...n, children: arr };
    }),
  };
}

/**
 * Di chuyển nhánh `nodeId` (kèm toàn bộ nhánh con):
 * - `position === 'inside'`: chuyển thành nhánh con của `targetId` (nếu `targetId` là gốc có thể truyền `explicitSide`).
 * - `position === 'before' | 'after'`: chèn trước/sau `targetId` cùng cha với `targetId`.
 */
export function moveNode(
  doc: MindmapDoc,
  nodeId: string,
  targetId: string,
  position: 'inside' | 'before' | 'after',
  explicitSide?: 'left' | 'right',
): MindmapDoc {
  if (nodeId === doc.root.id || nodeId === targetId) return doc;
  if (isDescendant(doc.root, nodeId, targetId)) return doc;
  const moving = findNode(doc.root, nodeId);
  if (!moving) return doc;

  // Tách nhánh ra khỏi vị trí cũ
  const strip = (n: MindmapNode): MindmapNode => ({
    ...n,
    children: n.children.filter((c) => c.id !== nodeId).map(strip),
  });
  const strippedRoot = strip(doc.root);

  if (position === 'inside') {
    const targetNode = findNode(strippedRoot, targetId);
    if (!targetNode) return doc;
    let moved = moving;
    if (targetId === strippedRoot.id) {
      const col = moving.color ?? MINDMAP_COLORS[strippedRoot.children.length % MINDMAP_COLORS.length];
      moved = {
        ...recolorSubtree(moving, col),
        ...(explicitSide ? { side: explicitSide } : {}),
      };
    } else {
      const inherited = targetNode.color;
      const cleaned = { ...moving };
      delete cleaned.side;
      moved = inherited ? recolorSubtree(cleaned, inherited) : cleaned;
    }
    const nextRoot = mapTree(strippedRoot, (n) =>
      n.id === targetId ? { ...n, collapsed: false, children: [...n.children, moved] } : n,
    );
    return { ...doc, root: nextRoot };
  }

  // Chèn before / after targetId
  if (targetId === strippedRoot.id) return doc;
  const targetParent = findParent(strippedRoot, targetId);
  const targetNode = findNode(strippedRoot, targetId);
  if (!targetParent || !targetNode) return doc;

  let moved = moving;
  if (targetParent.id === strippedRoot.id) {
    const side = explicitSide ?? targetNode.side;
    const col = moving.color ?? MINDMAP_COLORS[strippedRoot.children.length % MINDMAP_COLORS.length];
    moved = {
      ...recolorSubtree(moving, col),
      ...(side ? { side } : {}),
    };
  } else {
    const cleaned = { ...moving };
    delete cleaned.side;
    moved = targetParent.color ? recolorSubtree(cleaned, targetParent.color) : cleaned;
  }

  const nextRoot = mapTree(strippedRoot, (n) => {
    if (n.id !== targetParent.id) return n;
    const idx = n.children.findIndex((c) => c.id === targetId);
    const arr = [...n.children];
    const insertAt = idx < 0 ? arr.length : position === 'before' ? idx : idx + 1;
    arr.splice(insertAt, 0, moved);
    return { ...n, children: arr };
  });
  return { ...doc, root: nextRoot };
}

// ---------- Thuật toán bố cục cây tự động chuẩn MindMeister ----------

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

const GAP_X_ROOT = 76;
const GAP_X_SUB = 54;
const GAP_Y_L1 = 22;
const GAP_Y_SUB = 10;

/** Ngắt dòng chữ thông minh theo độ rộng tối đa (dùng chung cho tính kích thước & xuất SVG đa dòng). */
export function wrapMindmapLines(text: string, maxChars: number): string[] {
  const raw = (text.trim() || 'Nhánh mới').replace(/\r\n?/g, '\n');
  const out: string[] = [];
  for (const para of raw.split('\n')) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      out.push('');
      continue;
    }
    let line = '';
    for (const w of words) {
      if (!line) {
        line = w;
      } else if (line.length + 1 + w.length <= maxChars) {
        line = `${line} ${w}`;
      } else {
        out.push(line);
        line = w;
      }
    }
    if (line) out.push(line);
  }
  return out.length > 0 ? out : ['Nhánh mới'];
}

function estimateSize(node: MindmapNode, depth: number): { w: number; h: number; lines: string[] } {
  const clean = node.text.trim() || 'Nhánh mới';
  const charW = depth === 0 ? 9.2 : depth === 1 ? 8.1 : 7.3;
  const maxW = depth === 0 ? 250 : depth === 1 ? 220 : 210;
  const minW = depth === 0 ? 132 : depth === 1 ? 86 : 64;
  const extraIconW = (node.done ? 18 : 0) + (node.url ? 18 : 0);
  const padX = (depth === 0 ? 36 : depth === 1 ? 28 : 18) + extraIconW;
  const maxChars = Math.max(10, Math.floor((maxW - padX) / charW));
  const lines = wrapMindmapLines(clean, maxChars);
  const longest = Math.max(...lines.map((l) => l.length), 1);
  const w = Math.max(minW, Math.min(maxW, Math.ceil(longest * charW + padX)));
  const lineH = depth === 0 ? 22 : depth === 1 ? 19 : 18;
  const padY = depth === 0 ? 20 : depth === 1 ? 14 : 10;
  return { w, h: Math.max(depth === 0 ? 48 : depth === 1 ? 36 : 28, lines.length * lineH + padY), lines };
}

export function layoutMindmap(doc: MindmapDoc): MindmapLayoutResult {
  const nodes: LayoutNode[] = [];
  const edges: LayoutEdge[] = [];
  const heightCache = new Map<string, number>();

  const subtreeHeight = (n: MindmapNode, depth: number): number => {
    const { h } = estimateSize(n, depth);
    if (n.collapsed || n.children.length === 0) {
      heightCache.set(n.id, h);
      return h;
    }
    const gap = depth === 0 ? GAP_Y_L1 : GAP_Y_SUB;
    const childrenH = n.children.reduce((acc, c, i) => acc + subtreeHeight(c, depth + 1) + (i > 0 ? gap : 0), 0);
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
    const { w, h } = estimateSize(n, depth);
    const gapX = depth === 1 ? GAP_X_ROOT : GAP_X_SUB;
    const x =
      side === 'right'
        ? parentLayout.x + parentLayout.w / 2 + gapX + w / 2
        : parentLayout.x - parentLayout.w / 2 - gapX - w / 2;
    const cur: LayoutNode = { node: n, x, y: centerY, w, h, depth, side, color };
    nodes.push(cur);
    edges.push({ id: `${parentLayout.node.id}->${n.id}`, from: parentLayout, to: cur, color });

    if (n.collapsed || n.children.length === 0) return;
    const childrenTotal = n.children.reduce((acc, c, i) => acc + (heightCache.get(c.id) ?? 28) + (i > 0 ? GAP_Y_SUB : 0), 0);
    let cursorY = centerY - childrenTotal / 2;
    for (const c of n.children) {
      const ch = heightCache.get(c.id) ?? 28;
      placeBranch(c, cur, cursorY + ch / 2, depth + 1, side, color);
      cursorY += ch + GAP_Y_SUB;
    }
  };

  const rootSize = estimateSize(doc.root, 0);
  const rootLayout: LayoutNode = {
    node: doc.root,
    x: 0,
    y: 0,
    w: rootSize.w,
    h: rootSize.h,
    depth: 0,
    side: 'center',
    color: doc.root.color ?? '#0f172a',
  };
  nodes.push(rootLayout);

  const rightKids: MindmapNode[] = [];
  const leftKids: MindmapNode[] = [];
  doc.root.children.forEach((c, idx) => {
    subtreeHeight(c, 1);
    if (doc.layout === 'right') {
      rightKids.push(c);
    } else if (c.side === 'left') {
      leftKids.push(c);
    } else if (c.side === 'right') {
      rightKids.push(c);
    } else if (idx % 2 === 0) {
      rightKids.push(c);
    } else {
      leftKids.push(c);
    }
  });

  const placeSide = (kids: MindmapNode[], side: 'left' | 'right') => {
    if (kids.length === 0) return;
    const total = kids.reduce((acc, c, i) => acc + (heightCache.get(c.id) ?? 36) + (i > 0 ? GAP_Y_L1 : 0), 0);
    let cursorY = -total / 2;
    kids.forEach((c, idx) => {
      const ch = heightCache.get(c.id) ?? 36;
      const defaultColor = MINDMAP_COLORS[idx % MINDMAP_COLORS.length];
      placeBranch(c, rootLayout, cursorY + ch / 2, 1, side, c.color ?? defaultColor);
      cursorY += ch + GAP_Y_L1;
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
  const pad = 72;
  return {
    nodes,
    edges,
    bounds: {
      minX: minX - pad,
      minY: minY - pad,
      maxX: maxX + pad,
      maxY: maxY + pad,
      width: Math.max(420, maxX - minX + pad * 2),
      height: Math.max(300, maxY - minY + pad * 2),
    },
  };
}

/** Đường cong Bezier chuẩn MindMeister: gốc toả mềm mại ra cấp 1, cấp 1+ nối từ khớp tròn `○` sang nhánh con. */
export function edgePath(edge: LayoutEdge): string {
  const { from, to } = edge;
  const dir = to.side === 'left' ? -1 : 1;
  if (from.depth === 0) {
    const x1 = from.x + dir * Math.min(from.w * 0.25, 22);
    const y1 = from.y;
    const x2 = to.x - dir * (to.w / 2);
    const y2 = to.y;
    const c1x = x1 + (x2 - x1) * 0.35;
    const c2x = x1 + (x2 - x1) * 0.58;
    return `M ${x1} ${y1} C ${c1x} ${y1}, ${c2x} ${y2}, ${x2} ${y2}`;
  }
  const x1 = from.x + dir * (from.w / 2 + 8);
  const y1 = from.y;
  const x2 = to.x - dir * (to.w / 2);
  const y2 = to.y;
  const midX = x1 + (x2 - x1) * 0.45;
  return `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;
}

const escXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Xuất sơ đồ thành tệp SVG độc lập chuẩn MindMeister (hỗ trợ ngắt dòng đa dòng `<tspan>`). */
export function mindmapToSvg(doc: MindmapDoc): string {
  const { nodes, edges, bounds } = layoutMindmap(doc);
  const paths = edges
    .map(
      (e) =>
        `<path d="${edgePath(e)}" fill="none" stroke="${escXml(e.color)}" stroke-width="${e.to.depth === 1 ? 2.6 : 1.8}" stroke-opacity="0.82" stroke-linecap="round" />`,
    )
    .join('\n  ');

  const boxes = nodes
    .map((ln) => {
      const rx = ln.x - ln.w / 2;
      const ry = ln.y - ln.h / 2;
      const isRoot = ln.depth === 0;
      const isL1 = ln.depth === 1;
      const { lines } = estimateSize(ln.node, ln.depth);
      const lineH = isRoot ? 21 : isL1 ? 18 : 17;
      const startY = ln.y - ((lines.length - 1) * lineH) / 2 + 5;
      const fontSize = isRoot ? 15 : isL1 ? 13 : 12.5;
      const weight = isRoot ? 700 : isL1 ? 600 : 500;
      const textFill = isL1 ? '#ffffff' : isRoot ? '#0f172a' : '#334155';
      const anchor = isRoot || isL1 ? 'middle' : ln.side === 'left' ? 'end' : 'start';
      const textX = isRoot || isL1 ? ln.x : ln.side === 'left' ? ln.x + ln.w / 2 - 8 : ln.x - ln.w / 2 + 8;

      const tspans = lines
        .map((line, i) => `<tspan x="${textX}" y="${(startY + i * lineH).toFixed(1)}">${escXml(line)}</tspan>`)
        .join('');

      if (isRoot) {
        return `<g>
    <rect x="${rx}" y="${ry}" width="${ln.w}" height="${ln.h}" rx="14" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5" />
    <text text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="${fontSize}" font-weight="${weight}" fill="${textFill}">${tspans}</text>
  </g>`;
      }
      if (isL1) {
        return `<g>
    <rect x="${rx}" y="${ry}" width="${ln.w}" height="${ln.h}" rx="10" fill="${escXml(ln.color)}" />
    <text text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="${fontSize}" font-weight="${weight}" fill="${textFill}">${tspans}</text>
  </g>`;
      }
      return `<g>
    <text text-anchor="${anchor}" font-family="system-ui, -apple-system, sans-serif" font-size="${fontSize}" font-weight="${weight}" fill="${textFill}">${tspans}</text>
  </g>`;
    })
    .join('\n  ');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${bounds.minX} ${bounds.minY} ${bounds.width} ${bounds.height}" width="${Math.round(bounds.width)}" height="${Math.round(bounds.height)}" style="background:#f8fafc">
  ${paths}
  ${boxes}
</svg>`;
}
