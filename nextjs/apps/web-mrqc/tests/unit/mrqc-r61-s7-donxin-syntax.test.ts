import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const src = readFileSync(join(root, 'src/components/DonXinClient.tsx'), 'utf8');

// MRQC vòng 61 S7: sửa build FAIL DonXinClient.tsx:343
// "Expected '</', got 'type'" — comment JSX {/* MRQC r60 S3 */} nằm
// ngay trong ngoặc ternary {loadError ? ( {/*...*/} <button ...> }
// là cú pháp không hợp lệ (trong ngoặc là ngữ cảnh biểu thức, không
// phải con JSX). Comment phải nằm ngoài/trên ternary, hành vi và
// chữ hiển thị giữ nguyên.
describe('vòng 61 S7 DonXinClient không còn comment JSX trong ngoặc ternary', () => {
  it('không có comment JSX ngay sau mở ngoặc nhánh ternary (? hoặc :)', () => {
    expect(src).not.toMatch(/\?\s*\(\s*\{\/\*/);
    expect(src).not.toMatch(/:\s*\(\s*\{\/\*/);
    expect(src).not.toMatch(/loadError \? \(\s*\{\/\*/);
  });

  it('comment r60 S3 còn nguyên và nằm trên ternary loadError', () => {
    const commentAt = src.indexOf('{/* MRQC r60 S3: Label-in-Name khi bận như vòng 53. */}');
    const ternaryAt = src.indexOf('{loadError ? (');
    expect(commentAt).toBeGreaterThanOrEqual(0);
    expect(ternaryAt).toBeGreaterThan(commentAt);
  });

  it('nút Thử lại giữ nguyên chữ và thuộc tính Label-in-Name', () => {
    expect(src).toContain("aria-label={loading ? 'Đang xử lý… thử lại tải danh sách đơn xin' : 'Thử lại tải danh sách đơn xin'}");
    expect(src).toContain("{loading ? 'Đang xử lý…' : 'Thử lại'}");
  });

  it('TypeScript compiler parse DonXinClient.tsx không lỗi cú pháp', () => {
    const out = ts.transpileModule(src, {
      fileName: 'DonXinClient.tsx',
      reportDiagnostics: true,
      compilerOptions: {
        jsx: ts.JsxEmit.ReactJSX,
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ESNext,
      },
    });
    const errors = (out.diagnostics ?? [])
      .filter((d) => d.category === ts.DiagnosticCategory.Error)
      .map((d) => ts.flattenDiagnosticMessageText(d.messageText, ' '));
    expect(errors).toEqual([]);
  });
});
