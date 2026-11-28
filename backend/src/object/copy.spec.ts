import { copyTitle, uncheckSteps, COPY_SUFFIX } from './copy';

describe('Tạo bản sao (QD-47)', () => {
  it('cùng Không gian thì thêm «(bản sao)», khác Không gian thì giữ tên; không vượt 255 ký tự', () => {
    expect(copyTitle('Nộp báo cáo tuần', true)).toBe('Nộp báo cáo tuần (bản sao)');
    expect(copyTitle('Nộp báo cáo tuần', false)).toBe('Nộp báo cáo tuần');
    const long = 'a'.repeat(255);
    const t = copyTitle(long, true);
    expect(t).toHaveLength(255);
    expect(t.endsWith(COPY_SUFFIX)).toBe(true);
  });

  it('bỏ hết tick của các bước, giữ chữ khác và phần trong khối mã', () => {
    const src = 'Mô tả [x] không phải bước\n\n- [x] Một\n- [ ] Hai\n  * [X] Con\n1. [x] Ba\n```\n- [x] trong mã\n```';
    expect(uncheckSteps(src)).toBe('Mô tả [x] không phải bước\n\n- [ ] Một\n- [ ] Hai\n  * [ ] Con\n1. [ ] Ba\n```\n- [x] trong mã\n```');
    expect(uncheckSteps(null)).toBeNull();
    expect(uncheckSteps('')).toBe('');
  });
});
