import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2577 review93 slice2 (X-22/X-23 residual r92):
 * SysGlobalConfig_SubmitForm đã có validator required/Memo/px/zt/
 * khóa dot-2454 nhưng chưa cắt audit/identity/entity/top-level
 * thừa và chưa gộp alias khác hoa/thường. Đối chiếu gốc:
 * Form.cshtml chỉ Name/Code/Value/Memo/px/zt + keyValue khi sửa;
 * HOSP.API Key(keyValue,id) + Ent<SysGlobalConfigEntity> overlay
 * + ApplyFlag zt + ForceIdentity; entity có Id/Name/Code/Value/
 * Memo/CreateTime/CreatorCode/LastModifyTime/LastModifierCode/
 * px/zt, repo Create(true)/Modify(keyValue) đóng PK/audit/zt.
 * UI Next BaseCrudClient gửi {entity:{Name,Code,Value,Memo?,px?,
 * zt}} khi tạo và thêm keyValue + entity.Id khi sửa.
 * Giá trị cấu hình có thể nhạy cảm: test dùng giá trị mẫu tổng
 * hợp, lỗi không echo Value. callBase mock: không upstream thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';
import { validateSysGlobalConfigAuditWrite } from '../../src/lib/sys-global-config-audit-submit';

const appRoot = process.cwd();
const repoRoot = join(appRoot, '../../..');
const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
  isRoot: true,
};

function post(body: Record<string, unknown>): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action: 'SysGlobalConfig_SubmitForm', ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstream(): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [action, payload, ctx, kind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    { organizeId: string },
    string,
  ];
  expect(action).toBe('SysGlobalConfig_SubmitForm');
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
});

