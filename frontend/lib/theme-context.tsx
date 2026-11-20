'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

type Theme = 'light' | 'dark';
/** Lựa chọn của người dùng: Sáng, Tối hoặc Theo máy (theo cài đặt hệ điều hành, đổi theo khi máy đổi). */
export type ThemePreference = Theme | 'system';

interface ThemeContextType {
  /** Giao diện đang hiển thị */
  theme: Theme;
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

const STORAGE_KEY = 'theme';

const ThemeContext = createContext<ThemeContextType>({
  theme: 'light',
  preference: 'system',
  setPreference: () => {},
  toggleTheme: () => {},
  setTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('light');
  const [preference, setPreferenceState] = useState<ThemePreference>('system');
  const [ready, setReady] = useState(false);

  // Đọc lựa chọn đã lưu; chưa lưu gì thì theo máy
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    setPreferenceState(saved === 'dark' || saved === 'light' ? saved : 'system');
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const apply = (t: Theme) => {
      setThemeState(t);
      document.documentElement.setAttribute('data-theme', t);
    };
    if (preference !== 'system') {
      apply(preference);
      return;
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    apply(media.matches ? 'dark' : 'light');
    const onChange = (e: MediaQueryListEvent) => apply(e.matches ? 'dark' : 'light');
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [preference, ready]);

  const setPreference = (next: ThemePreference) => {
    setPreferenceState(next);
    if (next === 'system') localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, next);
  };

  const setTheme = (next: Theme) => setPreference(next);
  const toggleTheme = () => setPreference(theme === 'light' ? 'dark' : 'light');

  return (
    <ThemeContext.Provider value={{ theme, preference, setPreference, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
