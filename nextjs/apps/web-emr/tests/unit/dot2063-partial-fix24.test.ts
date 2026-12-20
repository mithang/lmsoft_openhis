import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { scalarFormText } from '@/lib/identity-text';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// dot-2063 (verify59): HTML văn bản String(object) nạp editor rồi Lưu
// ghi đè bản ghi thật bằng '[object Object]'; ô sửa EntityForm tương tự.
describe('dot-2063 partial fix24 EMR html/form rác', () => {
  it('scalarFormText: chuỗi nguyên văn/bool/số hữu hạn giữ, rác thành rỗng', () => {
    expect(scalarFormText(' 001 ')).toBe(' 001 ');
    expect(scalarFormText(false)).toBe('false');
    expect(scalarFormText(2.5)).toBe('2.5');
    for (const bad of [{}, [], ['x'], Infinity, NaN, null, undefined]) {
      expect(scalarFormText(bad)).toBe('');
    }
  });

  it('EmrRecordViews145: html chỉ chuỗi thật, rác báo lỗi không nạp editor', () => {
    const src = read('src/components/EmrRecordViews145.tsx');
    expect(src).toContain("return typeof v === 'string' ? v : null;");
    expect(src).toContain('recordHtml(j.data?.html)');
    expect(src).toContain('không nạp vào trình soạn để tránh ghi đè');
    expect(src).toContain('recordHtml(data.html)');
    expect(src).not.toContain('String(j.data?.html');
    expect(src).not.toContain('String(data.html');
    expect(src).not.toContain('?.html ??');
  });

  it('EmrUi EntityForm: ô sửa khởi tạo qua scalarFormText', () => {
    const src = read('src/components/EmrUi.tsx');
    expect(src).toContain('scalarFormText(initial[k])');
    expect(src).not.toContain('String(initial[k])');
  });
});
