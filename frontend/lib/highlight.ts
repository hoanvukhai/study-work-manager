/**
 * Tô màu khối mã (G-5) không cần thư viện ngoài: một bộ tách từ chung cho các ngôn ngữ hay gặp khi ghi chú
 * (JavaScript/TypeScript, Python, Java, C/C++, SQL, shell, JSON, YAML, Dockerfile…). Không phân biệt ngôn ngữ chặt chẽ,
 * chỉ nhận ra bình luận, chuỗi, số và từ khoá thông dụng; đủ để đọc mã cho dễ.
 */
export type TokenKind = 'comment' | 'string' | 'number' | 'keyword' | 'plain';
export interface Token {
  kind: TokenKind;
  text: string;
}

const KEYWORDS = new Set(
  (
    'abstract as async await break case catch class const continue def default defer del delete do elif else enum except export extends ' +
    'false final finally fn for from func function go if implements import in instanceof interface is lambda let match new nil none null of ' +
    'package pass private protected public raise return self static struct super switch this throw throws true try type typeof undefined ' +
    'using var void while with yield ' +
    'select insert update delete from where join left right inner outer on group by order having limit offset create table alter drop ' +
    'index primary key foreign references values set into distinct union all and or not as asc desc ' +
    'echo exit export fi then done esac sudo ' +
    'FROM RUN CMD COPY ADD ENV EXPOSE WORKDIR ENTRYPOINT ARG VOLUME USER'
  ).split(/\s+/),
);

/** Tách `code` thành các đoạn liên tiếp phủ kín toàn bộ chuỗi (nối lại đúng bằng `code`). */
export function tokenize(code: string): Token[] {
  const out: Token[] = [];
  const push = (kind: TokenKind, text: string) => {
    if (!text) return;
    const last = out[out.length - 1];
    if (last && last.kind === kind) last.text += text;
    else out.push({ kind, text });
  };
  let i = 0;
  const n = code.length;
  while (i < n) {
    const c = code[i];
    const two = code.slice(i, i + 2);
    // Bình luận: // … , # … , -- … (sau -- phải có dấu cách), /* … */
    if (two === '//' || (c === '#' && (i === 0 || /[\s]/.test(code[i - 1]))) || (two === '--' && /\s/.test(code[i + 2] ?? ' ') && (i === 0 || /\s/.test(code[i - 1])))) {
      const end = code.indexOf('\n', i);
      const stop = end === -1 ? n : end;
      push('comment', code.slice(i, stop));
      i = stop;
      continue;
    }
    if (two === '/*') {
      const end = code.indexOf('*/', i + 2);
      const stop = end === -1 ? n : end + 2;
      push('comment', code.slice(i, stop));
      i = stop;
      continue;
    }
    // Chuỗi: '…', "…", `…` (cho phép thoát bằng \, chuỗi nháy đơn/kép không qua dòng)
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1;
      while (j < n && code[j] !== c) {
        if (code[j] === '\\') j++;
        else if (code[j] === '\n' && c !== '`') break;
        j++;
      }
      const stop = j < n && code[j] === c ? j + 1 : Math.min(j, n);
      push('string', code.slice(i, stop));
      i = stop;
      continue;
    }
    if (/[0-9]/.test(c) && (i === 0 || !/[\w$]/.test(code[i - 1]))) {
      let j = i + 1;
      while (j < n && /[0-9a-fA-FxX._]/.test(code[j])) j++;
      push('number', code.slice(i, j));
      i = j;
      continue;
    }
    if (/[A-Za-z_$]/.test(c)) {
      let j = i + 1;
      while (j < n && /[\w$]/.test(code[j])) j++;
      const word = code.slice(i, j);
      push(KEYWORDS.has(word) || KEYWORDS.has(word.toLowerCase()) ? 'keyword' : 'plain', word);
      i = j;
      continue;
    }
    push('plain', c);
    i++;
  }
  return out;
}
