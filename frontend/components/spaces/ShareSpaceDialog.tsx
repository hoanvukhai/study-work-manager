'use client';

import React, { useEffect, useState } from 'react';
import { Button, Dialog, useToast } from '@/components/ui';
import { createShareLink, getShareStatus, revokeShareLink } from '@/lib/extras-api';

/** C1-lite: chia sẻ chỉ xem một Không gian bằng liên kết bí mật (có thể thay hoặc thu hồi bất cứ lúc nào). */
export default function ShareSpaceDialog({ spaceId, spaceName, onClose }: { spaceId: string; spaceName: string; onClose: () => void }) {
  const toast = useToast();
  const [shared, setShared] = useState<boolean | null>(null);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getShareStatus(spaceId).then((r) => setShared(r.shared)).catch(() => setShared(false));
  }, [spaceId]);

  const create = async () => {
    setBusy(true);
    try {
      const r = await createShareLink(spaceId);
      setUrl(r.url);
      setShared(true);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không tạo được liên kết');
    } finally {
      setBusy(false);
    }
  };
  const revoke = async () => {
    setBusy(true);
    try {
      await revokeShareLink(spaceId);
      setShared(false);
      setUrl('');
      toast.info('Đã thu hồi liên kết chia sẻ');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onClose={onClose} title={`Chia sẻ «${spaceName}»`} description="Ai có liên kết đều xem được (chỉ xem, không sửa). Bài học đúc kết, thẻ ôn và thông tin tài khoản không bao giờ được chia sẻ." maxWidth={520}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {url && (
          <>
            <input readOnly value={url} onFocus={(e) => e.currentTarget.select()} aria-label="Liên kết chia sẻ" style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-strong)', background: 'var(--surface)', color: 'var(--text-primary)' }} />
            <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-muted)' }}>Liên kết chỉ hiện đầy đủ một lần này. Tạo lại sẽ thu hồi liên kết cũ.</p>
            <div>
              <Button size="sm" onClick={() => navigator.clipboard?.writeText(url).then(() => toast.success('Đã sao chép liên kết'))}>
                Sao chép
              </Button>
            </div>
          </>
        )}
        {!url && shared && <p style={{ margin: 0, fontSize: 13 }}>Không gian này đang được chia sẻ. Tạo liên kết mới để lấy lại địa chỉ (liên kết cũ sẽ bị thu hồi).</p>}
        {!url && shared === false && <p style={{ margin: 0, fontSize: 13 }}>Chưa chia sẻ.</p>}
        <div style={{ display: 'flex', gap: 8 }}>
          <Button size="sm" variant={shared ? 'outline' : 'primary'} onClick={create} loading={busy}>
            {shared ? 'Tạo liên kết mới' : 'Tạo liên kết chia sẻ'}
          </Button>
          {shared && (
            <Button size="sm" variant="danger" onClick={revoke} disabled={busy}>
              Thu hồi
            </Button>
          )}
        </div>
      </div>
    </Dialog>
  );
}
