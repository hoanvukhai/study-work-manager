'use client';

import React, { useEffect, useState } from 'react';
import { Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { getPushPublicKey, subscribePush, testPush, unsubscribePush } from '@/lib/extras-api';
import profileStyles from '@/components/settings/Profile.module.css';

function keyToBytes(base64: string): Uint8Array {
  const pad = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/**
 * B2: bật thông báo đẩy trên thiết bị này (cần HTTPS hoặc localhost; iPhone cần "Thêm vào Màn hình chính").
 * Máy chủ chưa có khoá VAPID (hoặc chưa hỏi xong) thì ẩn cả khung: người dùng không cần biết cấu hình máy chủ.
 */
export default function PushCard() {
  const toast = useToast();
  const [supported, setSupported] = useState(true);
  const [key, setKey] = useState<string | null | undefined>(undefined);
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const ok = typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    setSupported(ok);
    getPushPublicKey().then((r) => setKey(r.publicKey)).catch(() => setKey(null));
    if (ok) {
      navigator.serviceWorker.getRegistration('/sw.js').then(async (reg) => setOn(!!(await reg?.pushManager.getSubscription()))).catch(() => undefined);
    }
  }, []);

  const enable = async () => {
    setBusy(true);
    let sub: PushSubscription | null = null;
    try {
      if ((await Notification.requestPermission()) !== 'granted') throw new Error('Bạn chưa cho phép thông báo trong trình duyệt');
      const reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(key as string) as unknown as BufferSource });
      // Chỉ gửi địa chỉ và khoá: toJSON() còn kèm expirationTime (luôn null), API kiểm tra chặt sẽ từ chối (24/12)
      const { endpoint, keys } = sub.toJSON();
      await subscribePush({ endpoint, keys });
      setOn(true);
      toast.success('Đã bật thông báo đẩy trên thiết bị này');
    } catch (e) {
      // Máy chủ không lưu được thì huỷ cả đăng ký trong trình duyệt, để lần sau mở trang thẻ không báo nhầm là đã bật
      await sub?.unsubscribe().catch(() => undefined);
      toast.error(e instanceof Error ? e.message : 'Không bật được thông báo đẩy');
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration('/sw.js');
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await unsubscribePush(sub.endpoint);
        await sub.unsubscribe();
      }
      setOn(false);
      toast.info('Đã tắt thông báo đẩy trên thiết bị này');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không tắt được');
    } finally {
      setBusy(false);
    }
  };

  if (!key) return null;

  return (
    <section className={profileStyles.card}>
      <div className={profileStyles.cardHeader}>
        <Smartphone size={18} style={{ color: 'var(--primary-blue)' }} />
        <h3 className={profileStyles.cardTitle}>Thông báo đẩy trên thiết bị này</h3>
      </div>
      {!supported ? (
        <p className={profileStyles.cardDesc}>
          Trình duyệt này không hỗ trợ. Trên iPhone: dùng Safari → Chia sẻ → “Thêm vào Màn hình chính” (iOS 16.4 trở lên) rồi mở ứng dụng từ biểu tượng đó.
        </p>
      ) : (
        <>
          <p className={profileStyles.cardDesc}>Nhận nhắc hạn và nhắc sự kiện ngay cả khi không mở ứng dụng.</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {on ? (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    testPush()
                      .then((r) => toast.info(r.sent ? 'Đã gửi thông báo thử' : 'Chưa gửi được — kiểm tra quyền thông báo'))
                      .catch(() => toast.error('Không gửi được'))
                  }
                >
                  Gửi thử
                </Button>
                <Button size="sm" variant="ghost" onClick={disable} loading={busy}>
                  Tắt
                </Button>
              </>
            ) : (
              <Button size="sm" onClick={enable} loading={busy}>
                Bật thông báo đẩy
              </Button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
