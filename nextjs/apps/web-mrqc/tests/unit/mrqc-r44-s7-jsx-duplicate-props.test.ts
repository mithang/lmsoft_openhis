import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 44 — S7 sửa lỗi build: merge vòng 43 (S2 + S3) giữ
 * cả hai lần thêm enterKeyHint="search" trên cùng ô tìm người
 * dùng trong UserSelectorClient.tsx (dòng 224 + 226) khiến
 * next build type-check FAIL (trùng thuộc tính JSX). Đã bỏ bản
 * trùng sau type="search", giữ bản ngay sau autoComplete="off"
 * để thỏa regex S3 vòng 43 (name -> autoComplete -> enterKeyHint);
 * assertion S2 vòng 43 chỉ kiểm tra ô input chứa enterKeyHint
 * nên không cần cập nhật.
 *
 * Guard này quét mọi phần tử JSX trong file bằng TypeScript
 * compiler API và cấm bất kỳ thuộc tính nào bị khai hai lần
 * trên cùng một phần tử — lỗi merge kiểu này phải đỏ ở test
 * thay vì chỉ lộ khi next build type-check.
 */

const root = process.cwd();
const selectorPath = 'src/app/nguoi-dung/chon/UserSelectorClient.tsx';
const selector = readFileSync(join(root, selectorPath), 'utf8');

/** Trả về danh sách "<tag>:<prop>" bị khai trùng trên một phần tử. */
function duplicateJsxProps(source: string, fileName: string): string[] {
  const sf = ts.createSourceFile(
    fileName,
    source,
    ts.ScriptTarget.Latest,
    /* setParentNodes */ true,
    ts.ScriptKind.TSX,
  );
  const duplicates: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const seen = new Set<string>();
      for (const attr of node.attributes.properties) {
        if (!ts.isJsxAttribute(attr)) continue; // bỏ qua spread {...props}
        const name = attr.name.getText(sf);
        if (seen.has(name)) duplicates.push(`${node.tagName.getText(sf)}:${name}`);
        seen.add(name);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return duplicates;
}

describe('MRQC r44 S7 — không trùng thuộc tính JSX trong UserSelectorClient', () => {
  it('mọi phần tử JSX khai mỗi thuộc tính tối đa một lần', () => {
    expect(duplicateJsxProps(selector, selectorPath)).toEqual([]);
  });

  it('ô tìm người dùng có đúng một enterKeyHint="search" sau autoComplete', () => {
    expect(selector.match(/enterKeyHint="search"/g)).toHaveLength(1);
    expect(selector).toMatch(
      /name="user-selector-keyword"\s*\n\s*autoComplete="off"\s*\n\s*enterKeyHint="search"\s*\n\s*type="search"/,
    );
  });

  it('guard tự chứng minh bắt được trùng (mẫu tổng hợp)', () => {
    const bad =
      'export const X = () => <input enterKeyHint="search" type="search" enterKeyHint="search" />;';
    expect(duplicateJsxProps(bad, 'bad.tsx')).toEqual(['input:enterKeyHint']);
    const good =
      'export const Y = () => <input enterKeyHint="search" type="search" {...rest} />;';
    expect(duplicateJsxProps(good, 'good.tsx')).toEqual([]);
  });
});
