/** Tải một ghi chú về máy (G-6): tệp `.md` và bản in gọn. */

/** Tên tệp an toàn từ tiêu đề: bỏ ký tự cấm, gọn khoảng trắng, tối đa 80 ký tự. */
export function noteFileName(title: string, ext = 'md'): string {
  const base = title.replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Ghi chú';
  return `${base}.${ext}`;
}

/** Nội dung tệp `.md`: tiêu đề là dòng `#` đầu tiên, rồi nội dung; các đường dẫn nguồn (nếu có) ở cuối tệp. */
export function noteMarkdown(title: string, body: string, sources?: string | string[] | null): string {
  const parts = [`# ${title.trim() || 'Ghi chú'}`, body.trim()];
  const list = Array.isArray(sources) ? sources.filter(Boolean) : sources ? [sources] : [];
  if (list.length === 1) {
    parts.push(`Nguồn: ${list[0]}`);
  } else if (list.length > 1) {
    parts.push(`Nguồn:\n${list.map((u) => `- ${u}`).join('\n')}`);
  }
  return `${parts.filter(Boolean).join('\n\n')}\n`;
}

export function downloadText(name: string, text: string, mime = 'text/markdown;charset=utf-8') {
  const a = document.createElement('a');
  const href = URL.createObjectURL(new Blob([text], { type: mime }));
  a.href = href;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Bản in gọn: mở cửa sổ chỉ có tiêu đề và nội dung (HTML của trình soạn) rồi gọi hộp thoại in. */
export function printNote(title: string, html: string): boolean {
  const w = window.open('', '_blank', 'width=800,height=900');
  if (!w) return false;
  w.document.write(
    `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
body{font:14px/1.6 system-ui,sans-serif;max-width:720px;margin:24px auto;padding:0 16px;color:#111}
h1{font-size:24px}pre{background:#f3f3f3;padding:10px;border-radius:6px;white-space:pre-wrap}code{font-family:ui-monospace,monospace}
blockquote{margin:0;padding-left:12px;border-left:3px solid #ccc;color:#555}ul[data-type="taskList"]{list-style:none;padding-left:4px}
</style></head><body><h1>${esc(title)}</h1>${html}</body></html>`,
  );
  w.document.close();
  w.focus();
  w.print();
  return true;
}
