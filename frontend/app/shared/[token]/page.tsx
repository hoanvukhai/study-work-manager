'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CalendarClock, ExternalLink, Eye, Lock } from 'lucide-react';
import { getSharedSpace, SharedSpaceView } from '@/lib/extras-api';
import MarkdownView from '@/components/knowledge/MarkdownView';
import OrbitMark from '@/components/brand/OrbitMark';
import { APP_NAME } from '@/lib/brand';
import { safeHref } from '@/lib/safe-url';
import { mindmapToSvg, parseMindmap } from '@/lib/mindmap';
import { parseWhiteboard, whiteboardToSvg } from '@/lib/whiteboard';
import styles from './SharedSpace.module.css';

const TYPE_LABEL = { TASK: 'Việc', NOTE: 'Ghi chú', EVENT: 'Sự kiện', DECK: 'Bộ thẻ' } as const;
const STATUS: Record<string, string> = { TODO: 'Cần làm', IN_PROGRESS: 'Đang làm', DONE: 'Xong', CANCELLED: 'Đã huỷ' };
const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('vi-VN') : '');

type DiagramKind = 'mindmap' | 'whiteboard';
const DIAGRAM_LABEL: Record<DiagramKind, string> = { mindmap: 'Sơ đồ tư duy', whiteboard: 'Bảng vẽ' };

/**
 * Sơ đồ là ghi chú lưu JSON trong body (`{ v, layout, root }` là sơ đồ tư duy, `{ v, shapes }` là bảng vẽ).
 * Trang chia sẻ không nhận metadata nội bộ nên nhận ra sơ đồ qua chính nội dung; ghi chú thường trả về null (24/12).
 */
function diagramKind(body: string | null): DiagramKind | null {
  const raw = body?.trim();
  if (!raw?.startsWith('{')) return null;
  try {
    const p = JSON.parse(raw) as Record<string, unknown>;
    if (Array.isArray(p.shapes)) return 'whiteboard';
    const root = p.root as Record<string, unknown> | null | undefined;
    if (root && typeof root === 'object' && typeof root.text === 'string') return 'mindmap';
    if (typeof p.text === 'string' && Array.isArray(p.children)) return 'mindmap'; // dạng cũ: gốc nằm ngay ngoài cùng
  } catch {
    // Không đọc được JSON: là ghi chú thường
  }
  return null;
}

