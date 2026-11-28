/**
 * Nhận ra liên kết từ dịch vụ quen thuộc (QD-45): trả nhãn, tên gợi ý và màu nhận diện cho tường thẻ kiểu Padlet.
 */
export interface LinkSource {
  /** Tên dịch vụ, hiện trên thẻ ghi chú và dòng «Nguồn». */
  label: string;
  /** Tên gợi ý khi đường dẫn không có tên dễ đọc (vd …/document/d/<mã>/edit). */
  title: string;
  /** Màu nhấn nhận diện nguồn trên thẻ Liên kết kiểu Padlet. */
  color: string;
}

const GOOGLE_APPS: Record<string, LinkSource> = {
  document: { label: 'Google Docs', title: 'Tài liệu Google Docs', color: '#1a73e8' },
  spreadsheets: { label: 'Google Sheets', title: 'Bảng tính Google Sheets', color: '#0f9d58' },
  presentation: { label: 'Google Slides', title: 'Bản trình chiếu Google Slides', color: '#f4b400' },
  forms: { label: 'Google Forms', title: 'Biểu mẫu Google Forms', color: '#7c3aed' },
};

export function linkSource(raw: string | null | undefined): LinkSource | null {
  if (!raw) return null;
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`);
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase().replace(/^www\./, '');
  const first = u.pathname.split('/').filter(Boolean)[0] ?? '';
  if (/(^|\.)youtube(-nocookie)?\.com$/.test(host) || host === 'youtu.be') return { label: 'YouTube', title: 'Video YouTube', color: '#ea4335' };
  if (host === 'docs.google.com') return GOOGLE_APPS[first] ?? { label: 'Google Docs', title: 'Tài liệu Google', color: '#1a73e8' };
  if (host === 'drive.google.com') return { label: 'Google Drive', title: 'Tệp Google Drive', color: '#188038' };
  if (host === 'onedrive.live.com' || host === '1drv.ms' || host.endsWith('.sharepoint.com')) return { label: 'OneDrive', title: 'Tệp OneDrive', color: '#0078d4' };
  if (host === 'dropbox.com' || host.endsWith('.dropbox.com')) return { label: 'Dropbox', title: 'Tệp Dropbox', color: '#0061ff' };
  if (host === 'github.com') return { label: 'GitHub', title: first ? `${first} (GitHub)` : 'GitHub', color: '#334155' };
  if (host === 'figma.com' || host.endsWith('.figma.com')) return { label: 'Figma', title: 'Thiết kế Figma', color: '#a259ff' };
  if (host === 'canva.com' || host.endsWith('.canva.com')) return { label: 'Canva', title: 'Thiết kế Canva', color: '#00a6b2' };
  if (host === 'notion.so' || host.endsWith('.notion.site')) return { label: 'Notion', title: 'Trang Notion', color: '#475569' };
  return null;
}

/** Nhãn ngắn cho một tài liệu: tên dịch vụ nếu nhận ra (Google Docs, GitHub…), không thì Liên kết, hoặc Chưa có link. */
export function resourceLabel(url: string | null | undefined): string {
  return linkSource(url)?.label ?? (url ? 'Nguồn web' : 'Chưa có nguồn');
}

/** Màu nhận diện nguồn của đường dẫn (mặc định xanh ngọc cho web thường). */
export function resourceColor(url: string | null | undefined): string {
  return linkSource(url)?.color ?? '#0891b2';
}
