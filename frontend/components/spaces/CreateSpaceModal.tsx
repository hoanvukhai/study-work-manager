'use client';

import React, { useState } from 'react';
import { useCreateSpace, useCreateSpaceFromTemplate, useSpaceTemplates } from '@/hooks/useSpaces';
import { useToast } from '@/components/ui/Toast';
import { X, Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TOOLS, TOOL_DEFAULTS, toolOn, type ToolKey } from '@/lib/features';
import { SPACE_PRESET_COLORS, SPACE_PRESET_ICONS } from '@/lib/space-theme';
import styles from './CreateSpaceModal.module.css';

interface Props {
  onClose: () => void;
  onCreated: (space: any) => void;
}

export default function CreateSpaceModal({ onClose, onCreated }: Props) {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('📁');
  const [color, setColor] = useState('#1a73e8');
  const [error, setError] = useState('');

  const createSpaceMutation = useCreateSpace();
  const fromTemplateMutation = useCreateSpaceFromTemplate();
  const { data: templates = [] } = useSpaceTemplates();
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [tools, setTools] = useState<Record<ToolKey, boolean>>({ ...TOOL_DEFAULTS });

  const pickTemplate = (id: string | null) => {
    setTemplateId(id);
    const t = templates.find((x) => x.id === id);
    if (t) {
      setName(t.name);
      setIcon(t.icon);
      setColor(t.color);
    }
    const base = templates.find((x) => x.id === id)?.settings;
    setTools(Object.fromEntries(TOOLS.map((k) => [k.key, toolOn(base, k.key)])) as Record<ToolKey, boolean>);
  };
  const toast = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Vui lòng nhập tên Không gian');
      return;
    }
    setError('');

    try {
      const created = templateId
        ? await fromTemplateMutation.mutateAsync({
            templateId,
            name: name.trim(),
            icon,
            color,
            settings: tools,
          })
        : await createSpaceMutation.mutateAsync({
            name: name.trim(),
            icon,
            color,
            settings: tools,
          });
      toast.success(`Đã tạo Không gian "${created.name}" thành công`);
      onCreated(created);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Không thể tạo Không gian. Vui lòng thử lại.');
    }
  };

  const busy = createSpaceMutation.isPending || fromTemplateMutation.isPending;

  return (
    <div
      className={styles.overlay}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-space-title"
    >
      <div className={styles.modal}>
        <div className={styles.header}>
          <div>
            <h2 id="create-space-title" className={styles.headerTitle}>
              Tạo Không gian mới
            </h2>
            <p className={styles.headerSub}>Bàn làm việc nhóm các công việc, ghi chú và lịch trình</p>
          </div>
          <button type="button" onClick={onClose} disabled={busy} className={styles.closeBtn} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          {templates.length > 0 && (
            <div>
              <span className={styles.sectionTitle}>Bắt đầu từ</span>
              <div className={styles.pillRow}>
                {[
                  { id: null as string | null, label: 'Trống', hint: 'Tự tạo từ đầu' },
                  ...templates.map((t) => ({ id: t.id as string | null, label: `${t.icon} ${t.name}`, hint: `${t.taskCount} việc, ${t.noteCount} ghi chú` })),
                ].map((opt) => {
                  const active = templateId === opt.id;
                  return (
                    <button
                      key={opt.id ?? 'blank'}
                      type="button"
                      onClick={() => pickTemplate(opt.id)}
                      aria-pressed={active}
                      title={opt.hint}
                      className={`${styles.tplPill} ${active ? styles.tplPillActive : ''}`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              {templateId && <div className={styles.tplNote}>Sẽ tạo kèm các việc và ghi chú khởi đầu. Bạn sửa hoặc xoá tự do sau đó.</div>}
            </div>
          )}

          <div className={styles.previewCard}>
            <div
              className={styles.previewIcon}
              style={{
                background: `${color}22`,
                border: `2px solid ${color}`,
              }}
            >
              {icon}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className={styles.previewName}>{name || 'Tên Không gian'}</div>
              <div className={styles.previewSub}>{templates.find((x) => x.id === templateId)?.summary ?? 'Không gian trống'}</div>
            </div>
          </div>

          <div>
            <label className={styles.sectionTitle}>Tên Không gian *</label>
            <input
              type="text"
              className={styles.nameInput}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Đồ án tốt nghiệp, Việc Freelance..."
              maxLength={100}
              required
            />
          </div>

          <div>
            <span className={styles.sectionTitle} style={{ marginBottom: 4 }}>
              Tính năng
            </span>
            <div className={styles.sectionHint}>Công việc, Ghi chú, Thời gian, Bản đồ luôn có. Bật tắt lại được sau trong Cài đặt Không gian.</div>
            <div className={styles.pillRow}>
              {TOOLS.map((t) => (
                <label key={t.key} title={t.hint} className={`${styles.toolLabel} ${tools[t.key] ? styles.toolLabelOn : ''}`}>
                  <input type="checkbox" checked={tools[t.key]} onChange={(e) => setTools((s) => ({ ...s, [t.key]: e.target.checked }))} />
                  {t.label}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className={styles.sectionTitle}>Biểu tượng</label>
            <div className={styles.iconGrid}>
              {SPACE_PRESET_ICONS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => setIcon(ic)}
                  className={styles.iconChoice}
                  style={ic === icon ? { border: `2px solid ${color}`, background: `${color}22` } : undefined}
                >
                  {ic}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={styles.sectionTitle}>Màu chủ đạo</label>
            <div className={styles.colorRow}>
              {SPACE_PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={styles.colorSwatch}
                  style={{
                    background: c,
                    boxShadow: c === color ? `0 0 0 2px var(--surface), 0 0 0 4px ${c}` : 'none',
                  }}
                >
                  {c === color && <Check size={14} color="white" />}
                </button>
              ))}
            </div>
          </div>

          {error && <div className={styles.errorBox}>{error}</div>}

          <div className={styles.actions}>
            <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
              Huỷ
            </Button>
            <Button type="submit" variant="primary" loading={busy} style={{ background: color, color: '#ffffff' }}>
              {busy ? 'Đang tạo...' : 'Tạo Không gian'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
