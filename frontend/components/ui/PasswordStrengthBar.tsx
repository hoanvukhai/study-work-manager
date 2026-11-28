'use client';

import React from 'react';
import { passwordStrength } from '@/lib/password-strength';

const TONE: Record<0 | 1 | 2 | 3, string> = {
  0: 'var(--border-subtle)',
  1: 'var(--danger)',
  2: 'var(--warning)',
  3: 'var(--success)',
};

/** Thanh hiển thị độ mạnh mật khẩu + dòng gợi ý chuẩn chung (CD-2, QD-89). */
export function PasswordStrengthBar({ password, email }: { password: string; email?: string }) {
  const { score, label } = passwordStrength(password, email);
  const color = TONE[score];

  return (
    <div style={{ marginTop: -2, marginBottom: 4 }}>
      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Ít nhất 8 ký tự, có cả chữ và số</div>
      {password.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }} aria-live="polite">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 4, flex: 1 }}>
            {[1, 2, 3].map((step) => (
              <span
                key={step}
                style={{
                  height: 4,
                  borderRadius: 999,
                  background: score >= step ? color : 'var(--border-subtle)',
                }}
              />
            ))}
          </div>
          <span style={{ fontSize: 12, fontWeight: 600, color }}>{label}</span>
        </div>
      )}
    </div>
  );
}
