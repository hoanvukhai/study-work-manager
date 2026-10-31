'use client';

import React, { useEffect, useState } from 'react';
import { Button, Dialog, useToast } from '@/components/ui';
import { createShareLink, getShareStatus, revokeShareLink } from '@/lib/extras-api';
import { useInviteMember, useMembers, usePendingInvites, useRemoveMember, useRevokeInvite, useSetMemberRole } from '@/hooks/useCollab';
import { ROLE_LABEL, type InviteRole } from '@/lib/collab-api';
import { useAuth } from '@/lib/auth-context';
import styles from './Collab.module.css';

/**
 * Chia sẻ một Không gian: (1) mời thành viên cùng làm (C1) và (2) liên kết chỉ xem (C1-lite).
 * Người không phải chủ chỉ thấy danh sách thành viên và nút Rời nhóm.
 */
export default function ShareSpaceDialog({ spaceId, spaceName, onClose, onLeft }: { spaceId: string; spaceName: string; onClose: () => void; onLeft?: () => void }) {
  const toast = useToast();
  const { user } = useAuth();
  const { data } = useMembers(spaceId);
  const isOwner = data?.myRole === 'OWNER';
  const { data: pending = [] } = usePendingInvites(spaceId, isOwner);
  const invite = useInviteMember(spaceId);
  const setRole = useSetMemberRole(spaceId);
  const remove = useRemoveMember(spaceId);
  const revokeInv = useRevokeInvite(spaceId);

  const [email, setEmail] = useState('');
  const [role, setRoleState] = useState<InviteRole>('EDITOR');
  const [lastUrl, setLastUrl] = useState('');

  const [shared, setShared] = useState<boolean | null>(null);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isOwner) getShareStatus(spaceId).then((r) => setShared(r.shared)).catch(() => setShared(false));
  }, [spaceId, isOwner]);

  const copy = (text: string) => navigator.clipboard?.writeText(text).then(() => toast.success('Đã sao chép liên kết'));

  const sendInvite = async () => {
    try {
      const r = await invite.mutateAsync({ email, role });
      setLastUrl(r.url);
      setEmail('');
      toast.success(`Đã mời ${r.email}. Nếu chưa cấu hình email, hãy gửi liên kết cho bạn ấy.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không mời được');
    }
  };

  const createLink = async () => {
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
  const revokeLink = async () => {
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

  const leave = async () => {
    if (!user) return;
    try {
      await remove.mutateAsync(user.id);
      toast.info('Bạn đã rời nhóm');
      onClose();
      onLeft?.();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không rời được nhóm');
    }
  };

  return (
    <Dialog open onClose={onClose} title={`Chia sẻ «${spaceName}»`} maxWidth={560}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <section className={styles.section} aria-label="Thành viên">
          <h4 className={styles.sectionTitle}>Thành viên cùng làm</h4>
          {isOwner && (
            <>
              <div className={styles.row}>
                <input className={styles.input} type="email" placeholder="Email người bạn muốn mời" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email người được mời" onKeyDown={(e) => e.key === 'Enter' && email && void sendInvite()} />
                <select className={styles.select} value={role} onChange={(e) => setRoleState(e.target.value as InviteRole)} aria-label="Vai trò">
                  <option value="EDITOR">Biên tập viên (sửa được)</option>
                  <option value="VIEWER">Chỉ xem</option>
                </select>
                <Button size="sm" onClick={sendInvite} loading={invite.isPending} disabled={!email.trim()}>
                  Mời
                </Button>
              </div>
              <p className={styles.hint}>Người được mời cần tài khoản với đúng email này. Lời mời có hiệu lực 7 ngày. Mục của bạn trong Không gian này sẽ hiện cho họ; Không gian riêng khác của bạn thì không.</p>
              {lastUrl && (
                <div className={styles.row}>
                  <input className={styles.input} readOnly value={lastUrl} onFocus={(e) => e.currentTarget.select()} aria-label="Liên kết mời" />
                  <Button size="sm" variant="outline" onClick={() => copy(lastUrl)}>
                    Sao chép
                  </Button>
                </div>
              )}
            </>
          )}

          <div role="list">
            {(data?.members ?? []).map((m) => (
              <div className={styles.member} role="listitem" key={m.userId}>
                <span className={styles.avatar} aria-hidden>
                  {m.fullName.trim().charAt(0).toUpperCase()}
                </span>
                <span className={styles.memberText}>
                  {m.fullName}
                  {m.userId === user?.id ? ' (bạn)' : ''}
                  {m.email && <small>{m.email}</small>}
                </span>
                {isOwner && m.role !== 'OWNER' ? (
                  <>
                    <select className={styles.select} value={m.role} aria-label={`Vai trò của ${m.fullName}`} onChange={(e) => setRole.mutate({ userId: m.userId, role: e.target.value as InviteRole })}>
                      <option value="EDITOR">Biên tập viên</option>
                      <option value="VIEWER">Chỉ xem</option>
                    </select>
                    <button type="button" className={`${styles.linkBtn} ${styles.danger}`} onClick={() => remove.mutate(m.userId)}>
                      Mời ra
                    </button>
                  </>
                ) : (
                  <span className={styles.roleChip}>{ROLE_LABEL[m.role]}</span>
                )}
              </div>
            ))}
          </div>

          {isOwner && pending.length > 0 && (
            <>
              <h4 className={styles.sectionTitle}>Lời mời đang chờ</h4>
              {pending.map((p) => (
                <div className={styles.member} key={p.id}>
                  <span className={styles.memberText}>
                    {p.email}
                    <small>{ROLE_LABEL[p.role]} · hết hạn {new Date(p.expiresAt).toLocaleDateString('vi-VN')}</small>
                  </span>
                  <button type="button" className={`${styles.linkBtn} ${styles.danger}`} onClick={() => revokeInv.mutate(p.id)}>
                    Thu hồi
                  </button>
                </div>
              ))}
            </>
          )}

          {data && !isOwner && (
            <div>
              <Button size="sm" variant="danger" onClick={leave} loading={remove.isPending}>
                Rời nhóm
              </Button>
            </div>
          )}
        </section>

        {isOwner && (
          <>
            <hr className={styles.divider} />
            <section className={styles.section} aria-label="Liên kết chỉ xem">
              <h4 className={styles.sectionTitle}>Liên kết chỉ xem (không cần tài khoản)</h4>
              <p className={styles.hint}>Ai có liên kết đều xem được, không sửa được. Bài học đúc kết, thẻ ôn và thông tin tài khoản không bao giờ được chia sẻ.</p>
              {url && (
                <div className={styles.row}>
                  <input className={styles.input} readOnly value={url} onFocus={(e) => e.currentTarget.select()} aria-label="Liên kết chia sẻ" />
                  <Button size="sm" variant="outline" onClick={() => copy(url)}>
                    Sao chép
                  </Button>
                </div>
              )}
              {!url && shared && <p className={styles.hint}>Đang chia sẻ. Tạo liên kết mới để lấy lại địa chỉ (liên kết cũ sẽ bị thu hồi).</p>}
              <div className={styles.row}>
                <Button size="sm" variant={shared ? 'outline' : 'primary'} onClick={createLink} loading={busy}>
                  {shared ? 'Tạo liên kết mới' : 'Tạo liên kết chia sẻ'}
                </Button>
                {shared && (
                  <Button size="sm" variant="danger" onClick={revokeLink} disabled={busy}>
                    Thu hồi
                  </Button>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </Dialog>
  );
}
