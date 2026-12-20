import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  extractItemDetailsItems,
  itemDictionaryLabel,
  itemNameMap,
} from '@/lib/cyfs-dictionary';
import { departmentNameLabel, extractDepartmentItems } from '@/lib/department-dictionary';
import { workspaceOf } from '@/lib/menu';
import { catalogNameLabel, parseRoomList, parseStaffList } from '@/lib/or-catalog-options';
import { parseNotchGradeList, qkdjLabel } from '@/lib/or-enum-labels';

/**
 * dot-1776 OR residual (stacked dot-1768 f51aa1922, base V2.2
 * 544f734ca; đọc dot-1768-report + dot-1763-verify PASS tĩnh,
 * dot-1768-verify PASS tĩnh xuất hiện trong vòng, không fix-forward; merge-tree 2 conflict or-api union + users.ts giữ bản dot-1768, vòng này không chạm users.ts).
 * FE/BFF tĩnh, không backend:
 * - baseapi: bản sao getSysUserPage còn keyword khoảng trắng gửi trần
 *   (lỗi dot-1768 đã sửa ở users.ts) + page/rows NaN/lẻ; getMenuList
 *   roleIdList chỉ khoảng trắng chặn enrich vai trò, userId khoảng
 *   trắng che userId thật; getMediUsageList code khoảng trắng/yplx
 *   NaN/Infinity/lẻ gửi trần upstream.
 * - menu workspaceOf: tên nhóm đã dịch có dấu không chứa chuỗi không
 *   dấu nên rơi vào Quản trị -> bỏ dấu/gộp khoảng trắng khi khớp.
 * - catalog/dictionary/khoa/qkdj: mã trùng/khớp khác hoa-thường là
 *   cùng mã (lọc khoa/org đã không phân biệt hoa-thường) -> dedupe giữ
 *   mục đầu, nhãn khớp chính xác thắng trước rồi mới hoa-thường.
 * Không or-api/Shell/HO71/allowlist/backend, không đụng svcOrganizeId
 * fallback/Lưu mẫu phí/BedCode, không probe GetNewFieldUniqueValueDB.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('dot-1776 baseapi whitespace/NaN (needle, không gọi upstream)', () => {
  it('getMediUsageList/getSysUserPage/getMenuList chuẩn hóa trước upstream', () => {
    const src = read('src/lib/baseapi.ts');
    const medi = src.slice(src.indexOf('export async function getMediUsageList'), src.indexOf('export async function getDrugFormulationUsageList'));
    expect(medi).toContain("code?.trim() ? code.trim() : undefined");
    expect(medi).toContain('Number.isInteger(yplx)');
    const users = src.slice(src.indexOf('export async function getSysUserPage'), src.indexOf('export async function getMenuList'));
    expect(users).toContain("keyword?.trim() ?? ''");
    expect(users).toContain('Number.isInteger(page)');
    expect(users).toContain('Number.isInteger(rows)');
    expect(users).not.toContain("keyword ?? ''");
    const menu = src.slice(src.indexOf('export async function getMenuList('), src.indexOf('export async function getMenuListbyAppId'));
    expect(menu).toContain('cleanRoles(operator.roleIdList).length > 0');
    expect(menu).toContain('svcEnvelope(operatorUserId, operator)');
    expect(menu).toContain('RoleIdList: cleanRoles(full.roleIdList)');
    expect(menu).not.toContain('full.userId ?? operator.userId');
    // svcOrganizeId fallback demo giữ nguyên residual chờ quyết cùng union.
    expect(src).toContain('operator?.topOrganizeId || operator?.organizeId || SVC_DEMO_ORGANIZE_ID');
  });
});

describe('dot-1776 workspaceOf tên nhóm có dấu', () => {
  it('khớp nhóm theo tên đã dịch, tên không dấu cũ nguyên', () => {
    expect(workspaceOf('Trạm bác sĩ ngoại trú')).toBe('Khám ngoại trú');
    expect(workspaceOf('Bệnh án nội trú')).toBe('Nội trú');
    expect(workspaceOf('Dược / Vật tư')).toBe('Dược / Vật tư');
    expect(workspaceOf('Viện phí')).toBe('Viện phí');
    expect(workspaceOf('Khám từ xa')).toBe('Khám từ xa');
    expect(workspaceOf('Bệnh án')).toBe('Bệnh án');
    expect(workspaceOf('Điều dưỡng')).toBe('Điều dưỡng');
    expect(workspaceOf('Nha thuoc noi tru')).toBe('Nội trú');
    expect(workspaceOf('  Ngoai   tru  ')).toBe('Khám ngoại trú');
    expect(workspaceOf('Quan ly phau thuat')).toBe('Quản trị, mẫu & kỹ thuật');
  });
});

describe('dot-1776 catalog mã hoa-thường', () => {
  it('dedupe giữ mục đầu, nhãn khớp khác hoa-thường', () => {
    expect(parseRoomList([
      { Code: 'P1', Name: 'Phòng mổ 1' },
      { Code: 'p1', Name: 'Phòng trùng' },
      { Code: 'P2', Name: 'Phòng mổ 2' },
    ])).toEqual([
      { code: 'P1', name: 'Phòng mổ 1' },
      { code: 'P2', name: 'Phòng mổ 2' },
    ]);
    const staff = parseStaffList([{ rygh: 'BS01', ryxm: 'Bác sĩ một' }]);
    expect(catalogNameLabel('bs01', staff)).toBe('Bác sĩ một');
    expect(catalogNameLabel('BS01', staff)).toBe('Bác sĩ một');
    expect(catalogNameLabel('XX', staff)).toBe('Mã XX (chưa xác minh ý nghĩa)');
    expect(catalogNameLabel('bs01', null)).toBe('bs01');
  });
});

describe('dot-1776 dictionary/khoa mã hoa-thường', () => {
  it('extract/map dedupe giữ đầu, nhãn khớp khác hoa-thường', () => {
    const items = extractItemDetailsItems(
      [{ type: 'RelativeType', items: [
        { code: 'CH', name: 'Chồng', zt: '1' },
        { code: 'ch', name: 'Trùng', zt: '1' },
      ] }],
      'RelativeType',
    );
    expect(items).toEqual([{ code: 'CH', name: 'Chồng' }]);
    const names = itemNameMap([...items, { code: 'ch', name: 'Trùng sau' }]);
    expect(names.size).toBe(1);
    expect(itemDictionaryLabel('ch', names)).toBe('Chồng');
    expect(itemDictionaryLabel('XX', names)).toBe('Mã XX (chưa xác minh ý nghĩa)');
    const dept = extractDepartmentItems(
      [
        { code: 'KS01', name: 'Khoa Sản', organizeId: 'ORG-A', zt: '1' },
        { code: 'ks01', name: 'Khoa trùng', organizeId: 'org-a', zt: '1' },
      ],
      ['org-a'],
    );
    expect(dept).toEqual([{ code: 'KS01', name: 'Khoa Sản' }]);
    expect(departmentNameLabel('ks01', itemNameMap(dept))).toBe('Khoa Sản');
  });
});

describe('dot-1776 qkdj mã hoa-thường', () => {
  it('dedupe giữ đầu, nhãn khớp khác hoa-thường', () => {
    const grades = parseNotchGradeList([
      { Code: 'I', Name: 'Cấp I vết mổ' },
      { Code: 'i', Name: 'Trùng' },
    ]);
    expect(grades).toEqual([{ code: 'I', name: 'Cấp I vết mổ' }]);
    expect(qkdjLabel('i', grades)).toBe('Cấp I vết mổ');
    expect(qkdjLabel('X9', grades)).toBe('Mã X9 (chưa xác minh ý nghĩa)');
  });
});
