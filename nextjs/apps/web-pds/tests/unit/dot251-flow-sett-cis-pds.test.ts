import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-251 rà luồng Sett/CIS/PDS', () => {
  it('PDS phát thuốc ngoại trú định dạng ngày/tiền vi-VN, không ISO thô', () => {
    const client = read('src/components/OutpatientPharmacyClient.tsx');
    expect(client).toContain("import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n'");
    expect(client).toContain("fmt(row, 'sfsj')");
    expect(client).toContain("fmt(row, 'je', 'zje')");
    expect(client).toContain("fmt(row, 'dj')");
    expect(client).not.toContain("pick(row, 'sfsj')");
  });

  it('i18n coi dj (đơn giá) là khóa tiền', () => {
    const format = read('../../packages/i18n/src/format.ts');
    expect(format).toContain('^dj$');
  });

  it('Sett nội trú/ra viện không còn chữ cũ tên demo tiếng Trung', () => {
    for (const rel of [
      '../web-sett/src/components/InHosList.tsx',
      '../web-sett/src/components/DischargeList.tsx',
      '../web-sett/src/lib/in-hos-list.ts',
      '../web-sett/src/lib/discharge-list.ts',
    ]) {
      const src = read(rel);
      expect(src).not.toContain('阿炳');
      expect(src).not.toContain('tên BN demo còn tiếng Trung');
      expect(src).not.toContain('Tên bệnh nhân demo còn tiếng Trung');
    }
  });
});
