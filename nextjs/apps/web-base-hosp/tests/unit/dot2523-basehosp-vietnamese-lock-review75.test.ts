import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/**
 * dot-2523 review75 X-20: lock tiếng Việt cho web-base-hosp — quét
 * display-string riêng của portal này, phát hiện CJK (Hán/Hiragana/
 * Katakana/Hangul + dấu câu CJK + fullwidth) trong chuỗi có thể hiển
 * thị lên UI và fail nếu còn sót. Quét bằng TypeScript AST trên
 * src/**\/*.{ts,tsx} nên chỉ xét string literal, template literal,
 * JSX text và JSX attribute string; comment không phải node AST nên
 * tự bị loại trừ (bằng chứng base d71712b9c: toàn src chỉ có 1 dòng
 * chứa CJK, nằm trong comment lib/manage-api.ts nhắc keyword tìm
 * kiếm dữ liệu gốc — không hiển thị). Test fixture ngoài src/ không
 * nằm trong phạm vi quét. Identifier hợp lệ bị loại trừ theo cấu
 * trúc: module specifier của import/export, tên property/method/
 * enum member dạng string, literal type, case của switch và khóa
 * element-access (đều là khóa tra cứu/so khớp, không phải chữ hiển
 * thị); regex literal cũng loại trừ vì là pattern kiểm tra, không
 * render. Chuỗi CJK thật sự phải giữ vì hợp đồng backend (giá trị
 * gửi lên API, không bao giờ render) chỉ được qua bằng ALLOWLIST
 * tường minh theo đúng file + đúng literal + lý do; hiện tại rỗng
 * vì base không có CJK hiển thị nào. CSS content string và JSON
 * string value dưới src/ cũng bị quét cùng luật.
 */

const APP_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC_ROOT = join(APP_ROOT, 'src');

const CJK =
  /[\u3000-\u303f\u3040-\u30ff\u31f0-\u31ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/;

interface AllowEntry {
  /** Đường dẫn tương đối từ gốc app, dạng src/... */
  file: string;
  /** Literal chính xác được phép giữ. */
  literal: string;
  /** Vì sao chuỗi này không hiển thị (hợp đồng backend...). */
  reason: string;
}

const ALLOWLIST: readonly AllowEntry[] = [];

interface Violation {
  file: string;
  line: number;
  kind: string;
  text: string;
}

interface ScanResult {
  files: number;
  literalCount: number;
  texts: string[];
  violations: Violation[];
}

function isAllowed(
  allowlist: readonly AllowEntry[],
  file: string,
  text: string,
): boolean {
  return allowlist.some((e) => e.file === file && e.literal === text);
}

function decodeJsxEntities(text: string): string {
  return text
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) =>
      String.fromCodePoint(parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_, dec: string) =>
      String.fromCodePoint(parseInt(dec, 10)),
    );
}

/** String literal đóng vai identifier/khóa tra cứu, không hiển thị. */
function isIdentifierLikeString(node: ts.StringLiteral): boolean {
  const parent = node.parent;
  if (!parent) return false;
  if (
    (ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent)) &&
    parent.moduleSpecifier === node
  ) {
    return true;
  }
  if (ts.isExternalModuleReference(parent)) return true;
  if (ts.isLiteralTypeNode(parent)) return true;
  if (ts.isCaseClause(parent) && parent.expression === node) return true;
  if (
    ts.isElementAccessExpression(parent) &&
    parent.argumentExpression === node
  ) {
    return true;
  }
  if (
    (ts.isPropertyAssignment(parent) ||
      ts.isPropertyDeclaration(parent) ||
      ts.isMethodDeclaration(parent) ||
      ts.isGetAccessorDeclaration(parent) ||
      ts.isSetAccessorDeclaration(parent) ||
      ts.isEnumMember(parent)) &&
    parent.name === node
  ) {
    return true;
  }
  return false;
}

