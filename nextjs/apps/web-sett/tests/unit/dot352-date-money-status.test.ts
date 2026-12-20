import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const apps = join(process.cwd(), '..');
const read = (p: string) => readFileSync(join(apps, p), 'utf8');
const code = (p: string) =>
  read(p)
    .split('\n')
    .filter((l) => !/^\s*(\*|\/\/)/.test(l))
    .join('\n');

describe('dot-352 ngày/tiền/trạng thái', () => {
  it('mobile + Sett không còn tên trường trạng thái thô trong câu chữ', () => {
    expect(code('mobile/src/lib/sett-api.ts')).not.toContain('mã zybz');
    // dot-1985: mobile qua formatTextValue (dot-1585) vào biến zybz.
    expect(code('mobile/src/lib/sett-api.ts')).toContain('Đang nằm (mã ${zybz})');
    expect(code('web-sett/src/lib/in-hos-summary.ts')).not.toContain('giữ mã thô');
  });

  it('lỗi DRG + mô tả rỗng không còn tên trường thô', () => {
    for (const f of ['web-cis/src/lib/drg-group.ts', 'web-mrqc/src/lib/drg-group.ts']) {
      const s = code(f);
      expect(s, f).not.toContain('số zyh');
      expect(s, f).not.toContain('Age trống');
      expect(s, f).not.toContain('DeptCode trống');
      expect(s, f).not.toContain('Sex trống');
      expect(s, f).not.toContain('Ryrq trống');
      expect(s, f).toContain('số nhập viện');
    }
    for (const f of [
      'web-mrqc/src/app/cay-benh-an/page.tsx',
      'web-mrqc/src/app/chan-doan/page.tsx',
      'web-mrqc/src/app/ho-so/xem-truoc/page.tsx',
      'web-mrqc/src/app/y-lenh/page.tsx',
      'web-emr/src/components/DoctorAdviceView.tsx',
    ]) {
      expect(code(f), f).not.toContain('zyh=');
      expect(code(f), f).not.toContain('yzlx=');
    }
  });
});
