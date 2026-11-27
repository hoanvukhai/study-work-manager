'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { useLayout } from '@/lib/layout-context';
import Header from './Header';
import MobileNav from './MobileNav';
import Sidebar from './Sidebar';
import { AiFloatingOutsideTrigger } from '@/components/ai/AiTriggerButton';

/**
 * Khung bên ngoài (sảnh) và khung điện thoại (plan/12 8.5): thanh trái đầy đủ; điện thoại có thanh trên, thanh dưới
 * và thanh trái dạng ngăn kéo (cả khi đang ở trong một Không gian, 8.4).
 */
export default function HomeShell({ children }: { children: React.ReactNode }) {
  const { isDesktop } = useLayout();
  const pathname = usePathname();
  const isSettings = pathname === '/settings' || pathname === '/space-settings' || pathname.startsWith('/space-settings/');
  const isFullStage =
    pathname === '/tasks' ||
    pathname === '/notes' ||
    pathname.startsWith('/notes/') ||
    pathname === '/calendar' ||
    pathname === '/map' ||
    pathname === '/review' ||
    pathname.startsWith('/review/');
  return (
    <>
      <Sidebar />
      <div className="main-wrapper">
        {!isDesktop && <Header />}
        {isDesktop && <AiFloatingOutsideTrigger />}
        <main className={`content-container${isSettings ? ' settings-main' : ''}${isFullStage ? ' tasks-main' : ''}`}>{children}</main>
        <MobileNav />
      </div>
    </>
  );
}
