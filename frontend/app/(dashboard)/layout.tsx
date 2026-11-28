'use client';

import React, { Suspense, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import HomeShell from '@/components/layout/HomeShell';
import SpaceShell from '@/components/layout/SpaceShell';
import { FocusProvider } from '@/components/study/FocusProvider';
import { ScopeProvider, useScope } from '@/lib/scope-context';
import { useAuth } from '@/lib/auth-context';
import { LayoutProvider, useLayout } from '@/lib/layout-context';
import { useTheme } from '@/lib/theme-context';
import { spaceThemeVars } from '@/lib/space-theme';
import { CaptureProvider } from '@/components/capture/CaptureProvider';
import { SearchProvider } from '@/components/search/SearchDialog';
import { ItemOpenerProvider } from '@/components/objects/ItemOpener';
import { UndoProvider } from '@/components/undo/UndoProvider';
import { AiProvider } from '@/components/ai/AiProvider';

/**
 * Chọn khung theo tầng (plan/12 8.5): ngoài là sảnh (HomeShell); vào một Không gian trên máy tính là phòng riêng
 * (SpaceShell: thanh biểu tượng + thanh trên). Ở trong thì gắn bộ màu của Không gian ở gốc (8.7).
 */
function Shell({ children }: { children: React.ReactNode }) {
  const { isDesktop } = useLayout();
  const { level, space } = useScope();
  const { theme } = useTheme();
  const inside = level === 'inside';
  const vars = useMemo(() => (inside && space ? spaceThemeVars(space.color, theme) : undefined), [inside, space, theme]);
  return (
    <div className={`app-container${inside ? ' in-space' : ''}`} style={vars}>
      {/* Khung chi tiết dùng chung và hộp ＋ Thêm nằm trong khung để nhận màu và vị trí của tầng đang đứng */}
      <UndoProvider>
        <ItemOpenerProvider>
          <CaptureProvider>
            <SearchProvider>
              <AiProvider>{inside && isDesktop ? <SpaceShell>{children}</SpaceShell> : <HomeShell>{children}</HomeShell>}</AiProvider>
            </SearchProvider>
          </CaptureProvider>
        </ItemOpenerProvider>
      </UndoProvider>
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div
        style={{
          height: '100vh',
          width: '100vw',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          backgroundColor: 'var(--canvas-bg)',
          color: 'var(--text-secondary)',
          fontSize: '14px',
        }}
      >
        <div
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            border: '3px solid var(--border-subtle)',
            borderTopColor: 'var(--primary-blue)',
            animation: 'spin 0.8s linear infinite',
          }}
        />
        <span>Đang tải không gian làm việc...</span>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <LayoutProvider>
      <Suspense fallback={null}>
        <ScopeProvider>
          <FocusProvider>
            <Shell>{children}</Shell>
          </FocusProvider>
        </ScopeProvider>
      </Suspense>
    </LayoutProvider>
  );
}
