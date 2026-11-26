'use client';

import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button, useToast } from '@/components/ui';
import { SPACES_QUERY_KEY } from '@/hooks/useSpaces';
import { createShareLink, getShareStatus, revokeShareLink } from '@/lib/extras-api';
import type { Space } from '@/lib/spaces-api';
import page from '@/components/ui/Page.module.css';
import settingsStyles from './SpaceSettings.module.css';
import styles from './Share.module.css';

/**
 * Tab «Chia sẻ» của Cài đặt Không gian: hai chế độ Riêng tư / Công khai bằng liên kết (chỉ xem).
 */
export default function SpaceSharePanel({ space }: { space: Space }) {
  const toast = useToast();
  const qc = useQueryClient();
  const [shared, setShared] = useState<boolean | null>(space.isPublic ?? null);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    setUrl('');
    getShareStatus(space.id)
      .then((r) => alive && setShared(r.shared))
      .catch(() => alive && setShared(false));
    return () => {
      alive = false;
    };
  }, [space.id]);

  const makePublic = async (renew: boolean) => {
    setBusy(true);
    try {
      const r = await createShareLink(space.id);
      setUrl(r.url);
      setShared(true);
      void qc.invalidateQueries({ queryKey: SPACES_QUERY_KEY });
      toast.success(renew ? 'Đã tạo liên kết mới; liên kết cũ không mở được nữa' : 'Đã bật chia sẻ công khai');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không tạo được liên kết');
    } finally {
      setBusy(false);
    }
  };

  const makePrivate = async () => {
    setBusy(true);
    try {
      await revokeShareLink(space.id);
      setShared(false);
      setUrl('');
      void qc.invalidateQueries({ queryKey: SPACES_QUERY_KEY });
      toast.info('Đã về Riêng tư; liên kết cũ không mở được nữa');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không tắt được chia sẻ');
    } finally {
      setBusy(false);
    }
  };

  const copy = () =>
    navigator.clipboard
      ?.writeText(url)
      .then(() => toast.success('Đã sao chép liên kết'))
      .catch(() => toast.error('Không sao chép được, hãy chọn và sao chép tay'));

  const loading = shared === null;

  return (
    <div className={settingsStyles.tabPanel}>
      <div className={settingsStyles.sectionGroup}>
        <p className={settingsStyles.sectionLabel}>Quyền truy cập</p>
        <section className={settingsStyles.panelCard} aria-label="Chia sẻ">
        <h2 className={styles.title}>Ai xem được «{space.name}»?</h2>
        <div role="radiogroup" aria-label="Chế độ chia sẻ" className={styles.options}>
          <button
            type="button"
            role="radio"
            aria-checked={shared === false}
            className={styles.option}
            disabled={busy || loading}
            onClick={() => shared && void makePrivate()}
          >
            <span className={styles.icon} aria-hidden>
              🔒
            </span>
            <span className={styles.text}>
              <b>Riêng tư</b>
              <small>Chỉ mình bạn xem và sửa.</small>
            </span>
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={shared === true}
            className={styles.option}
            disabled={busy || loading}
            onClick={() => shared === false && void makePublic(false)}
          >
            <span className={styles.icon} aria-hidden>
              🌐
            </span>
            <span className={styles.text}>
              <b>Công khai bằng liên kết</b>
              <small>Ai có liên kết đều xem được, không cần tài khoản. Không ai sửa được.</small>
            </span>
          </button>
        </div>

        {shared && (
          <div className={styles.link}>
            {url ? (
              <div className={styles.row}>
                <input className={styles.input} readOnly value={url} onFocus={(e) => e.currentTarget.select()} aria-label="Liên kết chia sẻ" />
                <Button size="sm" variant="primary" onClick={copy}>
                  Sao chép
                </Button>
              </div>
            ) : (
              <p className={page.hint} style={{ margin: 0 }}>
                Đang công khai. Liên kết chỉ hiện một lần lúc tạo; cần gửi lại thì tạo liên kết mới (liên kết cũ sẽ không mở được nữa).
              </p>
            )}
            <div className={styles.row}>
              <Button size="sm" variant="outline" onClick={() => void makePublic(true)} loading={busy}>
                Tạo liên kết mới
              </Button>
            </div>
          </div>
        )}

        <div className={styles.privacyGrid}>
          <div className={styles.privacyBox}>
            <div className={styles.privacyLabel}>Người xem thấy được</div>
            <div className={styles.privacyText}>Tên, mục tiêu và các mục đang hoạt động của Không gian này (việc, sự kiện, ghi chú, tên các bộ thẻ).</div>
          </div>
          <div className={styles.privacyBox}>
            <div className={styles.privacyLabel}>Luôn được giữ riêng tư</div>
            <div className={styles.privacyText}>Nội dung thẻ ôn, thông tin tài khoản và mọi Không gian khác. Nếu lưu trữ hoặc xoá, liên kết lập tức vô hiệu.</div>
          </div>
        </div>
      </section>
      </div>
    </div>
  );
}
