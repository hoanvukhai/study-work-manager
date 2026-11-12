'use client';

import React, { useEffect, useState } from 'react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { isoToLocalInput, localInputToIso } from '@/lib/datetime';
import type { Space, UpdateSpacePayload } from '@/lib/spaces-api';
import { toolOn } from '@/lib/tools';
import styles from './SpaceSettingsDialog.module.css';

interface Props {
  space: Space;
  open: boolean;
  saving?: boolean;
  onClose: () => void;
  onSave: (payload: UpdateSpacePayload) => void;
}

// Bật tắt công cụ (Bảng, Lịch, Ghi chú, Mốc, Cần học, Ôn tập) nằm ở trang «Chức năng» (/tools); hộp này chỉ còn mục tiêu, hạn và nhắc đúc kết.

export default function SpaceSettingsDialog({ space, open, saving, onClose, onSave }: Props) {
  const [goal, setGoal] = useState('');
  const [due, setDue] = useState('');
  const [reflect, setReflect] = useState(false);

  // Nạp lại mỗi lần mở để không giữ giá trị chưa lưu của lần trước
  useEffect(() => {
    if (!open) return;
    setGoal(space.goal ?? '');
    setDue(isoToLocalInput(space.dueDate).slice(0, 10));
    setReflect(toolOn(space.settings, 'enableReflect'));
  }, [open, space]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      goal: goal.trim() || null,
      dueDate: due ? localInputToIso(`${due}T23:59`) : null,
      settings: { enableReflect: reflect },
    });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Cài đặt Không gian"
      description="Mục tiêu, hạn chót và nhắc đúc kết của Không gian này."
    >
      <form onSubmit={submit} className={styles.form}>
        <label className={styles.field}>
          Mục tiêu
          <textarea
            className={styles.textarea}
            maxLength={300}
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="VD: Bảo vệ thành công đồ án tốt nghiệp"
          />
        </label>

        <label className={styles.field}>
          Hạn chót của Không gian
          <input className={styles.input} type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        </label>

        <label className={styles.check}>
          <input type="checkbox" checked={reflect} onChange={(e) => setReflect(e.target.checked)} />
          <span>
            Nhắc đúc kết
            <small>Mọi việc và sự kiện trong Không gian này sẽ được hỏi «Bạn rút ra gì?» khi xong</small>
          </span>
        </label>
        <div className={styles.note}>Muốn bật hoặc tắt Bảng Kanban, Lịch, Mốc, Cần học, Ôn tập… hãy vào «Chức năng» ở menu.</div>

        <div className={styles.actions}>
          <Button type="button" variant="ghost" onClick={onClose}>
            Huỷ
          </Button>
          <Button type="submit" variant="primary" disabled={saving}>
            Lưu
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
