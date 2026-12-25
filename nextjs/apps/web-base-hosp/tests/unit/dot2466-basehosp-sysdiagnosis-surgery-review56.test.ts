import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2466 review vòng 56 slice 3 (SysDiagnosis Surgery A246 +
 * SurgeryFrom A247, cùng họ Index/Form A455/A456): SurgeryFrom
 * gốc bắt buộc ssm/ssmc/ssjb (select 1/2/3)/sslx (EnumSSLX
 * 0 Loại chẩn đoán/1 Loại điều trị/2 Loại thủ thuật/3 Phẫu
 * thuật)/pym, zt checkbox Hiệu lực; Form chẩn đoán gốc bắt
 * buộc zdmc/zdCode/py (formValid .required), zt/mxb checkbox.
 * HOSP.API SysDiagnosis_SurSubmitForm/SysDiagnosis_SubmitForm
 * Ent overlay + ApplyFlag nhưng không Require trường nào, repo
 * chỉ chặn trùng mã — gọi thẳng /api/base tạo được xt_ssm/xt_zd
 * mồ côi, sửa explicit rỗng xóa tên/mã cũ, ssjb/sslx lạ ghi
 * thẳng, zt/mxb lạ thành 0 lặng lẽ. Hai lưới SurgeryGetGridJson/
 * GetGridJson kind 'paged' trả Paged(List<SurgeryEntity>)/
 * Paged(List<SysDiagnosisEntity>) chưa typed — [{}] qua như
 * lưới thật. Nhãn chẩn đoán Next lệch gốc (Mã/Tên chẩn đoán,
 * ICD-10, Mã ngũ bút, zt Trạng thái) + thứ tự zdCode trước
 * zdmc ngược lưới/form gốc. Fix: validator BFF + typed 2 lưới
 * + nhãn/thứ tự gốc. callBase mock: không upstream/DB ghi.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import {
  BASE_TYPED_PAGED_ROW_ACTIONS,
  basePagedSchemaForAction,
} from '@/lib/base-api';
import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
};
const SURGERY = {
  ssm: 'SS01',
  ssmc: 'Phẫu thuật 1',
  ssm_yb: 'YB01',
  ssmc_yb: 'Phẫu thuật BHYT 1',
  ssjb: '2',
  sslx: '3',
  pym: 'SS',
  zt: '1',
};
const DIAGNOSIS = {
  zdmc: 'Chẩn đoán 1',
  zdCode: 'ZD01',
  zdlx: '1',
  icd10: 'A00',
  py: 'ZD',
  zt: '1',
  mxb: '0',
};

function post(action: string, body: Record<string, unknown>): Promise<Response> {
  const { id } = createSession(operator);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action, ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
}

function upstream(action: string): Record<string, unknown> {
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  const [called, payload, , kind] = callBaseMock.mock.calls[0] as [
    string,
    Record<string, unknown>,
    unknown,
    string,
  ];
  expect(called).toBe(action);
  expect(kind).toBe('ack');
  return payload;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue('Thao tác thành công!');
});

