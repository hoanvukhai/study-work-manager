/**
 * Nhận ra liên kết từ dịch vụ quen thuộc (QD-45): tệp để ở Google Drive, OneDrive… rồi dán liên kết làm nguồn của ghi chú (QD-61),
 * app chỉ cần biết liên kết đó là gì để đặt tên gợi ý và hiện nhãn cho dễ nhìn.
 */
export interface LinkSource {
  /** Tên dịch vụ, hiện trên thẻ ghi chú và dòng «Nguồn». */
  label: string;
  /** Tên gợi ý khi đường dẫn không có tên dễ đọc (vd …/document/d/<mã>/edit). */
  title: string;
}

const GOOGLE_APPS: Record<string, LinkSource> = {
  document: { label: 'Google Docs', title: 'Tài liệu Google Docs' },
  spreadsheets: { label: 'Google Sheets', title: 'Bảng tính Google Sheets' },
  presentation: { label: 'Google Slides', title: 'Bản trình chiếu Google Slides' },
  forms: { label: 'Google Forms', title: 'Biểu mẫu Google Forms' },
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
  if (/(^|\.)youtube(-nocookie)?\.com$/.test(host) || host === 'youtu.be') return { label: 'YouTube', title: 'Video YouTube' };
  if (host === 'docs.google.com') return GOOGLE_APPS[first] ?? { label: 'Google Docs', title: 'Tài liệu Google' };
  if (host === 'drive.google.com') return { label: 'Google Drive', title: 'Tệp Google Drive' };
  if (host === 'onedrive.live.com' || host === '1drv.ms' || host.endsWith('.sharepoint.com')) return { label: 'OneDrive', title: 'Tệp OneDrive' };
  if (host === 'dropbox.com' || host.endsWith('.dropbox.com')) return { label: 'Dropbox', title: 'Tệp Dropbox' };
  if (host === 'github.com') return { label: 'GitHub', title: first ? `${first} (GitHub)` : 'GitHub' };
  return null;
}

/** Nhãn ngắn cho một tài liệu: tên dịch vụ nếu nhận ra (Google Docs, YouTube…), không thì Liên kết, hoặc Chưa có link. */
export function resourceLabel(url: string | null | undefined): string {
  return linkSource(url)?.label ?? (url ? 'Liên kết' : 'Chưa có link');
}
