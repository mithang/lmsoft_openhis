import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateRegistorSubmit } from '@/lib/registor-submit';
import { validateRehabChargeItemList } from '@/lib/rehab-charge-item';

/**
 * dot-2587 review96 slice3 (A426 Registor/Index, A430
 * RehabChargeItem/Index, A437 RoleAuthorize/Index, A438
 * RoleAuthorize/Form — kế thừa ControllerBase):
 * - A426: Index.cshtml gốc (Areas/AccessManage) cột Tên/Mã/
 *   Cấp quyền/Thời hạn ủy quyền/Ghi chú/Hiệu lực/Người tạo/
 *   Thời gian tạo/Sửa cuối/Thời gian sửa cuối/Thứ tự, formatter
 *   lưới "Đăng nhập ủy quyền/khẩu lệnh", "Hiệu lực vĩnh viễn/
 *   1 tháng/1 năm"; Form gốc Tên đăng ký/Mã/Cấp quyền/Thời hạn
 *   (dropdown Description enum "Truy cập bằng salt/token",
 *   "Dài hạn/Tháng/Năm")/Mã đầu chữ/Ghi chú/Thứ tự/Hiệu lực,
 *   placeholder py/Memo/px rỗng. Next một mảng fields chung:
 *   py lọt thành cột, px đứng trước zt/audit, nhãn cột Tên đăng
 *   ký, cột hiện nhãn form thay formatter lưới, placeholder
 *   nhãn trùng. Validator: Key(r) API đọc keyValue/id không
 *   phân biệt hoa/thường nhưng validator chỉ đọc đúng case
 *   (KeyValue sửa bản ghi mà BFF tưởng tạo mới), entity/Entity
 *   trùng + field trùng khác case lệch giá trị Ent last-wins,
 *   px "+12" bind int gốc hợp lệ bị chặn oan.
 * - A430: Index đã tách cột/form ở dot-2583 — khóa hồi quy
 *   thứ tự cột + placeholder keyword + không Xóa + list
 *   keyword alias lệch chặn.
 * - A437/A438: không view RoleAuthorize gốc (controller chỉ
 *   GetPermissionTree roleId, rỗng = cây chưa gán); BFF chưa
 *   validate roleId nên RoleId/roleId lệch, mảng/số/object bị
 *   P() API ép csv/chuỗi thành roleId rác -> cây checkstate 0
 *   giả, lưu trên cây giả xóa quyền thật. Validator fail-closed.
 * Không upstream/DB/login/ghi.
 */