describe('dot2466 SysDiagnosis_SurSubmitForm BFF ép required gốc', () => {
  it('tạo mới thiếu/rỗng/lệch dạng trường bắt buộc -> 400, không upstream', async () => {
    for (const body of [
      {},
      { entity: {} },
      { entity: { ...SURGERY, ssm: '  ' } },
      { entity: { ...SURGERY, ssmc: null } },
      { entity: { ...SURGERY, pym: undefined } },
      { entity: { ...SURGERY, ssm: 123 } },
      { entity: { ...SURGERY, ssmc_yb: ['x'] } },
      { ...SURGERY },
      { entity: 'SS01' },
    ]) {
      const res = await post('SysDiagnosis_SurSubmitForm', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('ssjb chỉ 1/2/3 và sslx chỉ EnumSSLX 0..3 (0 hợp lệ)', async () => {
    for (const ssjb of [undefined, '', '0', 0, '4', 'abc', true]) {
      const res = await post('SysDiagnosis_SurSubmitForm', {
        entity: { ...SURGERY, ssjb },
      });
      expect(res.status, `ssjb=${String(ssjb)}`).toBe(400);
      expect(((await res.json()) as { error?: string }).error).toContain(
        'Cấp phẫu thuật',
      );
    }
    for (const sslx of [undefined, '', '4', 4, '-1', 'abc', true]) {
      const res = await post('SysDiagnosis_SurSubmitForm', {
        entity: { ...SURGERY, sslx },
      });
      expect(res.status, `sslx=${String(sslx)}`).toBe(400);
      expect(((await res.json()) as { error?: string }).error).toContain(
        'Loại phẫu thuật',
      );
    }
    expect(callBaseMock).not.toHaveBeenCalled();
    const ok = await post('SysDiagnosis_SurSubmitForm', {
      entity: { ...SURGERY, ssjb: 1, sslx: 0 },
    });
    expect(ok.status).toBe(200);
    expect(upstream('SysDiagnosis_SurSubmitForm')).toEqual({
      entity: { ...SURGERY, ssjb: '1', sslx: '0' },
    });
  });

  it('sửa vắng mặt giữ overlay; explicit rỗng/khóa lệch dạng -> 400; zt lạ -> 400', async () => {
    const ok = await post('SysDiagnosis_SurSubmitForm', {
      keyValue: 7,
      entity: { id: 7, zt: '0' },
    });
    expect(ok.status).toBe(200);
    expect(upstream('SysDiagnosis_SurSubmitForm')).toEqual({
      keyValue: 7,
      entity: { id: 7, zt: '0' },
    });
    callBaseMock.mockClear();
    for (const body of [
      { keyValue: 7, entity: { ssm: '' } },
      { keyValue: '7', entity: { sslx: '9' } },
      { keyValue: { id: 7 }, entity: { ...SURGERY } },
      { keyValue: 'abc', entity: { ...SURGERY } },
      { entity: { ...SURGERY, zt: '2' } },
      { entity: { ...SURGERY, zt: 2 } },
    ]) {
      const res = await post('SysDiagnosis_SurSubmitForm', body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('tạo hợp lệ trim + khóa khác hoa/thường; BHYT rỗng giữ xóa, zt rỗng = vắng mặt', async () => {
    const res = await post('SysDiagnosis_SurSubmitForm', {
      entity: {
        SSM: ' SS01 ',
        ssmc: ' Phẫu thuật 1 ',
        ssm_yb: '',
        ssjb: ' 2 ',
        sslx: '3',
        PYM: ' SS ',
        zt: '  ',
      },
    });
    expect(res.status).toBe(200);
    expect(upstream('SysDiagnosis_SurSubmitForm')).toEqual({
      // dot-2509: alias khác hoa/thường gộp khóa chuẩn ssm/pym.
      entity: {
        ssm: 'SS01',
        ssmc: 'Phẫu thuật 1',
        ssm_yb: '',
        ssjb: '2',
        sslx: '3',
        pym: 'SS',
      },
    });
  });
});

describe('dot2466 SysDiagnosis_SubmitForm BFF ép required gốc (A455/A456)', () => {
  it('tạo mới thiếu zdmc/zdCode/py -> 400 nêu nhãn gốc; sửa vắng mặt qua', async () => {
    const cases: [Record<string, unknown>, string][] = [
      [{ ...DIAGNOSIS, zdmc: '' }, 'Tên chẩn đoán bản quốc gia lâm sàng'],
      [{ ...DIAGNOSIS, zdCode: ' ' }, 'Mã chẩn đoán bản quốc gia lâm sàng'],
      [{ ...DIAGNOSIS, py: null }, 'Mã đầu chữ'],
      [{ ...DIAGNOSIS, zdCode: 5 }, 'Mã chẩn đoán bản quốc gia lâm sàng'],
    ];
    for (const [entity, label] of cases) {
      const res = await post('SysDiagnosis_SubmitForm', { entity });
      expect(res.status).toBe(400);
      expect(((await res.json()) as { error?: string }).error).toContain(label);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
    const ok = await post('SysDiagnosis_SubmitForm', {
      keyValue: 9,
      entity: { zdId: 9, zt: '0', mxb: '1' },
    });
    expect(ok.status).toBe(200);
    expect(upstream('SysDiagnosis_SubmitForm')).toEqual({
      keyValue: 9,
      entity: { zdId: 9, zt: '0', mxb: '1' },
    });
  });

  it('px int32, zt/mxb flag; px/flag rỗng = vắng mặt', async () => {
    for (const entity of [
      { ...DIAGNOSIS, px: 1.5 },
      { ...DIAGNOSIS, px: 'abc' },
      { ...DIAGNOSIS, px: 2147483648 },
      { ...DIAGNOSIS, zt: '2' },
      { ...DIAGNOSIS, mxb: 'yes' },
      { ...DIAGNOSIS, icd10: ['A00'] },
    ]) {
      const res = await post('SysDiagnosis_SubmitForm', { entity });
      expect(res.status, JSON.stringify(entity)).toBe(400);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
    const ok = await post('SysDiagnosis_SubmitForm', {
      entity: { ...DIAGNOSIS, px: '3', zt: '', mxb: ' ' },
    });
    expect(ok.status).toBe(200);
    expect(upstream('SysDiagnosis_SubmitForm')).toEqual({
      entity: { ...DIAGNOSIS, px: 3, zt: undefined, mxb: undefined },
    });
  });
});

const SURGERY_ROW = {
  id: 7,
  ssm: 'SS01',
  ssmc: 'Phẫu thuật 1',
  ssjb: 2,
  sslx: '3',
  sslxmc: null,
  pym: 'SS',
  zt: true,
  ssm_yb: null,
  ssmc_yb: null,
};
const DIAGNOSIS_ROW = {
  zdId: 9,
  OrganizeId: '*',
  zdCode: 'ZD01',
  zdmc: 'Chẩn đoán 1',
  icd10: 'A00',
  icd10fjm: null,
  py: 'ZD',
  wb: null,
  CreatorCode: '000000',
  CreateTime: '2026-12-01 08:00:00',
  LastModifierCode: null,
  LastModifyTime: null,
  px: null,
  zdlx: '1',
  ybnhlx: null,
  gjybdm: null,
  zdCode_yb: null,
  zdmc_yb: null,
  mxb: '0',
  zt: '1',
};

describe('dot2466 lưới Surgery/Chẩn đoán typed + nhãn trang gốc', () => {
  it('registry typed paged chứa cả 2 lưới SysDiagnosis', () => {
    expect(BASE_TYPED_PAGED_ROW_ACTIONS).toContain(
      'SysDiagnosis_SurgeryGetGridJson',
    );
    expect(BASE_TYPED_PAGED_ROW_ACTIONS).toContain('SysDiagnosis_GetGridJson');
  });

  it('dòng entity thật + paged rỗng qua; dòng lỏng/lệch dạng bị chặn', () => {
    const surgery = basePagedSchemaForAction('SysDiagnosis_SurgeryGetGridJson');
    expect(
      surgery.safeParse({ rows: [SURGERY_ROW], total: 1, page: 1, records: 1 })
        .success,
    ).toBe(true);
    expect(
      surgery.safeParse({ rows: [], total: 0, page: 1, records: 0 }).success,
    ).toBe(true);
    for (const bad of [
      [{}],
      [{ ...SURGERY_ROW, id: '7' }],
      [{ ...SURGERY_ROW, ssjb: '2' }],
      [{ ...SURGERY_ROW, zt: '1' }],
      [{ ...SURGERY_ROW, ssm: 5 }],
    ]) {
      expect(surgery.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    const diagnosis = basePagedSchemaForAction('SysDiagnosis_GetGridJson');
    expect(diagnosis.safeParse([DIAGNOSIS_ROW]).success).toBe(true);
    for (const bad of [
      [{}],
      [{ ...DIAGNOSIS_ROW, zdId: '9' }],
      [{ ...DIAGNOSIS_ROW, zt: 1 }],
      [{ ...DIAGNOSIS_ROW, px: '1' }],
    ]) {
      expect(diagnosis.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('trang nhãn/thứ tự chẩn đoán gốc, phẫu thuật giữ lưới gốc', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/app/du-lieu-co-ban/chan-doan/page.tsx'),
      'utf8',
    );
    expect(src).toContain(
      "{ name: 'zdmc', label: 'Tên chẩn đoán bản quốc gia lâm sàng'",
    );
    expect(src).toContain(
      "{ name: 'zdCode', label: 'Mã chẩn đoán bản quốc gia lâm sàng'",
    );
    expect(src).toContain("{ name: 'icd10', label: 'ICD10', placeholder: '' }");
    expect(src).toContain("{ name: 'wb', label: 'Mã Wubi', hideInTable: true, placeholder: '' }");
    expect(src).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    expect(src).not.toContain('Mã ngũ bút');
    expect(src.indexOf("name: 'zdmc'")).toBeLessThan(
      src.indexOf("name: 'zdCode'"),
    );
    expect(src.indexOf("name: 'zdlx'")).toBeLessThan(
      src.indexOf("name: 'icd10'"),
    );
  });
});
