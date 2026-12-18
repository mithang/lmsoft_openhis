import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const apps = join(process.cwd(), '..');
const read = (p: string) => readFileSync(join(apps, p), 'utf8');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? tsxFiles(join(dir, e.name)) : e.name.endsWith('.tsx') ? [join(dir, e.name)] : [],
  );
}

describe('dot-380 kiểm tra biểu mẫu hộp thoại', () => {
  it('Base HOSP/Web + Herp: giá trị ngoài danh sách/trống bắt buộc bị chặn tiếng Việt trước POST', () => {
    for (const p of [
      'web-base-hosp/src/components/BaseCrudClient.tsx',
      'web-base-web/src/components/BaseCrudClient.tsx',
      'web-herp/src/components/HerpViews.tsx',
    ]) {
      const s = read(p);
      expect(s, p).toContain('allowedValues?: string[]');
      expect(s, p).toContain('Vui lòng nhập đúng ${a.promptField.label}');
      expect(s, p).toContain('Vui lòng nhập ${a.promptField.label}');
      // Chặn chạy trước lời gọi ghi; ô không khai luật giữ nguyên giá trị gốc.
      expect(s.indexOf('Vui lòng nhập đúng'), p).toBeLessThan(s.indexOf('bffPost(a.action'));
      expect(s, p).toContain('? value : v;');
    }
  });

  it('cấu hình: trạng thái/tải BHYT chỉ 0-1, mã liên hệ/nút bắt buộc; ô xóa-rỗng giữ nguyên', () => {
    const all = ['web-base-hosp', 'web-base-web', 'web-herp']
      .flatMap((a) => tsxFiles(join(apps, a, 'src')))
      .map((f) => readFileSync(f, 'utf8'))
      .join('\n');
    expect(all.match(/promptField: \{ name: 'zt'[^}]*allowedValues: \['0', '1'\]/g)).toHaveLength(6);
    expect(all.match(/promptField: \{ name: 'uploadYB'[^}]*allowedValues: \['0', '1'\]/g)).toHaveLength(2);
    expect(all.match(/promptField: \{ name: 'yfCode'[^}]*required: true/g)).toHaveLength(2);
    expect(all.match(/promptField: \{ name: 'keyValue'[^}]*required: true/g)).toHaveLength(2);
    // Gán người dùng/số hóa đơn có thể là xóa/gán rỗng: không ép luật.
    expect(all).toContain("promptField: { name: 'userIds', label: 'Mã người dùng (phân tách dấu phẩy)' }");
    expect(all).toContain("promptField: { name: 'fph', label: 'Số hóa đơn' }");
  });
});
