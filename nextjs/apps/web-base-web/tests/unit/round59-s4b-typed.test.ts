import { describe, expect, it } from 'vitest';
import {
  WardStaffSelectRowsSchema,
  DepartmentWardNodesSchema,
  DutyListNodesSchema,
  ItemsDataSelectRowsSchema,
  SysMedicinePcSelectRowsSchema,
  baseRowsSchemaForAction,
} from '@/lib/base-api';

/**
 * Vòng 59 S4b — typed fail-closed bốn selector còn qua
 * BaseRowsSchema record lỏng. Spec gốc đối chiếu trực tiếp
 * HOSP.API BaseController:
 * - Duty_GetDutyList (Sys.cs): Node(Id, Name, Code, null,
 *   checkstate = Count Sys_StaffDuty) trên GetValidList zt='1'.
 * - Department_GetWardInfo (Sys.cs): Node(bqCode, bqmc, bqCode,
 *   null, checkstate = Count quan hệ khoa-khu) trên
 *   SelectWardList (OrganizeId khoa + zt='1'); khoa không thấy
 *   trả [] thật.
 * - ItemsData_GetSelectJson (Sys2.cs): {id: Code, text: Name}
 *   từ GetValidListByItemCode (zt='1', OrganizeId '*' hoặc tổ
 *   chức phiên); riêng code='tsypbz' trả EnumYpsx {id: int
 *   9/4/5/6, text: Description}.
 * - SysMedicine_GetPcSelectJson (Pharmacy.cs): {id: yzpcCode,
 *   text: yzpcmc} từ GetOrderFrequencyList(OrganizeId phiên,
 *   không lọc zt); repo ghi chặn trùng yzpcCode trong tổ chức.
 * Payload lệch phải fail để BFF hiện lỗi tường minh, không lọc
 * lặng thành danh sách chọn thiếu/rỗng giả; [] thật, checkstate
 * 0 thật, id/text null/trắng thật (đúng cột gốc) và trường lạ
 * passthrough giữ nguyên. Mảng thưa có lỗ fail ở cả bốn.
 */

const dutyNode = {
  id: 'duty-01',
  text: 'Bác sĩ điều trị',
  value: 'BS',
  parentId: null,
  isexpand: true,
  complete: true,
  showcheck: true,
  checkstate: 0,
  hasChildren: false,
  img: null,
  Ex1: null,
  Code: null,
  Ex3: null,
};

const wardNode = {
  id: 'BQ01',
  text: 'Khu bệnh nội',
  value: 'BQ01',
  parentId: null,
  isexpand: true,
  complete: true,
  showcheck: true,
  checkstate: 1,
  hasChildren: false,
  img: null,
  Ex1: null,
  Code: null,
  Ex3: null,
};

function sparse<T>(row: T): unknown[] {
  const rows: unknown[] = [row];
  rows.length = 3;
  rows[2] = row;
  return rows;
}

