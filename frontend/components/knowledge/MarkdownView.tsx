'use client';

import React, { useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { tokenize } from '@/lib/highlight';
import styles from './Markdown.module.css';

interface Props {
  text: string;
  /** Tìm id mục theo tiêu đề (không phân biệt hoa thường) để biến [[Tiêu đề]] thành liên kết bấm được. */
  resolve?: (title: string) => string | undefined;
  onOpen?: (id: string) => void;
  /** Có thì ô tick của dòng `- [ ] …` bấm được; nhận số dòng (đếm từ 0) trong `text` (QD-46 «Các bước»). */
  onToggleStep?: (line: number) => void;
  /** Chữ hiện khi nội dung trống. */
  emptyText?: string;
  /** Bỏ chiều cao tối thiểu (đoạn ngắn). */
  compact?: boolean;
}

const OBJ_PREFIX = '#obj:';

/** Nút cây HTML (hast) tối thiểu mà react-markdown đưa vào `node`. */
interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
  position?: { start: { line: number } };
}

function findCheckbox(n: HastNode): HastNode | undefined {
  if (n.type === 'element' && n.tagName === 'input') return n;
  for (const c of n.children ?? []) {
    if (c.type === 'element' && (c.tagName === 'ul' || c.tagName === 'ol')) continue; // bỏ qua danh sách con
    const hit = findCheckbox(c);
    if (hit) return hit;
  }
  return undefined;
}

function textOf(n: HastNode): string {
  if (n.type === 'text') return n.value ?? '';
  if (n.type === 'element' && (n.tagName === 'ul' || n.tagName === 'ol')) return '';
  return (n.children ?? []).map(textOf).join('');
}

/**
 * Hiển thị Markdown an toàn: react-markdown KHÔNG render HTML thô (chống XSS) và tự lọc các
 * liên kết nguy hiểm như javascript:. [[Tiêu đề]] được đổi thành liên kết nội bộ trước khi render
 * (không thêm hay bớt dòng nên số dòng của ô tick vẫn khớp với `text`).
 */
export default function MarkdownView({ text, resolve, onOpen, onToggleStep, emptyText = 'Chưa có nội dung.', compact = false }: Props) {
  const source = useMemo(
    () =>
      text.replace(/\[\[([^\[\]\n]+?)\]\]/g, (_m, raw: string) => {
        const title = raw.trim();
        const id = resolve?.(title);
        // Tiêu đề có thể chứa ký tự đặc biệt của Markdown → thoát trước khi đặt vào [ ]
        const label = title.replace(/([\\\[\]])/g, '\\$1');
        return id ? `[${label}](${OBJ_PREFIX}${id})` : `*${label}*`;
      }),
    [text, resolve],
  );

  if (!text.trim()) return <div className={styles.empty}>{emptyText}</div>;

  return (
    <div className={`${styles.md} ${compact ? styles.compact : ''}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // Khối mã (có xuống dòng hoặc khai báo ngôn ngữ) được tô màu; mã trong dòng giữ nguyên
          code: ({ node: _n, className, children, ...props }) => {
            const raw = String(children ?? '');
            if (!/language-/.test(className ?? '') && !raw.includes('\n')) {
              return (
                <code className={className} {...props}>
                  {children}
                </code>
              );
            }
            const TOK = { comment: styles.tokComment, string: styles.tokString, number: styles.tokNumber, keyword: styles.tokKeyword, plain: '' };
            return (
              <code className={className} {...props}>
                {tokenize(raw).map((t, i) => (t.kind === 'plain' ? t.text : <span key={i} className={TOK[t.kind]}>{t.text}</span>))}
              </code>
            );
          },
          a: ({ href, children }) => {
            if (href?.startsWith(OBJ_PREFIX)) {
              const id = href.slice(OBJ_PREFIX.length);
              return (
                <button type="button" className={styles.internalLink} onClick={() => onOpen?.(id)}>
                  {children}
                </button>
              );
            }
            return (
              <a href={href} target="_blank" rel="noopener noreferrer nofollow">
                {children}
              </a>
            );
          },
          ...(onToggleStep && {
            // Ô tick mặc định (bị khoá) bỏ đi; <li> tự vẽ ô bấm được
            input: ({ node: _node, ...props }) => (props.type === 'checkbox' ? null : <input {...props} />),
            li: ({ node, children, className, ...props }) => {
              const n = node as unknown as HastNode | undefined;
              const box = n && String(className ?? '').includes('task-list-item') ? findCheckbox(n) : undefined;
              if (!n?.position || !box) {
                return (
                  <li className={className} {...props}>
                    {children}
                  </li>
                );
              }
              const checked = Boolean(box.properties?.checked);
              const line = n.position.start.line - 1;
              return (
                <li className={`${className ?? ''} ${checked ? styles.stepDone : ''}`} {...props}>
                  <input
                    type="checkbox"
                    className={styles.stepBox}
                    checked={checked}
                    onChange={() => onToggleStep(line)}
                    aria-label={textOf(n).trim() || 'Bước'}
                  />
                  <span>{children}</span>
                </li>
              );
            },
          }),
        }}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
