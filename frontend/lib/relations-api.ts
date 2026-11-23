import { apiRequest } from './api';

/** Ba loại cuối là liên kết cũ của phiên bản trước: vẫn hiển thị nếu dữ liệu còn, nhưng không tạo mới được. */
/** «Đang chờ» (DEPENDS_ON) đã bỏ (QD-48). */
export type RelationType = 'RELATES_TO' | 'REFERENCES' | 'PARENT_OF' | 'SPAWNED_FROM' | 'LEARNED_FROM' | 'LEARN_FOR';

export const RELATION_LABELS: Record<RelationType, string> = {
  RELATES_TO: 'Liên quan đến',
  REFERENCES: 'Tham chiếu tài liệu',
  PARENT_OF: 'Mốc của', // chỉ còn từ Mốc tới việc (QD-46)
  SPAWNED_FROM: 'Sinh từ (cũ)',
  LEARNED_FROM: 'Rút ra từ (cũ)',
  LEARN_FOR: 'Học để làm (cũ)',
};

export interface RelatedObjectSummary {
  id: string;
  type: 'TASK' | 'NOTE' | 'EVENT' | 'REFERENCE' | 'DECK';
  title: string;
  status: string;
  priority: string;
  description: string | null;
  dueDate: string | null;
  /** Sự kiện (QD-63): giờ bắt đầu, kết thúc để hiện trên chip ở trang ghi chú. */
  startAt?: string | null;
  endAt?: string | null;
}

export interface ObjectRelationItem {
  id: string;
  fromObjectId: string;
  toObjectId: string;
  relationType: RelationType;
  /** true = sinh tự động từ [[Tiêu đề]] trong nội dung */
  auto?: boolean;
  /** Đoạn trích (Sinh từ) hoặc nhãn "vì sao nối" do người dùng ghi. */
  label?: string | null;
  createdAt: string;
  fromObject?: RelatedObjectSummary;
  toObject?: RelatedObjectSummary;
}

export interface ObjectRelationsResponse {
  objectId: string;
  outgoing: ObjectRelationItem[];
  incoming: ObjectRelationItem[];
}

export interface CreateRelationPayload {
  fromObjectId: string;
  toObjectId: string;
  relationType: RelationType;
  label?: string;
}

export async function getObjectRelations(objectId: string): Promise<ObjectRelationsResponse> {
  return apiRequest<ObjectRelationsResponse>(`/relations/object/${objectId}`);
}

export async function createRelation(payload: CreateRelationPayload): Promise<ObjectRelationItem> {
  return apiRequest<ObjectRelationItem>('/relations', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deleteRelation(id: string): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/relations/${id}`, {
    method: 'DELETE',
  });
}

export async function updateRelationLabel(id: string, label: string | null): Promise<ObjectRelationItem> {
  return apiRequest<ObjectRelationItem>(`/relations/${id}`, { method: 'PATCH', body: JSON.stringify({ label }) });
}