describe('vòng 59 S4b bốn selector typed fail-closed', () => {
  it('định tuyến schema theo action, action rows khác giữ nguyên', () => {
    expect(baseRowsSchemaForAction('Duty_GetDutyList')).toBe(DutyListNodesSchema);
    expect(baseRowsSchemaForAction('Department_GetWardInfo')).toBe(
      DepartmentWardNodesSchema,
    );
    expect(baseRowsSchemaForAction('ItemsData_GetSelectJson')).toBe(
      ItemsDataSelectRowsSchema,
    );
    expect(baseRowsSchemaForAction('SysMedicine_GetPcSelectJson')).toBe(
      SysMedicinePcSelectRowsSchema,
    );
    // Vòng 60 S4 typed Ward_Selectzccx (23/23 rows), vòng 77
    // S4 sửa stale: không còn action rows giữ schema chung.
    expect(baseRowsSchemaForAction('Ward_Selectzccx')).toBe(
      WardStaffSelectRowsSchema,
    );
  });

  it('Duty: [] thật, checkstate 0/>1, text/value null và trường lạ giữ nguyên', () => {
    expect(DutyListNodesSchema.parse([])).toEqual([]);
    const rows = DutyListNodesSchema.parse([
      dutyNode,
      { ...dutyNode, id: 'duty-02', text: null, value: null, checkstate: 2 },
      { ...dutyNode, id: 'duty-03', text: '   ', value: 'BS', truongLa: 1 },
    ]) as Record<string, unknown>[];
    expect(rows).toHaveLength(3);
    expect(rows[0]?.checkstate).toBe(0);
    expect(rows[1]?.text).toBeNull();
    expect(rows[1]?.value).toBeNull();
    // Trùng value/Code khác id vẫn qua: khóa chọn là id.
    expect(rows[2]?.value).toBe('BS');
    expect(rows[2]?.truongLa).toBe(1);
  });

  it('Duty: lệch hình Node, checkstate hỏng, trùng id và mảng thưa đều fail', () => {
    const bad: unknown[] = [
      null,
      {},
      'duty-01',
      [null],
      [{}],
      [{ ...dutyNode, id: '' }],
      [{ ...dutyNode, id: '   ' }],
      [{ ...dutyNode, id: null }],
      [{ ...dutyNode, id: 1 }],
      [{ ...dutyNode, id: '*' }],
      [{ ...dutyNode, id: 'NaN' }],
      [{ ...dutyNode, id: 'Infinity' }],
      [{ ...dutyNode, text: 1 }],
      [{ ...dutyNode, value: 1 }],
      [{ ...dutyNode, parentId: 'duty-cha' }],
      [{ ...dutyNode, isexpand: false }],
      [{ ...dutyNode, complete: false }],
      [{ ...dutyNode, showcheck: false }],
      [{ ...dutyNode, hasChildren: true }],
      [{ ...dutyNode, checkstate: '0' }],
      [{ ...dutyNode, checkstate: -1 }],
      [{ ...dutyNode, checkstate: 0.5 }],
      [{ ...dutyNode, checkstate: 2147483648 }],
      [{ ...dutyNode, checkstate: null }],
      [{ ...dutyNode, img: 'anh.png' }],
      [{ ...dutyNode, Ex1: 'x' }],
      [{ ...dutyNode, Code: 'BS' }],
      [{ ...dutyNode, Ex3: 'x' }],
      // Thiếu hẳn một trường Node cũng là lệch spec.
      [Object.fromEntries(Object.entries(dutyNode).filter(([k]) => k !== 'checkstate'))],
      // Trùng khóa chính, kể cả khác khoảng trắng bao/hoa-thường.
      [dutyNode, dutyNode],
      [dutyNode, { ...dutyNode, id: ' DUTY-01 ' }],
      sparse(dutyNode),
    ];
    for (const payload of bad) {
      expect(DutyListNodesSchema.safeParse(payload).success).toBe(false);
    }
  });

  it('WardInfo: [] thật, checkstate 0, text null/trắng và trường lạ giữ nguyên', () => {
    expect(DepartmentWardNodesSchema.parse([])).toEqual([]);
    const rows = DepartmentWardNodesSchema.parse([
      { ...wardNode, checkstate: 0 },
      { ...wardNode, id: 'BQ02', value: 'BQ02', text: null },
      { ...wardNode, id: 'BQ03', value: 'BQ03', text: '   ', truongLa: 'giữ' },
    ]) as Record<string, unknown>[];
    expect(rows).toHaveLength(3);
    expect(rows[0]?.checkstate).toBe(0);
    expect(rows[1]?.text).toBeNull();
    expect(rows[2]?.truongLa).toBe('giữ');
  });

  it('WardInfo: value lệch id, mã phẩy/trùng, checkstate hỏng và mảng thưa đều fail', () => {
    const bad: unknown[] = [
      null,
      {},
      [null],
      [{}],
      [{ ...wardNode, id: '', value: '' }],
      [{ ...wardNode, id: null, value: null }],
      [{ ...wardNode, id: 'BQ,01', value: 'BQ,01' }],
      [{ ...wardNode, value: 'BQ02' }],
      // id/value cùng bqCode gốc nên lệch khoảng trắng bao cũng lệch.
      [{ ...wardNode, value: ' BQ01 ' }],
      [{ ...wardNode, value: null }],
      [{ ...wardNode, text: 1 }],
      [{ ...wardNode, parentId: 'khoa-01' }],
      [{ ...wardNode, showcheck: false }],
      [{ ...wardNode, hasChildren: true }],
      [{ ...wardNode, checkstate: '1' }],
      [{ ...wardNode, checkstate: -1 }],
      [{ ...wardNode, checkstate: 1.5 }],
      [{ ...wardNode, img: 'anh.png' }],
      [Object.fromEntries(Object.entries(wardNode).filter(([k]) => k !== 'value'))],
      [wardNode, wardNode],
      [wardNode, { ...wardNode, id: ' bq01 ', value: ' bq01 ' }],
      sparse(wardNode),
    ];
    for (const payload of bad) {
      expect(DepartmentWardNodesSchema.safeParse(payload).success).toBe(false);
    }
  });

  it('ItemsData: [] thật, mã 0/null/trắng, trùng mã và EnumYpsx thật giữ nguyên', () => {
    expect(ItemsDataSelectRowsSchema.parse([])).toEqual([]);
    const rows = ItemsDataSelectRowsSchema.parse([
      { id: '0', text: 'Mã không' },
      { id: null, text: null },
      { id: '   ', text: '   ' },
      // Bản dùng chung '*' và bản tổ chức cùng Code có thể cùng về.
      { id: 'A1', text: 'Mục A' },
      { id: 'A1', text: 'Mục A' },
      { id: 9, text: 'Thuốc gây mê' },
      { id: 4, text: 'Thuốc độc' },
      { id: 5, text: 'Thuốc hướng thần loại 1' },
      { id: 6, text: 'Thuốc hướng thần loại 2', truongLa: true },
    ]) as Record<string, unknown>[];
    expect(rows).toHaveLength(9);
    expect(rows[0]?.id).toBe('0');
    expect(rows[1]?.id).toBeNull();
    expect(rows[8]?.truongLa).toBe(true);
  });

  it('ItemsData: sai kiểu/thiếu trường, id số ngoài EnumYpsx và mảng thưa đều fail', () => {
    const bad: unknown[] = [
      null,
      {},
      'A1',
      [null],
      [{}],
      [{ id: 'A1' }],
      [{ text: 'Mục A' }],
      [{ id: true, text: 'Mục A' }],
      [{ id: ['A1'], text: 'Mục A' }],
      [{ id: 'A1', text: 1 }],
      [{ id: 'A1', text: undefined }],
      // Id số chỉ từ nhánh tsypbz EnumYpsx: 0/1/lẻ/lệch mô tả đều lệch.
      [{ id: 0, text: 'Không' }],
      [{ id: 1, text: 'Một' }],
      [{ id: 9.5, text: 'Thuốc gây mê' }],
      [{ id: 9, text: 'Thuốc độc' }],
      [{ id: 9, text: null }],
      [{ id: 2147483648, text: 'Ngoài trần' }],
      sparse({ id: 'A1', text: 'Mục A' }),
    ];
    for (const payload of bad) {
      expect(ItemsDataSelectRowsSchema.safeParse(payload).success).toBe(false);
    }
  });

  it('PcSelect: [] thật, mã 0/null/trắng và trường lạ giữ nguyên', () => {
    expect(SysMedicinePcSelectRowsSchema.parse([])).toEqual([]);
    const rows = SysMedicinePcSelectRowsSchema.parse([
      { id: '0', text: 'Tần suất không' },
      { id: null, text: null },
      { id: '   ', text: '   ' },
      { id: 'QD', text: 'Ngày một lần', truongLa: 0 },
    ]) as Record<string, unknown>[];
    expect(rows).toHaveLength(4);
    expect(rows[0]?.id).toBe('0');
    expect(rows[1]?.id).toBeNull();
    expect(rows[3]?.truongLa).toBe(0);
  });

  it('PcSelect: sai kiểu/thiếu trường, trùng mã và mảng thưa đều fail', () => {
    const bad: unknown[] = [
      null,
      {},
      [null],
      [{}],
      [{ id: 'QD' }],
      [{ text: 'Ngày một lần' }],
      // yzpcCode gốc là chuỗi: id số (kể cả 0) là lệch spec.
      [{ id: 0, text: 'Không' }],
      [{ id: true, text: 'Ngày một lần' }],
      [{ id: 'QD', text: 1 }],
      // Repo ghi chặn trùng yzpcCode trong tổ chức, kể cả khác
      // khoảng trắng bao/hoa-thường.
      [
        { id: 'QD', text: 'Ngày một lần' },
        { id: ' qd ', text: 'Trùng mã' },
      ],
      sparse({ id: 'QD', text: 'Ngày một lần' }),
    ];
    for (const payload of bad) {
      expect(SysMedicinePcSelectRowsSchema.safeParse(payload).success).toBe(false);
    }
  });
});
