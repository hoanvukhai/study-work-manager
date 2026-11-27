'use client';

import React, { useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { TaskList } from '@tiptap/extension-task-list';
import { TaskItem } from '@tiptap/extension-task-item';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import { Details, DetailsContent, DetailsSummary } from '@tiptap/extension-details';
import { Placeholder } from '@tiptap/extensions';
import { Markdown } from '@tiptap/markdown';
import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { tokenize } from '@/lib/highlight';
import {
  Bold,
  Check,
  ChevronDown,
  ChevronsUpDown,
  Code,
  CodeSquare,
  ExternalLink,
  Italic,
  Lightbulb,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Strikethrough,
  Table2,
  Trash2,
  Undo2,
  Unlink,
} from 'lucide-react';
import styles from './NoteEditor.module.css';

type Block = 'p' | 'h1' | 'h2' | 'h3';

const TOKEN_CLASS = { comment: 'tokComment', string: 'tokString', number: 'tokNumber', keyword: 'tokKeyword' } as const;

/** Tô màu khối mã (G-5): chỉ thêm lớp hiển thị (decoration), không đổi nội dung nên Markdown lưu vẫn nguyên. */
const CodeHighlight = Extension.create({
  name: 'codeHighlight',
  addProseMirrorPlugins() {
    const key = new PluginKey('codeHighlight');
    const build = (doc: import('@tiptap/pm/model').Node) => {
      const decos: Decoration[] = [];
      doc.descendants((node, pos) => {
        if (node.type.name !== 'codeBlock') return;
        let at = pos + 1;
        for (const t of tokenize(node.textContent)) {
          if (t.kind !== 'plain') decos.push(Decoration.inline(at, at + t.text.length, { class: styles[TOKEN_CLASS[t.kind]] }));
          at += t.text.length;
        }
        return false;
      });
      return DecorationSet.create(doc, decos);
    };
    return [
      new Plugin({
        key,
        state: {
          init: (_, { doc }) => build(doc),
          apply: (tr, old) => (tr.docChanged ? build(tr.doc) : old),
        },
        props: { decorations: (state) => key.getState(state) },
      }),
    ];
  },
});

/**
 * Tô điểm Khối nổi bật (Callout) ngay trên blockquote thuần Markdown:
 * - Bắt đầu bằng 💡 hoặc [!NOTE] → xanh dương (Ghi nhớ)
 * - Bắt đầu bằng ⚠️ hoặc [!WARNING] → vàng cam (Lưu ý)
 * - Bắt đầu bằng ✅ / ✨ hoặc [!TIP] → xanh lá (Gợi ý)
 */
const CalloutHighlight = Extension.create({
  name: 'calloutHighlight',
  addProseMirrorPlugins() {
    const key = new PluginKey('calloutHighlight');
    const detectTone = (text: string): 'info' | 'warn' | 'tip' | null => {
      const t = text.trimStart();
      if (t.startsWith('💡') || t.startsWith('[!NOTE]')) return 'info';
      if (t.startsWith('⚠️') || t.startsWith('⚠') || t.startsWith('[!WARNING]')) return 'warn';
      if (t.startsWith('✅') || t.startsWith('✨') || t.startsWith('[!TIP]')) return 'tip';
      return null;
    };
    const build = (doc: import('@tiptap/pm/model').Node) => {
      const decos: Decoration[] = [];
      doc.descendants((node, pos) => {
        if (node.type.name !== 'blockquote') return;
        const tone = detectTone(node.textContent);
        if (tone) {
          const cls =
            tone === 'info' ? styles.calloutInfo : tone === 'warn' ? styles.calloutWarn : styles.calloutTip;
          decos.push(Decoration.node(pos, pos + node.nodeSize, { class: `${styles.callout} ${cls}` }));
        }
        return false;
      });
      return DecorationSet.create(doc, decos);
    };
    return [
      new Plugin({
        key,
        state: {
          init: (_, { doc }) => build(doc),
          apply: (tr, old) => (tr.docChanged ? build(tr.doc) : old),
        },
        props: { decorations: (state) => key.getState(state) },
      }),
    ];
  },
});

const CALLOUT_PRESETS = [
  { id: 'info', label: '💡 Ghi nhớ', prefix: '💡 Ghi nhớ: ' },
  { id: 'warn', label: '⚠️ Lưu ý', prefix: '⚠️ Lưu ý: ' },
  { id: 'tip', label: '✨ Gợi ý', prefix: '✨ Gợi ý: ' },
] as const;

/**
 * Trình soạn ghi chú (QD-55 + Đợt 2 #4): soạn trực quan lưu chuẩn Markdown (Tiptap v3 + @tiptap/markdown),
 * hỗ trợ Bảng biểu (Table), Khối nổi bật (Callout) và Mục thu gọn (Toggle/Details).
 */
export interface EditorHistoryBridge {
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
}

export default function NoteEditor({
  value,
  onChange,
  placeholder = 'Viết ghi chú ở đây…',
  ariaLabel = 'Nội dung ghi chú',
  autoFocus = false,
  onEditor,
  onHistoryChange,
}: {
  value: string;
  onChange: (markdown: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  autoFocus?: boolean;
  onEditor?: (editor: Editor | null) => void;
  onHistoryChange?: (history: EditorHistoryBridge) => void;
}) {
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        underline: false,
        link: { openOnClick: false, autolink: true, defaultProtocol: 'https' },
      }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      Details.configure({ persist: true, HTMLAttributes: { class: styles.detailsBlock } }),
      DetailsSummary,
      DetailsContent,
      Placeholder.configure({ placeholder }),
      Markdown,
      CodeHighlight,
      CalloutHighlight,
    ],
    content: value,
    contentType: 'markdown',
    autofocus: autoFocus ? 'end' : false,
    editorProps: {
      attributes: { 'aria-label': ariaLabel, role: 'textbox', 'aria-multiline': 'true', class: styles.prose },
    },
    onUpdate: ({ editor: ed }) => onChangeRef.current(ed.getMarkdown().replace(/\s+$/, '')),
  });

  const onEditorRef = useRef(onEditor);
  onEditorRef.current = onEditor;
  useEffect(() => {
    if (!editor) return;
    onEditorRef.current?.(editor);
    return () => onEditorRef.current?.(null);
  }, [editor]);

  if (!editor) return <div className={styles.shell} aria-busy="true" />;
  return (
    <div className={styles.shell}>
      <Toolbar editor={editor} onHistoryChange={onHistoryChange} />
      <EditorContent editor={editor} />
    </div>
  );
}

