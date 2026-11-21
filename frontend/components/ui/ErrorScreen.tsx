import React from 'react';
import Link from 'next/link';

/** Khung chung cho trang 404 và trang lỗi (plan/11 U5): một tiêu đề, một câu giải thích, các nút đi tiếp. */
export default function ErrorScreen({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <main
      style={{
        minHeight: '60vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        padding: 24,
        textAlign: 'center',
        color: 'var(--text-primary)',
      }}
    >
      <h1 style={{ margin: 0, fontSize: 24 }}>{title}</h1>
      <p style={{ margin: 0, maxWidth: 440, color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.5 }}>{text}</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginTop: 4 }}>
        {children}
        <Link
          href="/"
          style={{
            padding: '8px 14px',
            borderRadius: 8,
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-primary)',
            textDecoration: 'none',
            fontSize: 14,
          }}
        >
          Về Trang chủ
        </Link>
      </div>
    </main>
  );
}
