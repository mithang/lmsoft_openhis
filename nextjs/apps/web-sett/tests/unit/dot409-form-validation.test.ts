import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const apps = join(process.cwd(), '..');
const read = (p: string) => readFileSync(join(apps, p), 'utf8');

describe('dot-409 kiểm tra biểu mẫu EMR EntityForm', () => {
  it('trường gốc là số: chữ/1e999 bị chặn tiếng Việt trước onSubmit, âm/rỗng giữ nguyên', () => {
    const s = read('web-emr/src/components/EmrUi.tsx');
    expect(s).toContain("typeof initial[k] === 'number'");
    // dot-2141: dot-2095 chặt hơn finite trần — isPlainDecimalText chặn
    // cả hex/scientific ('0x10'/'1e2') lẫn chữ/1e999, âm/thập phân giữ.
    expect(s).toContain("!isPlainDecimalText(edits[k] ?? '')");
    expect(s).toContain('Trường ${fieldLabel(badNum)} phải là số hợp lệ');
    // Chặn chạy sau kiểm bắt buộc, trước onSubmit/POST ghi. Khóa đúng
    // thông báo badNum (không lấy lần xuất hiện đầu của badKind dot-1461)
    // và chữ ký onSubmit hiện tại kèm fieldKinds (dot-1461: trường mới
    // chuỗi-số theo metadata DTO; validation dot-409 không đổi thứ tự).
    const badNumMsg = s.indexOf('Trường ${fieldLabel(badNum)} phải là số hợp lệ');
    expect(badNumMsg).toBeGreaterThan(s.indexOf('Vui lòng nhập ${fieldLabel(missing)}'));
    expect(badNumMsg).toBeLessThan(s.indexOf('onSubmit(applyEntityEdits(initial, edits, fieldKinds))'));
    // Không áp luật không âm toàn cục cho EMR (chính sách dot-351/380).
    expect(s).not.toContain('phải là số không âm');
  });

  it('helper applyEntityEdits giữ nguyên: số hợp lệ ép số, rỗng giữ rỗng', () => {
    const s = read('web-emr/src/lib/emr-ui-helpers.ts');
    expect(s).toContain("typeof orig === 'number' && raw.trim() !== '' && isPlainDecimalText(raw)");
  });
});