describe('dot2577 SysGlobalConfig audit/identity prune', () => {
  it('payload hợp lệ UI tạo mới qua nguyên dạng', () => {
    const payload: Record<string, unknown> = {
      entity: {
        Name: 'Cấu hình mẫu',
        Code: 'CFG01',
        Value: 'gia-tri-mau',
        Memo: 'mô tả mẫu',
        px: 3,
        zt: '1',
      },
    };
    const before = structuredClone(payload);
    expect(validateSysGlobalConfigAuditWrite(payload)).toBeNull();
    expect(payload).toEqual(before);
  });

  it('payload hợp lệ UI sửa qua nguyên dạng', () => {
    const payload: Record<string, unknown> = {
      keyValue: 'cfg-1',
      entity: {
        Name: 'Cấu hình mẫu',
        Code: 'CFG01',
        Value: 'gia-tri-mau',
        Memo: 'mô tả mẫu',
        px: 3,
        zt: '0',
        Id: 'cfg-1',
      },
    };
    const before = structuredClone(payload);
    expect(validateSysGlobalConfigAuditWrite(payload)).toBeNull();
    expect(payload).toEqual(before);
  });

  it('cắt audit/identity/entity lạ + top-level thừa, giữ trường form', () => {
    const payload: Record<string, unknown> = {
      keyValue: 'cfg-1',
      id: 'cfg-1',
      scopeOrganizeId: 'org-khac',
      orgScope: '*',
      libraryScope: 'common',
      OrganizeId: 'org-khac',
      TopOrganizeId: 'org-top-khac',
      userCode: 'gia-mao',
      rygh: 'gia-mao',
      page: 9,
      rows: 500,
      keyword: 'CFG01',
      entityList: [{ Id: 'cfg-2' }],
      list: [],
      data: [],
      Name: 'Tên phẳng không dùng',
      Code: 'FLAT',
      Value: 'gia-tri-phang',
      zt: '0',
      entity: {
        Id: 'cfg-1',
        Name: 'Cấu hình mẫu',
        Code: 'CFG01',
        Value: 'gia-tri-mau',
        Memo: 'mô tả mẫu',
        px: 3,
        zt: '1',
        CreatorCode: 'gia-mao',
        CreateTime: '2000-01-01 00:00:00',
        LastModifierCode: 'gia-mao',
        LastModifyTime: '2000-01-02 00:00:00',
        OrganizeId: 'org-khac',
        TopOrganizeId: 'org-top-khac',
        userId: 'gia-mao',
        staffId: 'gia-mao',
        deptCode: 'gia-mao',
        AllowEdit: true,
        arbitrary: { CreatorCode: 'gia-mao' },
      },
    };
    expect(validateSysGlobalConfigAuditWrite(payload)).toBeNull();
    expect(payload).toEqual({
      keyValue: 'cfg-1',
      entity: {
        Name: 'Cấu hình mẫu',
        Code: 'CFG01',
        Value: 'gia-tri-mau',
        Memo: 'mô tả mẫu',
        px: 3,
        zt: '1',
        Id: 'cfg-1',
      },
    });
  });

  it('alias cùng giá trị gộp canonical keyValue/entity/trường form', () => {
    const payload: Record<string, unknown> = {
      KEYVALUE: ' cfg-1 ',
      Id: 'cfg-1',
      ENTITY: {
        id: 'cfg-1',
        name: ' Cấu hình mẫu ',
        CODE: 'CFG01',
        value: 'gia-tri-mau',
        memo: 'mô tả mẫu',
        PX: '03',
        ZT: true,
      },
      entity: {
        Id: 'cfg-1',
        Name: 'Cấu hình mẫu',
        Code: 'CFG01',
        Value: 'gia-tri-mau',
        Memo: 'mô tả mẫu',
        px: 3,
        zt: 'on',
        CreatorCode: 'gia-mao',
      },
    };
    expect(validateSysGlobalConfigAuditWrite(payload)).toBeNull();
    expect(payload).toEqual({
      keyValue: 'cfg-1',
      entity: {
        Name: 'Cấu hình mẫu',
        Code: 'CFG01',
        Value: 'gia-tri-mau',
        Memo: 'mô tả mẫu',
        px: 3,
        zt: '1',
        Id: 'cfg-1',
      },
    });
  });

  it('alias khóa/entity/trường lệch giá trị bị chặn, không echo Value', () => {
    const validEntity = {
      Name: 'Cấu hình mẫu',
      Code: 'CFG01',
      Value: 'gia-tri-mau',
      Memo: 'mô tả mẫu',
      px: 3,
      zt: '1',
    };
    for (const payload of [
      { keyValue: 'cfg-1', id: 'cfg-2', entity: { ...validEntity, Id: 'cfg-1' } },
      { KEYVALUE: 'cfg-1', keyValue: 'cfg-2', entity: { zt: '1' } },
      {
        entity: validEntity,
        ENTITY: { ...validEntity, Code: 'CFG02' },
      },
      { entity: { ...validEntity, name: 'Tên khác' } },
      { entity: { ...validEntity, code: 'CFG02' } },
      { entity: { ...validEntity, value: 'gia-tri-bi-mat-khac' } },
      { entity: { ...validEntity, memo: '' } },
      { entity: { ...validEntity, PX: 4 } },
      { entity: { ...validEntity, PX: '' } },
      { entity: { ...validEntity, ZT: '0' } },
      { entity: { ...validEntity, ZT: '' } },
      {
        keyValue: 'cfg-1',
        entity: { Id: 'cfg-1', id: 'cfg-2', zt: '1' },
      },
    ]) {
      const error = validateSysGlobalConfigAuditWrite(
        structuredClone(payload) as Record<string, unknown>,
      );
      expect(error, JSON.stringify(payload)).not.toBeNull();
      expect(error).not.toContain('gia-tri-bi-mat-khac');
      expect(error).not.toContain('gia-tri-mau');
    }
  });

  it('entity vắng/list/phẳng không thay entity, không tạo/xóa lặng', () => {
    for (const payload of [
      {},
      { Name: 'Cấu hình mẫu', Code: 'CFG01', Value: 'gia-tri-mau' },
      { entityList: [{ Name: 'X', Code: 'CFG01', Value: 'x' }] },
      { list: [{ Name: 'X', Code: 'CFG01', Value: 'x' }] },
      { entity: [] },
      { entity: [{ Name: 'X', Code: 'CFG01', Value: 'x' }] },
      { entity: 'CFG01' },
      { keyValue: 'cfg-1' },
      { keyValue: 'cfg-1', entity: [] },
      { keyValue: 'cfg-1', entityList: [] },
    ]) {
      expect(
        validateSysGlobalConfigAuditWrite(
          structuredClone(payload) as Record<string, unknown>,
        ),
        JSON.stringify(payload),
      ).not.toBeNull();
    }
  });

  it('sửa chỉ audit/Id/field lạ sau prune rỗng bị chặn, sửa 1 trường thật qua', () => {
    for (const entity of [
      {},
      { Id: 'cfg-1' },
      { Id: 'cfg-1', CreatorCode: 'gia-mao', CreateTime: '2000-01-01' },
      { arbitrary: 'x' },
      { px: '' },
      { zt: '' },
    ]) {
      expect(
        validateSysGlobalConfigAuditWrite({ keyValue: 'cfg-1', entity }),
        JSON.stringify(entity),
      ).not.toBeNull();
    }
    const payload: Record<string, unknown> = {
      keyValue: 'cfg-1',
      entity: { Memo: '', CreatorCode: 'gia-mao' },
    };
    expect(validateSysGlobalConfigAuditWrite(payload)).toBeNull();
    expect(payload).toEqual({
      keyValue: 'cfg-1',
      entity: { Memo: '' },
    });
  });

  it('tạo mới entity.Id/audit không thành PK/audit client; sửa Id lệch chặn', () => {
    expect(
      validateSysGlobalConfigAuditWrite({
        entity: {
          Id: 'cfg-tu-khai',
          Name: 'Cấu hình mẫu',
          Code: 'CFG01',
          Value: 'gia-tri-mau',
        },
      }),
    ).not.toBeNull();
    expect(
      validateSysGlobalConfigAuditWrite({
        keyValue: 'cfg-1',
        entity: { Id: 'cfg-2', zt: '1' },
      }),
    ).not.toBeNull();
    expect(
      validateSysGlobalConfigAuditWrite({
        keyValue: 5,
        entity: { Name: 'X', Code: 'CFG01', Value: 'x' },
      }),
    ).not.toBeNull();
  });

  it('required/Memo/px/zt lệch dạng vẫn fail-closed như dot-2454', () => {
    for (const entity of [
      { Code: 'CFG01', Value: 'x' },
      { Name: 'X', Value: 'x' },
      { Name: 'X', Code: 'CFG01' },
      { Name: ' ', Code: 'CFG01', Value: 'x' },
      { Name: 'X', Code: 'CFG01', Value: 5 },
      { Name: 'X', Code: 'CFG01', Value: 'x', Memo: 5 },
      { Name: 'X', Code: 'CFG01', Value: 'x', px: 1.5 },
      { Name: 'X', Code: 'CFG01', Value: 'x', px: 2147483648 },
      { Name: 'X', Code: 'CFG01', Value: 'x', zt: 'yes' },
      { Name: 'X', Code: 'CFG01', Value: 'x', zt: 2 },
    ]) {
      expect(
        validateSysGlobalConfigAuditWrite({ entity }),
        JSON.stringify(entity),
      ).not.toBeNull();
    }
  });
});

