'use client';

import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Clock, Repeat, X } from 'lucide-react';
import { formatTime, linkSeconds, youtubeId } from '@/lib/youtube';
import styles from './NoteVideo.module.css';

/** Phần của YouTube IFrame API mà trang dùng. */
interface YTPlayer {
  getCurrentTime(): number;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  playVideo(): void;
  destroy(): void;
}
interface YTNamespace {
  Player: new (el: HTMLElement, opts: { videoId: string; width: string; height: string; playerVars?: Record<string, number>; events?: { onReady?: () => void } }) => YTPlayer;
}
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YTNamespace> | null = null;
function loadApi(): Promise<YTNamespace> {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'));
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!apiPromise) {
    apiPromise = new Promise((resolve, reject) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prev?.();
        if (window.YT?.Player) resolve(window.YT);
      };
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.async = true;
      s.onerror = () => {
        apiPromise = null;
        reject(new Error('Không tải được trình phát YouTube'));
      };
      document.head.appendChild(s);
    });
  }
  return apiPromise;
}

export interface NoteVideoHandle {
  /** Nhảy tới giây `t` và phát. */
  seek(t: number): void;
}

/**
 * Xem video YouTube ngay trên trang ghi chú (#3): «Chèn mốc thời gian» chèn liên kết `m:ss` vào ghi chú,
 * bấm liên kết đó thì video nhảy tới đúng chỗ; «Lặp A–B» lặp một đoạn để nghe lại (Y-25).
 */
const NoteVideo = forwardRef<NoteVideoHandle, { url: string; onInsertTime?: (seconds: number) => void; readOnly?: boolean }>(function NoteVideo({ url, onInsertTime, readOnly }, ref) {
  const id = youtubeId(url);
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<YTPlayer | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [a, setA] = useState<number | null>(null);
  const [b, setB] = useState<number | null>(null);
  const [loop, setLoop] = useState(false);

  useEffect(() => {
    if (!id || !host.current) return;
    let dead = false;
    setReady(false);
    setFailed(false);
    // Phần tử riêng cho mỗi lần tạo: YouTube thay nó bằng iframe, gỡ đi gọn khi đổi video
    const slot = document.createElement('div');
    host.current.appendChild(slot);
    loadApi()
      .then((YT) => {
        if (dead) return;
        player.current = new YT.Player(slot, { videoId: id, width: '100%', height: '100%', playerVars: { rel: 0, playsinline: 1 }, events: { onReady: () => !dead && setReady(true) } });
      })
      .catch(() => !dead && setFailed(true));
    return () => {
      dead = true;
      try {
        player.current?.destroy();
      } catch {
        /* trình phát đã gỡ */
      }
      player.current = null;
      setA(null);
      setB(null);
      setLoop(false);
    };
  }, [id]);

  // Lặp A–B: kiểm tra vị trí mỗi 250ms, qua B thì quay về A
  useEffect(() => {
    if (!loop || a === null || b === null || !ready) return;
    const t = setInterval(() => {
      const p = player.current;
      if (p && p.getCurrentTime() >= b) p.seekTo(a, true);
    }, 250);
    return () => clearInterval(t);
  }, [loop, a, b, ready]);

  useImperativeHandle(ref, () => ({
    seek: (t) => {
      player.current?.seekTo(t, true);
      player.current?.playVideo();
    },
  }));

  if (!id) return null;
  const now = () => player.current?.getCurrentTime() ?? 0;
  const markA = () => {
    const t = now();
    setA(t);
    if (b !== null && b <= t) setB(null);
    setLoop(false);
  };
  const markB = () => {
    const t = now();
    if (a === null || t <= a) return;
    setB(t);
    setLoop(true);
    player.current?.seekTo(a, true);
  };
  const clear = () => {
    setA(null);
    setB(null);
    setLoop(false);
  };

  return (
    <section className={styles.wrap} aria-label="Video của ghi chú">
      <div className={styles.frame}>
        <div ref={host} className={styles.host} />
        {failed && (
          <p className={styles.fail}>
            Không tải được trình phát. <a href={url} target="_blank" rel="noopener noreferrer">Mở trên YouTube</a>
          </p>
        )}
      </div>
      <div className={styles.bar}>
        {!readOnly && onInsertTime && (
          <button type="button" className={styles.btn} disabled={!ready} onClick={() => onInsertTime(now())} title="Chèn liên kết giờ phút hiện tại vào ghi chú">
            <Clock size={14} aria-hidden="true" />
            Chèn mốc thời gian
          </button>
        )}
        <span className={styles.loopGroup} role="group" aria-label="Lặp đoạn A–B">
          <button type="button" className={`${styles.btn} ${a !== null ? styles.on : ''}`} disabled={!ready} onClick={markA} title="Đánh dấu điểm đầu đoạn lặp">
            A{a !== null ? ` ${formatTime(a)}` : ''}
          </button>
          <button type="button" className={`${styles.btn} ${b !== null ? styles.on : ''}`} disabled={!ready || a === null} onClick={markB} title="Đánh dấu điểm cuối và bắt đầu lặp">
            B{b !== null ? ` ${formatTime(b)}` : ''}
          </button>
          {a !== null && b !== null && (
            <button type="button" className={`${styles.btn} ${loop ? styles.on : ''}`} aria-pressed={loop} onClick={() => setLoop((v) => !v)} title="Bật hoặc tắt lặp">
              <Repeat size={14} aria-hidden="true" />
              Lặp
            </button>
          )}
          {(a !== null || b !== null) && (
            <button type="button" className={styles.btn} aria-label="Bỏ đoạn lặp" title="Bỏ đoạn lặp" onClick={clear}>
              <X size={14} />
            </button>
          )}
        </span>
      </div>
    </section>
  );
});

export default NoteVideo;

/** Liên kết trong ghi chú trỏ về đúng video đang xem và có mốc giờ? Trả về giây để nhảy tới. */
export function seekTargetOf(href: string, videoUrl: string | null | undefined): number | null {
  const id = youtubeId(videoUrl);
  if (!id || youtubeId(href) !== id) return null;
  return linkSeconds(href);
}
