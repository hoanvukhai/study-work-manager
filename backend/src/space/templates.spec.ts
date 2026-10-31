import { SPACE_TEMPLATES, findTemplate } from './templates';
import { wouldCreateCycle } from '../planning/graph';

describe('Mẫu Không gian (dữ liệu dựng sẵn)', () => {
  it.each(SPACE_TEMPLATES.map((t) => [t.id, t] as const))('mẫu "%s": khoá mục không trùng, tiêu đề không rỗng, màu hợp lệ', (_id, t) => {
    const keys = t.items.map((i) => i.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const item of t.items) {
      expect(item.title.trim().length).toBeGreaterThan(0);
      expect(item.title.length).toBeLessThanOrEqual(255);
    }
    expect(t.name.length).toBeLessThanOrEqual(100);
    expect(t.color).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it.each(SPACE_TEMPLATES.map((t) => [t.id, t] as const))('mẫu "%s": phụ thuộc chỉ giữa các Task có thật và không tạo vòng', (_id, t) => {
    const tasks = new Set(t.items.filter((i) => i.type === 'TASK').map((i) => i.key));
    const edges: { from: string; to: string }[] = [];
    for (const [a, b] of t.dependencies) {
      expect(tasks.has(a)).toBe(true);
      expect(tasks.has(b)).toBe(true);
      expect(wouldCreateCycle(edges, a, b)).toBe(false);
      edges.push({ from: a, to: b });
    }
  });

  it('id mẫu duy nhất và tra cứu được', () => {
    const ids = SPACE_TEMPLATES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(findTemplate('project')?.name).toBe('Đồ án / Dự án');
    expect(findTemplate('khong-co')).toBeUndefined();
  });
});

describe('Mẫu "Học một kỹ năng mới" (vòng Tri–Hành)', () => {
  const skill = findTemplate('skill')!;
  it('U-TP-01 tồn tại, bật nhắc đúc kết, việc sinh từ ghi chú có trong mẫu và khớp đoạn trích', () => {
    expect(skill).toBeDefined();
    expect(skill.settings?.enableReflect).toBe(true);
    const keys = new Set(skill.items.map((i) => i.key));
    const spawned = skill.items.filter((i) => i.spawnedFrom);
    expect(spawned).toHaveLength(3);
    const roadmap = skill.items.find((i) => i.key === 'roadmap')!;
    for (const item of spawned) {
      expect(keys.has(item.spawnedFrom!)).toBe(true);
      expect(item.excerpt).toBe(`- [ ] ${item.title}`);
      // đoạn trích phải xuất hiện thật trong ghi chú lộ trình (để A1 khớp được từng dòng)
      expect(roadmap.description).toContain(item.excerpt!);
    }
  });
  it('các mẫu cũ cũng bật nhắc đúc kết', () => {
    for (const id of ['course', 'project', 'freelance']) expect(findTemplate(id)?.settings?.enableReflect).toBe(true);
  });
});
