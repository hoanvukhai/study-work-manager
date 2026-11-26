'use client';

import React, { useMemo } from 'react';
import { ExternalLink, Plus, X } from 'lucide-react';
import LinkPicker, { type PickGroup } from './LinkPicker';
import { nodeVisualKey, TYPE_COLOR } from './GraphView';
import type { GraphEdge, GraphNode } from '@/lib/knowledge-api';
import { formatDue } from '@/lib/datetime';
import styles from './Knowledge.module.css';

const TYPE_NAME: Record<string, string> = {
  NOTE: 'Ghi chú',
  LINK: 'Liên kết',
  DIAGRAM: 'Sơ đồ',
  TASK: 'Việc',
  EVENT: 'Sự kiện',
  DECK: 'Bộ thẻ',
};
const TYPE_ORDER: Record<string, number> = { NOTE: 0, TASK: 1, EVENT: 2, DECK: 3 };

/** Hình nhỏ của một loại như trên bản đồ: ghi chú tròn, liên kết viên thuốc, sơ đồ ngũ giác, việc vuông, sự kiện thoi, bộ thẻ lục giác. */
export function TypeMark({ type, kind, size = 10 }: { type: string; kind?: 'link' | 'diagram' | null; size?: number }) {
  const visual = nodeVisualKey(type, kind);
  const fill = TYPE_COLOR[visual] ?? '#888';
  return (
    <svg width={size} height={size} viewBox="-5.5 -5.5 11 11" aria-hidden="true" style={{ flex: 'none' }}>
      {visual === 'TASK' ? (
        <rect x={-4.2} y={-4.2} width={8.4} height={8.4} rx={2.4} fill={fill} />
      ) : visual === 'EVENT' ? (
        <path d="M0 -5 L5 0 L0 5 L-5 0 Z" fill={fill} />
      ) : visual === 'DECK' ? (
        <path d="M4.9 0 L2.45 4.24 L-2.45 4.24 L-4.9 0 L-2.45 -4.24 L2.45 -4.24 Z" fill={fill} />
      ) : visual === 'DIAGRAM' ? (
        <path d="M0 -5 L4.76 -1.55 L2.94 4.05 L-2.94 4.05 L-4.76 -1.55 Z" fill={fill} />
      ) : visual === 'LINK' ? (
        <rect x={-5.2} y={-3.6} width={10.4} height={7.2} rx={3.6} fill={fill} />
      ) : (
        <circle r={4.6} fill={fill} />
      )}
    </svg>
  );
}

/** Chữ mờ kèm một mục: hạn của việc (hoặc «Xong»), ngày giờ của sự kiện. */
export function nodeHint(n: GraphNode): string | undefined {
  if (n.type === 'TASK') return n.status === 'DONE' ? 'Xong' : n.dueDate ? `hạn ${formatDue(n.dueDate)}` : undefined;
  if (n.type === 'EVENT') return n.startAt ? formatDue(n.startAt) : undefined;
  return undefined;
}

const time = (iso?: string | null) => (iso ? new Date(iso).getTime() : 0);

interface Props {
  node: GraphNode;
  /** Mọi mục của bản đồ (để tìm mục nối với, gợi ý mục để nối). Đã xếp mục sửa gần đây trước. */
  nodes: GraphNode[];
  /** Mọi liên kết tự đặt giữa các mục trên. */
  edges: GraphEdge[];
  connectOpen: boolean;
  onConnectOpen: (open: boolean) => void;
  onClose: () => void;
  onOpen: () => void;
  /** Chuyển sang một mục đang nối (bản đồ đưa tới mục đó). */
  onGo: (id: string) => void;
  onLink: (targetId: string) => void;
  onCreateNote: (title: string) => void;
  onUnlink: (edge: GraphEdge) => void;
}

/**
 * Khung bên phải khi bấm một mục trên Bản đồ (QD-65; điện thoại: khung dưới bản đồ): tên, loại, hạn hoặc ngày giờ;
 * «Mở»; các liên kết (bấm để chuyển sang mục đó, × để bỏ, có Hoàn tác); «＋ Nối với…»: chọn từ danh sách (lọc được,
 * không dấu cũng được), chỉ gồm mục được phép nối: ghi chú nối với mọi loại, việc, sự kiện và bộ thẻ chỉ nối với ghi chú
 * (QD-56, QD-63, QD-66). Bấm là nối, danh sách vẫn mở để nối tiếp; không thấy thì «＋ Ghi chú mới «…»».
 */
