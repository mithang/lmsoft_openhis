import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2605 review102 slice3 (X-22/X-23 PARTIAL; A358
 * Ward/submitForm, A500/A501 Index/Form PASS tĩnh, A502
 * Details PARTIAL route chết chờ user ký — không đụng):
 * Ward_SubmitForm đã có validator dot-2453 ép Tên/Mã/Mã đầu
 * chữ + *_gh/px/zt/khóa, nhưng chưa cắt audit/identity/
 * entity/top-level thừa, chưa gộp alias khác hoa/thường.
 * Đối chiếu gốc: Form Ward chỉ Tổ chức (phiên ép)/Tên bqmc/
 * Mã bqCode/Mã đầu chữ py/Thứ tự px/Trưởng khoa kzr_gh/Y tá
 * trưởng hsz_gh/Trưởng KTV PHCN kfzlsz_gh/Hiệu lực zt, sửa
 * kèm keyValue; HOSP.API KeyInt(keyValue,id) + Ent<
 * SysWardEntity> overlay + ApplyFlag zt + RequireMedicalOrg
 * + ForceIdentity(org phiên). SysWardEntity đúng 14 prop
 * bqId/bqCode/bqmc/OrganizeId/py/CreatorCode/CreateTime/
 * LastModifyTime/LastModifierCode/zt/px/kzr_gh/hsz_gh/
 * kfzlsz_gh. UI Next BaseCrudClient gửi {entity:{bqmc,
 * bqCode,py,px?,kzr_gh?,hsz_gh?,kfzlsz_gh?,zt}} khi tạo,
 * thêm keyValue + entity.bqId khi sửa; audit chỉ cột
 * hideInForm. callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';
import { validateWardAuditWrite } from '../../src/lib/ward-audit-submit';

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
      body: JSON.stringify({ action: 'Ward_SubmitForm', ...body }),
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
  expect(action).toBe('Ward_SubmitForm');
  expect(ctx.organizeId).toBe('org-top');
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
});

