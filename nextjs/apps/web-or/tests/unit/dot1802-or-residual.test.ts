import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { drugUsageZtCellText } from '@/lib/drug-usage-dict';
import { languageTypeLabel, sqztLabel, ztLabel } from '@/lib/or-enum-labels';
import { departmentText, operatorGreetingText } from '@/lib/or-lookup';
import { cardtypeLabel, zybzLabel } from '@/lib/pat-enum-labels';

/**
 * dot-1802 OR residual (stacked dot-1797 c3babffc4, base V2.2
 * 544f734ca; dot-1797-verify PASS tĩnh xuất hiện trước commit,
 * không fix-forward bắt buộc, foldText trùng để lại).
 * FE/BFF tĩnh, không backend: labelFrom map[code] mã prototype-key
 * trả Object.prototype/hàm không phải string, drugUsageZtCellText
 * zt True/bool bản sao sót, dashboard yplx bao khoảng trắng bỏ lọc
 * (bản sao sót route dot-1797), route patients zyh/djzt/ngày đệm
 * khoảng trắng gửi trần, departmentText/operatorGreetingText tên/mã
 * đệm khoảng trắng hiển thị/trùng suffix oan. Không chạm
 * users.ts/or-api.ts (union merge-tree, users sort nguyên),
 * Shell/HO71/allowlist/backend, svcOrganizeId fallback/Lưu mẫu
 * phí/BedCode, không probe GetNewFieldUniqueValueDB; hủy-only/
 * multi-cancel nguyên.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('dot-1802 OR residual', () => {
  it('labelFrom: mã prototype-key là mã lạ chưa xác minh, nhãn thật nguyên', () => {
    for (const code of ['__proto__', 'constructor', 'toString', 'hasOwnProperty']) {
      expect(sqztLabel(code)).toBe(`Mã ${code} (chưa xác minh ý nghĩa)`);
      expect(zybzLabel(code)).toBe(`Mã ${code} (chưa xác minh ý nghĩa)`);
      expect(cardtypeLabel(code)).toBe(`Mã ${code} (chưa xác minh ý nghĩa)`);
      expect(typeof sqztLabel(code)).toBe('string');
    }
    expect(sqztLabel('1')).toBe('Chờ duyệt');
    expect(sqztLabel(2)).toBe('Đã duyệt');
    expect(zybzLabel('0')).toBe('Nhập viện mới');
    expect(sqztLabel('')).toBe('—');
    expect(sqztLabel('9')).toBe('Mã 9 (chưa xác minh ý nghĩa)');
    // languageTypeLabel khóa dot-1497 nguyên ('EN' không mượn nhãn).
    expect(languageTypeLabel('en')).not.toContain('chưa xác minh');
    expect(languageTypeLabel('EN')).toBe('Mã EN (chưa xác minh ý nghĩa)');
    expect(ztLabel('True')).not.toContain('chưa xác minh');
  });

  it('drugUsageZtCellText: zt True/true/False/false như 1/0, lạ/rỗng nguyên', () => {
    expect(drugUsageZtCellText('1')).toBe('✓ Hiệu lực');
    expect(drugUsageZtCellText('True')).toBe('✓ Hiệu lực');
    expect(drugUsageZtCellText(true)).toBe('✓ Hiệu lực');
    expect(drugUsageZtCellText(' true ')).toBe('✓ Hiệu lực');
    expect(drugUsageZtCellText('0')).toBe('Ngừng dùng');
    expect(drugUsageZtCellText('False')).toBe('Ngừng dùng');
    expect(drugUsageZtCellText(false)).toBe('Ngừng dùng');
    expect(drugUsageZtCellText('2')).toBe('Mã 2 (chưa xác minh ý nghĩa)');
    expect(drugUsageZtCellText('')).toBe('—');
    expect(drugUsageZtCellText(null)).toBe('—');
    expect(drugUsageZtCellText(undefined)).toBe('—');
  });

  it('departmentText/operatorGreetingText: tên/mã đệm khoảng trắng trim, hết trùng suffix', () => {
    expect(departmentText(' Khoa Ngoại ', ' KS01 ')).toBe('Khoa Ngoại (KS01)');
    expect(departmentText(' Khoa Ngoại ', null)).toBe('Khoa Ngoại');
    expect(departmentText(null, ' KS01 ')).toBe('KS01');
    expect(departmentText('  ', '')).toBe('—');
    expect(departmentText('Khoa fixture', 'K01')).toBe('Khoa fixture (K01)');
    expect(operatorGreetingText(' NV01 ', 'NV01')).toBe('NV01');
    expect(operatorGreetingText(' Người fixture ', ' NV01 ')).toBe('Người fixture (NV01)');
    expect(operatorGreetingText(null, ' NV01 ')).toBe('NV01');
    expect(operatorGreetingText('   ', 'NV01')).toBe('NV01');
    expect(operatorGreetingText(null, null)).toBe('—');
  });

  it('needle dashboard yplx trim + patients route trim, users sort nguyên', () => {
    const page = read('src/app/page.tsx');
    expect(page).toContain("const rawYplx = (sp.yplx ?? '').trim();");
    expect(page).toContain("rawYplx === '1' || rawYplx === '2'");
    expect(page).not.toContain("sp.yplx === '1'");
    const patients = read('src/app/api/or/patients/route.ts');
    expect(patients).toContain("zyh: (q.zyh ?? '').trim()");
    expect(patients).toContain("djzt: (q.djzt ?? '').trim()");
    expect(patients).toContain("ksrq: (q.ksrq ?? '').trim()");
    expect(patients).toContain("jsrq: (q.jsrq ?? '').trim()");
    const users = read('src/lib/users.ts');
    expect(users).toContain('Object.keys(USER_SORT_FIELDS)');
    const baseapi = read('src/lib/baseapi.ts');
    expect(baseapi).toContain('svcOrganizeId');
  });
});
