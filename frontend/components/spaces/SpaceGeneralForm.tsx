'use client';

import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { useUpdateSpace } from '@/hooks/useSpaces';
import { isoToLocalInput, localInputToIso } from '@/lib/datetime';
import { SPACE_PRESET_COLORS, SPACE_PRESET_ICONS } from '@/lib/space-theme';
import type { Space } from '@/lib/spaces-api';
import styles from './SpaceGeneralForm.module.css';

/** Tab «Chung»: xem trước nhận diện, biểu tượng gợi ý + tuỳ chọn, bảng màu + mã màu, tên, mục tiêu, hạn chót. */
export default function SpaceGeneralForm({ space, readOnly }: { space: Space; readOnly?: boolean }) {
  const update = useUpdateSpace();
  const toast = useToast();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('📁');
  const [color, setColor] = useState('#6366f1');
  const [goal, setGoal] = useState('');
  const [due, setDue] = useState('');

  useEffect(() => {
    setName(space.name);
    setIcon(space.icon || '📁');
    setColor(space.color || '#6366f1');
    setGoal(space.goal ?? '');
    setDue(isoToLocalInput(space.dueDate).slice(0, 10));
  }, [space]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    update.mutate(
      {
        id: space.id,
        payload: {
          name: name.trim(),
          icon: icon.trim() || '📁',
          color,
          goal: goal.trim() || null,
          dueDate: due ? localInputToIso(`${due}T23:59`) : null,
        },
      },
      { onSuccess: () => toast.success('Đã lưu thay đổi'), onError: () => toast.error('Không lưu được') },
    );
  };

  return (
    <form onSubmit={submit} className={styles.card}>
      <div className={styles.preview} aria-hidden="true">
        <div className={styles.previewBar} style={{ background: color }} />
        <div className={styles.previewBody}>
          <div className={styles.previewIcon} style={{ background: `${color}22`, borderColor: color }}>
            {icon || '📁'}
          </div>
          <div className={styles.previewText}>
            <div className={styles.previewName}>{name.trim() || 'Tên Không gian'}</div>
            <div className={styles.previewSub}>{goal.trim() || 'Chưa đặt mục tiêu cho Không gian này'}</div>
          </div>
        </div>
      </div>

      <div className={styles.gridTwo}>
        <label className={styles.field}>
          <span>Tên Không gian</span>
          <input
            className={styles.input}
            value={name}
            maxLength={80}
            required
            onChange={(e) => setName(e.target.value)}
            disabled={readOnly}
            aria-label="Tên Không gian"
          />
        </label>
        <div className={styles.field}>
          <label htmlFor="space-due-input">Hạn chót của Không gian</label>
          <div className={styles.dateRow}>
            <input
              id="space-due-input"
              className={styles.input}
              type="date"
              value={due}
              onChange={(e) => setDue(e.target.value)}
              disabled={readOnly}
            />
            {due && !readOnly && (
              <button type="button" className={styles.clearDate} onClick={() => setDue('')} title="Xoá hạn chót">
                Xoá ngày
              </button>
            )}
          </div>
        </div>
      </div>

      <label className={styles.field}>
        <span>Mục tiêu</span>
        <textarea
          className={styles.textarea}
          maxLength={300}
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          disabled={readOnly}
          placeholder="VD: Bảo vệ thành công đồ án tốt nghiệp"
        />
      </label>

      <div className={styles.gridTwo}>
        <div className={styles.field}>
          <span>Biểu tượng</span>
          <div className={styles.pickerRow}>
            <div className={styles.emojiGrid}>
              {SPACE_PRESET_ICONS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  disabled={readOnly}
                  className={`${styles.emojiBtn} ${icon === ic ? styles.emojiBtnActive : ''}`}
                  style={icon === ic ? { borderColor: color, background: `${color}20` } : undefined}
                  onClick={() => setIcon(ic)}
                  aria-label={`Chọn biểu tượng ${ic}`}
                >
                  {ic}
                </button>
              ))}
            </div>
            <label className={styles.customMini}>
              <span>Tuỳ ý</span>
              <input
                className={styles.miniInput}
                value={icon}
                maxLength={4}
                onChange={(e) => setIcon(e.target.value)}
                disabled={readOnly}
                aria-label="Biểu tượng"
              />
            </label>
          </div>
        </div>

        <div className={styles.field}>
          <span>Màu chủ đạo</span>
          <div className={styles.swatchGrid}>
            {SPACE_PRESET_COLORS.map((c) => {
              const selected = c.toLowerCase() === color.toLowerCase();
              return (
                <button
                  key={c}
                  type="button"
                  disabled={readOnly}
                  className={styles.swatch}
                  style={{
                    background: c,
                    boxShadow: selected ? `0 0 0 2px var(--surface), 0 0 0 4px ${c}` : 'none',
                  }}
                  onClick={() => setColor(c)}
                  aria-label={`Chọn màu ${c}`}
                >
                  {selected && <Check size={14} color="#fff" aria-hidden="true" />}
                </button>
              );
            })}
            <label className={styles.colorWheel} title="Chọn màu tuỳ chỉnh">
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                disabled={readOnly}
                aria-label="Màu"
                className={styles.nativeColor}
              />
            </label>
          </div>
        </div>
      </div>

      {!readOnly && (
        <div className={styles.actions}>
          <Button type="submit" variant="primary" loading={update.isPending} disabled={update.isPending || !name.trim()}>
            Lưu thay đổi
          </Button>
        </div>
      )}
    </form>
  );
}
