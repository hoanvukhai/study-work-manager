'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { acceptInvite } from '@/lib/collab-api';
import { APP_NAME } from '@/lib/brand';
import { spaceUrl } from '@/lib/space-url';

/** Mở từ liên kết trong email mời: cần đăng nhập bằng đúng email được mời. */
export default function InviteAcceptPage() {
  const { token } = useParams<{ token: string }>();
  const [state, setState] = useState<'checking' | 'login' | 'done' | 'error'>('checking');
  const [message, setMessage] = useState('');
  const [spaceId, setSpaceId] = useState('');

  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    let loggedIn = false;
    try {
      loggedIn = !!localStorage.getItem('accessToken');
    } catch {
      /* chế độ riêng tư */
    }
    if (!loggedIn) setState('login');
    else {
      acceptInvite({ token })
        .then((r) => {
          setSpaceId(r.spaceId);
          setState('done');
        })
        .catch((e) => {
          setMessage(e instanceof Error ? e.message : 'Không chấp nhận được lời mời');
          setState('error');
        });
    }
    return () => meta.remove();
  }, [token]);

  const box: React.CSSProperties = { maxWidth: 520, margin: '80px auto', padding: 24, textAlign: 'center', fontFamily: 'system-ui', lineHeight: 1.6 };
  return (
    <main style={box}>
      <h1 style={{ marginBottom: 4 }}>{APP_NAME}</h1>
      {state === 'checking' && <p>Đang xử lý lời mời…</p>}
      {state === 'login' && (
        <>
          <p>Bạn được mời cùng làm trong một Không gian. Hãy đăng nhập (hoặc đăng ký) bằng <strong>đúng email nhận được thư mời</strong>, lời mời sẽ hiện ở trang Tổng quan để bạn chấp nhận.</p>
          <p>
            <Link href="/login">Đăng nhập</Link> · <Link href="/register">Đăng ký</Link>
          </p>
        </>
      )}
      {state === 'done' && (
        <>
          <p>Bạn đã tham gia Không gian.</p>
          <p>
            <Link href={spaceUrl(spaceId)}>Mở Không gian</Link>
          </p>
        </>
      )}
      {state === 'error' && (
        <>
          <p role="alert">{message}</p>
          <p>
            <Link href="/">Về Tổng quan</Link>
          </p>
        </>
      )}
    </main>
  );
}
