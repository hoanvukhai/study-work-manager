'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import SpaceRail from './SpaceRail';
import SpaceTopBar from './SpaceTopBar';
import styles from './SpaceShell.module.css';

/**
 * Khung bên trong một Không gian trên máy tính: thanh biểu tượng + thanh trên.
 * Trang Tổng quan (`/`) căn vừa khít màn hình máy tính để hiển thị Bento không cần cuộn dọc trang.
 */
export default function SpaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isOverview = pathname === '/';
  const isSettings = pathname === '/space-settings' || pathname.startsWith('/space-settings/');
  const isFullStage =
    pathname === '/tasks' ||
    pathname === '/notes' ||
    pathname.startsWith('/notes/') ||
    pathname === '/calendar' ||
    pathname === '/map' ||
    pathname === '/review' ||
    pathname.startsWith('/review/') ||
    pathname === '/reports' ||
    pathname === '/notifications';

  return (
    <>
      <SpaceRail />
      <div className="main-wrapper">
        <SpaceTopBar />
        <main className={`content-container${isOverview ? ` ${styles.overviewMain}` : ''}${isSettings ? ' settings-main' : ''}${isFullStage ? ' tasks-main' : ''}`}>{children}</main>
      </div>
    </>
  );
}
