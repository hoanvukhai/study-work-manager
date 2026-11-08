import { ObjectKind, Prisma } from '@prisma/client';

/**
 * Loại các `kind` khỏi truy vấn. Không dùng `{ kind: { not: X } }` vì SQL loại luôn dòng có kind NULL
 * (spec/10 DR9), nên phải viết rõ `kind IS NULL OR kind <> X`.
 */
export function withoutKinds(...kinds: ObjectKind[]): Prisma.ObjectWhereInput {
  return { OR: [{ kind: null }, { kind: { notIn: kinds } }] };
}

export const NOT_MILESTONE = withoutKinds(ObjectKind.MILESTONE);
export const NOT_CLASS = withoutKinds(ObjectKind.CLASS);
export const NOT_MILESTONE_OR_CLASS = withoutKinds(ObjectKind.MILESTONE, ObjectKind.CLASS);
