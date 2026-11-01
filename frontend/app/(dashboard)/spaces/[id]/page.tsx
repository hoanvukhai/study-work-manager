'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Archive, History, MoreHorizontal, Settings, Trash2, Users } from 'lucide-react';
import { useDeleteSpace, useSpace, useUpdateSpace } from '@/hooks/useSpaces';
import { useActivity } from '@/hooks/useCollab';
import { useLibrary } from '@/hooks/useLoop';
import { useObjects } from '@/hooks/useObjects';
import { useCapture } from '@/components/capture/CaptureProvider';
import { useToast } from '@/components/ui/Toast';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import { Skeleton } from '@/components/ui/Skeleton';
import ViewTabs, { useViewParam } from '@/components/layout/ViewTabs';
import TaskList from '@/components/tasks/TaskList';
import KanbanScreen from '../../kanban/Screen';
import LibraryScreen from '../../library/Screen';
import ObjectDetailDrawer from '@/components/objects/ObjectDetailDrawer';
import ShareSpaceDialog from '@/components/spaces/ShareSpaceDialog';
import SpaceSettingsDialog from '@/components/spaces/SpaceSettingsDialog';
import { ROLE_LABEL, describeActivity } from '@/lib/collab-api';
import { formatDue } from '@/lib/datetime';
import styles from './SpaceHub.module.css';

const TABS = [
  { value: 'overview', label: 'Tổng quan' },
  { value: 'tasks', label: 'Việc' },
  { value: 'notes', label: 'Ghi chú' },
  { value: 'activity', label: 'Hoạt động' },
];