/** Vẽ sơ đồ thành ảnh SVG (thẻ ảnh không chạy được mã nên an toàn cho trang công khai). Mặc định vừa khung; sơ đồ lớn có nút «Xem cỡ thật» để đọc chữ rõ. */
function SharedDiagram({ kind, body, title }: { kind: DiagramKind; body: string; title: string }) {
  const [full, setFull] = useState(false);
  const [canZoom, setCanZoom] = useState(false);
  const src = useMemo(() => {
    const svg = kind === 'mindmap' ? mindmapToSvg(parseMindmap(body, title)) : whiteboardToSvg(parseWhiteboard(body));
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }, [kind, body, title]);

  return (
    <div className={styles.diagramBlock}>
      <div className={`${styles.diagramFrame} ${full ? styles.diagramFrameFull : ''}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={`${DIAGRAM_LABEL[kind]} «${title}»`}
          className={full ? styles.diagramImgFull : styles.diagramImg}
          onLoad={(e) => setCanZoom(e.currentTarget.naturalWidth > e.currentTarget.clientWidth + 1)}
        />
      </div>
      {(canZoom || full) && (
        <button type="button" className={styles.diagramToggle} onClick={() => setFull((v) => !v)}>
          {full ? 'Thu vừa khung' : 'Xem cỡ thật'}
        </button>
      )}
    </div>
  );
}

/** Trang công khai chỉ xem của một chủ đề được chia sẻ (không cần đăng nhập). */
export default function SharedSpacePage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<SharedSpaceView | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    getSharedSpace(token)
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : 'Không mở được'));
    return () => meta.remove();
  }, [token]);

  if (error) {
    return (
      <main className={styles.stateWrap}>
        <div className={styles.stateCard}>
          <Lock size={28} color="var(--text-muted)" aria-hidden="true" />
          <h1 className={styles.stateTitle}>Liên kết không dùng được</h1>
          <p className={styles.stateSub}>{error}</p>
          <Link href="/" className="btn-secondary" style={{ marginTop: 6 }}>
            Về {APP_NAME}
          </Link>
        </div>
      </main>
    );
  }

  if (!data) {
    return (
      <main className={styles.stateWrap}>
        <div className={styles.stateCard}>
          <p className={styles.stateSub}>Đang tải chủ đề chia sẻ…</p>
        </div>
      </main>
    );
  }

  const accent = data.space.color || '#0b57d0';

  return (
    <div className={styles.stage}>
      <header className={styles.topRibbon}>
        <div className={styles.ribbonInner}>
          <span className={styles.brandRow}>
            <span className={styles.brandBadge} aria-hidden="true">
              <OrbitMark size={16} />
            </span>
            <span>
              <strong>{APP_NAME}</strong> · Chỉ xem · Được chia sẻ bởi {data.sharedBy}
            </span>
          </span>
          <span className={styles.readOnlyPill}>
            <Eye size={13} aria-hidden="true" />
            Chỉ xem
          </span>
        </div>
      </header>

      <main className={styles.main}>
        <section className={styles.heroCard}>
          <div className={styles.heroStripe} style={{ background: accent }} aria-hidden="true" />
          <div className={styles.heroBody}>
            <div className={styles.heroTitleRow}>
              <h1 className={styles.spaceTitle}>
                {data.space.icon || '📁'} {data.space.name}
              </h1>
            </div>
            {data.space.goal && <p className={styles.goal}>{data.space.goal}</p>}
            <div className={styles.metaPills}>
              <span className={styles.metaPill}>{data.objects.length} mục</span>
              {data.space.dueDate && (
                <span className={styles.metaPill}>
                  <CalendarClock size={12} aria-hidden="true" />
                  Hạn: {fmt(data.space.dueDate)}
                </span>
              )}
            </div>
          </div>
        </section>

        <div className={styles.objectList}>
          {data.objects.length === 0 && (
            <div className={styles.itemCard} style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
              Chưa có mục nào trong chủ đề này.
            </div>
          )}
          {data.objects.map((o) => {
            const metaText = [o.dueDate && `hạn ${fmt(o.dueDate)}`, o.startAt && `lúc ${fmt(o.startAt)}`].filter(Boolean).join(' · ');
            const diagram = o.type === 'NOTE' ? diagramKind(o.body) : null;
            return (
              <article key={o.id} className={styles.itemCard}>
                <div className={styles.itemHead}>
                  <h2 className={styles.itemTitle}>{o.title}</h2>
                  <span className={styles.badges}>
                    <span className={`${styles.typeBadge} ${styles[`type${o.type}`]}`}>{diagram ? DIAGRAM_LABEL[diagram] : TYPE_LABEL[o.type]}</span>
                    {o.status && STATUS[o.status] && (
                      <span className={`${styles.statusBadge} ${o.status === 'DONE' ? styles.statusDone : ''}`}>
                        {STATUS[o.status]}
                      </span>
                    )}
                  </span>
                </div>

                {metaText && <p className={styles.itemMeta}>{metaText}</p>}

                {(o.sources && o.sources.length > 0 ? o.sources : o.url ? [o.url] : []).map((u) => (
                  <a key={u} href={safeHref(u)} target="_blank" rel="noopener noreferrer nofollow" className={styles.extLink}>
                    <ExternalLink size={12} aria-hidden="true" />
                    <span>{u}</span>
                  </a>
                ))}

                {diagram && o.body ? (
                  <SharedDiagram kind={diagram} body={o.body} title={o.title} />
                ) : (
                  o.body && (
                    <div className={styles.bodyWrap}>
                      <MarkdownView text={o.body} />
                    </div>
                  )
                )}

                {o.steps.length > 0 && (
                  <ul className={styles.stepList}>
                    {o.steps.map((s, i) => (
                      <li key={i} className={`${styles.stepRow} ${s.done ? styles.stepDone : ''}`}>
                        <span aria-hidden="true">{s.done ? '☑' : '☐'}</span>
                        <span>{s.text}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            );
          })}
        </div>
      </main>
    </div>
  );
}
