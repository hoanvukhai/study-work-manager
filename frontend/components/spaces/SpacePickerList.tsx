'use client';

import React, { useMemo, useState } from 'react';
import { Check, Folder, Pin, Search, X } from 'lucide-react';
import { usePinnedSpaces } from '@/lib/pinned-spaces';
import { fold } from '@/lib/text';
import styles from './SpacePickerList.module.css';

export interface SpacePickItem {
  id: string;
  name: string;
  icon?: string | null;
}

interface Props {
  spaces: SpacePickItem[];
  /** Nếu truyền (VD: Tạo bản sao), giữ Không gian này ở dòng đầu tiên trước cả nhóm Đã ghim. */
  pinFirstId?: string;
  /** Không gian đang được chọn (dùng cho bộ lọc: hiện dấu ✓). */
  selectedId?: string;
  /** Dòng «Mọi Không gian» ở đầu danh sách (dùng cho bộ lọc). */
  allOption?: {
    label: string;
    active: boolean;
    onSelect: () => void;
  };
  /** Tiền tố cho aria-label của từng dòng, ví dụ «Chuyển sang» → `Chuyển sang «Tên»`. */
  ariaLabelPrefix?: string;
  /** Chữ phụ mờ bên phải từng dòng (VD: «đang ở đây»). */
  hintFor?: (space: SpacePickItem) => string | undefined;
  /** Ngưỡng số lượng Không gian để tự động hiện ô tìm nhanh (mặc định ≥ 6). */
  searchThreshold?: number;
  emptyText?: string;
  autoFocusSearch?: boolean;
  onSelect: (space: SpacePickItem) => void;
}

/**
 * Danh sách chọn Không gian chuẩn dùng chung toàn hệ thống:
 * - Tự đưa các Không gian Đã ghim lên đầu để thao tác hằng ngày chỉ 1 chạm.
 * - Khung cuộn gọn (~6 dòng), không bao giờ tràn dài khỏi màn hình.
 * - Khi có từ `searchThreshold` (mặc định 6) Không gian trở lên: tự hiện ô tìm tiếng Việt không dấu, Enter chọn ngay dòng đầu.
 */
export default function SpacePickerList({
  spaces,
  pinFirstId,
  selectedId,
  allOption,
  ariaLabelPrefix,
  hintFor,
  searchThreshold = 6,
  emptyText = 'Chưa có Không gian nào khác',
  autoFocusSearch = true,
  onSelect,
}: Props) {
  const [q, setQ] = useState('');
  const pins = usePinnedSpaces();
  const pinnedSet = useMemo(() => new Set(pins.ids), [pins.ids]);

  const totalCount = spaces.length + (allOption ? 1 : 0);
  const showSearch = totalCount >= searchThreshold;
  const needle = fold(q.trim());

  const sorted = useMemo(() => {
    const rank = (s: SpacePickItem) => {
      if (pinFirstId && s.id === pinFirstId) return 0;
      if (pinnedSet.has(s.id)) return 1;
      return 2;
    };
    return [...spaces]
      .filter((s) => !needle || fold(s.name).includes(needle))
      .sort((a, b) => rank(a) - rank(b));
  }, [spaces, pinFirstId, pinnedSet, needle]);

  const showAllOpt = allOption && (!needle || fold(allOption.label).includes(needle));

  return (
    <div className={styles.root}>
      {showSearch && (
        <div className={styles.searchWrap}>
          <Search size={13} className={styles.searchIcon} aria-hidden="true" />
          <input
            autoFocus={autoFocusSearch}
            type="text"
            className={styles.searchInput}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm Không gian…"
            aria-label="Tìm Không gian"
            onKeyDown={(e) => {
              if (e.key === 'Escape' && q) {
                e.stopPropagation();
                setQ('');
              } else if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                e.preventDefault();
                if (sorted[0]) onSelect(sorted[0]);
                else if (showAllOpt && allOption) allOption.onSelect();
              }
            }}
          />
          {q && (
            <button
              type="button"
              className={styles.clearBtn}
              onClick={() => setQ('')}
              aria-label="Xoá từ khoá tìm Không gian"
            >
              <X size={12} />
            </button>
          )}
        </div>
      )}

      <div className={styles.scrollArea}>
        {showAllOpt && allOption && (
          <button
            type="button"
            role="menuitem"
            className={`${styles.item} ${allOption.active ? styles.itemCurrent : ''}`}
            onClick={allOption.onSelect}
          >
            <span className={styles.iconBox} aria-hidden="true">
              <Folder size={13} />
            </span>
            <span className={styles.name}>{allOption.label}</span>
            {allOption.active && <Check size={14} className={styles.check} aria-hidden="true" />}
          </button>
        )}

        {sorted.length === 0 && !showAllOpt ? (
          <div className={styles.empty}>{spaces.length === 0 ? emptyText : 'Không có Không gian nào khớp'}</div>
        ) : (
          sorted.map((s) => {
            const isCurrent = selectedId === s.id;
            const isPinned = pinnedSet.has(s.id) && s.id !== pinFirstId;
            const hint = hintFor?.(s);
            return (
              <button
                key={s.id}
                type="button"
                role="menuitem"
                aria-label={ariaLabelPrefix ? `${ariaLabelPrefix} «${s.name}»` : undefined}
                className={`${styles.item} ${isCurrent ? styles.itemCurrent : ''}`}
                onClick={() => onSelect(s)}
              >
                <span className={styles.iconBox} aria-hidden="true">
                  {s.icon || '📁'}
                </span>
                <span className={styles.name}>{s.name}</span>
                {isPinned && !hint && !isCurrent && <Pin size={11} className={styles.pinMark} aria-hidden="true" />}
                {hint && <span className={styles.hint}>{hint}</span>}
                {isCurrent && <Check size={14} className={styles.check} aria-hidden="true" />}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
