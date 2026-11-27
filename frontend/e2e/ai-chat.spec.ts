import { test, expect } from '@playwright/test';
import { client, newUser, signIn } from './helpers';

test.describe('Trợ lý AI — Ngăn chat thống nhất Ngoài & Trong', () => {
  test('P95 mở AI ở Tầng ngoài & Trong Không gian, stream SSE, trích nguồn, áp dụng Bản nháp việc và giữ phiên sau tải lại', async ({ page, request }) => {
    const u = await newUser(request);
    const api = client(request, u);
    const space = await api.post('/spaces', { name: 'Đồ án AI', icon: '🚀', color: '#4f46e5' });
    const note = await api.post('/objects', {
      type: 'NOTE',
      title: 'Ghi chú kiến trúc AI',
      body: 'Kiến trúc gồm lõi streaming SSE và thẻ bản nháp có duyệt.',
      spaceId: space.id,
    });

    await signIn(page, u);

    // Giả lập trạng thái AI bật + luồng SSE thật để kiểm toàn bộ trải nghiệm UI mà không tốn khóa API thật
    await page.route('**/api/v1/ai/status', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          enabled: true,
          provider: 'gemini',
          model: 'gemini-2.5-flash',
          dailyLimit: 30,
          usedToday: 2,
          remainingToday: 28,
        }),
      });
    });

    let callNum = 0;
    await page.route('**/api/v1/ai/chat/stream', async (route) => {
      callNum += 1;
      const body = route.request().postDataJSON();
      if (callNum === 1) {
        expect(body.scope).toBe('global');
        const sse = [
          `event: status\ndata: ${JSON.stringify({ stage: 'context', label: 'Đang tổng hợp dữ liệu toàn hệ thống…' })}\n\n`,
          `event: delta\ndata: ${JSON.stringify({ text: 'Tuần này bạn có **1 Không gian** đang hoạt động là «Đồ án AI».' })}\n\n`,
          `event: done\ndata: ${JSON.stringify({
            text: 'Tuần này bạn có **1 Không gian** đang hoạt động là «Đồ án AI».',
            draft: null,
            sources: [],
            remainingToday: 27,
          })}\n\n`,
        ].join('');
        await route.fulfill({ status: 200, contentType: 'text/event-stream; charset=utf-8', body: sse });
        return;
      }

      // Lượt 2: trong Không gian, trả về trích dẫn nguồn [1] + Bản nháp 2 việc
      expect(body.scope).toBe('space');
      expect(body.spaceId).toBe(space.id);
      const sse = [
        `event: meta\ndata: ${JSON.stringify({
          scope: 'space',
          scopeLabel: space.name,
          summaryLabel: 'Không gian «Đồ án AI»',
          sources: [{ ref: 1, id: note.id, type: 'NOTE', title: note.title, spaceId: space.id, spaceName: space.name }],
          activeSpaceId: space.id,
          activeSpaceName: space.name,
          decks: [],
        })}\n\n`,
        `event: delta\ndata: ${JSON.stringify({ text: 'Dựa trên ghi chú [1], mình đề xuất 2 việc để bạn triển khai ngay:' })}\n\n`,
        `event: done\ndata: ${JSON.stringify({
          text: 'Dựa trên ghi chú [1], mình đề xuất 2 việc để bạn triển khai ngay:',
          draft: {
            kind: 'tasks',
            items: [
              { title: 'Kiểm thử luồng SSE Trợ lý AI', priority: 'HIGH' },
              { title: 'Rà soát giao diện chế độ tối', priority: 'MEDIUM' },
            ],
          },
          sources: [{ ref: 1, id: note.id, type: 'NOTE', title: note.title, spaceId: space.id, spaceName: space.name }],
          remainingToday: 26,
        })}\n\n`,
      ].join('');
      await route.fulfill({ status: 200, contentType: 'text/event-stream; charset=utf-8', body: sse });
    });

    // 1. Tầng ngoài (Trang chủ): mở AI từ nút nổi góc trên-phải
    await page.setViewportSize({ width: 1366, height: 820 });
    await page.goto('/');
    const outsideTrigger = page.getByRole('button', { name: /Mở Trợ lý AI/i }).last();
    await expect(outsideTrigger).toBeVisible();
    await outsideTrigger.click();

    const panel = page.getByRole('complementary', { name: 'Trợ lý AI' });
    await expect(panel).toBeVisible();
    await expect(panel.getByText('Trợ lý Toàn hệ thống')).toBeVisible();
    await expect(panel.getByText('Còn 28/30 lượt hôm nay')).toBeVisible();

    // Bấm 1 gợi ý mở đầu ở Tầng ngoài
    await panel.getByRole('button', { name: /Nhận xét tiến độ tuần này/i }).click();
    await expect(panel.getByText(/1 Không gian/)).toBeVisible();
    await expect(panel.getByText('Còn 27/30 lượt hôm nay')).toBeVisible();

    // 2. Bấm vào Không gian «Đồ án AI» ngay từ Trang chủ (điều hướng SPA: ngăn AI vẫn giữ mở và phạm vi tự chuyển sang «Đồ án AI»)
    await page.getByText('Đồ án AI').first().click();
    await expect(panel).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Chọn phạm vi dữ liệu AI' })).toContainText('Đồ án AI');
    // Chuyển sang khu Công việc ngay trong Không gian để xem việc mới xuất hiện tức thì
    await page.getByRole('link', { name: 'Công việc' }).first().click();
    await expect(panel).toBeVisible();

    // Gửi câu hỏi tạo việc nháp
    const input = panel.getByRole('textbox', { name: 'Nhập câu hỏi cho Trợ lý AI' });
    await input.fill('Lập giúp tôi 2 việc từ ghi chú kiến trúc');
    await input.press('Enter');

    await expect(panel.getByText('Bản nháp 2 việc cần làm')).toBeVisible();
    await expect(panel.getByRole('button', { name: /Ghi chú kiến trúc AI/i })).toBeVisible();

    // Bấm Áp dụng → tạo việc thật vào CSDL và hiển thị ngay trên trang Công việc
    await panel.getByRole('button', { name: 'Thêm 2 việc' }).click();
    await expect(panel.getByText('Đã thêm 2 việc mới')).toBeVisible();
    await expect(page.getByText('Kiểm thử luồng SSE Trợ lý AI').first()).toBeVisible();

    // 3. Tải lại trang → đợi trang tải xong → mở lại AI bằng phím tắt Ctrl+J → phiên hội thoại vẫn còn nguyên
    await page.reload();
    await expect(page.getByRole('button', { name: /Mở Trợ lý AI/i }).first()).toBeVisible();
    await page.keyboard.press('Control+j');
    await expect(page.getByRole('complementary', { name: 'Trợ lý AI' })).toBeVisible();
    await expect(page.getByRole('complementary', { name: 'Trợ lý AI' }).getByText('Lập giúp tôi 2 việc từ ghi chú kiến trúc')).toBeVisible();
  });

  test('P96 trạng thái AI tắt (AI_PROVIDER=none) hiển thị gọn gàng, không lỗi và không còn nút chạm nhanh cũ ở Báo cáo', async ({ page, request }) => {
    const u = await newUser(request);
    await signIn(page, u);
    await page.route('**/api/v1/ai/status', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ enabled: false, provider: null, model: null, dailyLimit: 30, usedToday: 0, remainingToday: 0 }),
      });
    });

    await page.setViewportSize({ width: 1366, height: 820 });
    await page.goto('/reports');
    await expect(page.getByRole('button', { name: /Mở Trợ lý AI/i }).first()).toBeVisible();
    await expect(page.getByText('Tóm tắt tuần bằng AI')).toHaveCount(0);

    await page.keyboard.press('Control+j');
    const panel = page.getByRole('complementary', { name: 'Trợ lý AI' });
    await expect(panel).toBeVisible();
    await expect(panel.getByText('AI đang tắt trên máy chủ')).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Gửi câu hỏi' })).toBeDisabled();
  });

  test('P97 đính kèm tệp thật lên Backend, chip tách nhanh, sửa tay Bản nháp, nhớ Bản nháp ở lượt chat sau & nối vào Ghi chú đang mở', async ({ page, request }) => {
    const u = await newUser(request);
    const api = client(request, u);
    const space = await api.post('/spaces', { name: 'Học kỳ cuối', icon: '📚', color: '#2563eb' });
    const openNote = await api.post('/objects', {
      type: 'NOTE',
      title: 'Bài giảng Chương 1',
      body: 'Phần mở đầu đã ghi chép sẵn trên lớp.',
      spaceId: space.id,
    });

    await signIn(page, u);

    await page.route('**/api/v1/ai/status', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          enabled: true,
          provider: 'gemini',
          model: 'gemini-3.5-flash-lite',
          dailyLimit: 30,
          usedToday: 0,
          remainingToday: 30,
        }),
      });
    });

    let turn = 0;
    await page.route('**/api/v1/ai/chat/stream', async (route) => {
      turn += 1;
      const body = route.request().postDataJSON();

      if (turn === 1) {
        // Lượt 1: người dùng đính kèm tệp thật -> phải có attachmentIds từ POST /ai/attachments thật!
        const lastMsg = body.messages[body.messages.length - 1];
        expect(Array.isArray(lastMsg.attachmentIds)).toBe(true);
        expect(lastMsg.attachmentIds.length).toBe(1);

        const sse = [
          `event: meta\ndata: ${JSON.stringify({
            scope: 'space',
            scopeLabel: space.name,
            summaryLabel: 'Không gian «Học kỳ cuối»',
            sources: [],
            activeSpaceId: space.id,
            activeSpaceName: space.name,
            decks: [],
          })}\n\n`,
          `event: done\ndata: ${JSON.stringify({
            text: 'Mình đã đọc tệp đề cương và tách ra 2 đầu việc nháp:',
            draft: {
              kind: 'tasks',
              items: [
                { title: 'Nộp đề cương sơ bộ', priority: 'MEDIUM' },
                { title: 'Chuẩn bị slide bảo vệ', priority: 'HIGH' },
              ],
            },
            sources: [],
            remainingToday: 29,
          })}\n\n`,
        ].join('');
        await route.fulfill({ status: 200, contentType: 'text/event-stream; charset=utf-8', body: sse });
        return;
      }

      if (turn === 2) {
        // Lượt 2: kiểm tra lịch sử gửi lên có chứa <ban_nhap_hien_tai> kèm đúng tên người dùng vừa sửa tay!
        const assistantHistory = body.messages.find((m: any) => m.role === 'assistant');
        expect(assistantHistory.content).toContain('<ban_nhap_hien_tai>');
        expect(assistantHistory.content).toContain('Nộp đề cương bản chốt');

        const sse = [
          `event: meta\ndata: ${JSON.stringify({
            scope: 'space',
            scopeLabel: space.name,
            summaryLabel: 'Không gian «Học kỳ cuối»',
            sources: [],
            activeSpaceId: space.id,
            activeSpaceName: space.name,
            decks: [],
          })}\n\n`,
          `event: done\ndata: ${JSON.stringify({
            text: 'Đã cập nhật toàn bộ bản nháp sang ưu tiên Gấp theo ý bạn:',
            draft: {
              kind: 'tasks',
              items: [
                { title: 'Nộp đề cương bản chốt', priority: 'URGENT' },
                { title: 'Chuẩn bị slide bảo vệ', priority: 'URGENT' },
              ],
            },
            sources: [],
            remainingToday: 28,
          })}\n\n`,
        ].join('');
        await route.fulfill({ status: 200, contentType: 'text/event-stream; charset=utf-8', body: sse });
        return;
      }

      // Lượt 3: tạo bản nháp Ghi chú để chèn nối vào cuối Bài giảng Chương 1 đang mở
      const sse = [
        `event: meta\ndata: ${JSON.stringify({
          scope: 'space',
          scopeLabel: space.name,
          summaryLabel: 'Không gian «Học kỳ cuối»',
          sources: [],
          activeSpaceId: space.id,
          activeSpaceName: space.name,
          decks: [],
        })}\n\n`,
        `event: done\ndata: ${JSON.stringify({
          text: 'Mình đã soạn bản tóm tắt để bạn lưu hoặc chèn nối:',
          draft: {
            kind: 'note',
            title: 'Tổng kết từ tài liệu đính kèm',
            body: '- Ý cốt lõi số 1\n- Ý cốt lõi số 2',
          },
          sources: [],
          remainingToday: 27,
        })}\n\n`,
      ].join('');
      await route.fulfill({ status: 200, contentType: 'text/event-stream; charset=utf-8', body: sse });
    });

    await page.setViewportSize({ width: 1366, height: 820 });
    await page.goto(`/tasks?space=${space.id}`);
    await page.getByRole('button', { name: /Mở Trợ lý AI/i }).first().click();

    const panel = page.getByRole('complementary', { name: 'Trợ lý AI' });
    await expect(panel).toBeVisible();

    // 1. Tải tệp .md thật lên POST /api/v1/ai/attachments
    const fileInput = panel.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'de-cuong-do-an.md',
      mimeType: 'text/markdown',
      buffer: Buffer.from('# Đề cương\n1. Nộp đề cương sơ bộ\n2. Chuẩn bị slide bảo vệ', 'utf8'),
    });

    // Hiện chip tệp chờ gửi + 4 chip thao tác nhanh 1 chạm
    await expect(panel.getByText('de-cuong-do-an.md')).toBeVisible();
    const quickExtractBtn = panel.getByRole('button', { name: 'Tách Việc cần làm' });
    await expect(quickExtractBtn).toBeVisible();
    await quickExtractBtn.click();

    // 2. Bấm «Sửa tay» trên thẻ Bản nháp ở Lượt 1 -> sửa trực tiếp tên việc đầu tiên
    await expect(panel.getByText('Bản nháp 2 việc cần làm')).toBeVisible();
    await panel.getByRole('button', { name: 'Sửa tay bản nháp' }).click();
    await panel.getByLabel('Tên việc nháp 1').fill('Nộp đề cương bản chốt');
    await panel.getByRole('button', { name: 'Sửa tay bản nháp' }).click();
    await expect(panel.getByText('Nộp đề cương bản chốt')).toBeVisible();

    // 3. Nhắn AI sửa tiếp Bản nháp vừa tạo -> AI nhớ tên đã sửa tay, sinh Bản nháp mới và thu gọn Bản nháp cũ!
    const chatBox = panel.getByRole('textbox', { name: 'Nhập câu hỏi cho Trợ lý AI' });
    await chatBox.fill('Đổi hết sang ưu tiên Gấp giúp tôi');
    await chatBox.press('Enter');

    await expect(panel.getByText('Đã cập nhật ở bản nháp mới hơn bên dưới')).toBeVisible();
    await panel.getByRole('button', { name: 'Thêm 2 việc' }).click();
    await expect(panel.getByText('Đã thêm 2 việc mới')).toBeVisible();
    await expect(page.getByText('Nộp đề cương bản chốt').first()).toBeVisible();

    // 4. Mở ghi chú «Bài giảng Chương 1» -> tạo nháp Ghi chú -> Xem & sửa -> Nối vào bài đang mở
    await page.goto(`/notes/${openNote.id}?space=${space.id}`);
    await page.getByRole('button', { name: /Mở Trợ lý AI/i }).first().click();
    await expect(panel).toBeVisible();
    await chatBox.fill('Tóm tắt thành ghi chú');
    await chatBox.press('Enter');

    await expect(panel.getByText('Bản nháp Ghi chú mới')).toBeVisible();
    await panel.getByRole('button', { name: 'Xem và chỉnh sửa ghi chú nháp' }).click();
    const noteModal = page.getByRole('dialog', { name: /Xem & chỉnh sửa Ghi chú nháp/ });
    await expect(noteModal).toBeVisible();
    await noteModal.getByRole('textbox').first().fill('Tổng kết Chương 1 bổ sung');
    await noteModal.getByRole('button', { name: 'Xong' }).click();

    await panel.getByRole('radio', { name: /Nối vào bài đang mở/ }).click();
    await panel.getByRole('button', { name: 'Chèn nối vào bài đang mở' }).click();
    await expect(panel.getByText(/Đã chèn nối vào cuối/)).toBeVisible();

    const updatedNote = await api.get(`/objects/${openNote.id}`);
    expect(updatedNote.body).toContain('Phần mở đầu đã ghi chép sẵn trên lớp.');
    expect(updatedNote.body).toContain('Tổng kết Chương 1 bổ sung');
    expect(updatedNote.body).toContain('Ý cốt lõi số 1');
  });
});