function page(rel: string): string {
  return readFileSync(join(process.cwd(), 'src/app', rel, 'page.tsx'), 'utf8');
}
function fieldOrder(src: string): string[] {
  return [...src.matchAll(/\{ name: '([^']+)'/g)].map((m) => m[1]);
}

const validRegistor = {
  RegName: 'Ứng dụng A',
  RegCode: 'APP01',
  AuthorizedLev: '1',
  AuthorizedPeriod: '2',
  py: 'UDA',
  zt: '1',
};

describe('dot2587 A426 Registor/Index cột + Form', () => {
  it('cột Index gốc trước (formatter lưới), form Form gốc sau', () => {
    const src = page('he-thong/dang-ky-truy-cap');
    expect(fieldOrder(src)).toEqual([
      // Index.cshtml colModel (Id hidden): Tên/Mã/Cấp quyền/
      // Thời hạn/Ghi chú/Hiệu lực/audit/Thứ tự — không cột py
      'RegName', 'RegCode', 'AuthorizedLev', 'AuthorizedPeriod',
      'Memo', 'zt', 'CreatorCode', 'CreateTime',
      'LastModifierCode', 'LastModifyTime', 'px',
      // Form.cshtml: Tên đăng ký/Mã/Cấp quyền/Thời hạn/
      // Mã đầu chữ/Ghi chú/Thứ tự/Hiệu lực
      'RegName', 'RegCode', 'AuthorizedLev', 'AuthorizedPeriod',
      'py', 'Memo', 'px', 'zt',
    ]);
    expect(src).toContain("{ name: 'RegName', label: 'Tên', hideInForm: true }");
    // Formatter lưới gốc, không phải Description dropdown form.
    expect(src).toContain("{ value: '1', label: 'Đăng nhập ủy quyền' }");
    expect(src).toContain("{ value: '2', label: 'Đăng nhập bằng khẩu lệnh' }");
    expect(src).toContain("{ value: '0', label: 'Hiệu lực vĩnh viễn' }");
    expect(src).toContain("{ value: '1', label: '1 tháng' }");
    expect(src).toContain("{ value: '3', label: '1 năm' }");
    // Dropdown form giữ Description enum gốc.
    expect(src).toContain("{ value: '1', label: 'Truy cập bằng salt' }");
    expect(src).toContain("{ value: '0', label: 'Dài hạn' }");
    expect(src).toContain("keywordPlaceholder: 'Tên/Mã'");
    // Index gốc nút Xóa gọi btn_delete không định nghĩa + API
    // không có delete: không hiện nút Xóa giả.
    expect(src).not.toContain('deleteAction:');
  });

  it('placeholder form nguyên văn gốc (py/Memo/px rỗng)', () => {
    const src = page('he-thong/dang-ky-truy-cap');
    expect(src).toContain("placeholder: 'Vui lòng nhập tên'");
    expect(src).toContain("placeholder: 'Vui lòng nhập mã'");
    for (const name of ['py', 'Memo', 'px']) {
      expect(
        src.match(new RegExp(`name: '${name}'[^}]*placeholder: ''`, 'g')),
        name,
      ).toHaveLength(1);
    }
  });

  it('validator: khóa khác case = sửa, alias lệch chặn, px +12 hợp lệ', () => {
    // KeyValue khác case: API Key(r) sửa reg-1, BFF phải coi là
    // sửa (vắng field giữ overlay) và chuẩn hóa một khóa.
    const edit: Record<string, unknown> = {
      KeyValue: ' reg-1 ',
      entity: { Memo: 'ghi chú mới' },
    };
    expect(validateRegistorSubmit(edit)).toBeNull();
    expect(edit.keyValue).toBe('reg-1');
    expect(edit.KeyValue).toBeUndefined();
    // keyValue/id lệch nhau (mọi case) = mơ hồ chặn.
    expect(
      validateRegistorSubmit({
        keyValue: 'reg-1',
        ID: 'reg-2',
        entity: { ...validRegistor },
      }),
    ).toBe('Bản ghi đăng ký truy cập không hợp lệ');
    // entity/Entity trùng cấp cao nhất chặn.
    expect(
      validateRegistorSubmit({
        entity: { ...validRegistor },
        Entity: { ...validRegistor, RegCode: 'APP02' },
      }),
    ).toBe('Bản ghi đăng ký truy cập không hợp lệ');
    // Field trùng khác case lệch giá trị chặn, nhất quán gộp chuẩn.
    expect(
      validateRegistorSubmit({
        entity: { ...validRegistor, regname: 'Ứng dụng B' },
      }),
    ).toBe('Vui lòng nhập Tên đăng ký');
    const merged: Record<string, unknown> = {
      entity: { ...validRegistor, regname: ' Ứng dụng A ', px: '+12', PX: 12 },
    };
    expect(validateRegistorSubmit(merged)).toBeNull();
    expect((merged.entity as Record<string, unknown>).RegName).toBe('Ứng dụng A');
    expect((merged.entity as Record<string, unknown>).px).toBe(12);
    expect((merged.entity as Record<string, unknown>).regname).toBeUndefined();
    for (const px of ['+ 12', '++12', '+2147483648']) {
      expect(
        validateRegistorSubmit({ entity: { ...validRegistor, px } }),
        px,
      ).toBe('Trường Thứ tự phải là số nguyên');
    }
  });
});

describe('dot2587 A430 RehabChargeItem/Index hồi quy', () => {
  it('cột Index gốc + keyword placeholder + không Xóa', () => {
    const src = page('phuc-hoi/hang-muc-phi');
    expect(fieldOrder(src).slice(0, 9)).toEqual([
      'Name', 'Code', 'sfflName', 'py', 'CollectionMethod', 'zt',
      'CreateTime', 'LastModifyTime', 'px',
    ]);
    expect(src).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'");
    expect(src).not.toContain('deleteAction:');
  });

  it('list keyword/keyWord/key lệch dạng hoặc lệch nhau chặn', () => {
    expect(validateRehabChargeItemList({ keyword: 'xoa' })).toBeNull();
    expect(validateRehabChargeItemList({ keyWord: 'xoa' })).toBeNull();
    for (const payload of [
      { keyword: 'xoa', keyWord: 'bop' },
      { keyword: ['xoa'] },
      { key: 12 },
    ]) {
      expect(
        validateRehabChargeItemList({ ...payload }),
        JSON.stringify(payload),
      ).toBe('Từ khóa tìm kiếm không hợp lệ');
    }
  });
});

describe('dot2587 A437/A438 RoleAuthorize cây quyền fail-closed', () => {
  it('validator roleId: rỗng hợp lệ, lệch dạng/alias lệch chặn', async () => {
    const mod = (await import('@/lib/role-permission')) as Record<
      string,
      unknown
    >;
    expect(typeof mod.validateRoleAuthorizeTreeRead).toBe('function');
    const validate = mod.validateRoleAuthorizeTreeRead as (
      p: Record<string, unknown>,
    ) => string | null;
    // Gốc: roleId rỗng/vắng = cây chưa gán (tạo mới).
    expect(validate({})).toBeNull();
    expect(validate({ roleId: '' })).toBeNull();
    const ok: Record<string, unknown> = { RoleId: ' role-1 ' };
    expect(validate(ok)).toBeNull();
    expect(ok.roleId).toBe('role-1');
    expect(ok.RoleId).toBeUndefined();
    for (const payload of [
      { roleId: ['role-1'] },
      { roleId: 12 },
      { roleId: { id: 'role-1' } },
      { roleId: 'role-1', RoleId: 'role-2' },
      { roleId: true },
    ]) {
      expect(validate({ ...payload }), JSON.stringify(payload)).toBe(
        'Vai trò không hợp lệ',
      );
    }
  });

  it('BFF wire validator cho RoleAuthorize_GetPermissionTree', () => {
    const bff = readFileSync(
      join(process.cwd(), 'src/lib/base-bff.ts'),
      'utf8',
    );
    expect(bff).toContain("action === 'RoleAuthorize_GetPermissionTree'");
    expect(bff).toContain('validateRoleAuthorizeTreeRead(payload)');
    const client = readFileSync(
      join(
        process.cwd(),
        'src/app/to-chuc/phan-quyen/PermissionTreeClient.tsx',
      ),
      'utf8',
    );
    // Lưu chỉ mở khi cây tải thành công (fail-closed sẵn có).
    expect(client).toContain("loadState.status !== 'loaded'");
    expect(client).toContain("action: 'RoleAuthorize_GetPermissionTree'");
  });
});
