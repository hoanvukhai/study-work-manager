'use client';

import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { APP_SLUG } from '@/lib/brand';
import profileStyles from '@/components/settings/Profile.module.css';
import styles from './Notifications.module.css';

interface ExportData {
  counts: { spaces: number; objects: number; relations: number; flashcards: number };
}

export default function DataExportCard() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setBusy(true);
    try {
      const data = await apiRequest<ExportData>('/account/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${APP_SLUG}-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(`Đã tải ${data.counts.objects} mục, ${data.counts.spaces} chủ đề, ${data.counts.flashcards} thẻ ôn tập`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Không tải được dữ liệu');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={profileStyles.card}>
      <div className={profileStyles.cardHeader}>
        <Download size={18} style={{ color: 'var(--primary-blue)' }} />
        <h2 className={profileStyles.cardTitle}>Dữ liệu của bạn</h2>
      </div>
      <div className={styles.settingsGrid}>
        <div className={styles.rowHint}>
          Tải toàn bộ dữ liệu của bạn (chủ đề, công việc, ghi chú kể cả liên kết và video, sự kiện, bộ thẻ và thẻ ôn, lịch sử học,
          phiên tập trung, thông báo, kể cả mục trong Thùng rác) dưới dạng tệp JSON để lưu trữ hoặc chuyển sang nơi khác. Tệp không chứa mật khẩu hay mã bí mật. Tệp này chỉ để lưu giữ, không nhập lại vào ứng dụng được.
        </div>
        <div>
          <Button variant="outline" onClick={download} disabled={busy}>
            <Download size={14} /> {busy ? 'Đang chuẩn bị...' : 'Tải dữ liệu (JSON)'}
          </Button>
        </div>
      </div>
    </div>
  );
}
