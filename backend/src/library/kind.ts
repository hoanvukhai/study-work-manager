/** Loại tài liệu trong Thư viện (plan/12 9.B): video (YouTube), tệp (có tệp đính kèm hoặc chưa có gì), liên kết web. */
export type LibraryKind = 'file' | 'video' | 'link';

const VIDEO_HOSTS = /^(?:(?:www|m|music)\.)?(?:youtube\.com|youtube-nocookie\.com)$|^youtu\.be$/i;

export function isVideoUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    return VIDEO_HOSTS.test(new URL(url).hostname);
  } catch {
    return false;
  }
}

/**
 * Link YouTube là video; không thì có tệp đính kèm là tệp; không thì có link là liên kết.
 * Tài liệu chưa có link lẫn tệp (vd chỉ ghi tên một cuốn sách) xếp vào «Tệp» để không rơi khỏi các tab.
 */
export function libraryKind(url: string | null | undefined, attachmentCount: number): LibraryKind {
  if (isVideoUrl(url)) return 'video';
  if (attachmentCount > 0) return 'file';
  if (url) return 'link';
  return 'file';
}
