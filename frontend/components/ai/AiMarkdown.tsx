'use client';

import React, { useMemo } from 'react';
import { Sparkles } from 'lucide-react';
import type { AiSourceRef } from '@/lib/ai-api';
import styles from './AiChatPanel.module.css';

interface Props {
  text: string;
  streaming?: boolean;
  sources?: AiSourceRef[];
  onOpenSource?: (src: AiSourceRef) => void;
}

/** Gỡ khối ```orbit-draft... đang chảy dở để người dùng không phải nhìn JSON thô trong lúc stream. */
function splitStreamingDraft(raw: string): { visible: string; drafting: boolean } {
  const idx = raw.search(/```orbit-draft\b/i);
  if (idx < 0) return { visible: raw, drafting: false };
  const after = raw.slice(idx);
  const closed = /```orbit-draft\s*[\s\S]*?```/i.test(after);
  return { visible: raw.slice(0, idx).trimEnd(), drafting: !closed };
}

function renderInline(
  line: string,
  sourcesMap: Map<number, AiSourceRef>,
  onOpenSource?: (s: AiSourceRef) => void,
): React.ReactNode[] {
  // Tách mã nội tuyến (`code`), in đậm (**bold**), in nghiêng (*em*) và mã trích nguồn ([1])
  const tokenRe = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[(\d{1,2})\])/g;
  const out: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;

  while ((m = tokenRe.exec(line)) !== null) {
    if (m.index > last) out.push(line.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith('`') && tok.endsWith('`')) {
      out.push(
        <code key={k++} className={styles.inlineCode}>
          {tok.slice(1, -1)}
        </code>,
      );
    } else if (tok.startsWith('**') && tok.endsWith('**')) {
      out.push(<strong key={k++}>{tok.slice(2, -2)}</strong>);
    } else if (tok.startsWith('*') && tok.endsWith('*')) {
      out.push(<em key={k++}>{tok.slice(1, -1)}</em>);
    } else if (m[2]) {
      const refNum = Number(m[2]);
      const src = sourcesMap.get(refNum);
      if (src && onOpenSource) {
        out.push(
          <button
            key={k++}
            type="button"
            className={styles.citeChip}
            onClick={() => onOpenSource(src)}
            title={`Mở: ${src.title}`}
          >
            {refNum}
          </button>,
        );
      } else {
        out.push(tok);
      }
    }
    last = m.index + tok.length;
  }
  if (last < line.length) out.push(line.slice(last));
  return out;
}

/**
 * Hiển thị Markdown an toàn (không dangerouslySetInnerHTML) + chip nguồn [1][2] bấm mở được.
 */
export default function AiMarkdown({ text, streaming, sources = [], onOpenSource }: Props) {
  const sourcesMap = useMemo(() => new Map(sources.map((s) => [s.ref, s])), [sources]);
  const { visible, drafting } = useMemo(() => splitStreamingDraft(text), [text]);

  const blocks = useMemo(() => {
    const out: React.ReactNode[] = [];
    const lines = visible.split('\n');
    let i = 0;
    let bk = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Khối code ```
      if (line.trimStart().startsWith('```')) {
        const lang = line.trimStart().slice(3).trim();
        const codeLines: string[] = [];
        i += 1;
        while (i < lines.length && !lines[i].trimStart().startsWith('```')) {
          codeLines.push(lines[i]);
          i += 1;
        }
        i += 1;
        out.push(
          <pre key={bk++} className={styles.codeBlock} data-lang={lang || undefined}>
            <code>{codeLines.join('\n')}</code>
          </pre>,
        );
        continue;
      }

      // Tiêu đề # ## ###
      const h = line.match(/^(#{1,3})\s+(.+)$/);
      if (h) {
        const level = h[1].length;
        const cls = level === 1 ? styles.mdH1 : level === 2 ? styles.mdH2 : styles.mdH3;
        out.push(
          <div key={bk++} className={cls}>
            {renderInline(h[2], sourcesMap, onOpenSource)}
          </div>,
        );
        i += 1;
        continue;
      }

      // Danh sách gạch đầu dòng
      if (/^\s*[-*•]\s+/.test(line)) {
        const items: string[] = [];
        while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*[-*•]\s+/, ''));
          i += 1;
        }
        out.push(
          <ul key={bk++} className={styles.mdList}>
            {items.map((it, idx) => (
              <li key={idx}>{renderInline(it, sourcesMap, onOpenSource)}</li>
            ))}
          </ul>,
        );
        continue;
      }

      // Danh sách đánh số
      if (/^\s*\d+[.)]\s+/.test(line)) {
        const items: string[] = [];
        while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*\d+[.)]\s+/, ''));
          i += 1;
        }
        out.push(
          <ol key={bk++} className={styles.mdOrdered}>
            {items.map((it, idx) => (
              <li key={idx}>{renderInline(it, sourcesMap, onOpenSource)}</li>
            ))}
          </ol>,
        );
        continue;
      }

      // Đường kẻ ngang
      if (/^\s*---+\s*$/.test(line)) {
        out.push(<hr key={bk++} className={styles.mdHr} />);
        i += 1;
        continue;
      }

      // Dòng trống
      if (!line.trim()) {
        i += 1;
        continue;
      }

      // Đoạn văn thường (gộp các dòng liên tiếp không phải block mới)
      const para: string[] = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !lines[i].trimStart().startsWith('```') &&
        !/^#{1,3}\s+/.test(lines[i]) &&
        !/^\s*[-*•]\s+/.test(lines[i]) &&
        !/^\s*\d+[.)]\s+/.test(lines[i])
      ) {
        para.push(lines[i]);
        i += 1;
      }
      out.push(
        <p key={bk++} className={styles.mdPara}>
          {para.map((pl, idx) => (
            <React.Fragment key={idx}>
              {idx > 0 && <br />}
              {renderInline(pl, sourcesMap, onOpenSource)}
            </React.Fragment>
          ))}
        </p>,
      );
    }

    return out;
  }, [visible, sourcesMap, onOpenSource]);

  return (
    <div className={styles.mdRoot}>
      {blocks}
      {drafting && (
        <div className={styles.draftingHint}>
          <Sparkles size={13} aria-hidden="true" />
          <span>Đang soạn thẻ bản nháp để bạn duyệt…</span>
        </div>
      )}
      {streaming && !drafting && <span className={styles.cursor} aria-hidden="true" />}
    </div>
  );
}
