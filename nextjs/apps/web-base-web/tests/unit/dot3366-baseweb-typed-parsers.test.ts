import { describe, expect, it } from 'vitest';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS } from '@/lib/base-actions';
import {
  assertBaseResultData,
  baseAnySchemaForAction,
  BASE_TYPED_ANY_ACTIONS,
  parseBaseEnvelope,
} from '@/lib/base-api';
import { baseResultCount } from '@/lib/base-bff';
import { normalizeVisitNum } from '@/lib/visit-num';

/**
 * dot-3366 (vòng 4 slice 5/6) — siết fail-closed typed parser cho
 * các action còn lỏng của contract base-actions/BFF, không đổi
 * allowlist/kind hành vi đúng:
 * - 7 action kind 'any' trong allowlist (ClientsData, 3 BHYT Yb*,
 *   GetItemDetailsByCode, GetYbbxblData, Staff_OutpatientExport)
 *   + Home_GetVisitNum trực tiếp đều typed theo spec HOSP.API;
 *   action 'any' ngoài bảng bị chặn, không passthrough.
 * - data null lệch spec ở paged/rows/any không thành rỗng giả;
 *   null thật của row/ack/Home_GetVisitNum, [] thật, 0 thật giữ.
 * - baseResultCount scalar không còn tổng giả 1.
 * - normalizeVisitNum lệch spec ném lỗi tiếng Việt có dấu thay
 *   biểu đồ 0 giả; null root/[]/num null/0 thật giữ nguyên.
 */

const ROWS_ANY = [
  'SysMedicine_GetFloatingYPXXJson',
  'SysMedicine_GetYbName',
  'SysMedicine_GetFloatingYPXNHXXJson',
  'SysChargeItem_GetYbbxblData',
] as const;

describe('dot-3366 typed schema cho action any', () => {
  it('mọi action any trong allowlist đều có schema typed, kind không đổi', () => {
    const anyActions = [
      ...Object.entries(BASE_READ_ACTIONS),
      ...Object.entries(BASE_WRITE_ACTIONS),
    ]
      .filter(([, kind]) => kind === 'any')
      .map(([action]) => action)
      .sort();
    expect(anyActions).toEqual([
      'ClientsData_GetClientsDataJson',
      'Staff_OutpatientExport',
      'SysChargeItem_GetYbbxblData',
      'SysMedicine_GetFloatingYPXNHXXJson',
      'SysMedicine_GetFloatingYPXXJson',
      'SysMedicine_GetItemDetailsByCode',
      'SysMedicine_GetYbName',
    ]);
    for (const action of anyActions) {
      expect(BASE_TYPED_ANY_ACTIONS).toContain(action);
    }
    // Home_GetVisitNum là caller trực tiếp duy nhất ngoài allowlist.
    expect([...BASE_TYPED_ANY_ACTIONS].sort()).toEqual(
      [...anyActions, 'Home_GetVisitNum'].sort(),
    );
  });

  it('action any ngoài bảng fail-closed, không passthrough', () => {
    const schema = baseAnySchemaForAction('SysMedicine_GetGridJson');
    expect(schema.safeParse([]).success).toBe(false);
    expect(schema.safeParse({}).success).toBe(false);
    expect(baseAnySchemaForAction('constructor').safeParse({}).success).toBe(false);
  });

  it('4 action IList<VO>: [] thật giữ, non-array/dòng rác lệch spec bị chặn', () => {
    for (const action of ROWS_ANY) {
      const schema = baseAnySchemaForAction(action);
      expect(schema.parse([])).toEqual([]);
      expect(schema.parse([{ code: 'A' }])).toEqual([{ code: 'A' }]);
      for (const bad of [null, {}, 'x', 0, [null], [1], ['x'], [[{ code: 'A' }]]]) {
        expect(schema.safeParse(bad).success).toBe(false);
      }
      // Qua envelope: lệch spec thành lỗi rõ tiếng Việt có dấu.
      expect(() =>
        parseBaseEnvelope({ code: 10000, data: { rows: [] } }, schema),
      ).toThrow('Dữ liệu trả về không đúng định dạng');
    }
  });

  it('GetItemDetailsByCode: result chuỗi/null/rỗng thật giữ, thiếu/sai kiểu chặn', () => {
    const schema = baseAnySchemaForAction('SysMedicine_GetItemDetailsByCode');
    expect(schema.parse({ result: 'HS01' })).toEqual({ result: 'HS01' });
    expect(schema.parse({ result: null })).toEqual({ result: null });
    expect(schema.parse({ result: '' })).toEqual({ result: '' });
    for (const bad of [{}, { result: 1 }, { result: true }, [], 'HS01', null]) {
      expect(schema.safeParse(bad).success).toBe(false);
    }
  });

  it('Staff_OutpatientExport: đủ 3 trường chuỗi + base64 chuẩn, lệch spec chặn', () => {
    const schema = baseAnySchemaForAction('Staff_OutpatientExport');
    const good = {
      fileName: '20261230010101Nhân viên.xls',
      contentType: 'application/x-xls',
      contentBase64: 'aGVsbG8=',
    };
    expect(schema.parse(good)).toEqual(good);
    for (const bad of [
      { ...good, contentBase64: '' },
      { ...good, contentBase64: 'không phải base64!' },
      { ...good, contentBase64: 'abc' },
      { ...good, fileName: '   ' },
      { ...good, fileName: 1 },
      { ...good, contentType: null },
      { fileName: good.fileName, contentType: good.contentType },
      null,
      [],
    ]) {
      expect(schema.safeParse(bad).success).toBe(false);
    }
  });

  it('ClientsData: {} và [] rỗng thật giữ, khóa lạ/trường nhạy cảm/trùng Id chặn', () => {
    const schema = baseAnySchemaForAction('ClientsData_GetClientsDataJson');
    const org = { Id: 'org-1', Code: 'BV01', Name: 'Bệnh viện', ShortName: null, zt: '1' };
    expect(schema.safeParse({ dataItems: {}, topOrganize: [] }).success).toBe(true);
    expect(
      schema.safeParse({ dataItems: { Loai: { A: 'Tên A', B: null } }, topOrganize: [org] })
        .success,
    ).toBe(true);
    for (const bad of [
      null,
      [],
      { dataItems: {} },
      { dataItems: {}, topOrganize: [], token: 'x' },
      { dataItems: [], topOrganize: [] },
      { dataItems: { Loai: { A: 1 } }, topOrganize: [] },
      { dataItems: { ' ': { A: 'Tên' } }, topOrganize: [] },
      { dataItems: {}, topOrganize: [{ ...org, TelePhone: '0900' }] },
      { dataItems: {}, topOrganize: [{ ...org, Id: ' ' }] },
      { dataItems: {}, topOrganize: [org, org] },
      { dataItems: {}, topOrganize: [{ ...org, zt: 1 }] },
    ]) {
      expect(schema.safeParse(bad).success).toBe(false);
    }
  });

  it('Home_GetVisitNum: null root + danh sách thật giữ, lệch spec chặn', () => {
    const schema = baseAnySchemaForAction('Home_GetVisitNum');
    expect(schema.parse(null)).toBeNull();
    expect(
      schema.safeParse({ OutpatientList: [{ num: 0 }, { num: null }], InpatientList: [] })
        .success,
    ).toBe(true);
    for (const bad of [
      [],
      {},
      { OutpatientList: [] },
      { OutpatientList: [{ num: -1 }], InpatientList: [] },
      { OutpatientList: [{ num: 1.5 }], InpatientList: [] },
      { OutpatientList: [{ num: '3' }], InpatientList: [] },
      { OutpatientList: [{}], InpatientList: [] },
    ]) {
      expect(schema.safeParse(bad).success).toBe(false);
    }
  });
});

