import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  actionSuccessText,
  departmentOptionsFromRows,
  departmentText,
  firstNonEmptyText,
  operatorShellText,
} from '@/lib/or-lookup';

/**
 * dot-1615 OR residual chắc chắn (stacked dot-1606 c13ef3ef9): text hiển
 * thị thường còn sót guard rỗng/toàn khoảng trắng sau dot-1606 —
 * - 19 page truyền Shell (không chạm Shell.tsx) cũ
 *   `userCode ?? userName ?? ''` lọt userCode ''/toàn khoảng trắng chặn
 *   fallback userName -> operatorShellText.
 * - Dropdown khoa người dùng nhận mã khoa toàn khoảng trắng, tên rỗng
 *   hiện "   (mã)"/"mã (mã)" và che tên thật cùng mã ->
 *   departmentOptionsFromRows + departmentText; footer còn ghi "mã rút
 *   gọn" trái dot-1482/1606 -> sửa chữ.
 * - RealMenu tên mục rỗng/toàn khoảng trắng hiện trắng, urlAddress toàn
 *   khoảng trắng hiện dòng trắng -> plainCellText/isEmptyCellValue.
 * - PatientSearch `detail ?? error` lọt detail rỗng chặn error;
 *   BlockedPanel unlock toàn khoảng trắng hiện dòng trắng; OrParity
 *   message/số đơn/số đăng ký toàn khoảng trắng lọt filter(Boolean).
 * - Test cũ dot1551 dòng 62-63 còn kỳ vọng guard isEmptyCellValue tại
 *   chỗ đã gỡ ở dot-1606 -> cập nhật sang departmentText (không nới
 *   guard); cùng lớp kỳ vọng oproom plainCellText đã sang
 *   catalogNameLabel từ dot-1574.
 * Chỉ hiển thị; payload/filter/key/session/clipboard không đổi. Không
 * or-api.ts/Shell/backend/allowlist mới. ks/DeptCode, ssdm nhập tay,
 * yplx/zt trang chủ khóa dot-1551 giữ nguyên.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

const SHELL_PAGES = [
  'src/app/page.tsx',
  'src/app/bao-cao/page.tsx',
  'src/app/ca-mo/page.tsx',
  'src/app/ca-mo/dang-ky-sau-mo/page.tsx',
  'src/app/cap-bac/page.tsx',
  'src/app/chon-co-so/page.tsx',
  'src/app/gay-me/page.tsx',
  'src/app/lich-mo/page.tsx',
  'src/app/lich-mo/chi-tiet/page.tsx',
  'src/app/lich-mo/dang-ky/page.tsx',
  'src/app/mau-phi/page.tsx',
  'src/app/nguoi-dung/page.tsx',
  'src/app/nguoi-dung/[account]/page.tsx',
  'src/app/nhan-vien/page.tsx',
  'src/app/phi-mo/page.tsx',
  'src/app/phong-mo/page.tsx',
  'src/app/sap-xep/page.tsx',
  'src/app/sap-xep/chi-tiet/page.tsx',
  'src/app/tra-cuu-cach-dung-thuoc/page.tsx',
];

describe('dot-1615 helper hiển thị', () => {
  it('operatorShellText: ưu tiên mã, mã rỗng fallback tên, cả hai rỗng —', () => {
    expect(operatorShellText('NV01', 'Người fixture')).toBe('NV01');
    expect(operatorShellText('', 'Người fixture')).toBe('Người fixture');
    expect(operatorShellText('   ', 'Người fixture')).toBe('Người fixture');
    expect(operatorShellText(null, 'Người fixture')).toBe('Người fixture');
    expect(operatorShellText('  ', null)).toBe('—');
    expect(operatorShellText(undefined, '')).toBe('—');
  });

  it('firstNonEmptyText: bỏ rỗng/toàn khoảng trắng, hết thì —', () => {
    expect(firstNonEmptyText('Chi tiết', 'Lỗi')).toBe('Chi tiết');
    expect(firstNonEmptyText('', 'Lỗi thật')).toBe('Lỗi thật');
    expect(firstNonEmptyText('   ', null, 'Không rõ lỗi.')).toBe('Không rõ lỗi.');
    expect(firstNonEmptyText(null, undefined, '')).toBe('—');
  });

  it('departmentOptionsFromRows: bỏ mã rỗng, tên thật thắng tên rỗng, không trùng mã', () => {
    const opts = departmentOptionsFromRows([
      { departmentCode: '   ', departmentName: 'Khoa ma' },
      { departmentCode: null, departmentName: 'Khoa ma' },
      { departmentCode: 'K02', departmentName: '   ' },
      { departmentCode: 'K01', departmentName: null },
      { departmentCode: 'K01', departmentName: 'Khoa fixture' },
      { departmentCode: 'K01', departmentName: 'Tên sau không thắng' },
    ]);
    expect(opts).toEqual([
      { code: 'K02', name: '' },
      { code: 'K01', name: 'Khoa fixture' },
    ]);
    // Nhãn dropdown: tên rỗng chỉ mã (hết "   (K02)"/"K02 (K02)").
    expect(departmentText(opts[0].name, opts[0].code)).toBe('K02');
    expect(departmentText(opts[1].name, opts[1].code)).toBe('Khoa fixture (K01)');
    expect(departmentOptionsFromRows([])).toEqual([]);
  });

  it('actionSuccessText: bỏ phần rỗng, hết phần thật mới câu mặc định', () => {
    expect(actionSuccessText('Đã lưu', 'D01', 'S01')).toBe(
      'Đã lưu — Số đơn: D01 — Số đăng ký: S01',
    );
    expect(actionSuccessText('   ', 'D01', '  ')).toBe('Số đơn: D01');
    expect(actionSuccessText(null, '', undefined)).toBe('Thao tác thành công.');
    expect(actionSuccessText('  ', ' ', ' ')).toBe('Thao tác thành công.');
  });
});

describe('dot-1615 wiring hiển thị', () => {
  it('19 page Shell dùng operatorShellText, hết mẫu ?? userName', () => {
    expect(SHELL_PAGES).toHaveLength(19);
    for (const rel of SHELL_PAGES) {
      const src = read(rel);
      expect(src).toContain(
        '<Shell userCode={operatorShellText(operator.userCode, operator.userName)}>',
      );
      expect(src).not.toContain('operator.userCode ?? operator.userName');
    }
  });

  it('nguoi-dung dropdown khoa + footer hết chữ mã rút gọn', () => {
    const list = read('src/app/nguoi-dung/UsersClient.tsx');
    expect(list).toContain('setDeptOptions(departmentOptionsFromRows(body.data))');
    expect(list).toContain('{departmentText(d.name, d.code)}');
    expect(list).toContain('departmentText(found.name, found.code)');
    expect(list).not.toContain('row.departmentName ?? row.departmentCode');
    expect(list).not.toContain('hiển thị mã rút gọn');
    expect(list).toContain('không hiển thị mã tổ chức');
  });

  it('RealMenu tên mục plainCellText, urlAddress guard rỗng', () => {
    const menu = read('src/components/RealMenu.tsx');
    expect(menu).toContain('{plainCellText(r.node.name)}');
    expect(menu).toContain('{plainCellText(c.name)}');
    expect(menu).toContain('{plainCellText(o.name)}');
    expect(menu).toContain('!isEmptyCellValue(c.urlAddress)');
    expect(menu).toContain('!isEmptyCellValue(o.urlAddress)');
  });

  it('PatientSearch/BlockedPanel/OrParity guard rỗng', () => {
    expect(read('src/components/PatientSearch.tsx')).toContain(
      "firstNonEmptyText(result.detail, result.error, 'Không rõ lỗi.')",
    );
    expect(read('src/components/BlockedPanel.tsx')).toContain(
      '{!isEmptyCellValue(unlock) ? (',
    );
    const parity = read('src/components/OrParity.tsx');
    expect(parity).toContain(
      'setMessage(actionSuccessText(data?.message, data?.applyno, data?.ssxh))',
    );
    expect(parity).not.toContain('.filter(Boolean)');
  });

  it('dot1551 kỳ vọng departmentText/catalogNameLabel, hết guard cũ', () => {
    const old = read('tests/unit/dot1551-or-plain-cell-empty.test.ts');
    expect(old).toContain('departmentText(r.departmentName, r.departmentCode)');
    expect(old).toContain('departmentText(row.departmentName, row.departmentCode)');
    expect(old).not.toContain("toContain('!isEmptyCellValue(r.departmentName)')");
    expect(old).toContain('catalogNameLabel(r.oproom, roomOptions)');
  });

  it('ks/DeptCode join tên khoa dot-1623; ssdm, yplx/zt giữ nguyên', () => {
    expect(read('src/app/sap-xep/chi-tiet/Client.tsx')).toContain("{key:'ks',label:'Khoa',format:(v)=>departmentNameLabel(v,deptNames)}");
    expect(read('src/app/lich-mo/dang-ky/Client.tsx')).toContain("{key:'DeptCode',label:'Khoa',format:(v)=>departmentNameLabel(v,deptNames)}");
    expect(read('src/app/lich-mo/dang-ky/Client.tsx')).toContain(
      "{name:'ssdm',label:'Mã phẫu thuật',required:true}",
    );
    const page = read('src/app/page.tsx');
    expect(page).toContain("{ key: 'yplx', header: 'Loại', render: (r) => drugUsageYplxCellText(r.yplx) }");
    expect(page).toContain("{ key: 'zt', header: 'Hiệu lực', render: (r) => drugUsageZtCellText(r.zt) }");
  });
});
