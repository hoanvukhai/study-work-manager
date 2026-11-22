/** multer đọc tên tệp theo latin1; tên tiếng Việt phải giải mã lại thành UTF-8. */
export function fixMulterName(name: string): string {
  try {
    const fixed = Buffer.from(name, 'latin1').toString('utf8');
    return fixed.includes('�') ? name : fixed;
  } catch {
    return name;
  }
}
