'use client';

import React, { useMemo } from 'react';
import { ExternalLink, Plus, X } from 'lucide-react';
import LinkPicker, { type PickGroup } from './LinkPicker';
import { TYPE_COLOR } from './GraphView';
import type { GraphEdge, GraphNode } from '@/lib/knowledge-api';
import { formatDue } from '@/lib/datetime';
import styles from './Knowledge.module.css';

const TYPE_NAME: Record<string, string> = { NOTE: 'Ghi chú', TASK: 'Việc', EVENT: 'Sự kiện', DECK: 'Bộ thẻ' };
const TYPE_ORDER: Record<string, number> = { NOTE: 0, TASK: 1, EVENT: 2, DECK: 3 };

/** Hình nhỏ của một loại như trên bản đồ: ghi chú chấm tròn, việc ô vuông, sự kiện hình thoi, bộ thẻ lục giác. */
export function TypeMark({ type, size = 10 }: { type: string; size?: number }) {
  const fill = TYPE_COLOR[type] ?? '#888';
  return (
    <svg width={size} height={size} viewBox="-5 -5 10 10" aria-hidden="true" style={{ flex: 'none' }}>
      {type === 'TASK' ? (
        <rect x={-4.2} y={-4.2} width={8.4} height={8.4} rx={2.4} fill={fill} />
      ) : type === 'EVENT' ? (
        <path d="M0 -5 L5 0 L0 5 L-5 0 Z" fill={fill} />
      ) : type === 'DECK' ? (
        <path d="M4.9 0 L2.45 4.24 L-2.45 4.24 L-4.9 0 L-2.45 -4.24 L2.45 -4.24 Z" fill={fill} />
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
    const notes = free.filter((n) => n.type === 'NOTE').slice(0, 60);
    const out: PickGroup[] = [{ label: 'Ghi chú', items: notes.map((n) => ({ id: n.id, title: n.title })) }];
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
        <TypeMark type={node.type} size={12} />
        <h2 className={styles.itemTitle}>{node.title}</h2>
        <button type="button" className={styles.itemClose} aria-label="Bỏ chọn" title="Bỏ chọn (Esc)" onClick={onClose}>
          <X size={16} />
        </button>
      </div>
      <p className={styles.itemMeta}>
        {TYPE_NAME[node.type] ?? node.type}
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
                  <TypeMark type={other.type} />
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