function scanSource(
  file: string,
  sourceText: string,
  allowlist: readonly AllowEntry[],
): ScanResult {
  const sourceFile = ts.createSourceFile(
    file,
    sourceText,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const result: ScanResult = {
    files: 1,
    literalCount: 0,
    texts: [],
    violations: [],
  };
  const record = (node: ts.Node, kind: string, rawText: string) => {
    const text = kind === 'jsx-text' ? decodeJsxEntities(rawText) : rawText;
    result.literalCount += 1;
    result.texts.push(text);
    if (CJK.test(text) && !isAllowed(allowlist, file, text)) {
      const { line } = sourceFile.getLineAndCharacterOfPosition(
        node.getStart(sourceFile),
      );
      result.violations.push({ file, line: line + 1, kind, text });
    }
  };
  const visit = (node: ts.Node): void => {
    if (ts.isStringLiteral(node)) {
      if (!isIdentifierLikeString(node)) record(node, 'string', node.text);
    } else if (ts.isNoSubstitutionTemplateLiteral(node)) {
      if (!node.parent || !ts.isLiteralTypeNode(node.parent)) {
        record(node, 'template', node.text);
      }
    } else if (
      node.kind === ts.SyntaxKind.TemplateHead ||
      node.kind === ts.SyntaxKind.TemplateMiddle ||
      node.kind === ts.SyntaxKind.TemplateTail
    ) {
      record(node, 'template-part', (node as ts.TemplateLiteralLikeNode).text);
    } else if (ts.isJsxText(node)) {
      if (node.text.trim()) record(node, 'jsx-text', node.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return result;
}

function scanCss(
  file: string,
  cssText: string,
  allowlist: readonly AllowEntry[],
): ScanResult {
  const withoutComments = cssText.replace(/\/\*[\s\S]*?\*\//g, '');
  const result: ScanResult = {
    files: 1,
    literalCount: 0,
    texts: [],
    violations: [],
  };
  const contentRe = /content\s*:\s*(?:"([^"]*)"|'([^']*)')/g;
  let match: RegExpExecArray | null;
  while ((match = contentRe.exec(withoutComments)) !== null) {
    const text = match[1] ?? match[2] ?? '';
    result.literalCount += 1;
    result.texts.push(text);
    if (CJK.test(text) && !isAllowed(allowlist, file, text)) {
      const line = withoutComments.slice(0, match.index).split('\n').length;
      result.violations.push({ file, line, kind: 'css-content', text });
    }
  }
  return result;
}

function scanJson(
  file: string,
  jsonText: string,
  allowlist: readonly AllowEntry[],
): ScanResult {
  const result: ScanResult = {
    files: 1,
    literalCount: 0,
    texts: [],
    violations: [],
  };
  const walk = (value: unknown): void => {
    if (typeof value === 'string') {
      result.literalCount += 1;
      result.texts.push(value);
      if (CJK.test(value) && !isAllowed(allowlist, file, value)) {
        result.violations.push({ file, line: 1, kind: 'json-value', text: value });
      }
    } else if (Array.isArray(value)) {
      value.forEach(walk);
    } else if (value !== null && typeof value === 'object') {
      Object.values(value).forEach(walk);
    }
  };
  walk(JSON.parse(jsonText) as unknown);
  return result;
}

function listSrcFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listSrcFiles(full));
    else if (/\.(ts|tsx|css|json)$/.test(entry.name)) out.push(full);
  }
  return out;
}

function scanTree(): ScanResult {
  const total: ScanResult = {
    files: 0,
    literalCount: 0,
    texts: [],
    violations: [],
  };
  for (const full of listSrcFiles(SRC_ROOT)) {
    const file = relative(APP_ROOT, full).split(sep).join('/');
    const text = readFileSync(full, 'utf8');
    const part = file.endsWith('.css')
      ? scanCss(file, text, ALLOWLIST)
      : file.endsWith('.json')
        ? scanJson(file, text, ALLOWLIST)
        : scanSource(file, text, ALLOWLIST);
    total.files += part.files;
    total.literalCount += part.literalCount;
    total.texts.push(...part.texts);
    total.violations.push(...part.violations);
  }
  return total;
}

describe('dot2523 X-20 lock tiếng Việt web-base-hosp', () => {
  it('scanner bắt CJK trong string/template/escape/JSX text/attribute/entity', () => {
    const sample = [
      "export const a = '门诊';",
      'export const b = `Khám ${x} 门诊手册`;',
      "export const c = '\\u95e8\\u8bca';",
      'export const el = <div title="门诊">Khám bệnh 门诊</div>;',
      'export const ent = <span>&#38376;&#35786;</span>;',
      "export const jp = 'カタカナ';",
      "export const kr = '한국어';",
    ].join('\n');
    const result = scanSource('src/mau.tsx', sample, []);
    expect(result.violations.length).toBeGreaterThanOrEqual(8);
    expect(result.violations[0]).toMatchObject({
      file: 'src/mau.tsx',
      line: 1,
      kind: 'string',
      text: '门诊',
    });
    const kinds = new Set(result.violations.map((v) => v.kind));
    expect(kinds).toContain('template-part');
    expect(kinds).toContain('jsx-text');
    // Escape \uXXXX được parser giải mã nên vẫn bị bắt.
    expect(
      result.violations.filter((v) => v.line === 3 && v.text === '门诊'),
    ).toHaveLength(1);
    // Entity JSX &#...; cũng bị bắt sau giải mã.
    expect(result.violations.some((v) => v.line === 5)).toBe(true);
  });

  it('scanner bỏ qua comment/identifier/khóa tra cứu/regex/literal type', () => {
    const sample = [
      '// 门诊 trong comment dòng',
      '/* 门诊 trong comment khối */',
      "import { x } from './门诊';",
      'export const 门诊变量 = x;',
      "export const obj = { '门诊': 1 };",
      'export const re = /[门诊]/;',
      "export type T = '门诊';",
      'export function f(v: string) {',
      "  switch (v) { case '门诊': return obj['门诊']; default: return 0; }",
      '}',
      "export const label = 'Khám bệnh';",
    ].join('\n');
    const result = scanSource('src/mau.ts', sample, []);
    expect(result.violations).toEqual([]);
    expect(result.texts).toContain('Khám bệnh');
  });

  it('tiếng Việt có dấu và ký hiệu ¥ không bị flag', () => {
    const sample =
      "export const a = 'Đăng nhập thất bại — khám bệnh, thuốc, ¥';";
    expect(scanSource('src/mau.ts', sample, []).violations).toEqual([]);
  });

  it('allowlist chỉ tha đúng file + đúng literal, phải có lý do', () => {
    const sample = "export const a = '门诊';";
    const entry: AllowEntry = {
      file: 'src/mau.ts',
      literal: '门诊',
      reason: 'mẫu kiểm tra allowlist',
    };
    expect(scanSource('src/mau.ts', sample, [entry]).violations).toEqual([]);
    expect(
      scanSource('src/khac.ts', sample, [entry]).violations,
    ).toHaveLength(1);
    expect(
      scanSource('src/mau.ts', sample, [{ ...entry, literal: '手册' }])
        .violations,
    ).toHaveLength(1);
    for (const e of ALLOWLIST) {
      expect(e.file.startsWith('src/')).toBe(true);
      expect(e.literal.length).toBeGreaterThan(0);
      expect(e.reason.trim().length).toBeGreaterThan(0);
    }
  });

  it('CSS content và JSON value chứa CJK cũng bị bắt, comment CSS được bỏ qua', () => {
    const css = '/* 门诊 */\n.a::after { content: "门诊"; }\n.b { content: "Khám"; }';
    const cssResult = scanCss('src/mau.css', css, []);
    expect(cssResult.violations).toHaveLength(1);
    expect(cssResult.violations[0]).toMatchObject({ kind: 'css-content' });
    const jsonResult = scanJson(
      'src/mau.json',
      JSON.stringify({ label: '门诊', ok: 'Khám bệnh' }),
      [],
    );
    expect(jsonResult.violations).toHaveLength(1);
    expect(jsonResult.violations[0]).toMatchObject({ kind: 'json-value' });
  });

  // dot-2564 review89 X-35: scanTree quét toàn src, targeted đo
  // ~3,1s, full run tải cao vượt timeout mặc định 5s (timeout giả).
  // Nâng timeout riêng test quét này, assertion giữ nguyên.
  it('toàn bộ src web-base-hosp không còn CJK trong display-string', () => {
    const result = scanTree();
    // Chống quét rỗng lặng lẽ: cây thật có hàng trăm file và hàng
    // nghìn literal, extractor phải thấy chuỗi tiếng Việt đã biết.
    expect(result.files).toBeGreaterThan(200);
    expect(result.literalCount).toBeGreaterThan(1000);
    expect(result.texts).toContain('Đăng nhập thất bại');
    expect(result.violations).toEqual([]);
  }, 30_000);

  it('CJK trong comment manage-api.ts không bị tính là hiển thị', () => {
    const file = 'src/lib/manage-api.ts';
    const raw = readFileSync(join(APP_ROOT, file), 'utf8');
    if (CJK.test(raw)) {
      expect(scanSource(file, raw, ALLOWLIST).violations).toEqual([]);
    }
  });
});
