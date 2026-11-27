import { apiRequest } from './api';
import type { ObjectType, TaskStatus } from './objects-api';
import type { RelationType } from './relations-api';

export interface GraphNode {
  id: string;
  type: ObjectType;
  /** Phân loại con của NOTE: `link` (liên kết), `diagram` (sơ đồ), hoặc `null` (ghi chú chữ). */
  kind?: 'link' | 'diagram' | null;
  title: string;
  /** Đoạn trích ngắn hoặc tóm tắt nhánh sơ đồ cho chế độ Bảng thẻ (Canvas). */
  excerpt?: string | null;
  url?: string | null;
  sourceCount?: number;
  status: TaskStatus | null;
  /** Hạn của việc, giờ bắt đầu của sự kiện (khung bên phải của Bản đồ, QD-65). */
  dueDate?: string | null;
  startAt?: string | null;
  spaceIds: string[];
  /** Vị trí đã lưu trên Bản đồ (QD-59); null: chưa có, bản đồ tự đặt rồi lưu. */
  x: number | null;
  y: number | null;
}

export interface GraphEdge {
  id: string;
  from: string;
  to: string;
  relationType: RelationType;
  auto: boolean;
}

export interface GraphResponse {
  truncated: boolean;
  nodes: GraphNode[];
  edges: GraphEdge[];
}

/** `types`: các loại mục lên bản đồ (khu Bản đồ: ghi chú và việc, QD-58). Bỏ trống: mọi loại. */
export function getKnowledgeGraph(spaceId?: string, types?: ObjectType[], includeId?: string): Promise<GraphResponse> {
  const q = new URLSearchParams();
  if (spaceId) q.set('spaceId', spaceId);
  if (types?.length) q.set('types', types.join(','));
  // Mục đang nối (QD-78): luôn có trên bản đồ, kể cả việc đã huỷ, khối giờ, lần cũ của sự kiện lặp
  if (includeId) q.set('includeId', includeId);
  return apiRequest<GraphResponse>(`/knowledge/graph${q.toString() ? `?${q}` : ''}`);
}

export interface MapPosition {
  id: string;
  x: number;
  y: number;
}

/** Lưu vị trí các mục trên Bản đồ (QD-59): chấm vừa kéo, mục mới tự đặt, hoặc cả bản đồ khi «Xếp lại». */
export function saveMapPositions(positions: MapPosition[]): Promise<{ saved: number }> {
  return apiRequest<{ saved: number }>('/knowledge/positions', { method: 'PUT', body: JSON.stringify({ positions }) });
}
