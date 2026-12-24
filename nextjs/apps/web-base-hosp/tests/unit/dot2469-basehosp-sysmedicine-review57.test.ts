import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2469 review vòng 57 slice 3 (SysMedicine A276 SysMedicineAdd/
 * A465 Index/A466 Form kế thừa/A467 Details kế thừa, trang
 * du-lieu-co-ban/danh-muc-thuoc): đối chiếu Views/SysMedicine
 * Index+SysMedicineAdd, SysMedicineController, HOSP.API
 * BaseController.Pharmacy. Defect thật còn lại sau dot-2369 (form
 * 'row' typed) + dot-2457 (validator required cơ bản):
 * - JS gốc submitForm bắt zycls/mzcls/bzs nguyên dương
 *   (/^[1-9]\d*$/) và jxmc required, nhưng BFF chỉ decimal tùy
 *   chọn + jx tùy chọn: gọi thẳng /api/base tạo thuốc hệ số
 *   0/lẻ/thiếu, không dạng bào chế; UI cũng không required.
 * - SysMedicine_SubmitEmpowermentPharmacyDepartment không
 *   validator: p vắng/rỗng -> backend trả "" = Success giả
 *   (không ủy quyền mà báo thành công), keyValue/ypCode rác,
 *   p trùng/lệch dạng lọt PList ép lặng lẽ. p kèm SubmitForm
 *   cũng không kiểm.
 * - Lưới/list họ SysMedicine còn record lỏng/'any':
 *   GetGridJson Paged(List<SysMedicineVO>) chưa typed (bản
 *   CommonLibrary cùng VO đã typed dot-2457), GetPcSelectJson
 *   {id,text}, GetUsageFloat IList<SysMedicineUsageEntity>,
 *   GetAllYfbm IList<SysPharmacyDepartmentEntity>,
 *   GetEmpowerment List<SysPharmacyDepartmentVEntity>,
 *   3 floating BHYT IList<VO> hoặc null (repo catch/thiếu
 *   keyword trả null — giữ null, không biến thành [] giả),
 *   GetItemDetailsByCode {result: string|null}.
 * - Nhãn zt lưới/form gốc "Hiệu lực", trang ghi "Trạng thái".
 * callBase mock: không upstream/DB/login thật.
 */
const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { BASE_READ_ACTIONS } from '@/lib/base-actions';
import {
  BASE_TYPED_PAGED_ROW_ACTIONS,
  BASE_TYPED_ROWS_ACTIONS,
  basePagedSchemaForAction,
  baseRowSchemaForAction,
  baseRowsSchemaForAction,
} from '@/lib/base-api';
import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const read = (p: string) => readFileSync(p, 'utf8');

const operator = {
  userId: 'user-1',
  userCode: '000000',
  userName: 'Quan tri vien',
  topOrganizeId: 'org-top',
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

async function expectBlocked(action: string, body: Record<string, unknown>) {
  const res = await post(action, body);
  expect(res.status).toBe(400);
  expect(callBaseMock).not.toHaveBeenCalled();
}

async function expectPassed(action: string, body: Record<string, unknown>) {
  const res = await post(action, body);
  expect(res.status).toBe(200);
  expect(callBaseMock).toHaveBeenCalledTimes(1);
  return callBaseMock.mock.calls[0][1] as Record<string, unknown>;
}

function omit(obj: Record<string, unknown>, key: string): Record<string, unknown> {
  const copy = { ...obj };
  delete copy[key];
  return copy;
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'Thao tác thành công.' });
});

const MEDICINE: Record<string, unknown> = {
  ypmc: 'Paracetamol',
  py: 'P',
  dlCode: '01',
  ypCode: 'YP01',
  ypgg: '500mg',
  jx: 'Viên nén',
  jldw: 'Viên',
  jl: 1,
  ybbz: '1',
  zfxz: '4',
  lsj: 1000,
  zycldw: 'Viên',
  mzcldw: 'Viên',
  bzdw: 'Hộp',
  zycls: 10,
  mzcls: 10,
  bzs: 10,
  jzlx: '1',
  jybz: '1',
  isKss: '0',
  kssId: '',
};

