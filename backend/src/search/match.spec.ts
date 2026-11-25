import { stripMarkdown } from '../common/text';
import { buildSnippet, fold, scoreText } from './match';

describe('search/match', () => {
  it('U-SR-01 tìm không dấu và không phân biệt hoa thường cho tiếng Việt', () => {
    expect(scoreText('Giáo trình Giải tích', '', 'giao trinh')).toEqual({ score: 4 });
    expect(scoreText('Đồ án tốt nghiệp', '', 'DO AN')).toEqual({ score: 4 });
    expect(scoreText('Ôn tập Toán rời rạc', '', 'sinh hoc')).toBeNull();
  });

  it('U-SR-02 thứ tự điểm: bắt đầu tên (4) > từ trong tên (3) > chứa trong tên (2) > chỉ có ở nội dung (1)', () => {
    const s4 = scoreText('Docker căn bản', '', 'docker')!.score;
    const s3 = scoreText('Học Docker nâng cao', '', 'docker')!.score;
    const s2 = scoreText('Ghi chú vềmyDocker', '', 'docker')!.score;
    const s1 = scoreText('Ghi chú máy ảo', 'Hôm nay thực hành Docker với compose', 'docker')!.score;

    expect(s4).toBeGreaterThan(s3);
    expect(s3).toBeGreaterThan(s2);
    expect(s2).toBeGreaterThan(s1);
    expect([s4, s3, s2, s1]).toEqual([4, 3, 2, 1]);
  });

  it('U-SR-03 cắt đoạn trích giữ nguyên dấu (cả dựng sẵn NFC và tổ hợp NFD) và bỏ ký hiệu Markdown', () => {
    const prefix = 'Phần mở đầu rất dài '.repeat(5);
    const nfdPhrase = 'Gia\u0301o tri\u0300nh \u0110a\u0323i so\u0302\u0301 tuye\u0302\u0301n ti\u0301nh';
    const rawMd = `## Chương 1\n- [ ] **Đọc** ${prefix}${nfdPhrase} cùng nhiều bài tập ôn tập cuối kỳ khá dài phía sau nữa.`;
    const plain = stripMarkdown(rawMd);

    const match = scoreText('Tài liệu học kỳ', plain, 'giao trinh dai so');
    expect(match).not.toBeNull();
    expect(match!.score).toBe(1);
    expect(match!.snippet).toBeDefined();
    expect(match!.snippet!.startsWith('…')).toBe(true);
    expect(match!.snippet!.endsWith('…')).toBe(true);
    expect(match!.snippet!).toContain(nfdPhrase);
    expect(match!.snippet!).not.toContain('**');
    expect(match!.snippet!).not.toContain('##');

    // Khớp ngắn không dư dấu …
    expect(buildSnippet('Ôn tập tiếng Việt', fold('tieng viet'), 60)).toBe('Ôn tập tiếng Việt');
  });

  it('U-SR-04 an toàn với ký tự đặc biệt thường dùng trong ghi chú kỹ thuật', () => {
    for (const q of ['c++', '(v1.0)', '[a-z]?', '$100', '.*+?']) {
      expect(() => scoreText(`Ghi chú ${q} test`, `Nội dung có ${q} ở đây`, q)).not.toThrow();
      const res = scoreText('Ghi chú khác', `Đoạn có ${q} cần tìm`, q);
      expect(res?.score).toBe(1);
      expect(res?.snippet).toContain(q);
    }
  });
});
