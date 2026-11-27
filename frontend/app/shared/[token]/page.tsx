'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CalendarClock, ExternalLink, Eye, Lock } from 'lucide-react';
import { getSharedSpace, SharedSpaceView } from '@/lib/extras-api';
import MarkdownView from '@/components/knowledge/MarkdownView';
import OrbitMark from '@/components/brand/OrbitMark';
import { APP_NAME } from '@/lib/brand';
import { safeHref } from '@/lib/safe-url';
import styles from './SharedSpace.module.css';

const TYPE_LABEL = { TASK: 'Việc', NOTE: 'Ghi chú', EVENT: 'Sự kiện', DECK: 'Bộ thẻ' } as const;
const STATUS: Record<string, string> = { TODO: 'Cần làm', IN_PROGRESS: 'Đang làm', DONE: 'Xong', CANCELLED: 'Đã huỷ' };
const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('vi-VN') : '');

/** Trang công khai chỉ xem của một Không gian được chia sẻ (không cần đăng nhập). */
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
          <p className={styles.stateSub}>Đang tải Không gian chia sẻ…</p>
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
              Chưa có mục nào trong Không gian này.
            </div>
          )}
          {data.objects.map((o) => {
            const metaText = [o.dueDate && `hạn ${fmt(o.dueDate)}`, o.startAt && `lúc ${fmt(o.startAt)}`].filter(Boolean).join(' · ');
            return (
              <article key={o.id} className={styles.itemCard}>
                <div className={styles.itemHead}>
                  <h2 className={styles.itemTitle}>{o.title}</h2>
                  <span className={styles.badges}>
                    <span className={`${styles.typeBadge} ${styles[`type${o.type}`]}`}>{TYPE_LABEL[o.type]}</span>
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

                {o.body && (
                  <div className={styles.bodyWrap}>
                    <MarkdownView text={o.body} />
                  </div>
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
