import { createObject, type AppObject } from './objects-api';
import { createRelation } from './relations-api';

/**
 * "Ghi chú buổi này" (spec/10 §7.8): tạo ghi chú cùng Không gian và môn với buổi học rồi nối với buổi đó.
 * Lỗi khi nối (ví dụ buổi học của người khác tạo) không làm mất ghi chú.
 */
export async function createSessionNote(event: AppObject): Promise<AppObject> {
  const meta = (event.metadata ?? {}) as { sessionNo?: number };
  const d = event.startAt ? new Date(event.startAt) : new Date();
  const when = `${d.getDate()}/${d.getMonth() + 1}`;
  const title = `${event.title} · ${meta.sessionNo ? `buổi ${meta.sessionNo}` : when}`;
  const note = await createObject({
    type: 'NOTE',
    title: title.slice(0, 255),
    description: `# ${title}\n\n`,
    ...(event.spaceObjects?.[0] && { spaceId: event.spaceObjects[0].spaceId }),
    ...(event.courseId && { courseId: event.courseId }),
  });
  try {
    await createRelation({ fromObjectId: note.id, toObjectId: event.id, relationType: 'RELATES_TO' });
  } catch {
    /* bỏ qua */
  }
  return note;
}
