/**
 * Loại tài liệu trong Thư viện (plan/12 9.B): video (YouTube), liên kết web, hoặc khác (chưa có link, vd ghi tên một cuốn sách giấy).
 * Không còn loại «tệp» vì app không nhận tải tệp lên (QD-45): tệp để ở Google Drive, OneDrive… rồi dán liên kết.
 */
export type LibraryKind = 'video' | 'link' | 'other';

const VIDEO_HOSTS = /^(?:(?:www|m|music)\.)?(?:youtube\.com|youtube-nocookie\.com)$|^youtu\.be$/i;

export function isVideoUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    return VIDEO_HOSTS.test(new URL(url).hostname);
  } catch {
    return false;
  }
}

/** Link YouTube là video; link khác là liên kết; chưa có link là «khác». */
export function libraryKind(url: string | null | undefined): LibraryKind {
  if (isVideoUrl(url)) return 'video';
  if (url) return 'link';
  return 'other';
}
