'use client';

import React from 'react';
import SpaceRail from './SpaceRail';
import SpaceTopBar from './SpaceTopBar';

/**
 * Khung bên trong một Không gian trên máy tính (plan/12 8.5): thanh biểu tượng + thanh trên. Các trang con
 * không biết mình nằm trong khung nào; đổi giao diện khung chỉ sửa ở đây. Màu Không gian (8.7) do layout gắn ở gốc.
 */
export default function SpaceShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SpaceRail />
      <div className="main-wrapper">
        <SpaceTopBar />
        <main className="content-container">{children}</main>
      </div>
    </>
  );
}