describe('dot-3366 data null không thành rỗng giả', () => {
  it('paged/rows/any null lệch spec ném lỗi tiếng Việt có dấu', () => {
    for (const kind of ['paged', 'rows', 'any'] as const) {
      expect(() => assertBaseResultData('SysMedicine_GetGridJson', kind, null)).toThrow(
        'Dữ liệu trả về không đúng định dạng',
      );
    }
  });

  it('null thật của row/ack/Home_GetVisitNum và []/0 thật giữ nguyên', () => {
    expect(() => assertBaseResultData('User_GetFormJson', 'row', null)).not.toThrow();
    expect(() => assertBaseResultData('User_SubmitForm', 'ack', null)).not.toThrow();
    expect(() => assertBaseResultData('Home_GetVisitNum', 'any', null)).not.toThrow();
    expect(() => assertBaseResultData('Duty_GetDutyList', 'rows', [])).not.toThrow();
    expect(() => assertBaseResultData('Duty_GetDutyList', 'rows', 0)).not.toThrow();
  });
});

describe('dot-3366 baseResultCount không bịa tổng', () => {
  it('mảng/object/null thật giữ nguyên cách đếm cũ', () => {
    expect(baseResultCount([])).toBe(0);
    expect(baseResultCount([{ a: 1 }, { b: 2 }])).toBe(2);
    expect(baseResultCount({ rows: [{ a: 1 }], total: 1, records: 1 })).toBe(1);
    expect(baseResultCount({ dataItems: {}, topOrganize: [] })).toBe(1);
    expect(baseResultCount(null)).toBe(0);
  });

  it('scalar/bool/undefined lệch spec ném lỗi rõ, không count 1 giả', () => {
    for (const bad of ['x', 0, 1, true, false, undefined]) {
      expect(() => baseResultCount(bad)).toThrow('Dữ liệu trả về không đúng định dạng');
    }
  });
});

describe('dot-3366 normalizeVisitNum fail-closed', () => {
  it('null root, [] thật, num null/0 thật giữ nguyên', () => {
    const root = normalizeVisitNum(null);
    expect(root.hasData).toBe(false);
    expect(root.outpatientTotal).toBe(0);
    const empty = normalizeVisitNum({ OutpatientList: [], InpatientList: [] });
    expect(empty.hasData).toBe(true);
    expect(empty.months).toHaveLength(12);
    const mixed = normalizeVisitNum({
      OutpatientList: [{ num: 0 }, { num: null }, { num: 5 }],
      InpatientList: [{ num: 2 }],
    });
    expect(mixed.outpatientTotal).toBe(5);
    expect(mixed.inpatientTotal).toBe(2);
  });

  it('lệch spec ném lỗi tiếng Việt có dấu, không biểu đồ 0 giả', () => {
    for (const bad of [
      [],
      'x',
      0,
      true,
      {},
      { OutpatientList: [] },
      { OutpatientList: null, InpatientList: [] },
      { OutpatientList: [{ num: '3' }], InpatientList: [] },
      { OutpatientList: [{ num: -1 }], InpatientList: [] },
      { OutpatientList: [{ num: 1.5 }], InpatientList: [] },
      { OutpatientList: [{}], InpatientList: [] },
      { OutpatientList: [3], InpatientList: [] },
    ]) {
      expect(() => normalizeVisitNum(bad)).toThrow(
        'Dữ liệu số lượng khám trả về không đúng định dạng',
      );
    }
  });
});
