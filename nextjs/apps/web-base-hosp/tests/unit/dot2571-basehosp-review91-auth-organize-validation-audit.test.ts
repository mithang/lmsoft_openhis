import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateAuthOrganizeWrite } from '../../src/lib/auth-organize-submit';

/**
 * dot-2571 (review91 slice2 X-22/X-23): họ Application/ModuleButton
 * auth-organize (6 action ghi nhạy cảm) chưa có validator BFF —
 * không nêu tên trong dispatch base-bff, đi generic chỉ qua
 * sanitize. Gốc: Application/ModuleButton Organizes.cshtml submit
 * {keyValue, orgList=String(checkedNodes)} + AuthAll/CancelAll
 * {keyValue}; API Key(r)=P(keyValue,id) lấy khóa đầu không phân
 * biệt hoa/thường, PList bỏ phần tử rỗng lặng. Lệch thật:
 * ModuleButton_UpdateAuthOrganizeList vắng orgList -> PList rỗng
 * -> domain xóa sạch ủy quyền (vắng mặt = xóa hết, không phân
 * biệt với [] chủ đích của UI); orgList ["",null] cũng thành xóa
 * sạch; Application orgList phần tử rỗng/sai kiểu bị bỏ lặng;
 * alias keyValue/id/KEYVALUE, orgList/OrgList lệch giá trị mơ hồ
 * theo thứ tự khóa; keyValue số/bool/mảng bị P ép chuỗi; payload
 * kèm entity/audit/identity/itemType/zt/scopeOrganizeId lọt qua
 * BFF. Audit CreatorCode/CreateTime do domain đóng từ operator
 * phiên + GETDATE(), client không khai được.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(appRoot, '../../..');

describe('dot-2571 Application auth-organize validator', () => {
  it('Update payload UI hợp lệ qua, trim/dedupe orgList', () => {
    const p: Record<string, unknown> = {
      keyValue: ' app-1 ',
      orgList: [' org-1 ', 'org-2', 'ORG-1'],
    };
    expect(
      validateAuthOrganizeWrite('Application_UpdateAuthOrganizeList', p),
    ).toBeNull();
    expect(p).toEqual({ keyValue: 'app-1', orgList: ['org-1', 'org-2'] });
  });

  it('Update orgList csv gốc nhận, chuẩn hóa mảng', () => {
    const p: Record<string, unknown> = {
      keyValue: 'app-1',
      orgList: 'org-1, org-2',
    };
    expect(
      validateAuthOrganizeWrite('Application_UpdateAuthOrganizeList', p),
    ).toBeNull();
    expect(p).toEqual({ keyValue: 'app-1', orgList: ['org-1', 'org-2'] });
  });

  it('Update thiếu/rỗng orgList bị chặn (không xóa/thành công giả)', () => {
    for (const p of [
      { keyValue: 'app-1' },
      { keyValue: 'app-1', orgList: [] },
      { keyValue: 'app-1', orgList: '' },
      { keyValue: 'app-1', orgList: '  ' },
      { keyValue: 'app-1', orgList: null },
    ]) {
      expect(
        validateAuthOrganizeWrite('Application_UpdateAuthOrganizeList', {
          ...p,
        }),
      ).not.toBeNull();
    }
  });

  it('AuthAll/CancelAll chỉ keyValue, cắt orgList/audit/identity thừa', () => {
    for (const action of [
      'Application_AuthAllOrganize',
      'Application_AuthCancelAllOrganize',
    ]) {
      const p: Record<string, unknown> = {
        keyValue: 'app-1',
        orgList: ['org-9'],
        entity: { CreatorCode: 'fake', CreateTime: '2000-01-01' },
        CreatorCode: 'fake',
        OrganizeId: 'org-x',
        zt: '0',
        scopeOrganizeId: 'org-x',
        page: 1,
        rows: 500,
      };
      expect(validateAuthOrganizeWrite(action, p)).toBeNull();
      expect(p).toEqual({ keyValue: 'app-1' });
    }
  });
});

describe('dot-2571 ModuleButton auth-organize validator', () => {
  it('Update payload UI hợp lệ qua; [] tường minh = xóa hết như gốc', () => {
    const p: Record<string, unknown> = {
      keyValue: 'btn-1',
      orgList: ['org-1'],
    };
    expect(
      validateAuthOrganizeWrite('ModuleButton_UpdateAuthOrganizeList', p),
    ).toBeNull();
    expect(p).toEqual({ keyValue: 'btn-1', orgList: ['org-1'] });
    const clear: Record<string, unknown> = { keyValue: 'btn-1', orgList: [] };
    expect(
      validateAuthOrganizeWrite('ModuleButton_UpdateAuthOrganizeList', clear),
    ).toBeNull();
    expect(clear).toEqual({ keyValue: 'btn-1', orgList: [] });
    const clearCsv: Record<string, unknown> = {
      keyValue: 'btn-1',
      orgList: '',
    };
    expect(
      validateAuthOrganizeWrite(
        'ModuleButton_UpdateAuthOrganizeList',
        clearCsv,
      ),
    ).toBeNull();
    expect(clearCsv).toEqual({ keyValue: 'btn-1', orgList: [] });
  });

  it('Update vắng orgList bị chặn (vắng mặt không được thành xóa sạch)', () => {
    expect(
      validateAuthOrganizeWrite('ModuleButton_UpdateAuthOrganizeList', {
        keyValue: 'btn-1',
      }),
    ).not.toBeNull();
    expect(
      validateAuthOrganizeWrite('ModuleButton_UpdateAuthOrganizeList', {
        keyValue: 'btn-1',
        orgList: null,
      }),
    ).not.toBeNull();
  });

  it('AuthAll/CancelAll chỉ keyValue, cắt itemType/audit/identity thừa', () => {
    for (const action of [
      'ModuleButton_AuthAllOrganize',
      'ModuleButton_AuthCancelAllOrganize',
    ]) {
      const p: Record<string, unknown> = {
        keyValue: 'btn-1',
        itemType: 1,
        ItemId: 'module-1',
        TopOrganizeId: '*',
        CreatorCode: 'fake',
        LastModifyTime: '2000-01-01',
        entity: { zt: '0' },
      };
      expect(validateAuthOrganizeWrite(action, p)).toBeNull();
      expect(p).toEqual({ keyValue: 'btn-1' });
    }
  });
});

describe('dot-2571 auth-organize fail-closed chung', () => {
  it('thiếu/rỗng/sai kiểu keyValue bị chặn mọi action', () => {
    for (const action of [
      'Application_UpdateAuthOrganizeList',
      'Application_AuthAllOrganize',
      'Application_AuthCancelAllOrganize',
      'ModuleButton_UpdateAuthOrganizeList',
      'ModuleButton_AuthAllOrganize',
      'ModuleButton_AuthCancelAllOrganize',
    ]) {
      for (const p of [
        { orgList: ['org-1'] },
        { keyValue: '', orgList: ['org-1'] },
        { keyValue: '   ', orgList: ['org-1'] },
        { keyValue: 123, orgList: ['org-1'] },
        { keyValue: true, orgList: ['org-1'] },
        { keyValue: ['app-1'], orgList: ['org-1'] },
        { keyValue: 'app 1', orgList: ['org-1'] },
        { keyValue: 'app,1', orgList: ['org-1'] },
      ]) {
        expect(validateAuthOrganizeWrite(action, { ...p })).not.toBeNull();
      }
    }
  });

  it('alias keyValue/id khác hoa/thường lệch giá trị bị chặn, khớp gộp canonical', () => {
    expect(
      validateAuthOrganizeWrite('Application_AuthAllOrganize', {
        keyValue: 'app-1',
        id: 'app-2',
      }),
    ).not.toBeNull();
    expect(
      validateAuthOrganizeWrite('Application_AuthAllOrganize', {
        KEYVALUE: 'app-1',
        keyValue: 'app-2',
      }),
    ).not.toBeNull();
    const p: Record<string, unknown> = { id: ' app-1 ', KEYVALUE: 'app-1' };
    expect(validateAuthOrganizeWrite('Application_AuthAllOrganize', p)).toBeNull();
    expect(p).toEqual({ keyValue: 'app-1' });
  });

  it('orgList phần tử rỗng/sai kiểu/*/chứa phẩy-khoảng trắng bị chặn', () => {
    for (const orgList of [
      [''],
      ['org-1', ''],
      [null],
      [123],
      [['org-1']],
      ['*'],
      ['org 1'],
      ['org-1,org-2'],
      'org-1,,org-2',
      'org-1,',
      123,
      true,
      { id: 'org-1' },
    ]) {
      expect(
        validateAuthOrganizeWrite('ModuleButton_UpdateAuthOrganizeList', {
          keyValue: 'btn-1',
          orgList,
        }),
      ).not.toBeNull();
      expect(
        validateAuthOrganizeWrite('Application_UpdateAuthOrganizeList', {
          keyValue: 'app-1',
          orgList,
        }),
      ).not.toBeNull();
    }
  });

  it('alias orgList/OrgList lệch bị chặn, khớp gộp canonical', () => {
    expect(
      validateAuthOrganizeWrite('Application_UpdateAuthOrganizeList', {
        keyValue: 'app-1',
        orgList: ['org-1'],
        OrgList: ['org-2'],
      }),
    ).not.toBeNull();
    const p: Record<string, unknown> = {
      keyValue: 'app-1',
      OrgList: 'org-1',
      orgList: ['org-1'],
    };
    expect(
      validateAuthOrganizeWrite('Application_UpdateAuthOrganizeList', p),
    ).toBeNull();
    expect(p).toEqual({ keyValue: 'app-1', orgList: ['org-1'] });
  });

  it('Update cắt audit/identity/entity-only, giữ đúng param gốc', () => {
    const p: Record<string, unknown> = {
      keyValue: 'btn-1',
      orgList: ['org-1'],
      entity: { CreatorCode: 'fake', zt: '0' },
      CreatorCode: 'fake',
      CreateTime: '2000-01-01',
      OrganizeId: 'org-x',
      itemType: 1,
      scopeOrganizeId: 'org-x',
      keyword: 'x',
    };
    expect(
      validateAuthOrganizeWrite('ModuleButton_UpdateAuthOrganizeList', p),
    ).toBeNull();
    expect(p).toEqual({ keyValue: 'btn-1', orgList: ['org-1'] });
  });

  it('action ngoài họ trả null, không sửa payload', () => {
    const p: Record<string, unknown> = { keyValue: 'x', orgList: [] };
    expect(validateAuthOrganizeWrite('Application_SubmitForm', p)).toBeNull();
    expect(p).toEqual({ keyValue: 'x', orgList: [] });
  });

  it('dispatch base-bff nối đủ 6 action + docs ghi họ dot-2571', () => {
    const bff = readFileSync(join(appRoot, 'src/lib/base-bff.ts'), 'utf8');
    expect(bff).toContain("from './auth-organize-submit'");
    for (const action of [
      'Application_UpdateAuthOrganizeList',
      'Application_AuthAllOrganize',
      'Application_AuthCancelAllOrganize',
      'ModuleButton_UpdateAuthOrganizeList',
      'ModuleButton_AuthAllOrganize',
      'ModuleButton_AuthCancelAllOrganize',
    ]) {
      expect(bff).toContain(`action === '${action}'`);
    }
    const docs = readFileSync(
      join(appRoot, 'docs/validation-audit-matrix.md'),
      'utf8',
    );
    expect(docs).toContain('dot-2571');
    expect(docs).toContain('auth-organize');
  });

  it('gốc/API/UI thật khớp contract đã khóa', () => {
    const api = readFileSync(
      join(
        repoRoot,
        'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys.cs',
      ),
      'utf8',
    );
    expect(api).toContain('ModuleButton_UpdateAuthOrganizeList');
    expect(api).toContain('Application_UpdateAuthOrganizeList');
    expect(api).toContain('PList(r, "orgList")');
    const appUi = readFileSync(
      join(appRoot, 'src/app/to-chuc/ung-dung/ApplicationOrganizeAuth.tsx'),
      'utf8',
    );
    expect(appUi).toContain('buildUpdateAuthOrganizePayload');
    const btnUi = readFileSync(
      join(appRoot, 'src/app/to-chuc/nut-chuc-nang/module-button.ts'),
      'utf8',
    );
    expect(btnUi).toContain('orgListPayload');
  });
});