describe('dot-2469 SysMedicine_SubmitForm hệ số + dạng bào chế (A276)', () => {
  it('tạo mới đủ gốc qua; sửa vắng mặt hệ số/jx giữ overlay qua', async () => {
    await expectPassed('SysMedicine_SubmitForm', { entity: { ...MEDICINE } });
    callBaseMock.mockClear();
    await expectPassed('SysMedicine_SubmitForm', {
      keyValue: 11,
      entity: { ypmc: 'Paracetamol 500' },
    });
  });

  it.each(['zycls', 'mzcls', 'bzs'])(
    'tạo mới thiếu %s bị chặn (JS gốc nguyên dương)',
    async (field) => {
      await expectBlocked('SysMedicine_SubmitForm', {
        entity: omit(MEDICINE, field),
      });
    },
  );

  it.each([0, -1, 1.5, '0', '1.5', '', 'abc', true])(
    'hệ số lệch dạng %s bị chặn cả tạo/sửa explicit',
    async (value) => {
      await expectBlocked('SysMedicine_SubmitForm', {
        entity: { ...MEDICINE, zycls: value },
      });
      callBaseMock.mockClear();
      await expectBlocked('SysMedicine_SubmitForm', {
        keyValue: 11,
        entity: { mzcls: value },
      });
    },
  );

  it('hệ số null: sanitize bỏ = vắng mặt, tạo mới chặn, sửa giữ overlay', async () => {
    await expectBlocked('SysMedicine_SubmitForm', {
      entity: { ...MEDICINE, zycls: null },
    });
    callBaseMock.mockClear();
    await expectPassed('SysMedicine_SubmitForm', {
      keyValue: 11,
      entity: { mzcls: null },
    });
  });

  it('tạo mới thiếu jx+jxmc bị chặn; có jxmc thay jx qua; sửa vắng mặt qua', async () => {
    await expectBlocked('SysMedicine_SubmitForm', {
      entity: omit(MEDICINE, 'jx'),
    });
    callBaseMock.mockClear();
    await expectPassed('SysMedicine_SubmitForm', {
      entity: { ...omit(MEDICINE, 'jx'), jxmc: 'Viên nén' },
    });
    callBaseMock.mockClear();
    await expectBlocked('SysMedicine_SubmitForm', {
      keyValue: 11,
      entity: { jx: '', jxmc: '' },
    });
  });

  it('p kèm SubmitForm: mảng mã duy nhất qua, false gốc = không ủy quyền, lệch dạng chặn', async () => {
    const payload = await expectPassed('SysMedicine_SubmitForm', {
      entity: { ...MEDICINE },
      p: [' YF01 ', 'YF02'],
    });
    expect(payload.p).toEqual(['YF01', 'YF02']);
    callBaseMock.mockClear();
    await expectPassed('SysMedicine_SubmitForm', {
      entity: { ...MEDICINE },
      p: false,
    });
    for (const p of ['YF01', [1], [''], ['YF01', 'YF01'], [null], {}]) {
      callBaseMock.mockClear();
      await expectBlocked('SysMedicine_SubmitForm', {
        entity: { ...MEDICINE },
        p,
      });
    }
  });
});

describe('dot-2469 SubmitEmpowermentPharmacyDepartment validator', () => {
  const VALID = { keyValue: 11, ypCode: 'YP01', p: ['YF01', 'YF02'] };

  it('hợp lệ qua, trim mã; alias yfbmList qua và chuẩn về p', async () => {
    const payload = await expectPassed(
      'SysMedicine_SubmitEmpowermentPharmacyDepartment',
      { keyValue: '11', ypCode: ' YP01 ', p: [' YF01 '] },
    );
    expect(payload).toMatchObject({ keyValue: 11, ypCode: 'YP01', p: ['YF01'] });
    callBaseMock.mockClear();
    const alias = await expectPassed(
      'SysMedicine_SubmitEmpowermentPharmacyDepartment',
      { keyValue: 11, ypCode: 'YP01', yfbmList: ['YF01'] },
    );
    expect(alias.p).toEqual(['YF01']);
    expect(alias.yfbmList).toBeUndefined();
  });

  it.each([
    omit(VALID, 'keyValue'),
    { ...VALID, keyValue: 0 },
    { ...VALID, keyValue: 'abc' },
    { ...VALID, keyValue: 1.5 },
    omit(VALID, 'ypCode'),
    { ...VALID, ypCode: '  ' },
    { ...VALID, ypCode: 123 },
    omit(VALID, 'p'),
    { ...VALID, p: [] },
    { ...VALID, p: false },
    { ...VALID, p: 'YF01' },
    { ...VALID, p: ['YF01', ' YF01 '] },
    { ...VALID, p: [''] },
    { ...VALID, p: [null] },
    { ...VALID, p: ['YF01'], yfbmList: ['YF02'] },
  ])('chặn lệch dạng %# (không Success giả)', async (body) => {
    await expectBlocked('SysMedicine_SubmitEmpowermentPharmacyDepartment', body);
  });
});

