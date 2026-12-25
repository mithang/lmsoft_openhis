import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2607 review103 slice2 (X-22/X-23): PharmacyWindow_SubmitForm
 * đã có validator dot-2429/2498 ép Tên/Mã bắt buộc khi tạo,
 * px/zt đúng dạng và khóa sửa nguyên dương khớp entity.yfckId,
 * nhưng chưa cắt audit/identity/entity/top-level thừa, chưa gộp
 * alias khác hoa/thường, sửa chỉ audit vẫn ghi chạm audit giả.
 * Đối chiếu gốc: Form PharmacyWindow chỉ Tổ chức (phiên ép)/
 * Tên yfckmc/Mã yfckCode/Thứ tự px/Hiệu lực zt, sửa kèm
 * keyValue; HOSP.API KeyInt(keyValue,id) + Ent<
 * SysPharmacyWindowEntity> overlay + ApplyFlag zt +
 * RequireMedicalOrg + ForceIdentity(org phiên). Entity 13 prop
 * gồm yfbmCode [Obsolete]/pfyms/kqbz không có trên form — client
 * khai qua entity ghi thẳng xt_yfck. UI Next BaseCrudClient gửi
 * {entity:{yfckmc,yfckCode,px?,zt}} khi tạo, thêm keyValue +
 * entity.yfckId khi sửa; audit chỉ cột hideInForm.
 * callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';
import { validatePharmacyWindowAuditWrite } from '../../src/lib/pharmacy-window-audit-submit';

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
      body: JSON.stringify({ action: 'PharmacyWindow_SubmitForm', ...body }),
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
  expect(action).toBe('PharmacyWindow_SubmitForm');
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
});

