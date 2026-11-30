'use client';

import React, { forwardRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import styles from './PasswordInput.module.css';

/** Nút hình con mắt ở cuối ô mật khẩu: bấm để hiện hoặc ẩn ký tự đã gõ (30/11). */
export function PasswordToggle({ shown, onToggle, disabled }: { shown: boolean; onToggle: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      className={styles.toggle}
      onClick={onToggle}
      // Giữ con trỏ trong ô nhập khi bấm bằng chuột
      onMouseDown={(e) => e.preventDefault()}
      aria-label={shown ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
      aria-pressed={shown}
      title={shown ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
      disabled={disabled}
    >
      {shown ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
    </button>
  );
}

export type PasswordInputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'>;

/** Thay cho <input type="password">: giữ nguyên className và mọi thuộc tính, thêm nút hiện/ẩn. Mặc định ẩn. */
export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(({ className = '', ...props }, ref) => {
  const [shown, setShown] = useState(false);
  return (
    <span className={styles.wrap}>
      <input ref={ref} {...props} type={shown ? 'text' : 'password'} className={`${className} ${styles.field}`} />
      <PasswordToggle shown={shown} onToggle={() => setShown((v) => !v)} disabled={props.disabled} />
    </span>
  );
});

PasswordInput.displayName = 'PasswordInput';

/** Lớp CSS cho ô Input dùng chung khi có nút hiện/ẩn. */
export const passwordFieldClass = styles.field;
