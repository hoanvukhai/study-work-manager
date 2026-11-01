'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

interface LayoutContextType {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  /** Menu trái thu gọn còn thanh biểu tượng 56px (nhớ lựa chọn). */
  collapsed: boolean;
  toggleCollapsed: () => void;
  /** Màn hình rộng: dùng thanh phải; ngược lại dùng thanh mỏng ở trên (điện thoại). */
  isDesktop: boolean;
}

const LayoutContext = createContext<LayoutContextType>({
  sidebarOpen: false,
  setSidebarOpen: () => {},
  toggleSidebar: () => {},
  collapsed: false,
  toggleCollapsed: () => {},
  isDesktop: true,
});

const KEY = 'menu-collapsed';

export function LayoutProvider({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [isDesktop, setIsDesktop] = useState(true);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(KEY) === '1');
    } catch {
      /* chế độ riêng tư */
    }
    const mq = window.matchMedia('(min-width: 769px)');
    const apply = () => setIsDesktop(mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  const toggleSidebar = () => setSidebarOpen((prev) => !prev);
  const toggleCollapsed = useCallback(() => {
    setCollapsed((c) => {
      try {
        localStorage.setItem(KEY, c ? '0' : '1');
      } catch {
        /* bỏ qua */
      }
      return !c;
    });
  }, []);

  return (
    <LayoutContext.Provider value={{ sidebarOpen, setSidebarOpen, toggleSidebar, collapsed, toggleCollapsed, isDesktop }}>
      {children}
    </LayoutContext.Provider>
  );
}

export function useLayout() {
  return useContext(LayoutContext);
}
