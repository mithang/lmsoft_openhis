import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-298 rà luồng Sett/CIS/PDS', () => {
  it('menu hệ thống CIS/PDS không hiện identifier kỹ thuật', () => {
    for (const rel of ['../web-cis/src/components/RealMenu.tsx', 'src/components/RealMenu.tsx']) {
      const src = read(rel);
      expect(src).toContain('>Menu hệ thống</h2>');
      expect(src).not.toContain('Menu thật (BaseAPI)');
      expect(src).not.toContain('AppId {payload.appId}');
      expect(src).not.toContain('(HospAdmin)');
      expect(src).not.toContain('tới khi #62 xong');
    }
  });

  it('Sett nội trú và PDS phát thuốc không hiện mã trường/action gốc', () => {
    const settPage = read('../web-sett/src/app/danh-sach-noi-tru/page.tsx');
    const settList = read('../web-sett/src/components/InHosList.tsx');
    const pdsPage = read('src/app/phat-thuoc-ngoai-tru/page.tsx');
    const pdsClient = read('src/components/OutpatientPharmacyClient.tsx');

    expect(settPage).not.toContain('(PatientInHosList) — dữ liệu thật');
    expect(settList).not.toContain('(mã zybz=3)');
    expect(settList).not.toContain('nằm viện (#7)');
    expect(pdsPage).not.toContain('Ghi trạng thái phát (Updatefyzt)');
    expect(pdsClient).not.toContain('Số đơn (cfh)');
    expect(pdsClient).not.toContain('Hạn phát (yxq, ngày)');
    expect(pdsClient).not.toContain("'Ghi đã phát (Updatefyzt)'");
    // Mapping/action gốc vẫn giữ nguyên trong code.
    expect(pdsClient).toContain("callBff('Updatefyzt'");
    expect(pdsClient).toContain("pick(row, 'cfh')");
  });
});
