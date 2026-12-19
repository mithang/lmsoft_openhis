import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  departmentText,
  operatorGreetingText,
  plainCellText,
  userZtSuffix,
} from '@/lib/or-lookup';

/**
 * dot-1606 OR residual chắc chắn (stacked dot-1594 06993bc5c): text hiển
 * thị thường còn sót guard rỗng/toàn khoảng trắng sau dot-1482 (ẩn GUID
 * tổ chức/người dùng ở chon-co-so + nguoi-dung) và dot-1551 (plainCellText):
 * - RealMenu còn fallback GUID organizeId cắt 8 ký tự khi organizeName
 *   null, và hiện trắng khi organizeName ''/toàn khoảng trắng (?? chỉ
 *   chặn null) -> plainCellText(organizeName), hết GUID.
 * - Người dùng: guard zt cũ `!== ''` lọt toàn khoảng trắng thành
 *   `(Trạng thái   )`, mã lạ hiện `Trạng thái X` lệch mẫu chưa xác minh;
 *   khoa có tên mà mã rỗng hiện `Tên (—)` -> departmentText/userZtSuffix
 *   dùng chung danh sách + chi tiết.
 * - Trang chủ: userName null hiện mã hai lần `X (X)`, userName toàn
 *   khoảng trắng chặn fallback mã + suffix `(   )` -> operatorGreetingText;
 *   cột yfCode/yfmc thô trắng khi rỗng (yfmc/yfCode string non-null
 *   shared-types vẫn có thể '' như py dot-1542) -> plainCellText, cùng
 *   DrugUsageDictionary yfCode/yfmc/jxCode/danh sách mã.
 * Chỉ hiển thị; payload/filter/key/session/clipboard không đổi. Không
 * or-api.ts/Shell/backend/allowlist mới. ks/DeptCode (chưa danh mục khoa
 * allowlist), ssdm nhập tay (GetOplist top 100), yplx/zt trang chủ
 * `Loại/Hiệu lực X` (khóa dot-1551) giữ nguyên — khóa không đụng ở dưới.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const count = (s: string, needle: string) => s.split(needle).length - 1;

describe('dot-1606 departmentText/userZtSuffix/operatorGreetingText', () => {
  it('departmentText: tên+mã, tên không mã hết (—), mã không tên, cả hai rỗng —', () => {
    expect(departmentText('Khoa fixture', 'K01')).toBe('Khoa fixture (K01)');
    expect(departmentText('Khoa fixture', null)).toBe('Khoa fixture');
    expect(departmentText('Khoa fixture', '   ')).toBe('Khoa fixture');
    expect(departmentText(null, 'K01')).toBe('K01');
    expect(departmentText('  ', '')).toBe('—');
    expect(departmentText(undefined, undefined)).toBe('—');
  });

  it('userZtSuffix: 1/0 nhãn, trim mã, lạ chưa xác minh, rỗng không suffix', () => {
    expect(userZtSuffix('1')).toBe(' (Đang dùng)');
    expect(userZtSuffix('0')).toBe(' (Ngừng dùng)');
    expect(userZtSuffix(' 1 ')).toBe(' (Đang dùng)');
    expect(userZtSuffix('9')).toBe(' (Mã 9 (chưa xác minh ý nghĩa))');
    expect(userZtSuffix('   ')).toBe('');
    expect(userZtSuffix('')).toBe('');
    expect(userZtSuffix(null)).toBe('');
    expect(userZtSuffix(undefined)).toBe('');
  });

  it('operatorGreetingText: hết trùng mã X (X), whitespace fallback, rỗng —', () => {
    expect(operatorGreetingText('Người fixture', 'NV01')).toBe('Người fixture (NV01)');
    expect(operatorGreetingText(null, 'NV01')).toBe('NV01');
    expect(operatorGreetingText('NV01', 'NV01')).toBe('NV01');
    expect(operatorGreetingText('   ', 'NV01')).toBe('NV01');
    expect(operatorGreetingText('Người fixture', '  ')).toBe('Người fixture');
    expect(operatorGreetingText(null, null)).toBe('—');
    expect(operatorGreetingText('', undefined)).toBe('—');
  });

  it('plainCellText ô mã/tên cách dùng: rỗng —, thật nguyên văn', () => {
    expect(plainCellText('')).toBe('—');
    expect(plainCellText('   ')).toBe('—');
    expect(plainCellText('YF01')).toBe('YF01');
  });
});

describe('dot-1606 wiring hiển thị', () => {
  it('RealMenu: plainCellText(organizeName), hết GUID slice; route hết comment GUID', () => {
    const menu = read('src/components/RealMenu.tsx');
    expect(menu).toContain('Tổ chức hiện tại: {plainCellText(payload.organizeName)}');
    expect(menu).not.toContain('organizeId.slice');
    expect(read('src/app/api/menu/route.ts')).not.toContain('fallback GUID cắt ngắn');
  });

  it('nguoi-dung danh sách + chi tiết dùng chung departmentText/userZtSuffix', () => {
    const list = read('src/app/nguoi-dung/UsersClient.tsx');
    const detail = read('src/app/nguoi-dung/[account]/UserDetailClient.tsx');
    expect(list).toContain('departmentText(r.departmentName, r.departmentCode)');
    expect(list).toContain('{userZtSuffix(r.zt)}');
    expect(detail).toContain('departmentText(row.departmentName, row.departmentCode)');
    expect(detail).toContain('${userZtSuffix(row.zt)}');
    expect(list).not.toContain('Trạng thái ${r.zt}');
    expect(detail).not.toContain('Trạng thái ${row.zt}');
  });

  it('trang chủ greeting + yfCode/yfmc plainCellText; khóa dot-1551 yplx/zt giữ', () => {
    const page = read('src/app/page.tsx');
    expect(page).toContain('operatorGreetingText(operator.userName, operator.userCode)');
    expect(page).toContain("{ key: 'yfCode', header: 'Mã', render: (r) => plainCellText(r.yfCode) }");
    expect(page).toContain("{ key: 'yfmc', header: 'Tên cách dùng', render: (r) => plainCellText(r.yfmc) }");
    expect(page).toContain("{ key: 'yplx', header: 'Loại', render: (r) => drugUsageYplxCellText(r.yplx) }");
    expect(page).toContain("{ key: 'zt', header: 'Hiệu lực', render: (r) => drugUsageZtCellText(r.zt) }");
  });

  it('DrugUsageDictionary: yfCode/yfmc/jxCode/danh sách mã plainCellText, chép mã nguyên', () => {
    const dict = read('src/components/DrugUsageDictionary.tsx');
    expect(count(dict, 'plainCellText(r.yfCode)')).toBe(2);
    expect(dict).toContain("{ key: 'yfmc', header: 'Tên cách dùng', render: (r) => plainCellText(r.yfmc) }");
    expect(dict).toContain('plainCellText(r.jxCode)');
    expect(dict).toContain('copyYfCode(r.yfCode)');
  });

  it('ks/DeptCode join tên khoa dot-1623, ssdm nhập tay giữ nguyên', () => {
    expect(read('src/app/sap-xep/chi-tiet/Client.tsx')).toContain("{key:'ks',label:'Khoa',format:(v)=>departmentNameLabel(v,deptNames)}");
    expect(read('src/app/lich-mo/dang-ky/Client.tsx')).toContain("{key:'DeptCode',label:'Khoa',format:(v)=>departmentNameLabel(v,deptNames)}");
    expect(read('src/app/lich-mo/dang-ky/Client.tsx')).toContain("{name:'ssdm',label:'Mã phẫu thuật',required:true}");
  });
});