function SpaceInner() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const capture = useCapture();
  const { data: space, isLoading, error } = useSpace(id);
  const update = useUpdateSpace();
  const del = useDeleteSpace();
  const [tab, setTab] = useViewParam(TABS, 'tab');
  const [taskView, setTaskView] = useState<'list' | 'board'>('list');
  const [openId, setOpenId] = useState<string | null>(null);
  const [share, setShare] = useState(false);
  const [settings, setSettings] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');

  const { data: tasks = [] } = useObjects({ type: 'TASK', spaceId: id }, { refetchInterval: space?.isShared ? 30_000 : false });
  const { data: notes } = useLibrary({ spaceId: id, sort: 'updated', limit: 3 });
  const shared = !!space && (space.isShared || (space.role && space.role !== 'OWNER'));
  const { data: activity = [] } = useActivity(shared ? id : '');

  if (isLoading) return <Skeleton height={300} />;
  if (error || !space) {
    return (
      <div className={styles.missing}>
        <p>Không tìm thấy Không gian này.</p>
        <Link href="/">← Về Hôm nay</Link>
      </div>
    );
  }

  const isOwner = !space.role || space.role === 'OWNER';
  const canAdd = space.role !== 'VIEWER';
  const progress = space.progress && space.progress.total > 0 ? Math.round((space.progress.done / space.progress.total) * 100) : 0;
  const next = tasks.filter((t) => t.status !== 'DONE' && t.status !== 'CANCELLED').sort((a, b) => (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9')).slice(0, 4);

  const rename = () => {
    const v = name.trim();
    setEditing(false);
    if (!v || v === space.name) return;
    update.mutate({ id: space.id, payload: { name: v } }, { onError: () => toast.error('Không đổi được tên') });
  };

  const menu = [
    { label: isOwner ? 'Chia sẻ & thành viên' : 'Thành viên', icon: <Users size={14} />, onClick: () => setShare(true) },
    ...(isOwner
      ? [
          { label: 'Đổi tên', icon: <Settings size={14} />, onClick: () => { setName(space.name); setEditing(true); } },
          { label: 'Mục tiêu, hạn chót & nhắc đúc kết', icon: <Settings size={14} />, onClick: () => setSettings(true) },
          {
            label: 'Lưu trữ Không gian',
            icon: <Archive size={14} />,
            onClick: () => update.mutate({ id: space.id, payload: { isArchived: true } }, { onSuccess: () => { toast.info(`Đã lưu trữ «${space.name}»`); router.push('/'); } }),
          },
          { label: 'Xoá Không gian', icon: <Trash2 size={14} />, danger: true, onClick: () => setConfirmDel(true) },
        ]
      : []),
  ];

  return (
    <div>
      <header className={styles.head}>
        <div className={styles.icon} style={{ background: `${space.color}22` }}>
          {space.icon}
        </div>
        <div className={styles.headText}>
          {editing ? (
            <input className={styles.nameInput} value={name} autoFocus maxLength={100} aria-label="Tên Không gian" onChange={(e) => setName(e.target.value)} onBlur={rename} onKeyDown={(e) => e.key === 'Enter' && rename()} />
          ) : (
            <h1 className={styles.title}>{space.name}</h1>
          )}
          {space.goal && <div className={styles.goal}>Mục tiêu: {space.goal}</div>}
          <div className={styles.progress}>
            <span className={styles.bar}>
              <i style={{ width: `${progress}%` }} />
            </span>
            <span>
              {space.progress?.done ?? 0}/{space.progress?.total ?? 0} việc · {progress}%
            </span>
            {space.dueDate && <span className={styles.muted}>· hạn {formatDue(space.dueDate, false)}</span>}
            {shared && (
              <span className={styles.shared} title={isOwner ? 'Đã mời thành viên' : `Không gian chung của ${space.ownerName ?? 'người khác'}`}>
                👥 Chung{isOwner ? '' : ` · ${ROLE_LABEL[space.role ?? 'VIEWER']} · của ${space.ownerName ?? '—'}`}
              </span>
            )}
          </div>
        </div>
        <DropdownMenu
          trigger={
            <button type="button" className={styles.iconBtn} aria-label="Tuỳ chọn Không gian">
              <MoreHorizontal size={18} />
            </button>
          }
          items={[...menu, { label: 'Giao diện cũ của Không gian', icon: <History size={14} />, onClick: () => router.push(`/spaces/${space.id}/classic`) }]}
        />
      </header>

      <ViewTabs variant="tabs" label="Phần của Không gian" options={TABS.filter((t) => t.value !== 'activity' || shared)} value={tab} onChange={setTab} />

      {tab === 'overview' && (
        <div className={styles.grid}>
          <section className={styles.card} aria-label="Việc tiếp theo">
            <h2>Việc tiếp theo</h2>
            {next.length === 0 ? (
              <p className={styles.muted}>Không còn việc đang chờ.</p>
            ) : (
              next.map((t) => (
                <button key={t.id} type="button" className={styles.row} onClick={() => setOpenId(t.id)}>
                  <span>{t.title}</span>
                  <span className={styles.muted}>{formatDue(t.dueDate)}</span>
                </button>
              ))
            )}
            {canAdd && (
              <button type="button" className={styles.textBtn} onClick={() => capture.open({ type: 'TASK', spaceId: space.id })}>
                ＋ Thêm việc vào Không gian này
              </button>
            )}
          </section>
          <section className={styles.card} aria-label="Ghi chú chính">
            <h2>Ghi chú</h2>
            {!notes || notes.items.length === 0 ? (
              <p className={styles.muted}>Chưa có ghi chú.</p>
            ) : (
              notes.items.map((n) => (
                <Link key={n.id} href={`/notes/${n.id}`} className={styles.row}>
                  <span>📝 {n.title}</span>
                  <span className={styles.muted}>
                    {n.applied.total > 0 ? `${n.applied.done}/${n.applied.total} · ` : ''}
                    {n.lessons} bài học
                  </span>
                </Link>
              ))
            )}
            {canAdd && (
              <button type="button" className={styles.textBtn} onClick={() => capture.open({ type: 'NOTE', spaceId: space.id })}>
                ＋ Thêm ghi chú
              </button>
            )}
          </section>
          {shared && (
            <section className={styles.card} aria-label="Hoạt động gần đây">
              <h2>Hoạt động gần đây</h2>
              {activity.length === 0 ? <p className={styles.muted}>Chưa có hoạt động.</p> : activity.slice(0, 5).map((a) => <div key={a.id} className={styles.act}>{describeActivity(a)}</div>)}
            </section>
          )}
        </div>
      )}

      {tab === 'tasks' && (
        <div>
          <div className={styles.toolbar}>
            <ViewTabs label="Cách xem" options={[{ value: 'list', label: 'Danh sách' }, { value: 'board', label: 'Bảng' }]} value={taskView} onChange={(v) => setTaskView(v as 'list' | 'board')} />
            {canAdd && (
              <button type="button" className={styles.primary} onClick={() => capture.open({ type: 'TASK', spaceId: space.id })}>
                ＋ Thêm việc
              </button>
            )}
          </div>
          {taskView === 'list' ? <TaskList spaceId={space.id} onOpen={setOpenId} /> : <KanbanScreen embedded fixedSpaceId={space.id} />}
        </div>
      )}

      {tab === 'notes' && <LibraryScreen embedded lockedSpaceId={space.id} />}

      {tab === 'activity' && (
        <section className={styles.card}>
          {activity.length === 0 ? <p className={styles.muted}>Chưa có hoạt động.</p> : activity.map((a) => (
            <div key={a.id} className={styles.act}>
              {describeActivity(a)}
              <time dateTime={a.createdAt}>{new Date(a.createdAt).toLocaleString('vi-VN')}</time>
            </div>
          ))}
        </section>
      )}

      {openId && <ObjectDetailDrawer objectId={openId} onClose={() => setOpenId(null)} onSelectObject={setOpenId} />}
      {share && <ShareSpaceDialog spaceId={space.id} spaceName={space.name} onClose={() => setShare(false)} onLeft={() => router.push('/')} />}
      <SpaceSettingsDialog
        space={space}
        open={settings}
        saving={update.isPending}
        onClose={() => setSettings(false)}
        onSave={(payload) => update.mutate({ id: space.id, payload }, { onSuccess: () => { setSettings(false); toast.success('Đã lưu'); } })}
      />
      <ConfirmDialog
        open={confirmDel}
        title="Xoá Không gian?"
        description={`Xoá «${space.name}»? Các mục bên trong không bị xoá, chúng chuyển sang «Chưa xếp».`}
        confirmLabel="Xoá Không gian"
        variant="danger"
        onConfirm={() => {
          setConfirmDel(false);
          del.mutate(space.id, { onSuccess: () => { toast.success(`Đã xoá «${space.name}»`); router.push('/'); } });
        }}
        onCancel={() => setConfirmDel(false)}
      />
    </div>
  );
}

export default function SpacePage() {
  return (
    <Suspense fallback={<Skeleton height={300} />}>
      <SpaceInner />
    </Suspense>
  );
}
