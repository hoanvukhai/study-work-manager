import { TaskStatus } from '@prisma/client';
import { addError, ColumnLike, deleteError, DEFAULT_COLUMNS, effectiveColumnId, MAX_PROGRESS_COLUMNS, nameError, normalizeName, renameError, reorderPositions, sortColumns } from './columns';

const col = (id: string, group: TaskStatus, position = 0, name = id): ColumnLike => ({ id, name, group, position });
// Bộ cột của Không gian Đồ án: thêm «Chờ thầy xem» vào nhóm Đang làm
const cols: ColumnLike[] = [
  col('xong', 'DONE', 0, 'Xong'),
  col('cho', 'IN_PROGRESS', 1, 'Chờ thầy xem'),
  col('huy', 'CANCELLED', 0, 'Đã huỷ'),
  col('can', 'TODO', 0, 'Cần làm'),
  col('dang', 'IN_PROGRESS', 0, 'Đang viết'),
];

describe('Cột trạng thái tự đặt (QD-49)', () => {
  it('U-CL-01 bốn cột mặc định theo đúng thứ tự nhóm', () => {
    expect(DEFAULT_COLUMNS.map((c) => `${c.group}:${c.name}`)).toEqual(['TODO:Cần làm', 'IN_PROGRESS:Đang làm', 'DONE:Xong', 'CANCELLED:Đã huỷ']);
  });

  it('U-CL-02 sắp theo nhóm rồi thứ tự trong nhóm', () => {
    expect(sortColumns(cols).map((c) => c.id)).toEqual(['can', 'dang', 'cho', 'xong', 'huy']);
  });

  it('U-CL-03 việc chưa chọn cột nằm ở cột đầu của nhóm; cột không còn thì cũng về cột đầu', () => {
    expect(effectiveColumnId({ status: 'IN_PROGRESS', columnId: null }, cols)).toBe('dang');
    expect(effectiveColumnId({ status: 'IN_PROGRESS', columnId: 'cho' }, cols)).toBe('cho');
    expect(effectiveColumnId({ status: 'DONE', columnId: 'da-xoa' }, cols)).toBe('xong');
    expect(effectiveColumnId({ status: null, columnId: null }, cols)).toBeNull();
  });

  it('U-CL-04 tên: bỏ khoảng trắng thừa, không trống, tối đa 40 ký tự, không trùng (không phân biệt hoa thường)', () => {
    expect(normalizeName('  Chờ   thầy  ')).toBe('Chờ thầy');
    expect(nameError('', cols)).toContain('không được để trống');
    expect(nameError('a'.repeat(41), cols)).toContain('tối đa 40');
    expect(nameError('chờ THẦY xem', cols)).toBe('Đã có cột tên «Chờ thầy xem»');
    expect(nameError('Chờ thầy xem', cols, 'cho')).toBeNull(); // đổi tên chính nó
    expect(nameError('Đang sửa', cols)).toBeNull();
  });

  it('U-CL-05 thêm cột (QD-51): chỉ vào nhóm Đang làm, tối đa 6 cột Đang làm', () => {
    expect(addError('IN_PROGRESS', cols)).toBeNull();
    for (const g of ['TODO', 'DONE', 'CANCELLED'] as TaskStatus[]) expect(addError(g, cols)).toBe('Chỉ thêm được cột vào nhóm Đang làm');
    const full = [...cols.filter((c) => c.group !== 'IN_PROGRESS'), ...Array.from({ length: MAX_PROGRESS_COLUMNS }, (_, i) => col(`p${i}`, 'IN_PROGRESS', i))];
    expect(addError('IN_PROGRESS', full)).toBe('Nhóm Đang làm tối đa 6 cột');
  });

  it('U-CL-06 xoá cột (QD-51): chỉ cột Đang làm, không xoá cột Đang làm cuối cùng', () => {
    expect(deleteError(cols.find((c) => c.id === 'cho')!, cols)).toBeNull();
    expect(deleteError(cols.find((c) => c.id === 'can')!, cols)).toBe('Chỉ xoá được cột trong nhóm Đang làm');
    expect(deleteError(cols.find((c) => c.id === 'huy')!, cols)).toBe('Chỉ xoá được cột trong nhóm Đang làm');
    const one = cols.filter((c) => c.id !== 'cho');
    expect(deleteError(one.find((c) => c.id === 'dang')!, one)).toBe('Nhóm «Đang làm» phải còn ít nhất một cột');
  });

  it('U-CL-08 đổi tên (QD-51): chỉ cột Đang làm; Cần làm, Xong, Đã huỷ giữ tên cố định', () => {
    expect(renameError(cols.find((c) => c.id === 'dang')!)).toBeNull();
    for (const id of ['can', 'xong', 'huy']) expect(renameError(cols.find((c) => c.id === id)!)).toBe('Chỉ đổi tên được cột trong nhóm Đang làm');
  });

  it('U-CL-07 xếp lại: đủ và đúng các cột; thứ tự trong nhóm theo danh sách, cột không đổi nhóm', () => {
    const plan = reorderPositions(cols, ['can', 'cho', 'dang', 'xong', 'huy']);
    expect(plan).toBeInstanceOf(Map);
    const m = plan as Map<string, number>;
    expect([m.get('cho'), m.get('dang'), m.get('can'), m.get('xong')]).toEqual([0, 1, 0, 0]);
    expect(reorderPositions(cols, ['can', 'cho'])).toContain('không khớp');
    expect(reorderPositions(cols, ['can', 'cho', 'dang', 'xong', 'xong'])).toContain('không khớp');
    expect(reorderPositions(cols, ['can', 'cho', 'dang', 'xong', 'la'])).toContain('không khớp');
  });
});
