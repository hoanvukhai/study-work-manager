import { apiRequest } from './api';
import type { ObjectType, TaskStatus } from './objects-api';
import type { RelationType } from './relations-api';

export interface GraphNode {
  id: string;
  type: ObjectType;
  title: string;
  status: TaskStatus | null;
  spaceIds: string[];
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
export function getKnowledgeGraph(spaceId?: string, types?: ObjectType[]): Promise<GraphResponse> {
  const q = new URLSearchParams();
  if (spaceId) q.set('spaceId', spaceId);
  if (types?.length) q.set('types', types.join(','));
  return apiRequest<GraphResponse>(`/knowledge/graph${q.toString() ? `?${q}` : ''}`);
}
