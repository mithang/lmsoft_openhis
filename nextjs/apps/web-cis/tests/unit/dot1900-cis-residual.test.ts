import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  deptOptionsFromRows,
  lockText,
  userCellText,
} from '@/app/nguoi-dung/UsersClient';
import { displayText } from '@/lib/text-normalize';

/**
 * dot-1900 CIS residual (stacked dot-1892 7e3bbd0c0, base V2.2
 * 544f734ca): verify dot-1892 chưa xuất hiện khi mở vòng nên không
 * fix-forward bắt buộc từ verify đó; đóng residual Users text()
 * của verify dot-1889 mục 5 (phân xử departmentName).
 * Xét từng call-site text() danh sách + chi tiết (account/name/gh/
 * departmentName/Code/organizeName/Id/id/topOrganizeId/
 * languageType, BFF optStr string|null): không ô boolean thật —
 * locked boolean thật đi lockText riêng. Boolean vô hướng/phần tử
 * boolean trong mảng là sai kiểu -> '—'/bỏ, bảng Khoa lùi mã như
 * deptOptions; mảng vô hướng tên khoa vẫn nối chủ đích dot-1756
 * (không blanket normalizeYplxCode). LisPacs cellValue (yjbz Có
 * yêu cầu boolean thật) + CatalogClient boolean chủ đích không
 * chạm; RealMenu/chon-co-so/DRG/sett-query/F-API-01/KcApply/menu
 * numeric không chạm; widen outpRegTotalFee dot-1795 giữ nguyên.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-1900 Users/UserDetail text() boolean sai kiểu', () => {
  it('boolean vô hướng: ô mới —, ô cũ Có/Không (discriminating)', () => {
    expect(userCellText(true)).toBe('—');
    expect(userCellText(false)).toBe('—');
    expect(displayText(true)).toBe('Có');
    expect(displayText(false)).toBe('Không');
    // Điều kiện bảng Khoa: boolean -> '—' nên lùi mã, không 'Có (KS01)'.
    const deptCell = (name: unknown, code: unknown) =>
      userCellText(name) !== '—'
        ? `${userCellText(name)} (${userCellText(code)})`
        : userCellText(code);
    expect(deptCell(true, 'KS01')).toBe('KS01');
    expect(deptCell(false, 'KS01')).toBe('KS01');
    expect(deptCell('Khoa A', 'KS01')).toBe('Khoa A (KS01)');
  });

  it('mảng dot-1756 giữ nối, phần tử boolean bị bỏ', () => {
    expect(userCellText(['Khoa', 'A'])).toBe('Khoa, A');
    expect(userCellText([true, 'Khoa'])).toBe('Khoa');
    expect(userCellText([false])).toBe('—');
    expect(userCellText([true, NaN, ' x '])).toBe('x');
    expect(displayText([true, 'Khoa'])).toBe('Có, Khoa');
    // Option khoa nhất quán ô bảng: mảng boolean+khoa, boolean lùi mã.
    expect(
      deptOptionsFromRows([
        { departmentCode: 'A', departmentName: [true, 'Khoa'] as never },
        { departmentCode: 'B', departmentName: true as never },
        { departmentCode: 'C', departmentName: ['Khoa', 'C'] as never },
      ]),
    ).toEqual([
      { code: 'B', name: 'B' },
      { code: 'A', name: 'Khoa' },
      { code: 'C', name: 'Khoa, C' },
    ]);
  });

  it('giá trị thật giữ nguyên kể cả 0; locked boolean thật qua lockText', () => {
    expect(userCellText('  Nguyen Van A ')).toBe('Nguyen Van A');
    expect(userCellText('000000')).toBe('000000');
    expect(userCellText(0)).toBe('0');
    expect(userCellText('0')).toBe('0');
    expect(userCellText(null)).toBe('—');
    expect(userCellText('   ')).toBe('—');
    expect(userCellText({ x: 1 })).toBe('—');
    expect(lockText(true)).toBe('Đã khóa');
    expect(lockText(false)).toBe('Không khóa');
  });

  it('source-lock: chi tiết dùng chung userCellText, cấm blanket còn nguyên', () => {
    const detail = src('app/nguoi-dung/[account]/UserDetailClient.tsx');
    expect(detail).toContain('return userCellText(v);');
    expect(detail).not.toContain('return displayText(v);');
    const users = src('app/nguoi-dung/UsersClient.tsx');
    expect(users).toContain('userCellText(row.departmentName)');
    expect(users).not.toContain('displayText(row.departmentName)');
    // Boolean thật/chủ đích ngoài phạm vi không bị chuẩn hoá blanket.
    expect(src('components/LisPacsBrowser.tsx')).toContain(
      "key: 'yjbz', header: 'Có yêu cầu'",
    );
    expect(src('components/LisPacsBrowser.tsx')).toContain(
      'return displayText(v);',
    );
    expect(src('components/CatalogClient.tsx')).toContain(
      "if (typeof value === 'boolean') return value ? 'Có' : 'Không';",
    );
    // Widen dot-1795 + tab DRG nguyên.
    expect(src('lib/outp-reg.ts')).toContain('ghf?: unknown;');
    expect(src('components/PatientRecord360Search.tsx')).toContain(
      'drg.data.input.zdList.join',
    );
  });
});
