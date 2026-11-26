'use client';

import React from 'react';
import { Sparkles } from 'lucide-react';
import { useAi } from './AiProvider';
import styles from './AiChatPanel.module.css';

export function AiTriggerPill({ label = 'Trợ lý AI' }: { label?: string }) {
  const { open, toggleAi } = useAi();
  return (
    <button
      type="button"
      className={`${styles.triggerPill} ${open ? styles.triggerPillActive : ''}`}
      onClick={toggleAi}
      aria-expanded={open}
      aria-label="Mở Trợ lý AI (Ctrl+J)"
      title="Trợ lý AI (Ctrl+J)"
    >
      <Sparkles size={15} className={styles.triggerSpark} aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

export function AiTriggerIcon() {
  const { open, toggleAi } = useAi();
  return (
    <button
      type="button"
      className={`${styles.triggerIconBtn} ${open ? styles.triggerIconBtnActive : ''}`}
      onClick={toggleAi}
      aria-expanded={open}
      aria-label="Mở Trợ lý AI (Ctrl+J)"
      title="Trợ lý AI (Ctrl+J)"
    >
      <Sparkles size={18} className={styles.triggerSpark} aria-hidden="true" />
    </button>
  );
}

/** Nút viên thuốc nổi góc trên-phải ở Tầng ngoài máy tính (khớp đúng vị trí SpaceTopBar khi vào Không gian). */
export function AiFloatingOutsideTrigger() {
  const { open, toggleAi } = useAi();
  if (open) return null;
  return (
    <button
      type="button"
      className={styles.floatingTrigger}
      onClick={toggleAi}
      aria-label="Mở Trợ lý AI (Ctrl+J)"
      title="Mở Trợ lý AI (Ctrl+J)"
    >
      <Sparkles size={15} className={styles.triggerSpark} aria-hidden="true" />
      <span>Hỏi AI</span>
      <kbd className={styles.floatingKbd}>Ctrl J</kbd>
    </button>
  );
}
