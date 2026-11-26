'use client';

import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { useUpdateSpace } from '@/hooks/useSpaces';
import { isoToLocalInput, localInputToIso } from '@/lib/datetime';
import { SPACE_PRESET_COLORS, SPACE_PRESET_ICONS } from '@/lib/space-theme';
import type { Space } from '@/lib/spaces-api';
import settingsStyles from './SpaceSettings.module.css';
import styles from './SpaceGeneralForm.module.css';

/** Tab «Chung»: bố cục phân nhóm theo hàng kiểu Firebase (nhãn trái – giá trị phải trên máy tính, xếp dọc trên điện thoại). */
export default function SpaceGeneralForm({ space, readOnly }: { space: Space; readOnly?: boolean }) {
  const update = useUpdateSpace();
  const toast = useToast();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('📁');
  const [color, setColor] = useState('#6366f1');
  const [goal, setGoal] = useState('');
  const [due, setDue] = useState('');

  const initialDue = isoToLocalInput(space.dueDate).slice(0, 10);
  const initialIcon = space.icon || '📁';
  const initialColor = space.color || '#6366f1';
  const initialGoal = space.goal ?? '';

  useEffect(() => {
    setName(space.name);
    setIcon(initialIcon);
    setColor(initialColor);
    setGoal(initialGoal);
    setDue(initialDue);
  }, [space, initialIcon, initialColor, initialGoal, initialDue]);

  const isDirty =
    name.trim() !== space.name.trim() ||
    (icon.trim() || '📁') !== initialIcon ||
    color.toLowerCase() !== initialColor.toLowerCase() ||
    goal.trim() !== initialGoal.trim() ||
    due !== initialDue;

  const reset = () => {
    setName(space.name);
    setIcon(initialIcon);
    setColor(initialColor);
    setGoal(initialGoal);
    setDue(initialDue);
  };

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
    <div className={settingsStyles.tabPanel}>
      <div className={settingsStyles.sectionGroup}>
        <p className={settingsStyles.sectionLabel}>Không gian của bạn</p>
        <form onSubmit={submit} className={styles.card}>
          {/* Nhóm 1: Thông tin cơ bản */}
          <div className={styles.group}>
            <div className={styles.row}>
              <label htmlFor="space-name-input" className={styles.label}>
                Tên Không gian
              </label>
              <div className={styles.control}>
                <input
                  id="space-name-input"
                  className={styles.input}
                  value={name}
                  maxLength={80}
                  required
                  onChange={(e) => setName(e.target.value)}
                  disabled={readOnly}
                  aria-label="Tên Không gian"
                />
              </div>
            </div>

            <div className={styles.row}>
              <label htmlFor="space-goal-input" className={styles.label}>
                Mục tiêu
              </label>
              <div className={styles.control}>
                <textarea
                  id="space-goal-input"
                  className={styles.textarea}
                  maxLength={300}
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  disabled={readOnly}
                  placeholder="VD: Bảo vệ thành công đồ án tốt nghiệp"
                />
              </div>
            </div>

            <div className={styles.row}>
              <label htmlFor="space-due-input" className={styles.label}>
                Hạn chót
              </label>
              <div className={styles.control}>
                <div className={styles.dateRow}>
                  <input
                    id="space-due-input"
                    className={`${styles.input} ${styles.dateInput}`}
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
          </div>

          <hr className={styles.divider} />

          {/* Nhóm 2: Nhận diện */}
          <div className={styles.group}>
            <div className={styles.groupHead}>
              <h2 className={styles.groupTitle}>Nhận diện</h2>
              <p className={styles.groupDesc}>Biểu tượng và màu chủ đạo hiển thị ở thanh trên cùng, thanh bên và trên Trang chủ.</p>
            </div>

            <div className={styles.row}>
              <span className={styles.label}>Biểu tượng</span>
              <div className={styles.control}>
                <div className={styles.iconPickerWrap}>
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
            </div>

            <div className={styles.row}>
              <span className={styles.label}>Màu chủ đạo</span>
              <div className={styles.control}>
                <div className={styles.swatchRow}>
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
          </div>

          {!readOnly && (
            <div className={styles.actions}>
              <span className={styles.dirtyHint}>{isDirty ? 'Bạn có thay đổi chưa lưu' : ''}</span>
              <div className={styles.actionBtns}>
                {isDirty && (
                  <Button type="button" variant="outline" size="sm" onClick={reset} disabled={update.isPending}>
                    Đặt lại
                  </Button>
                )}
                <Button type="submit" variant="primary" size="sm" loading={update.isPending} disabled={update.isPending || !name.trim() || !isDirty}>
                  Lưu thay đổi
                </Button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
