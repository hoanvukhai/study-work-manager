'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Button, useToast } from '@/components/ui';
import { useAcceptInvite, useMyInvites } from '@/hooks/useCollab';
import { useObjects } from '@/hooks/useObjects';
import { ROLE_LABEL } from '@/lib/collab-api';
import styles from './Collab.module.css';
import { spaceUrl } from '@/lib/space-url';

/** Lời mời cùng làm đang chờ bạn chấp nhận (gửi tới email của bạn). Ẩn khi không có. */
export default function InvitesCard() {
  const { data = [] } = useMyInvites();
  const accept = useAcceptInvite();
  const router = useRouter();
  const toast = useToast();
  if (data.length === 0) return null;
  return (
    <section className={styles.invitesCard} aria-label="Lời mời tham gia">
      <h3 className={styles.sectionTitle}>Lời mời cùng làm ({data.length})</h3>
      {data.map((i) => (
        <div className={styles.row} key={i.id}>
          <span style={{ flex: 1, minWidth: 0, fontSize: 13.5 }}>
            <strong>{i.invitedBy}</strong> mời bạn vào «{i.spaceIcon} {i.spaceName}» ({ROLE_LABEL[i.role]})
          </span>
          <Button
            size="sm"
            loading={accept.isPending}
            onClick={() =>
              accept.mutate(
                { inviteId: i.id },
                {
                  onSuccess: (r) => {
                    toast.success('Đã tham gia Không gian');
                    router.push(spaceUrl(r.spaceId));
                  },
                  onError: (e) => toast.error(e instanceof Error ? e.message : 'Không chấp nhận được'),
                },
              )
            }
          >
            Chấp nhận
          </Button>
        </div>
      ))}
    </section>
  );
}

/** Việc người khác giao cho bạn (ở Không gian chung), chưa xong. Ẩn khi không có. */
export function AssignedToMeCard({ onOpen }: { onOpen: (id: string) => void }) {
  const { data = [] } = useObjects({ assignedToMe: true }, { refetchInterval: 60_000 });
  const open = data.filter((o) => o.status !== 'DONE' && o.status !== 'CANCELLED');
  if (open.length === 0) return null;
  return (
    <section className={styles.invitesCard} aria-label="Việc được giao cho tôi">
      <h3 className={styles.sectionTitle}>Việc được giao cho tôi ({open.length})</h3>
      {open.slice(0, 5).map((o) => (
        <div className={styles.row} key={o.id}>
          <button type="button" className={styles.linkBtn} style={{ textAlign: 'left', flex: 1, fontSize: 13.5 }} onClick={() => onOpen(o.id)}>
            {o.title}
          </button>
          <span className={styles.hint}>{o.dueDate ? `hạn ${new Date(o.dueDate).toLocaleDateString('vi-VN')}` : 'không hạn'}{o.user ? ` · của ${o.user.fullName}` : ''}</span>
        </div>
      ))}
    </section>
  );
}
