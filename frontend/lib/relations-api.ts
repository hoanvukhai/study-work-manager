import { apiRequest } from './api';

/** Các loại liên kết cũ và PARENT_OF đã bỏ; chỉ còn RELATES_TO. */
export type RelationType = 'RELATES_TO';

export const RELATION_LABELS: Record<RelationType, string> = {
  RELATES_TO: 'Liên quan đến',
};

export interface RelatedObjectSummary {
  id: string;
  type: 'TASK' | 'NOTE' | 'EVENT' | 'DECK';
  title: string;
  url?: string | null;
  metadata?: Record<string, unknown> | null;
  status: string;
  priority: string;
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
