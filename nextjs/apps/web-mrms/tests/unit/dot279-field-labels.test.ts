import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-279: lưới MRMS /danh-muc/phi không còn tiêu đề "Trường dữ liệu"/cột GUID dẫn đầu.
const root = join(process.cwd(), '..', '..', '..');
const labels = readFileSync(join(root, 'nextjs/packages/i18n/src/field-labels.ts'), 'utf8');
const phi = readFileSync(join(process.cwd(), 'src/app/danh-muc/phi/page.tsx'), 'utf8');
const parity = readFileSync(join(process.cwd(), 'src/components/MrmsParity.tsx'), 'utf8');

describe('dot-279 nhãn trường lưới', () => {
  it('từ điển có nhãn khóa loại phí 3 cấp', () => {
    for (const k of ['code1', 'name1', 'code2', 'name2', 'code3', 'name3', 'ParentCode', 'Lev']) {
      expect(labels).toContain(`${k}:`);
    }
  });
  it('trang phí cấu hình cột tường minh, không cột tự động rỗng', () => {
    expect(phi).not.toContain('columns={[]}');
    expect(phi).toContain("key:'code1'");
    expect(phi).toContain("key:'name3'");
  });
  it('cột tự động đẩy khóa id/GUID xuống cuối', () => {
    // dot-1295: logic khóa Id chuyển sang lib dùng chung (ẩn Id trần,
    // *Id xuống cuối); component chỉ gọi visibleAutoColumnKeys.
    const autoCols = readFileSync(join(process.cwd(), 'src/lib/mrms-auto-columns.ts'), 'utf8');
    expect(parity).toContain('autoKeys');
    expect(parity).toContain('visibleAutoColumnKeys');
    expect(autoCols).toContain('/^id\\d*$/i');
  });
});