describe('dot2607 PharmacyWindow audit/identity prune', () => {
  it('payload hợp lệ UI tạo/sửa qua nguyên dạng', () => {
    const create: Record<string, unknown> = {
      entity: { yfckmc: 'Cửa sổ 1', yfckCode: 'CK01', px: 3, zt: '1' },
    };
    const beforeCreate = structuredClone(create);
    expect(validatePharmacyWindowAuditWrite(create)).toBeNull();
    expect(create).toEqual(beforeCreate);

    const edit: Record<string, unknown> = {
      keyValue: '7',
      entity: { yfckId: 7, yfckmc: 'Cửa sổ 1', zt: false },
    };
    const beforeEdit = structuredClone(edit);
    expect(validatePharmacyWindowAuditWrite(edit)).toBeNull();
    expect(edit).toEqual(beforeEdit);
  });

  it('cắt audit/identity/pfyms/kqbz/yfbmCode lạ + top-level thừa', () => {
    const payload: Record<string, unknown> = {
      keyValue: '7',
      id: 7,
      scopeOrganizeId: 'org-khac',
      orgScope: '*',
      OrganizeId: 'org-khac',
      userCode: 'gia-mao',
      page: 9,
      rows: 500,
      entityList: [{ yfckmc: 'Cửa ma' }],
      yfckmc: 'Cửa phẳng',
      entity: {
        yfckId: '7',
        YFCKID: 7,
        yfckmc: ' Cửa sổ 1 ',
        YFCKMC: 'Cửa sổ 1',
        yfbmCode: 'YT01',
        pfyms: 'gia-mao',
        kqbz: 'gia-mao',
        CreatorCode: 'gia-mao',
        CreateTime: '2020-01-01',
        LastModifierCode: 'gia-mao',
        LastModifyTime: '2020-01-01',
        OrganizeId: 'org-khac',
        userId: 'gia-mao',
        truongLa: 'x',
        zt: '1',
        ZT: true,
      },
    };
    expect(validatePharmacyWindowAuditWrite(payload)).toBeNull();
    expect(payload).toEqual({
      keyValue: '7',
      entity: { yfckId: 7, yfckmc: 'Cửa sổ 1', zt: '1' },
    });
  });

  it('alias lệch giá trị/rỗng cạnh thật/entity lệch -> lỗi, không echo', () => {
    for (const payload of [
      { keyValue: '7', id: '8', entity: { yfckmc: 'A' } },
      { keyValue: '', id: '7', entity: { yfckmc: 'A' } },
      { keyValue: '7', entity: { yfckmc: 'A', YFCKMC: 'B' } },
      { keyValue: '7', entity: { yfckCode: 'CK01', YFCKCODE: 'CK02' } },
      { keyValue: '7', entity: { px: 1, PX: 2 } },
      { keyValue: '7', entity: { px: '', PX: 2 } },
      { keyValue: '7', entity: { zt: '1', ZT: '0' } },
      { keyValue: '7', entity: { zt: '', ZT: '1' } },
      { keyValue: '7', entity: { yfckId: 8, yfckmc: 'A' } },
      { entity: { yfckId: 7, yfckmc: 'A', yfckCode: 'CK01' } },
      {
        entity: { yfckmc: 'A', yfckCode: 'CK01' },
        Entity: { yfckmc: 'B', yfckCode: 'CK01' },
      },
      { entity: [{ yfckmc: 'A' }] },
      { entityList: [{ yfckmc: 'A', yfckCode: 'CK01' }] },
      { list: [{ yfckmc: 'A' }], data: { yfckmc: 'A' } },
      { entity: { yfckCode: 'CK01' } },
      { entity: { yfckmc: 'A' } },
      { entity: { yfckmc: ' ', yfckCode: 'CK01' } },
      { keyValue: '0', entity: { yfckmc: 'A', yfckCode: 'CK01' } },
      { keyValue: '7', entity: { px: 1.5 } },
      { keyValue: '7', entity: { zt: 'la' } },
    ] as Record<string, unknown>[]) {
      const invalid = validatePharmacyWindowAuditWrite(
        structuredClone(payload),
      );
      expect(invalid, JSON.stringify(payload)).not.toBeNull();
      expect(invalid).not.toContain('gia-mao');
    }
  });

  it('sửa chỉ audit/field lạ/yfckId/pfyms -> chặn, không ghi lặng', () => {
    for (const payload of [
      { keyValue: '7', entity: {} },
      { keyValue: '7', entity: { yfckId: 7 } },
      {
        keyValue: '7',
        entity: { CreatorCode: 'gia-mao', truongLa: 'x' },
      },
      { keyValue: '7', entity: { pfyms: 'x', kqbz: 'y' } },
      { keyValue: '7', entity: { px: '' } },
      { keyValue: '7', entity: { zt: '' } },
    ] as Record<string, unknown>[]) {
      expect(
        validatePharmacyWindowAuditWrite(structuredClone(payload)),
        JSON.stringify(payload),
      ).not.toBeNull();
    }
  });

  it('BFF: alias lệch + sửa chỉ audit -> 400, không upstream', async () => {
    for (const body of [
      { keyValue: '7', entity: { yfckmc: 'A', YFCKMC: 'B' } },
      { keyValue: '7', entity: { zt: '1', ZT: '0' } },
      { keyValue: '', id: '7', entity: { yfckmc: 'A' } },
      { keyValue: '7', entity: { CreatorCode: 'gia-mao' } },
      { keyValue: '7', entity: { pfyms: 'gia-mao' } },
      { keyValue: '7', entity: {} },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      const json = (await res.json()) as { error?: string };
      expect(json.error).not.toContain('gia-mao');
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('BFF: payload thừa bị cắt trước upstream, sửa hợp lệ qua', async () => {
    const res = await post({
      keyValue: '7',
      scopeOrganizeId: 'org-khac',
      entityList: [{ yfckmc: 'Cửa ma' }],
      entity: {
        yfckId: 7,
        yfckmc: 'Cửa sổ 1',
        yfbmCode: 'YT01',
        pfyms: 'gia-mao',
        OrganizeId: 'org-khac',
        CreatorCode: 'gia-mao',
        truongLa: 'x',
        zt: '1',
      },
    });
    expect(res.status).toBe(200);
    expect(upstream()).toEqual({
      keyValue: '7',
      entity: { yfckId: 7, yfckmc: 'Cửa sổ 1', zt: '1' },
    });
  });

  it('source lock: 1 import + 1 if audit trước validator dot-2429', () => {
    const bff = readFileSync(
      join(process.cwd(), 'src/lib/base-bff.ts'),
      'utf8',
    );
    expect(bff).toContain(
      "import { validatePharmacyWindowAuditWrite } from './pharmacy-window-audit-submit';",
    );
    const auditAt = bff.indexOf('validatePharmacyWindowAuditWrite(payload)');
    const submitAt = bff.indexOf('validatePharmacyWindowSubmit(payload)');
    expect(auditAt).toBeGreaterThan(-1);
    expect(submitAt).toBeGreaterThan(auditAt);
    expect(
      bff.match(/validatePharmacyWindowAuditWrite\(payload\)/g),
    ).toHaveLength(1);
  });
});
