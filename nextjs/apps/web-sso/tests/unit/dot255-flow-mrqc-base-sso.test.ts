import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(process.cwd(), '..', '..', '..');

describe('dot-255 rà luồng MRQC/Base/SSO', () => {
  it('SSO launcher có nextUrl đủ 11 cổng, không chữ cũ/fetch failed', () => {
    const page = readFileSync(join(process.cwd(), 'src/app/page.tsx'), 'utf8');
    expect(page.match(/nextUrl: `\$\{[A-Z_]+_NEXT_URL\}\/login`/g)).toHaveLength(11);
    expect(page).not.toContain('Chưa có bản Next.js');
    expect(page).not.toContain('BLOCKED-JWT');
    expect(page).not.toContain('e.message');
    for (const port of [3520, 3020, 3521, 3534, 3537, 3536, 3535, 3532, 3531, 3533, 3538]) {
      expect(page).toContain(`http://127.0.0.1:${port}`);
    }
  });

  it('MRQC ngày đơn xin/hồ sơ qua formatCellValue, không fmt thô', () => {
    const donXin = readFileSync(
      join(root, 'nextjs/apps/web-mrqc/src/components/DonXinClient.tsx'), 'utf8');
    const hoSo = readFileSync(
      join(root, 'nextjs/apps/web-mrqc/src/components/PatientSearch.tsx'), 'utf8');
    expect(donXin).toContain("formatCellValue(r.ApplyDate ?? '', 'ApplyDate')");
    expect(donXin).toContain("formatCellValue(r.ApprovalDate ?? '', 'ApprovalDate')");
    expect(hoSo).toContain("formatCellValue(r.Ryrq ?? '', 'Ryrq')");
  });
});
