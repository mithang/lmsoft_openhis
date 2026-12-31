import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { catalogCellText } from '@/lib/catalog-cell-text';
import { flagLabel } from '@/lib/code-labels';
import { isDecimalText } from '@/lib/decimal-precision';
import { derivedColumnValue, rowAllowEdit } from '@/lib/derived-column';
import { normalizeOrg } from '@/lib/orgs';
import { normalizeRegApp } from '@/lib/reg-apps';
import { filterByDepartmentCode } from '@/lib/users';
import { deptOptionsFromRows } from '@/app/quan-tri/nguoi-dung/UsersClient';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

/**
 * dot-1966 — residual BaseWeb, stacked dot-1953 (825aaa68a),
 * base V2.2 (544f734ca).
 * Fix-forward CONDITIONAL dot-1953 (test-only, steer bắt buộc):
 * needle dot1533 dòng 93 `... || checkSaving) return;` sót từ
 * dot-1945 → `checkSavingRef.current`, chặt hơn, không sửa
 * code production cho việc này.
 * Residual thật còn sót ngoài BaseCrudClient:
 * 1. Trim nạp/so/nhãn: catalogCellText valueLabels ' 1 ' hiện
 *    mã thô đệm, flagLabel ' 1 '/' true ' hiện thô, AllowEdit
 *    derived OrganizeId '   '/' * ' mở Sửa bản ghi chung trong
 *    khi AllowEdit ' true ' lại chặn (nhãn trim dot-1925 lệch
 *    nút), khoa Users 'KS01'/' KS01 ' hai option + lọc BFF
 *    không khớp dòng đệm, zt ' 1 ' hiện "Trạng thái  1 ",
 *    DutyDoctors ô toàn trắng trống, normalize Org/App giữ
 *    đệm identity/nhãn, Formulation dòng đầu mã rỗng lệch
 *    select + chip nhãn trùng/trắng + sort mã phi-số NaN.
 * 2. Busy: LogoutButton double-click POST hai lần, lỗi vẫn
 *    push /login giả vờ đăng xuất; StaffExport đổi cột/từ
 *    khóa trong lúc xuất lệch snapshot payload.
 * 3. Decimal YBBL: Number('0x10')=16 qua validate rồi gửi
 *    chuỗi hex cho backend decimal; nay chỉ text thập phân,
 *    payload trim đệm giữ nguyên chữ số (không qua Number).
 * Giữ pin formFields=9, dot1366 exact 28 + 4 ngoại lệ, trần
 * Int32/decimal + precision + đệm trắng form, null-clear 25
 * gồm ybksbm; không mở flCode/badlCode/nbdlCode/isKss/kssId,
 * không đụng Application keyword/sn onkeyup/mật khẩu.
 */