function Toolbar({ editor, onHistoryChange }: { editor: Editor; onHistoryChange?: (history: EditorHistoryBridge) => void }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      block: (e.isActive('heading', { level: 1 }) ? 'h1' : e.isActive('heading', { level: 2 }) ? 'h2' : e.isActive('heading', { level: 3 }) ? 'h3' : 'p') as Block,
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      strike: e.isActive('strike'),
      code: e.isActive('code'),
      bullet: e.isActive('bulletList'),
      ordered: e.isActive('orderedList'),
      task: e.isActive('taskList'),
      quote: e.isActive('blockquote'),
      codeBlock: e.isActive('codeBlock'),
      inTable: e.isActive('table'),
      inDetails: e.isActive('details'),
      link: e.isActive('link'),
      href: (e.getAttributes('link').href as string | undefined) ?? '',
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });
  const [linkOpen, setLinkOpen] = useState(false);
  const [calloutOpen, setCalloutOpen] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  const historyCbRef = useRef(onHistoryChange);
  historyCbRef.current = onHistoryChange;

  useEffect(() => {
    historyCbRef.current?.({
      canUndo: s.canUndo,
      canRedo: s.canRedo,
      undo: () => editor.chain().focus().undo().run(),
      redo: () => editor.chain().focus().redo().run(),
    });
  }, [editor, s.canUndo, s.canRedo]);

  useEffect(() => {
    if (!blockOpen) return;
    const onDown = (e: MouseEvent) => {
      if (barRef.current?.contains(e.target as Node | null)) return;
      setBlockOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setBlockOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [blockOpen]);

  const BLOCK_OPTIONS: { value: Block; label: string; badge: string }[] = [
    { value: 'p', label: 'Đoạn văn', badge: '¶' },
    { value: 'h1', label: 'Tiêu đề lớn', badge: 'H1' },
    { value: 'h2', label: 'Tiêu đề vừa', badge: 'H2' },
    { value: 'h3', label: 'Tiêu đề nhỏ', badge: 'H3' },
  ];
  const activeBlockLabel = BLOCK_OPTIONS.find((b) => b.value === s.block)?.label ?? 'Đoạn văn';

  const setBlock = (b: Block) => {
    const c = editor.chain().focus();
    if (b === 'p') c.setParagraph().run();
    else c.setHeading({ level: Number(b[1]) as 1 | 2 | 3 }).run();
    setBlockOpen(false);
  };

  const insertCallout = (prefix: string) => {
    editor
      .chain()
      .focus()
      .insertContent({
        type: 'blockquote',
        content: [{ type: 'paragraph', content: [{ type: 'text', text: prefix }] }],
      })
      .run();
    setCalloutOpen(false);
  };

  return (
    <div ref={barRef} className={styles.bar}>
      <div className={styles.toolbar} role="toolbar" aria-label="Định dạng">
        <button
          type="button"
          className={`${styles.blockTrigger} ${blockOpen ? styles.blockTriggerOpen : ''}`}
          aria-label="Kiểu đoạn"
          aria-haspopup="menu"
          aria-expanded={blockOpen}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            setBlockOpen((v) => !v);
            setCalloutOpen(false);
            setLinkOpen(false);
          }}
        >
          <span>{activeBlockLabel}</span>
          <ChevronDown size={13} className={`${styles.blockCaret} ${blockOpen ? styles.blockCaretOpen : ''}`} aria-hidden="true" />
        </button>
        <span className={styles.sep} aria-hidden="true" />
        <Btn label="Đậm (Ctrl+B)" on={s.bold} onClick={() => editor.chain().focus().toggleBold().run()}>
          <Bold size={16} />
        </Btn>
        <Btn label="Nghiêng (Ctrl+I)" on={s.italic} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <Italic size={16} />
        </Btn>
        <Btn label="Gạch ngang" on={s.strike} onClick={() => editor.chain().focus().toggleStrike().run()}>
          <Strikethrough size={16} />
        </Btn>
        <Btn label="Mã trong dòng" on={s.code} onClick={() => editor.chain().focus().toggleCode().run()}>
          <Code size={16} />
        </Btn>
        <span className={styles.sep} aria-hidden="true" />
        <Btn label="Danh sách chấm" on={s.bullet} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          <List size={16} />
        </Btn>
        <Btn label="Danh sách số" on={s.ordered} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          <ListOrdered size={16} />
        </Btn>
        <Btn label="Danh sách tick" on={s.task} onClick={() => editor.chain().focus().toggleTaskList().run()}>
          <ListChecks size={16} />
        </Btn>
        <span className={styles.sep} aria-hidden="true" />
        <Btn label="Chèn bảng biểu" on={s.inTable} onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}>
          <Table2 size={16} />
        </Btn>
        <Btn
          label="Khối nổi bật"
          on={calloutOpen}
          onClick={() => {
            setCalloutOpen((v) => !v);
            setLinkOpen(false);
          }}
        >
          <Lightbulb size={16} />
        </Btn>
        <Btn
          label="Mục thu gọn"
          on={s.inDetails}
          onClick={() => {
            if (s.inDetails) editor.chain().focus().unsetDetails().run();
            else editor.chain().focus().setDetails().run();
          }}
        >
          <ChevronsUpDown size={16} />
        </Btn>
        <span className={styles.sep} aria-hidden="true" />
        <Btn label="Trích dẫn" on={s.quote} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
          <Quote size={16} />
        </Btn>
        <Btn label="Khối mã" on={s.codeBlock} onClick={() => editor.chain().focus().toggleCodeBlock().run()}>
          <CodeSquare size={16} />
        </Btn>
        <Btn label="Đường kẻ ngang" onClick={() => editor.chain().focus().setHorizontalRule().run()}>
          <Minus size={16} />
        </Btn>
        <Btn
          label="Liên kết web"
          on={s.link || linkOpen}
          onClick={() => {
            setLinkOpen((v) => !v);
            setCalloutOpen(false);
          }}
        >
          <Link2 size={16} />
        </Btn>
        {!onHistoryChange && (
          <>
            <span className={styles.grow} />
            <Btn label="Hoàn tác (Ctrl+Z)" disabled={!s.canUndo} onClick={() => editor.chain().focus().undo().run()}>
              <Undo2 size={16} />
            </Btn>
            <Btn label="Làm lại (Ctrl+Y)" disabled={!s.canRedo} onClick={() => editor.chain().focus().redo().run()}>
              <Redo2 size={16} />
            </Btn>
          </>
        )}
      </div>

      {blockOpen && (
        <div className={styles.blockPopover} role="menu" aria-label="Chọn kiểu đoạn">
          {BLOCK_OPTIONS.map((opt) => {
            const cur = s.block === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="menuitem"
                className={`${styles.blockOption} ${cur ? styles.blockOptionCurrent : ''}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setBlock(opt.value)}
              >
                <span className={styles.blockBadge}>{opt.badge}</span>
                <span className={styles.blockOptionLabel}>{opt.label}</span>
                {cur && <Check size={14} className={styles.blockCheck} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}

      {calloutOpen && (
        <div className={styles.subBar} role="group" aria-label="Chọn khối nổi bật">
          <span className={styles.subLabel}>Chèn khối nổi bật:</span>
          {CALLOUT_PRESETS.map((p) => (
            <button key={p.id} type="button" className={styles.subBtn} onMouseDown={(e) => e.preventDefault()} onClick={() => insertCallout(p.prefix)}>
              {p.label}
            </button>
          ))}
        </div>
      )}

      {s.inTable && (
        <div className={styles.subBar} role="group" aria-label="Công cụ bảng">
          <span className={styles.subLabel}>Bảng:</span>
          <button type="button" className={styles.subBtn} onMouseDown={(e) => e.preventDefault()} onClick={() => editor.chain().focus().addRowAfter().run()}>
            ＋ Hàng
          </button>
          <button type="button" className={styles.subBtn} onMouseDown={(e) => e.preventDefault()} onClick={() => editor.chain().focus().deleteRow().run()}>
            − Hàng
          </button>
          <button type="button" className={styles.subBtn} onMouseDown={(e) => e.preventDefault()} onClick={() => editor.chain().focus().addColumnAfter().run()}>
            ＋ Cột
          </button>
          <button type="button" className={styles.subBtn} onMouseDown={(e) => e.preventDefault()} onClick={() => editor.chain().focus().deleteColumn().run()}>
            − Cột
          </button>
          <button type="button" className={`${styles.subBtn} ${styles.subBtnDanger}`} onMouseDown={(e) => e.preventDefault()} onClick={() => editor.chain().focus().deleteTable().run()}>
            <Trash2 size={12} aria-hidden="true" /> Xoá bảng
          </button>
        </div>
      )}

      {linkOpen && <LinkBox editor={editor} href={s.href} onClose={() => setLinkOpen(false)} />}
    </div>
  );
}

/** Nút trên thanh: giữ vùng chọn của trình soạn (không lấy mất con trỏ khi bấm). */
function Btn({ label, on, disabled, onClick, children }: { label: string; on?: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      className={`${styles.btn} ${on ? styles.on : ''}`}
      aria-label={label}
      title={label}
      aria-pressed={on}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

/** Dòng nhập địa chỉ web ngay dưới thanh công cụ. */
function LinkBox({ editor, href, onClose }: { editor: Editor; href: string; onClose: () => void }) {
  const [url, setUrl] = useState(href);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const outside = (e: MouseEvent) => {
      if (boxRef.current?.contains(e.target as Node)) return;
      const el = document.activeElement;
      if (el instanceof HTMLElement && boxRef.current?.contains(el)) el.blur();
      onClose();
    };
    document.addEventListener('mousedown', outside);
    return () => document.removeEventListener('mousedown', outside);
  }, [onClose]);

  const normalized = () => {
    const v = url.trim();
    if (!v) return '';
    return /^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`;
  };
  const apply = () => {
    const link = normalized();
    const chain = editor.chain().focus();
    if (!link) chain.extendMarkRange('link').unsetLink().run();
    else if (editor.state.selection.empty && !editor.isActive('link')) {
      chain.insertContent({ type: 'text', text: url.trim(), marks: [{ type: 'link', attrs: { href: link } }] }).run();
    } else chain.extendMarkRange('link').setLink({ href: link }).run();
    onClose();
  };

  return (
    <div className={styles.linkBox} ref={boxRef} role="group" aria-label="Liên kết web">
      <input
        className={styles.linkInput}
        autoFocus
        value={url}
        placeholder="Dán địa chỉ web…"
        aria-label="Địa chỉ web"
        onChange={(e) => setUrl(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
            e.preventDefault();
            apply();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            editor.commands.focus();
            onClose();
          }
        }}
      />
      <button type="button" className={styles.linkBtn} onClick={apply}>
        Lưu
      </button>
      {href && (
        <>
          <a className={styles.linkIcon} href={href} target="_blank" rel="noopener noreferrer" aria-label="Mở liên kết" title="Mở liên kết">
            <ExternalLink size={15} />
          </a>
          <button
            type="button"
            className={styles.linkIcon}
            aria-label="Bỏ liên kết"
            title="Bỏ liên kết"
            onClick={() => {
              editor.chain().focus().extendMarkRange('link').unsetLink().run();
              onClose();
            }}
          >
            <Unlink size={15} />
          </button>
        </>
      )}
    </div>
  );
}
