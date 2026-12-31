import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { sanitizeBasePayload } from '@/lib/base-actions';
import { isOptionalTextCleared } from '@/lib/optional-text-clear';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

/**
 * dot-1571 — residual chắc chắn Organize (Base.Web gốc): form/grid gốc
 * có WeChat/Fax (text tùy chọn) + Description "Giới thiệu" (textarea)
 * mà CRUD Next 2 trang co-so thiếu field; entity SysOrganizeEntity có
 * cả ba string, Organize_GetFormJson trả entity đầy đủ,
 * Organize_SubmitForm Ent overlay (field vắng mặt giữ cũ, '' ghi đè).
 * TopOrganizeId ẩn ở gốc, BFF sanitize cấm + backend tự gán
 * Constants.TopOrganizeId — không thêm field. Kèm cơ chế xóa thật text
 * tùy chọn khi sửa ('' tường minh, mirror dot-1496/1533 cho text).
 * flCode/badlCode/nbdlCode (allowlist parent/user chưa duyệt),
 * zhxz/ypcd giữ nguyên, không tự mở.
 */
describe('dot-1571 BaseWeb Organize WeChat/Fax/Description + xóa text tùy chọn', () => {
  it('gốc Base.Web: WeChat/Fax text không required, Description textarea, grid có cả ba', () => {
    const form = readRepo('nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/Organize/Form.cshtml');
    expect(form).toContain('<input id="WeChat" name="WeChat" type="text" class="form-control"');
    expect(form).toContain('<input id="Fax" name="Fax" type="text" class="form-control"');
    expect(form).toContain('<textarea id="Description" name="Description" class="form-control"');
    const index = readRepo('nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/Organize/Index.cshtml');
    expect(index).toContain("{ label: 'WeChat', name: 'WeChat'");
    expect(index).toContain("{ label: 'Fax', name: 'Fax'");
    expect(index).toContain("{ label: 'Ghi chú', name: 'Description'");
    const entity = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/SystemManage/SysOrganizeEntity.cs',
    );
    for (const f of ['WeChat', 'Fax', 'Description']) {
      expect(entity).toContain(`public string ${f} { get; set; }`);
    }
    // Backend API: Ent overlay + TopOrganizeId tự gán, client không khai
    const api = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys.cs',
    );
    expect(api).toContain('var entity = Ent<SysOrganizeEntity>(r, old);');
    expect(api).toContain('entity.TopOrganizeId = Constants.TopOrganizeId;');
  });

  it('wire CRUD 2 trang co-so: WeChat/Fax/Description tùy chọn, không TopOrganizeId', () => {
    for (const p of ['src/app/co-so/page.tsx', 'src/app/co-so/chi-tiet/page.tsx']) {
      const page = read(p);
      expect(page).toContain("{ name: 'WeChat', label: 'WeChat', placeholder: 'Vui lòng nhập số WeChat chính thức' }");
      expect(page).toContain("{ name: 'Fax', label: 'Fax', placeholder: 'Vui lòng nhập số fax' }");
      expect(page).toContain("{ name: 'Description', label: 'Giới thiệu', type: 'textarea', placeholder: 'Vui lòng nhập giới thiệu' }");
      expect(page).not.toContain("name: 'WeChat', label: 'WeChat', required");
      expect(page).not.toContain("name: 'TopOrganizeId'");
    }
  });

  it('xóa thật text tùy chọn: chỉ khi sửa, cũ có thật, đúng loại field', () => {
    expect(isOptionalTextCleared('9', { name: 'WeChat' }, 'wx1', '')).toBe(true);
    expect(isOptionalTextCleared('9', { name: 'Description', type: 'textarea' }, 'a', ' ')).toBe(true);
    expect(isOptionalTextCleared('9', { name: 'Email', type: 'email' }, 'a@b.c', '')).toBe(true);
    expect(isOptionalTextCleared('', { name: 'WeChat' }, 'wx1', '')).toBe(false); // tạo mới
    expect(isOptionalTextCleared('9', { name: 'WeChat' }, '', '')).toBe(false); // cũ đã rỗng
    expect(isOptionalTextCleared('9', { name: 'WeChat' }, 'wx1', 'wx2')).toBe(false);
    expect(isOptionalTextCleared('9', { name: 'Name', required: true }, 'a', '')).toBe(false);
    expect(isOptionalTextCleared('9', { name: 'zt' }, '1', '')).toBe(false);
    for (const f of [
      { name: 'px', type: 'number' },
      { name: 'x', type: 'select' },
      { name: 'x', type: 'password' },
      { name: 'x', type: 'date' },
      { name: 'x', type: 'checkbox' },
      { name: 'x', submitAs: 'a.b' },
      { name: 'x', createOnly: true },
    ]) {
      expect(isOptionalTextCleared('9', f, 'a', '')).toBe(false);
    }
    // Wire trong BaseCrudClient: '' tường minh vào entity
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client).toContain('isOptionalTextCleared(editingId, f, initialForm[f.name], form[f.name])');
    expect(client).toContain("entity[f.name] = '';");
  });

  it('sanitize: giữ \'\' WeChat/Fax/Description, vẫn bỏ TopOrganizeId client khai', () => {
    expect(
      sanitizeBasePayload({ entity: { WeChat: '', Fax: '', Description: '', TopOrganizeId: 'x' } }),
    ).toEqual({ entity: { WeChat: '', Fax: '', Description: '' } });
    expect(sanitizeBasePayload({ entity: { WeChat: 'wx1', Fax: '028', Description: 'gt' } })).toEqual({
      entity: { WeChat: 'wx1', Fax: '028', Description: 'gt' },
    });
  });

  it('flCode/badlCode/nbdlCode/zhxz/ypcd không đụng, allowlist không mở', () => {
    const actions = read('src/lib/base-actions.ts');
    expect(actions).not.toContain('SysChargeClassification_GetTreeSelectJson');
    const detail = read('src/app/danh-muc-thu-phi/[sfxmCode]/page.tsx');
    expect(detail).toContain("{ label: 'Mã phân loại', value: fmtDetail(row.flCode) }");
    const cash = read('src/app/du-lieu-co-ban/phuong-thuc-tra-tien-mat/page.tsx');
    expect(cash).toContain("{ key: 'zhxz', header: 'Tính chất tài khoản (mã)', mono: true }");
    const drug = read('src/app/danh-muc-thuoc/[ypCode]/page.tsx');
    expect(drug).toContain("{ label: 'Xuất xứ (mã)', value: fmtDetail(row.ypcd) }");
  });
});
