/** Hỗ trợ video YouTube trong ghi chú (#3): lấy mã video, đổi giây ↔ «m:ss», tạo và đọc liên kết mốc thời gian. */

/** Mã video từ liên kết YouTube (watch?v=, youtu.be/, embed/, shorts/, live/); không phải YouTube thì null. */
export function youtubeId(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`);
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase().replace(/^www\.|^m\./, '');
  let id: string | null = null;
  if (host === 'youtu.be') id = u.pathname.split('/').filter(Boolean)[0] ?? null;
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const [first, second] = u.pathname.split('/').filter(Boolean);
    if (first === 'watch') id = u.searchParams.get('v');
    else if (['embed', 'shorts', 'live', 'v'].includes(first ?? '')) id = second ?? null;
  }
  return id && /^[\w-]{6,20}$/.test(id) ? id : null;
}

/** Giây → «m:ss» hoặc «h:mm:ss». */
export function formatTime(total: number): string {
  const s = Math.max(0, Math.floor(total));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** Liên kết mở video tại giây `t`. */
export function timeLink(id: string, t: number): string {
  return `https://youtu.be/${id}?t=${Math.max(0, Math.floor(t))}`;
}

/** Giây trong tham số `t` / `start` của liên kết («90», «1m30s», «1h2m3s»); không có thì null. */
export function linkSeconds(raw: string): number | null {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  const t = u.searchParams.get('t') ?? u.searchParams.get('start');
  if (!t) return null;
  if (/^\d+$/.test(t)) return Number(t);
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(t);
  if (!m || !(m[1] || m[2] || m[3])) return null;
  return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
}

/** Tên video qua oEmbed của YouTube (trình duyệt gọi thẳng); lỗi mạng, video riêng tư… thì null. */
export async function fetchVideoTitle(url: string, signal?: AbortSignal): Promise<string | null> {
  try {
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`, { signal });
    if (!r.ok) return null;
    const j = (await r.json()) as { title?: unknown };
    return typeof j.title === 'string' && j.title.trim() ? j.title.trim().slice(0, 255) : null;
  } catch {
    return null;
  }
}
