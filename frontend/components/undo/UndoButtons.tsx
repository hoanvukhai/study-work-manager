'use client';

import React from 'react';
import { Redo2, Undo2 } from 'lucide-react';
import { useUndo } from './UndoProvider';
import styles from './Undo.module.css';

/** Nút ↶ ↷ ở thanh trên của Không gian (máy tính và điện thoại). Mờ đi khi chưa có gì để hoàn tác / làm lại. */
export default function UndoButtons({ className = '' }: { className?: string }) {
  const history = useUndo();
  if (!history) return null;
  const { canUndo, canRedo, undoLabel, redoLabel, undo, redo, busy } = history;
  return (
    <span className={styles.group} role="group" aria-label="Hoàn tác và làm lại">
      <button
        type="button"
        className={`${className} ${styles.btn}`}
        onClick={() => void undo()}
        disabled={!canUndo || busy}
        aria-label="Hoàn tác thao tác trước"
        title={canUndo ? `Hoàn tác: ${undoLabel} (Ctrl+Z)` : 'Chưa có gì để hoàn tác'}
      >
        <Undo2 size={18} />
      </button>
      <button
        type="button"
        className={`${className} ${styles.btn}`}
        onClick={() => void redo()}
        disabled={!canRedo || busy}
        aria-label="Làm lại thao tác vừa hoàn tác"
        title={canRedo ? `Làm lại: ${redoLabel} (Ctrl+Shift+Z)` : 'Chưa có gì để làm lại'}
      >
        <Redo2 size={18} />
      </button>
    </span>
  );
}