describe('dot-2469 typed grid/list SysMedicine (A465)', () => {
  it('registry: grid paged + 7 rows typed, kind đúng', () => {
    expect(BASE_TYPED_PAGED_ROW_ACTIONS).toContain('SysMedicine_GetGridJson');
    for (const a of [
      'SysMedicine_GetPcSelectJson',
      'SysMedicine_GetUsageFloat',
      'SysMedicine_GetAllYfbm',
      'SysMedicine_GetEmpowermentPharmacyDepartment',
      'SysMedicine_GetFloatingYPXXJson',
      'SysMedicine_GetYbName',
      'SysMedicine_GetFloatingYPXNHXXJson',
    ]) {
      expect(BASE_TYPED_ROWS_ACTIONS, a).toContain(a);
      expect(BASE_READ_ACTIONS[a], a).toBe('rows');
    }
    expect(BASE_READ_ACTIONS.SysMedicine_GetItemDetailsByCode).toBe('row');
  });

  it('grid dòng rác/{}/sai kiểu fail-closed, [] thật giữ', () => {
    const schema = basePagedSchemaForAction('SysMedicine_GetGridJson');
    expect(schema.parse({ rows: [], total: 0, page: 1, records: 0 })).toEqual({
      rows: [],
      total: 0,
      page: 1,
      records: 0,
    });
    for (const bad of [
      { rows: [{}], total: 1, page: 1, records: 1 },
      { rows: [{ ypId: '11' }], total: 1, page: 1, records: 1 },
      { rows: [null], total: 1, page: 1, records: 1 },
    ]) {
      expect(() => schema.parse(bad)).toThrow();
    }
  });

  it('rows typed từng spec, dòng rác chặn, [] giữ', () => {
    const pc = baseRowsSchemaForAction('SysMedicine_GetPcSelectJson');
    expect(pc.parse([{ id: 'QD', text: 'Mỗi ngày' }])).toHaveLength(1);
    expect(pc.parse([])).toEqual([]);
    expect(() => pc.parse([{}])).toThrow();
    expect(() => pc.parse([{ id: 1, text: 'x' }])).toThrow();

    const emp = baseRowsSchemaForAction(
      'SysMedicine_GetEmpowermentPharmacyDepartment',
    );
    const vRow = {
      yfbmId: 1,
      yfbmmc: 'Kho dược',
      yfbmCode: 'YF01',
      OrganizeId: 'org-1',
      mzzybz: '0',
      yjbmjb: 1,
      ksCode: null,
      zt: '1',
    };
    expect(emp.parse([vRow])).toHaveLength(1);
    expect(() => emp.parse([{ ...vRow, yjbmjb: 256 }])).toThrow();
    expect(() => emp.parse([{}])).toThrow();

    for (const a of ['SysMedicine_GetUsageFloat', 'SysMedicine_GetAllYfbm']) {
      const s = baseRowsSchemaForAction(a);
      expect(s.parse([]), a).toEqual([]);
      expect(() => s.parse([{}]), a).toThrow();
    }
  });

  it('floating BHYT: null gốc giữ null, dòng typed, rác chặn', () => {
    const yb = baseRowsSchemaForAction('SysMedicine_GetFloatingYPXXJson');
    expect(yb.parse(null)).toBeNull();
    expect(
      yb.parse([
        {
          ypmc: 'Paracetamol',
          ybdm: null,
          gg: '500mg',
          ycmc: null,
          ypxz: 'Loại A',
          ybxz: '4',
          py: 'P',
          ybdj: 1000,
          gjybdm: null,
          jxmc: 'Viên nén',
          pzwh: null,
        },
      ]),
    ).toHaveLength(1);
    expect(() => yb.parse([{}])).toThrow();
    expect(() => yb.parse([{ ypmc: 'x', ybdj: '1000' }])).toThrow();

    const name = baseRowsSchemaForAction('SysMedicine_GetYbName');
    expect(name.parse(null)).toBeNull();
    expect(() => name.parse([{ id: '1' }])).toThrow();

    const xnh = baseRowsSchemaForAction('SysMedicine_GetFloatingYPXNHXXJson');
    expect(xnh.parse(null)).toBeNull();
    expect(
      xnh.parse([{ name: 'Thuốc', code: 'X1', dosageForm: null, isBase: 'Có' }]),
    ).toHaveLength(1);
    expect(() => xnh.parse([{}])).toThrow();
  });

  it('GetItemDetailsByCode {result string|null} typed', () => {
    const s = baseRowSchemaForAction('SysMedicine_GetItemDetailsByCode');
    expect(s.parse({ result: '1.1' })).toEqual({ result: '1.1' });
    expect(s.parse({ result: null })).toEqual({ result: null });
    expect(() => s.parse({})).toThrow();
    expect(() => s.parse({ result: 1.1 })).toThrow();
  });
});

describe('dot-2469 nhãn/required trang danh mục thuốc', () => {
  it('jx + hệ số required step 1, zt Hiệu lực', () => {
    const page = read(
      join(appRoot, 'src/app/du-lieu-co-ban/danh-muc-thuoc/page.tsx'),
    );
    expect(page).toContain("name: 'jx', label: 'Dạng bào chế', type: 'select', hideInTable: true, required: true");
    for (const f of ['zycls', 'mzcls']) {
      expect(page).toContain(
        `name: '${f}', label: 'Số lượng lẻ ${f === 'zycls' ? 'nội' : 'ngoại'} trú', type: 'number', step: '1', required: true`,
      );
    }
    expect(page).toContain(
      "name: 'bzs', label: 'Hệ số chuyển đổi kho thuốc', type: 'number', step: '1', hideInTable: true, required: true",
    );
    expect(page).toContain("name: 'zt', label: 'Hiệu lực'");
    expect(page).not.toContain("name: 'zt', label: 'Trạng thái'");
  });
});
