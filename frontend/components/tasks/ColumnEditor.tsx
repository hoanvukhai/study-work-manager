'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { useToast } from '@/components/ui/Toast';
import { useColumnMutations, useColumns } from '@/hooks/useColumns';
import { ADDABLE_GROUPS, GROUP_LABEL, GROUP_ORDER, MAX_COLUMNS, type TaskColumn } from '@/lib/columns-api';
import type { TaskStatus } from '@/lib/objects-api';
import styles from './ColumnEditor.module.css';

const clean = (v: string) => v.replace(/\s+/g, ' ').trim();

/**
 * «Sửa cột» của Bảng (QD-49): mỗi nhóm một khối; đổi tên ngay trong ô, ↑ ↓ để xếp lại trong nhóm, × để xoá
 * (việc trong cột về cột đầu của nhóm), ô cuối mỗi nhóm để thêm cột. Mọi thay đổi lưu ngay.
 */
export default function ColumnEditor({ spaceId, open, focusGroup, onClose }: { spaceId: string; open: boolean; focusGroup?: TaskStatus; onClose: () => void }) {
  const { data: cols = [] } = useColumns(spaceId);
  const m = useColumnMutations(spaceId);
  const toast = useToast();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [adds, setAdds] = useState<Partial<Record<TaskStatus, string>>>({});
  const addRefs = useRef<Partial<Record<TaskStatus, HTMLInputElement | null>>>({});

  useEffect(() => {
    if (!open || !focusGroup) return;
    const t = setTimeout(() => addRefs.current[focusGroup]?.focus(), 0);
    return () => clearTimeout(t);
  }, [open, focusGroup]);

  const fail = (e: unknown) => toast.error(e instanceof Error ? e.message : 'Không lưu được');
  const dropDraft = (id: string) =>
    setDrafts((d) => {
      const n = { ...d };
      delete n[id];
      return n;
    });

  const rename = async (c: TaskColumn) => {
    const v = clean(drafts[c.id] ?? c.name);
    dropDraft(c.id);
    if (!v || v === c.name) return;
    try {
      await m.rename.mutateAsync({ id: c.id, name: v });
    } catch (e) {
      fail(e);
    }
  };

  const move = async (c: TaskColumn, dir: -1 | 1) => {
    const same = cols.filter((x) => x.group === c.group);
    const i = same.findIndex((x) => x.id === c.id);
    const j = i + dir;
    if (j < 0 || j >= same.length) return;
    const next = [...same];
    [next[i], next[j]] = [next[j], next[i]];
    const ids = GROUP_ORDER.flatMap((g) => (g === c.group ? next : cols.filter((x) => x.group === g)).map((x) => x.id));
    try {
      await m.reorder.mutateAsync(ids);
    } catch (e) {
      fail(e);
    }
  };

  const remove = async (c: TaskColumn) => {
    const target = cols.find((x) => x.group === c.group && x.id !== c.id);
    try {
      await m.remove.mutateAsync(c.id);
      toast.success(`Đã xoá cột «${c.name}»; việc trong cột chuyển sang «${target?.name ?? ''}»`);
    } catch (e) {
      fail(e);
    }
  };

  const add = async (g: TaskStatus) => {
    const v = clean(adds[g] ?? '');
    if (!v) return;
    try {
      await m.create.mutateAsync({ name: v, group: g });
      setAdds((a) => ({ ...a, [g]: '' }));
    } catch (e) {
      fail(e);
    }
  };

  const full = cols.length >= MAX_COLUMNS;
  const enter = (fn: () => void) => (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault();
      fn();
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Sửa cột"
      description="Mỗi cột thuộc một nhóm; việc ở cột nào thì trạng thái theo nhóm của cột đó. Danh sách vẫn chỉ cần tick."
      maxWidth={560}
    >
      <div className={styles.groups}>
        {GROUP_ORDER.map((g) => {
          const list = cols.filter((c) => c.group === g);
          const deletable = g !== 'CANCELLED' && list.length > 1;
          return (
            <section key={g} className={styles.group} aria-label={`Nhóm ${GROUP_LABEL[g]}`}>
              <h3 className={styles.groupTitle}>
                Nhóm {GROUP_LABEL[g]}
                {g === 'CANCELLED' && <span className={styles.hint}> · ẩn trên Bảng, xem bằng «Hiện cột Đã huỷ»</span>}
              </h3>
              <ul className={styles.list}>
                {list.map((c, i) => (
                  <li key={c.id} className={styles.row}>
                    <input
                      className={styles.name}
                      value={drafts[c.id] ?? c.name}
                      maxLength={40}
                      aria-label={`Tên cột ${c.name}`}
                      onChange={(e) => setDrafts((d) => ({ ...d, [c.id]: e.target.value }))}
                      onBlur={() => void rename(c)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          e.stopPropagation();
                          dropDraft(c.id);
                          (e.target as HTMLInputElement).blur();
                        } else enter(() => (e.target as HTMLInputElement).blur())(e);
                      }}
                    />
                    <button type="button" className={styles.icon} disabled={i === 0} onClick={() => void move(c, -1)} aria-label={`Đưa cột ${c.name} lên trước`} title="Lên trước">
                      <ArrowUp size={14} />
                    </button>
                    <button type="button" className={styles.icon} disabled={i === list.length - 1} onClick={() => void move(c, 1)} aria-label={`Đưa cột ${c.name} ra sau`} title="Ra sau">
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      className={styles.icon}
                      disabled={!deletable}
                      onClick={() => void remove(c)}
                      aria-label={`Xoá cột ${c.name}`}
                      title={deletable ? 'Xoá cột (việc trong cột về cột đầu của nhóm)' : g === 'CANCELLED' ? 'Cột Đã huỷ không xoá được' : 'Nhóm phải còn ít nhất một cột'}
                    >
                      <X size={14} />
                    </button>
                  </li>
                ))}
              </ul>
              {ADDABLE_GROUPS.includes(g) && (
                <input
                  ref={(el) => {
                    addRefs.current[g] = el;
                  }}
                  className={styles.add}
                  value={adds[g] ?? ''}
                  maxLength={40}
                  disabled={full}
                  placeholder={full ? `Đã đủ ${MAX_COLUMNS} cột` : `＋ Thêm cột vào nhóm ${GROUP_LABEL[g]}…`}
                  aria-label={`Thêm cột vào nhóm ${GROUP_LABEL[g]}`}
                  onChange={(e) => setAdds((a) => ({ ...a, [g]: e.target.value }))}
                  onKeyDown={enter(() => void add(g))}
                />
              )}
            </section>
          );
        })}
      </div>
      <p className={styles.note}>Xoá một cột thì việc trong cột chuyển về cột đầu của cùng nhóm. Mỗi nhóm còn ít nhất một cột; tối đa {MAX_COLUMNS} cột.</p>
    </Dialog>
  );
}
