import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { sanitizeBasePayload } from '@/lib/base-actions';
import { buildCodeNameMap, lookupLabel } from '@/lib/code-lookups';
import {
  codeDisplayLabel,
  isCodeSelectorCleared,
  isUnknownChangedCode,
  parseCodeSelectorOptions,
} from '@/lib/code-selector';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');
const itemsSpec = { valueFields: ['id'], labelFields: ['text'] };

/**
 * dot-1543 — residual chắc chắn cùng mẫu zxks (dot-1533), endpoint
 * ItemsData_GetSelectJson đã allowlist 'rows' sẵn, không mở
 * allowlist mới: (1) sqlx "Loại đăng ký" SysChargeItem select tùy
 * chọn code=ExamTypeID mà CRUD Next chưa có field + chi tiết chưa
 * hiện → selector hiện tên gửi mã, chọn rỗng xóa thật null tường
 * minh, chi tiết tra tên fail-soft; (2) CategoryCode "Phân loại"
 * Organize select required code=OrganizeType mà form Next nhập
 * tay mã → selector required hiện tên gửi mã ở cả 2 trang cơ sở.
 * flCode (chưa duyệt allowlist)/ypcd/zhxz giữ nguyên, không đoán.
 */
describe('dot-1543 BaseWeb sqlx + CategoryCode ItemsData selector', () => {
  it('gốc: sqlx tùy chọn ExamTypeID, CategoryCode required OrganizeType, node {id=Code,text=Name}', () => {
    const form = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/SysChargeItem/Form.cshtml',
    );
    expect(form).toContain('<select id="sqlx" name="sqlx" class="form-control">');
    expect(form).toContain('url: "/ItemsData/GetSelectJson"');
    expect(form).toContain('param: { code: "ExamTypeID" }');
    const orgForm = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/Organize/Form.cshtml',
    );
    expect(orgForm).toContain(
      '<select id="CategoryCode" name="CategoryCode" class="form-control required">',
    );
    expect(orgForm).toContain('param: { code: "OrganizeType" }');
    const orgIndex = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/Organize/Index.cshtml',
    );
    expect(orgIndex).toContain("label: 'Phân loại cơ sở', name: 'CategoryCode'");
    // Backend parity trả {id=item.Code, text=item.Name}, zt='1'
    const api = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys2.cs',
    );
    expect(api).toContain('[HttpPost("ItemsData_GetSelectJson")]');
    expect(api).toContain('list.Add(new { id = item.Code, text = item.Name });');
    // Allowlist sẵn có action này; flCode vẫn chưa được mở
    const actions = read('src/lib/base-actions.ts');
    expect(actions).toContain("'ItemsData_GetSelectJson': 'rows'");
    expect(actions).not.toContain('SysChargeClassification_GetTreeSelectJson');
  });

  it('options ItemsData: hiện Tên (mã), gửi mã; vòng51 trùng mơ hồ/dòng hỏng ném lỗi', () => {
    const opts = parseCodeSelectorOptions(
      [
        { id: 'US', text: 'Siêu âm' },
        { id: 'CT', text: 'Chụp cắt lớp' },
        { id: 'US', text: 'Siêu âm' },
      ],
      itemsSpec,
    );
    expect(opts.map((o) => [o.value, o.label])).toEqual([
      ['US', 'Siêu âm (US)'],
      ['CT', 'Chụp cắt lớp (CT)'],
    ]);
    expect(codeDisplayLabel(opts, 'US')).toBe('Siêu âm (US)');
    expect(codeDisplayLabel(opts, 'LA')).toBe('LA'); // mã lạ giữ mã
    expect(codeDisplayLabel(opts, '')).toBe('—');
    // Đổi sang mã lạ bị chặn; giữ mã cũ ngoài danh sách vẫn qua
    expect(isUnknownChangedCode(opts, 'LA', 'LA')).toBe(false);
    expect(isUnknownChangedCode(opts, 'US', 'LA')).toBe(true);
    expect(isUnknownChangedCode(opts, 'US', '')).toBe(false);
    for (const bad of [
      [
        { id: 'US', text: 'Siêu âm' },
        { id: 'US', text: 'Tên khác' },
      ],
      [{ id: '', text: 'Thiếu mã' }],
      [{ id: 'XX', text: '' }],
      [null],
    ]) {
      expect(() => parseCodeSelectorOptions(bad, itemsSpec)).toThrow(
        'Dữ liệu danh sách chọn mã không hợp lệ',
      );
    }
  });

  it('wire CRUD: sqlx tùy chọn ở thu phí, CategoryCode required ở 2 trang cơ sở', () => {
    const page = read('src/app/danh-muc-thu-phi/page.tsx');
    expect(page).toContain(
      "{ name: 'sqlx', label: 'Loại đăng ký', type: 'select', codeSelector: { action: 'ItemsData_GetSelectJson', params: { code: 'ExamTypeID' }, valueFields: ['id'], labelFields: ['text'] } }",
    );
    expect(page).not.toContain("name: 'sqlx', label: 'Loại đăng ký', type: 'select', required");
    for (const p of ['src/app/co-so/page.tsx', 'src/app/co-so/chi-tiet/page.tsx']) {
      const s = read(p);
      expect(s).toContain(
        "{ name: 'CategoryCode', label: 'Phân loại cơ sở', type: 'select', required: true, codeSelector: { action: 'ItemsData_GetSelectJson', params: { code: 'OrganizeType' }, valueFields: ['id'], labelFields: ['text'] } }",
      );
      expect(s).not.toContain("{ name: 'CategoryCode', label: 'Loại cơ sở'");
    }
  });

  it('sqlx xóa thật: chọn rỗng khi sửa → entity.sqlx null qua sanitize hẹp', () => {
    expect(isCodeSelectorCleared('12', undefined, 'US', '')).toBe(true);
    expect(isCodeSelectorCleared('', undefined, 'US', '')).toBe(false); // tạo mới
    expect(isCodeSelectorCleared('12', true, 'US', '')).toBe(false); // required (CategoryCode)
    expect(isCodeSelectorCleared('12', undefined, '', '')).toBe(false); // cũ đã rỗng
    expect(isCodeSelectorCleared('12', undefined, 'US', 'CT')).toBe(false);

    const out = sanitizeBasePayload({
      keyValue: '12',
      sqlx: null,
      entity: { sfxmCode: 'XM01', sqlx: null, zxks: null, bz: null, OrganizeId: 'org-khac' },
      items: [{ sqlx: null }],
    });
    expect(out).toEqual({
      keyValue: '12',
      entity: { sfxmCode: 'XM01', sqlx: null, zxks: null },
      items: [{}],
    });
    expect(sanitizeBasePayload({ entity: { sqlx: 'US', CategoryCode: 'BV' } })).toEqual({
      entity: { sqlx: 'US', CategoryCode: 'BV' },
    });
    // Null CategoryCode (required) không được giữ qua sanitize
    expect(sanitizeBasePayload({ entity: { CategoryCode: null } })).toEqual({ entity: {} });
  });

  it('chi tiết thu phí: sqlx tra tên fail-soft, flCode giữ mã', () => {
    const names = buildCodeNameMap(
      [
        { id: 'US', text: 'Siêu âm' },
        { id: 'CT', text: 'Chụp cắt lớp' },
      ],
      ['id'],
      ['text'],
    );
    expect(lookupLabel('US', names)).toBe('Siêu âm (US)');
    expect(lookupLabel('LA', names)).toBe('LA');
    expect(lookupLabel('', names)).toBe('—');
    expect(lookupLabel(null, names)).toBe('—');

    const manage = read('src/lib/manage-api.ts');
    expect(manage).toContain('    sqlx: nullableStr,');
    const server = read('src/lib/code-lookups-server.ts');
    expect(server).toContain('export async function fetchItemsDataNameMap(');
    expect(server).toContain("'ItemsData_GetSelectJson',\n      { code },");
    const detail = read('src/app/danh-muc-thu-phi/[sfxmCode]/page.tsx');
    expect(detail).toContain(
      "row.sqlx?.trim() ? fetchItemsDataNameMap(operator, 'ExamTypeID', row.OrganizeId) : empty",
    );
    expect(detail).toContain("{ label: 'Loại đăng ký', value: lookupLabel(row.sqlx, sqlxNames) }");
    expect(detail).toContain("{ label: 'Mã phân loại', value: fmtDetail(row.flCode) }");
  });

  it('ypcd/zhxz không đụng', () => {
    const drug = read('src/app/danh-muc-thuoc/[ypCode]/page.tsx');
    expect(drug).toContain("{ label: 'Xuất xứ (mã)', value: fmtDetail(row.ypcd) }");
    const cash = read('src/app/du-lieu-co-ban/phuong-thuc-tra-tien-mat/page.tsx');
    expect(cash).toContain("{ key: 'zhxz', header: 'Tính chất tài khoản (mã)', mono: true }");
  });
});
