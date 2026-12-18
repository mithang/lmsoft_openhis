import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const apps = join(process.cwd(), '..');
const read = (p: string) => readFileSync(join(apps, p), 'utf8');

describe('dot-409 kiểm tra biểu mẫu EMR EntityForm', () => {
  it('trường gốc là số: chữ/1e999 bị chặn tiếng Việt trước onSubmit, âm/rỗng giữ nguyên', () => {
    const s = read('web-emr/src/components/EmrUi.tsx');
    expect(s).toContain("typeof initial[k] === 'number'");
    expect(s).toContain('!Number.isFinite(Number(edits[k]))');
    expect(s).toContain('Trường ${fieldLabel(badNum)} phải là số hợp lệ');
    // Chặn chạy sau kiểm bắt buộc, trước onSubmit/POST ghi.
    expect(s.indexOf('phải là số hợp lệ')).toBeGreaterThan(s.indexOf('Vui lòng nhập ${fieldLabel(missing)}'));
    expect(s.indexOf('phải là số hợp lệ')).toBeLessThan(s.indexOf('onSubmit(applyEntityEdits(initial, edits))'));
    // Không áp luật không âm toàn cục cho EMR (chính sách dot-351/380).
    expect(s).not.toContain('phải là số không âm');
  });

  it('helper applyEntityEdits giữ nguyên: số hợp lệ ép số, rỗng giữ rỗng', () => {
    const s = read('web-emr/src/lib/emr-ui-helpers.ts');
    expect(s).toContain("typeof orig === 'number' && raw.trim() !== '' && !Number.isNaN(Number(raw))");
  });
});
