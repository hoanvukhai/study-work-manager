import React from 'react';
import Link from 'next/link';
import { Compass } from 'lucide-react';

/** Khung chung cho trang 404 và trang lỗi (plan/11 U5): một tiêu đề, một câu giải thích, các nút đi tiếp. */
export default function ErrorScreen({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <main
      style={{
        minHeight: '72vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        textAlign: 'center',
        color: 'var(--text-primary)',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 460,
          padding: '32px 28px',
          borderRadius: 18,
          background: 'var(--surface)',
          border: '1px solid var(--border-subtle)',
          boxShadow: '0 8px 28px rgba(15, 23, 42, 0.06)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 14,
            background: 'var(--primary-blue-subtle)',
            color: 'var(--primary-blue)',
            display: 'grid',
            placeItems: 'center',
            marginBottom: 4,
          }}
          aria-hidden="true"
        >
          <Compass size={24} />
        </div>
        <h1 style={{ margin: 0, fontSize: 21, fontWeight: 700 }}>{title}</h1>
        <p style={{ margin: 0, maxWidth: 380, color: 'var(--text-secondary)', fontSize: 13.75, lineHeight: 1.55 }}>{text}</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginTop: 8 }}>
          {children}
          <Link href="/" className="btn-primary">
            Về Trang chủ
          </Link>
        </div>
      </div>
    </main>
  );
}