describe('dot-1966 fix-forward needle dot1533 + trim/busy/decimal residual', () => {
  it('fix-forward CONDITIONAL dot-1953: needle dot1533 khớp checkSavingRef.current', () => {
    const t = read('tests/unit/dot1533-baseweb-flcode-ypcd-zxks.test.ts');
    expect(t).toContain(
      "expect(client).toContain('if (!checkPanel || checkState !== \\'ready\\' || checkSavingRef.current) return;');",
    );
    expect(t).not.toContain("|| checkSaving) return;");
    expect(read('src/components/BaseCrudClient.tsx')).toContain(
      "if (!checkPanel || checkState !== 'ready' || checkSavingRef.current) return;",
    );
  });

  it('catalogCellText/flagLabel: đệm trắng ra nhãn, toàn trắng —, mã lạ trim', () => {
    const zt = { '1': 'Đang dùng', '0': 'Ngừng dùng' };
    expect(catalogCellText(' 1 ', 'text', zt)).toBe('Đang dùng');
    expect(catalogCellText(' 0 ', 'text', zt)).toBe('Ngừng dùng');
    expect(catalogCellText('   ', 'text', zt)).toBe('—');
    expect(catalogCellText(' 9 ', 'text', zt)).toBe('9');
    expect(catalogCellText([{ code: ' 1 ' }, { code: '1' }, { code: ' 2' }], 'keys')).toBe('1, 2');
    expect(catalogCellText({ ' a ': 1, a: 2, '  ': 3 }, 'keys')).toBe('a');
    expect(flagLabel(' 1 ', 'Không', 'Có')).toBe('Có');
    expect(flagLabel(' true ', 'Không', 'Có')).toBe('Có');
    expect(flagLabel(' 0 ', 'Không', 'Có')).toBe('Không');
    expect(flagLabel('   ', 'Không', 'Có')).toBe('—');
    expect(flagLabel(' 2 ', 'Không', 'Có')).toBe('2');
    expect(flagLabel(true, 'Không', 'Có')).toBe('Có');
    expect(flagLabel(0, 'Không', 'Có')).toBe('Không');
  });

  it('AllowEdit: OrganizeId trắng/* chung không sửa, AllowEdit đệm khớp nhãn', () => {
    const spec = { sourceField: 'OrganizeId', kind: 'allowEditByOrganizeId' } as const;
    expect(derivedColumnValue(spec, { OrganizeId: ' org-1 ' })).toBe(true);
    expect(derivedColumnValue(spec, { OrganizeId: '   ' })).toBe(false);
    expect(derivedColumnValue(spec, { OrganizeId: ' * ' })).toBe(false);
    expect(derivedColumnValue(spec, { OrganizeId: '*' })).toBe(false);
    const fields = [{ name: 'AllowEdit', hideInForm: true }];
    expect(rowAllowEdit(fields, { AllowEdit: ' true ' })).toBe(true);
    expect(rowAllowEdit(fields, { AllowEdit: ' 1 ' })).toBe(true);
    expect(rowAllowEdit(fields, { AllowEdit: 1 })).toBe(true);
    expect(rowAllowEdit(fields, { AllowEdit: ' false ' })).toBe(false);
    expect(rowAllowEdit(fields, { AllowEdit: '   ' })).toBe(false);
  });

  it('Users khoa/zt + normalize Org/App: identity đệm gộp/trim', () => {
    const rows = [
      { account: 'a', departmentCode: ' KS01 ' },
      { account: 'b', departmentCode: 'KS04' },
      { account: 'c', departmentCode: null },
    ];
    expect(filterByDepartmentCode(rows, 'ks01').map((r) => r.account)).toEqual(['a']);
    expect(filterByDepartmentCode(rows, ' KS04 ').map((r) => r.account)).toEqual(['b']);
    expect(normalizeOrg({ OrganizeId: ' org-1 ', Name: '  Bệnh viện  ' })).toEqual({
      organizeId: 'org-1',
      name: 'Bệnh viện',
    });
    expect(normalizeOrg({ Name: '   ' }).name).toBe('');
    expect(
      normalizeRegApp({ appId: ' His.NextJS ', appName: '  Cổng  ', domain: '  ', authType: 2 }),
    ).toMatchObject({ appId: 'His.NextJS', appName: 'Cổng', domain: '', authType: 2 });
    const users = read('src/app/quan-tri/nguoi-dung/UsersClient.tsx');
    // dot-2046 fix-forward: dot-2032 thay gom khoa inline bằng
    // deptOptionsFromRows (trim + dedupe hoa-thường + bỏ mã
    // trắng/NaN/Infinity + tên trống lùi mã/nâng tên) — chặt hơn
    // needle cũ, không sửa runtime.
    expect(
      deptOptionsFromRows([
        { departmentCode: ' KS01 ', departmentName: ' Khoa Nội ' },
        { departmentCode: 'ks01', departmentName: '' },
        { departmentCode: 'KS04', departmentName: null },
        { departmentCode: '  ', departmentName: 'Bỏ' },
        { departmentCode: null, departmentName: 'Bỏ' },
      ]),
    ).toEqual([
      { code: 'KS01', name: 'Khoa Nội' },
      { code: 'KS04', name: 'KS04' },
    ]);
    expect(users).toContain('? String(raw).trim()');
    expect(users).toContain(
      "if (!code || code === 'NaN' || code === 'Infinity' || code === '-Infinity') continue;",
    );
    expect(users).toContain('const key = code.toLowerCase();');
    expect(users).toContain('else if (!existing) seen.set(key, { code, name: code });');
    expect(users).not.toContain("const code = (row.departmentCode ?? '').trim();");
    expect(users).toContain('export function ztText(zt: string | null | undefined): string {');
    expect(users).toContain('{ztText(r.zt)}');
    expect(users).not.toContain("r.zt === '1'");
    const detail = read('src/app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx');
    expect(detail).toContain('ztText(row.zt)');
    expect(detail).not.toContain("row.zt === '1'");
  });

  it('DutyDoctors/Formulation: ô trắng —, mã đầu thật, chip/sort không NaN', () => {
    const duty = read('src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx');
    expect(duty).toContain('render: (r: Row) => <EmptyCellText text={cellText(r.staffName)} srText="Chưa có tên bác sĩ" />'); // vòng 87 S3: ô trống có chữ sr-only
    expect(duty).toContain("v.trim() === '' ? '—' : v.trim()"); // dot-2050 guard kiểu
    expect(duty).not.toContain("String(r.staffName ?? '—')");
    const link = read('src/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink.tsx');
    expect(link).toContain("const first = list.find((r) => identityText(r['jxCode']));"); // dot-2054
    expect(link).toContain('new Set((labels as string[]).map((l) => l.trim()).filter(Boolean))');
    // dot-2102: comparator tách compareJxCode, chỉ nguyên thập
    // phân thuần so số (hành vi test trực tiếp ở dot2102).
    expect(link).toContain('return out.sort((a, b) => compareJxCode(a.code, b.code));');
    expect(link).not.toContain('Number(a.code)');
  });

  it('busy Logout/StaffExport + decimal YBBL text thật', () => {
    expect(isDecimalText('12.50')).toBe(true);
    expect(isDecimalText(' 0 ')).toBe(true);
    expect(isDecimalText('1e2')).toBe(true);
    expect(isDecimalText('0x10')).toBe(false);
    expect(isDecimalText('0b101')).toBe(false);
    expect(isDecimalText('Infinity')).toBe(false);
    expect(isDecimalText('12,5')).toBe(false);
    const logout = read('src/components/LogoutButton.tsx');
    expect(logout).toContain('if (busyRef.current) return;');
    // Vòng 28 S4: cùng điều kiện busy, chuyển disabled/loading
    // gốc sang aria-disabled + guard busyRef để giữ tiêu điểm.
    expect(logout).toContain('aria-disabled={busy}');
    expect(logout).not.toContain(' disabled={busy}');
    expect(logout).toContain('if (!res.ok) throw new Error');
    expect(logout).toContain('Đăng xuất thất bại, vui lòng thử lại');
    const tools = read('src/components/BaseDot160Tools.tsx');
    expect(tools).toContain('if (!isDecimalText(identityText(r[f.name]))) {'); // dot-2054
    expect(tools).toContain('entityList: rows.map((r) => {');
    // Vòng 31 S3: ô nhập/ô tích không còn disabled gốc khi busy
    // (readOnly/aria-disabled + guard giữ tiêu điểm khi Enter
    // kích hoạt thao tác), khóa tương đương không nới điều kiện.
    expect(tools).not.toContain(' disabled={busy}');
    expect(tools.split('readOnly={busy}').length - 1).toBe(4);
    // Vòng 85 S3: tên trống kèm sr-only thay dấu gạch trần (dot-2054 giữ mốc thiếu).
    expect(tools).toContain("identityText(r.xzmc) || identityText(r.xzId) || <><span aria-hidden=\"true\">—</span><span className=\"sr-only\">Chưa có tên tính chất</span></>");
  });

  it('giữ dot1366 exact 28 + 4 ngoại lệ, pin 9, trần/precision, null-clear ybksbm, blocked vắng', () => {
    const t = read('tests/unit/dot1366-baseweb-issynch-locked.test.ts');
    for (const key of [
      'danh-muc-thu-phi/page.tsx:mzzybz',
      'danh-muc-thu-phi/page.tsx:ssdj',
      'danh-muc-thu-phi/page.tsx:ybbz',
      'danh-muc-thuoc/page.tsx:ybbz',
    ]) {
      expect(t.split(`'${key}'`).length - 1, key).toBe(2);
    }
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client.split('formFields(config.fields)').length - 1).toBe(9);
    expect(client).toContain('Number(v) > 2147483647');
    expect(client).toContain('Math.abs(Number(v)) >= DECIMAL_MAX_NUMBER');
    expect(client).toContain('isDecimalPrecisionLost(v)');
    expect(client).toContain(
      "const v = f.type === 'password' ? (form[f.name] ?? '') : (form[f.name] ?? '').trim();",
    );
    const actions = read('src/lib/base-actions.ts');
    expect(actions).toContain("'ybksbm'");
    for (const banned of [
      "{ name: 'flCode'",
      "{ name: 'badlCode'",
      "{ name: 'nbdlCode'",
      "{ name: 'isKss'",
      "{ name: 'kssId'",
    ]) {
      expect(client).not.toContain(banned);
    }
  });
});
