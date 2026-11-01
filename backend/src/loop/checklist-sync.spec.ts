import { syncChecklistLine } from './spawn-text';

describe('syncChecklistLine (A1b)', () => {
  const desc = '## Lộ trình\n- [ ] Cài Docker\n- [ ] Viết Dockerfile\n- [x] Chạy thử';
  it('U-CL-04 tick và bỏ tick đúng dòng khớp, không động tới dòng khác', () => {
    expect(syncChecklistLine(desc, '- [ ] Viết Dockerfile', true)).toBe('## Lộ trình\n- [ ] Cài Docker\n- [x] Viết Dockerfile\n- [x] Chạy thử');
    expect(syncChecklistLine(desc, 'chạy thử', false)).toBe('## Lộ trình\n- [ ] Cài Docker\n- [ ] Viết Dockerfile\n- [ ] Chạy thử');
  });
  it('U-CL-05 không đổi khi đã đúng trạng thái, không khớp, hoặc khớp nhiều dòng', () => {
    expect(syncChecklistLine(desc, 'Chạy thử', true)).toBeNull();
    expect(syncChecklistLine(desc, 'Không có dòng này', true)).toBeNull();
    expect(syncChecklistLine('- [ ] Lặp\n- [ ] lặp', 'Lặp', true)).toBeNull();
    expect(syncChecklistLine(null, 'x', true)).toBeNull();
  });
});