describe('dot2605 Ward audit/identity prune', () => {
  it('payload hợp lệ UI tạo/sửa qua nguyên dạng', () => {
    const create: Record<string, unknown> = {
      entity: {
        bqmc: 'Khu bệnh A',
        bqCode: 'BQ01',
        py: 'KBA',
        px: 3,
        kzr_gh: 'NV01',
        zt: '1',
      },
    };
    const beforeCreate = structuredClone(create);
    expect(validateWardAuditWrite(create)).toBeNull();
    expect(create).toEqual(beforeCreate);

    const edit: Record<string, unknown> = {
      keyValue: '7',
      entity: { bqId: 7, bqmc: 'Khu bệnh A', zt: false },
    };
    const beforeEdit = structuredClone(edit);
    expect(validateWardAuditWrite(edit)).toBeNull();
    expect(edit).toEqual(beforeEdit);
  });

  it('cắt audit/identity/entity lạ + top-level thừa, giữ trường form', () => {
    const payload: Record<string, unknown> = {
      keyValue: '7',
      id: 7,
      scopeOrganizeId: 'org-khac',
      orgScope: '*',
      OrganizeId: 'org-khac',
      userCode: 'gia-mao',
      page: 9,
      rows: 500,
      entityList: [{ bqmc: 'Khu ma' }],
      bqmc: 'Khu phẳng',
      entity: {
        bqId: '7',
        BQID: 7,
        bqmc: ' Khu bệnh A ',
        BQMC: 'Khu bệnh A',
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
    expect(validateWardAuditWrite(payload)).toBeNull();
    expect(payload).toEqual({
      keyValue: '7',
      entity: { bqId: 7, bqmc: 'Khu bệnh A', zt: '1' },
    });
  });

  it('alias lệch giá trị/rỗng cạnh thật/entity lệch -> lỗi, không echo', () => {
    for (const payload of [
      { keyValue: '7', id: '8', entity: { bqmc: 'A' } },
      { keyValue: '', id: '7', entity: { bqmc: 'A' } },
      { keyValue: '7', entity: { bqmc: 'A', BQMC: 'B' } },
      { keyValue: '7', entity: { bqCode: 'BQ01', BQCODE: 'BQ02' } },
      { keyValue: '7', entity: { py: 'KBA', PY: 'KBX' } },
      { keyValue: '7', entity: { kzr_gh: 'NV01', KZR_GH: 'NV02' } },
      { keyValue: '7', entity: { px: 1, PX: 2 } },
      { keyValue: '7', entity: { px: '', PX: 2 } },
      { keyValue: '7', entity: { zt: '1', ZT: '0' } },
      { keyValue: '7', entity: { zt: '', ZT: '1' } },
      { keyValue: '7', entity: { bqId: 8, bqmc: 'A' } },
      { entity: { bqId: 7, bqmc: 'A', bqCode: 'BQ01', py: 'KBA' } },
      {
        entity: { bqmc: 'A', bqCode: 'BQ01', py: 'KBA' },
        Entity: { bqmc: 'B', bqCode: 'BQ01', py: 'KBA' },
      },
      { entity: [{ bqmc: 'A' }] },
      { entityList: [{ bqmc: 'A', bqCode: 'BQ01', py: 'KBA' }] },
      { list: [{ bqmc: 'A' }], data: { bqmc: 'A' } },
    ] as Record<string, unknown>[]) {
      const invalid = validateWardAuditWrite(structuredClone(payload));
      expect(invalid, JSON.stringify(payload)).not.toBeNull();
      expect(invalid).not.toContain('gia-mao');
    }
  });

  it('sửa chỉ audit/field lạ/bqId -> chặn, không ghi lặng chạm audit', () => {
    for (const payload of [
      { keyValue: '7', entity: {} },
      { keyValue: '7', entity: { bqId: 7 } },
      {
        keyValue: '7',
        entity: { CreatorCode: 'gia-mao', truongLa: 'x' },
      },
      { keyValue: '7', entity: { px: '' } },
      { keyValue: '7', entity: { zt: '' } },
    ] as Record<string, unknown>[]) {
      expect(
        validateWardAuditWrite(structuredClone(payload)),
        JSON.stringify(payload),
      ).not.toBeNull();
    }
  });

  it('BFF: alias lệch + sửa chỉ audit -> 400, không upstream', async () => {
    for (const body of [
      { keyValue: '7', entity: { bqmc: 'A', BQMC: 'B' } },
      { keyValue: '7', entity: { zt: '1', ZT: '0' } },
      { keyValue: '', id: '7', entity: { bqmc: 'A' } },
      { keyValue: '7', entity: { CreatorCode: 'gia-mao' } },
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
      entityList: [{ bqmc: 'Khu ma' }],
      entity: {
        bqId: 7,
        bqmc: 'Khu bệnh A',
        OrganizeId: 'org-khac',
        CreatorCode: 'gia-mao',
        truongLa: 'x',
        zt: '1',
      },
    });
    expect(res.status).toBe(200);
    expect(upstream()).toEqual({
      keyValue: '7',
      entity: { bqId: 7, bqmc: 'Khu bệnh A', zt: '1' },
    });
  });

  it('source lock: 1 import + 1 if audit trước validator dot-2453', () => {
    const bff = readFileSync(
      join(process.cwd(), 'src/lib/base-bff.ts'),
      'utf8',
    );
    expect(bff).toContain(
      "import { validateWardAuditWrite } from './ward-audit-submit';",
    );
    const auditAt = bff.indexOf('validateWardAuditWrite(payload)');
    const wardAt = bff.indexOf('validateWardSubmit(payload)');
    expect(auditAt).toBeGreaterThan(-1);
    expect(wardAt).toBeGreaterThan(auditAt);
    expect(bff.match(/validateWardAuditWrite\(payload\)/g)).toHaveLength(1);
  });
});