describe('dot2577 dispatch BFF SysGlobalConfig', () => {
  it('BFF cắt top/entity thừa trước upstream, payload UI giữ nguyên', async () => {
    const res = await post({
      keyValue: 'cfg-1',
      scopeOrganizeId: 'org-khac',
      orgScope: '*',
      page: 9,
      entityList: [],
      entity: {
        Name: 'Cấu hình mẫu',
        Code: 'CFG01',
        Value: 'gia-tri-mau',
        Memo: 'mô tả mẫu',
        px: 3,
        zt: '1',
        Id: 'cfg-1',
        CreatorCode: 'gia-mao',
        CreateTime: '2000-01-01 00:00:00',
        LastModifierCode: 'gia-mao',
        LastModifyTime: '2000-01-02 00:00:00',
        OrganizeId: 'org-khac',
        arbitrary: 'x',
      },
    });
    expect(res.status).toBe(200);
    expect(upstream()).toEqual({
      keyValue: 'cfg-1',
      entity: {
        Name: 'Cấu hình mẫu',
        Code: 'CFG01',
        Value: 'gia-tri-mau',
        Memo: 'mô tả mẫu',
        px: 3,
        zt: '1',
        Id: 'cfg-1',
      },
    });
  });

  it('BFF alias lệch/entity vắng/sửa rỗng -> 400, không upstream, không echo Value', async () => {
    for (const body of [
      {
        entity: {
          Name: 'Cấu hình mẫu',
          Code: 'CFG01',
          Value: 'gia-tri-mau',
          value: 'gia-tri-bi-mat-khac',
        },
      },
      { entityList: [] },
      { keyValue: 'cfg-1', entity: { CreatorCode: 'gia-mao' } },
      { keyValue: 'cfg-1', id: 'cfg-2', entity: { zt: '1' } },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      const text = await res.text();
      expect(text).not.toContain('gia-tri-bi-mat-khac');
      expect(text).not.toContain('gia-tri-mau');
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });
});

describe('dot2577 đối chiếu gốc + nối dispatch + docs', () => {
  it('gốc Web/API/entity/repo/UI đúng trường form và audit server đóng', () => {
    const form = readFileSync(
      join(
        repoRoot,
        'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Areas/Sys/Views/SysGlobalConfig/Form.cshtml',
      ),
      'utf8',
    );
    for (const field of ['Name', 'Code', 'Value', 'Memo', 'px', 'zt']) {
      expect(form).toContain(`name="${field}"`);
    }
    expect(form).not.toContain('name="CreatorCode"');
    expect(form).not.toContain('name="CreateTime"');

    const api = readFileSync(
      join(
        repoRoot,
        'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Catalog.cs',
      ),
      'utf8',
    );
    expect(api).toContain('SysGlobalConfig_SubmitForm');
    expect(api).toContain('Ent<SysGlobalConfigEntity>(r, old)');
    expect(api).toContain('ForceIdentity(entity, r, null');

    const entity = readFileSync(
      join(
        repoRoot,
        'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/SystemManage/SysGlobalConfigEntity.cs',
      ),
      'utf8',
    );
    for (const field of [
      'Id',
      'Name',
      'Code',
      'Value',
      'Memo',
      'CreateTime',
      'CreatorCode',
      'LastModifyTime',
      'LastModifierCode',
      'px',
      'zt',
    ]) {
      expect(entity).toContain(` ${field} { get; set; }`);
    }

    const repo = readFileSync(
      join(
        repoRoot,
        'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Repository/SystemManage/SysGlobalConfigRepo.cs',
      ),
      'utf8',
    );
    expect(repo).toContain('entity.Modify(keyValue)');
    expect(repo).toContain('entity.Create(true)');

    const page = readFileSync(
      join(appRoot, 'src/app/he-thong/cau-hinh-toan-cuc/page.tsx'),
      'utf8',
    );
    expect(page).toContain("submitAction: 'SysGlobalConfig_SubmitForm'");
    expect(page).toContain("{ name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }");
  });

  it('base-bff: 1 import + 1 khối if audit trước validator dot-2454', () => {
    const bff = readFileSync(join(appRoot, 'src/lib/base-bff.ts'), 'utf8');
    expect(bff).toContain(
      "import { validateSysGlobalConfigAuditWrite } from './sys-global-config-audit-submit';",
    );
    const auditIdx = bff.indexOf('validateSysGlobalConfigAuditWrite(payload)');
    const legacyIdx = bff.indexOf('validateSysGlobalConfigSubmit(payload)');
    expect(auditIdx).toBeGreaterThan(-1);
    expect(legacyIdx).toBeGreaterThan(auditIdx);
    expect(
      bff.match(/action === 'SysGlobalConfig_SubmitForm'/g),
    ).toHaveLength(2);
  });

  it('docs validation-audit-matrix ghi dot-2577 residual PARTIAL', () => {
    const docs = readFileSync(
      join(appRoot, 'docs/validation-audit-matrix.md'),
      'utf8',
    );
    expect(docs).toContain('## dot-2577 review93 slice2');
    expect(docs).toContain('SysGlobalConfig_SubmitForm');
    expect(docs).toContain('Residual giữ PARTIAL');
  });
});
