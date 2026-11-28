/** Bỏ dấu tiếng Việt, chữ thường: để tìm «chuong» ra «Chương». */
export const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