export default function MapItemPanel({ node, nodes, edges, connectOpen, onConnectOpen, onClose, onOpen, onGo, onLink, onCreateNote, onUnlink }: Props) {
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const links = useMemo(() => {
    const out: { edge: GraphEdge; other: GraphNode }[] = [];
    for (const e of edges) {
      const otherId = e.from === node.id ? e.to : e.to === node.id ? e.from : null;
      const other = otherId ? byId.get(otherId) : undefined;
      if (other) out.push({ edge: e, other });
    }
    return out.sort((a, b) => TYPE_ORDER[a.other.type] - TYPE_ORDER[b.other.type] || a.other.title.localeCompare(b.other.title, 'vi'));
  }, [edges, node.id, byId]);

  const groups = useMemo((): PickGroup[] => {
    const linked = new Set(links.map((l) => l.other.id));
    const free = nodes.filter((n) => n.id !== node.id && !linked.has(n.id));
    const plainNotes = free.filter((n) => n.type === 'NOTE' && !n.kind).slice(0, 60);
    const linkNotes = free.filter((n) => n.type === 'NOTE' && n.kind === 'link').slice(0, 60);
    const diagramNotes = free.filter((n) => n.type === 'NOTE' && n.kind === 'diagram').slice(0, 60);
    const out: PickGroup[] = [
      ...(plainNotes.length > 0 || (linkNotes.length === 0 && diagramNotes.length === 0)
        ? [{ label: 'Ghi chú', items: plainNotes.map((n) => ({ id: n.id, title: n.title })) }]
        : []),
      ...(linkNotes.length > 0 ? [{ label: 'Liên kết', items: linkNotes.map((n) => ({ id: n.id, title: n.title })) }] : []),
      ...(diagramNotes.length > 0 ? [{ label: 'Sơ đồ', items: diagramNotes.map((n) => ({ id: n.id, title: n.title })) }] : []),
    ];
    // Việc, sự kiện, bộ thẻ chỉ nối với ghi chú: chỉ ghi chú mới có các nhóm này
    if (node.type === 'NOTE') {
      const tasks = free
        .filter((n) => n.type === 'TASK')
        .sort((a, b) => Number(a.status === 'DONE') - Number(b.status === 'DONE'))
        .slice(0, 60);
      // Sự kiện gần hôm nay nhất lên trước (sắp tới và vừa qua)
      const now = Date.now();
      const events = free
        .filter((n) => n.type === 'EVENT')
        .sort((a, b) => Math.abs(time(a.startAt) - now) - Math.abs(time(b.startAt) - now))
        .slice(0, 60);
      out.push({ label: 'Việc', items: tasks.map((n) => ({ id: n.id, title: n.title, hint: nodeHint(n) })) });
      if (events.length > 0) out.push({ label: 'Sự kiện', items: events.map((n) => ({ id: n.id, title: n.title, hint: nodeHint(n) })) });
      const decks = free.filter((n) => n.type === 'DECK').slice(0, 60);
      if (decks.length > 0) out.push({ label: 'Bộ thẻ', items: decks.map((n) => ({ id: n.id, title: n.title })) });
    }
    return out;
  }, [nodes, node.id, node.type, links]);

  const hint = nodeHint(node);

  return (
    <aside className={styles.itemPanel} aria-label="Mục đang chọn">
      <div className={styles.itemHead}>
        <TypeMark type={node.type} kind={node.kind} size={12} />
        <h2 className={styles.itemTitle}>{node.title}</h2>
        <button type="button" className={styles.itemClose} aria-label="Bỏ chọn" title="Bỏ chọn (Esc)" onClick={onClose}>
          <X size={16} />
        </button>
      </div>
      <p className={styles.itemMeta}>
        {TYPE_NAME[nodeVisualKey(node.type, node.kind)] ?? node.type}
        {hint ? ` · ${hint}` : ''}
      </p>
      <button
        type="button"
        className={styles.itemOpen}
        onClick={onOpen}
        title={node.type === 'NOTE' ? 'Mở trang ghi chú' : node.type === 'DECK' ? 'Mở trang bộ thẻ' : 'Mở khung chi tiết'}
      >
        <ExternalLink size={14} aria-hidden="true" />
        Mở
      </button>

      <div className={styles.itemSection}>Liên kết ({links.length})</div>
      {links.length === 0 ? (
        <p className={styles.itemNone}>Chưa nối với mục nào.</p>
      ) : (
        <ul className={styles.itemLinks} aria-label="Liên kết của mục đang chọn">
          {links.map(({ edge, other }) => {
            const h = nodeHint(other);
            return (
              <li key={edge.id} className={styles.itemLinkRow}>
                <button type="button" className={styles.itemLink} onClick={() => onGo(other.id)} title="Chuyển sang mục này">
                  <TypeMark type={other.type} kind={other.kind} />
                  <span className={styles.itemLinkTitle}>{other.title}</span>
                  {h && <span className={styles.itemHint}>{h}</span>}
                </button>
                <button
                  type="button"
                  className={styles.itemUnlink}
                  aria-label={`Bỏ liên kết với «${other.title}»`}
                  title="Bỏ liên kết (có Hoàn tác)"
                  onClick={() => onUnlink(edge)}
                >
                  <X size={13} />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className={styles.itemConnect}>
        {connectOpen ? (
          <LinkPicker
            className={styles.itemPicker}
            label={`Chọn mục để nối với «${node.title}»`}
            groups={groups}
            onClose={() => onConnectOpen(false)}
            onPick={(it) => onLink(it.id)}
            create={{
              needsText: true,
              label: (q) => (q ? `＋ Ghi chú mới «${q}»` : '＋ Ghi chú mới: gõ tên vào ô trên'),
              onCreate: (q) => onCreateNote(q),
            }}
          />
        ) : (
          <button type="button" className={styles.itemConnectBtn} onClick={() => onConnectOpen(true)}>
            <Plus size={14} aria-hidden="true" />
            Nối với…
          </button>
        )}
      </div>
    </aside>
  );
}
