import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ApiError } from '@his-next/api-client';
import {
  DutyStaffRowsSchema,
  DutyStaffSchema,
  StaffDutyRowsSchema,
  StaffDutySchema,
  catalogError,
} from '@/lib/catalog';

/**
 * Vòng 27 S4 — typed guards fail-closed cho họ chức vụ
 * (catalog.ts StaffDutySchema/StaffDutyRowsSchema +
 * DutyStaffSchema/DutyStaffRowsSchema), họ chưa siết sau vòng
 * 18–26 (cơ sở/ứng dụng/ủy quyền, dân tộc/quốc tịch, khu bệnh,
 * nhóm thu phí, tính chất bệnh nhân, hình thức trả tiền mặt).
 *
 * Spec gốc đối chiếu trực tiếp:
 * - OrgServiceController.cs:59-66 GetsysStaffDutyList chặn
 *   OrganizeId trắng (FAIL), còn lại SUCCESS vô điều kiện
 *   List<SysStaffDutyComplexVEntity> (rỗng thật []);
 *   SysUserStaffDutyDmnService.GetStaffDutyListByOrganizeId lọc
 *   zt == "1" && OrganizeId == orgId nên zt khác "1" (kể cả
 *   null/'0'/số/bool; SQL Server bỏ qua khoảng trắng cuối khi so
 *   sánh nên '1 ' vẫn là thật) và organizeId null/trắng là lệch
 *   hợp đồng đã chứng minh. Entity (view V_C_Sys_StaffDuty) mọi
 *   field string — họ này không có field int32, số ở field chuỗi
 *   là sai kiểu. Nullability cột chưa chứng minh nên giữ null
 *   thật, chỉ chặn thiếu field/sai kiểu (tiền lệ vòng
 *   21/23/24/25/26); Newtonsoft serialize mọi property kể cả
 *   null nên thiếu field là lệch hợp đồng. Mã danh tính
 *   staffId/staffGh/dutyCode chữ Infinity/NaN chặn như vòng
 *   trước, tên staffName/dutyName Infinity giữ nguyên văn.
 * - Danh tính dòng quan hệ nhân viên–chức vụ là cặp
 *   (staffId, dutyCode) (UI rowKeyFields ['dutyCode','staffId']):
 *   trùng cặp (không phân biệt hoa/thường + khoảng trắng cuối
 *   theo SQL Server) ở tầng mảng và mảng thưa có lỗ là payload
 *   lệch spec, chốt ở StaffDutyRowsSchema (route chuc-vu nối
 *   schema mảng này). Cùng staffId khác dutyCode là thật (probe
 *   dot-55: 1 nhân viên 2 chức vụ gatjys/tollman).
 * - OrgServiceController.cs:123-130 GetStaffByDutyCode SUCCESS
 *   List<SysDutyStaffVO>; service SQL SELECT DISTINCT
 *   StaffName/StaffPY/StaffGh/ks/kspy/ksmc — DutyCode của VO
 *   không được select nên luôn null (tiền lệ WardDeptRelation
 *   kspy/bqpy vòng 23), trùng nguyên bộ 6 cột đã select là
 *   không thể từ DISTINCT nên chốt ở DutyStaffRowsSchema
 *   (route bac-si-theo-chuc-vu nối schema mảng này).
 *
 * Trước sửa mọi field qua optStr/looseStr: dòng {}/thiếu danh
 * tính/sai kiểu thành null lặng rồi qua thành chức vụ/bác sĩ
 * giả 200. Nay fail-closed: ApiClient ném BAD_SCHEMA -> route
 * catalogError 502 tiếng Việt có dấu.
 */

const dutyReal = {
  staffId: '09da1944-9ed8-42ce-9e98-b3a3e56ab20b',
  staffName: 'Quan tri vien',
  staffPY: 'GLY',
  staffGh: '000000',
  organizeId: '6d5752a7-0000-4000-8000-000000000001',
  dutyCode: 'gatjys',
  dutyName: 'Bac si kham suc khoe',
  zt: '1',
  kflb: null,
};
const dutyReal2 = { ...dutyReal, dutyCode: 'tollman', dutyName: 'Nhan vien thu phi' };

const doctorReal = {
  staffName: 'Bac si A',
  staffPY: 'BSA',
  staffGh: '000001',
  ks: 'KS01',
  ksmc: 'Khoa Noi',
  kspy: 'KN',
  dutyCode: null,
};

describe('vòng 27 S4 — StaffDutySchema giữ dữ liệu thật', () => {
  it('dòng thật probe dot-55 qua nguyên vẹn; cùng nhân viên 2 chức vụ không trùng danh tính', () => {
    expect(StaffDutySchema.parse(dutyReal)).toEqual(dutyReal);
    expect(StaffDutyRowsSchema.parse([dutyReal, dutyReal2])).toEqual([dutyReal, dutyReal2]);
  });

  it('[] thật qua nguyên vẹn ở tầng mảng (không rỗng giả, không lỗi giả)', () => {
    expect(StaffDutyRowsSchema.parse([])).toEqual([]);
    expect(DutyStaffRowsSchema.parse([])).toEqual([]);
  });

  it('null thật giữ nguyên: mã/tên/py/kflb nullable chưa chứng minh NOT NULL', () => {
    const row = {
      ...dutyReal,
      staffId: null,
      staffName: null,
      staffPY: null,
      staffGh: null,
      dutyCode: null,
      dutyName: null,
      kflb: null,
    };
    expect(StaffDutySchema.parse(row)).toEqual(row);
  });

  it('zt "1 " (khoảng trắng cuối SQL) là thật; tên Infinity/NaN giữ nguyên văn', () => {
    expect(StaffDutySchema.parse({ ...dutyReal, zt: '1 ' }).zt).toBe('1 ');
    expect(StaffDutySchema.parse({ ...dutyReal, staffName: 'Infinity' }).staffName).toBe('Infinity');
    expect(StaffDutySchema.parse({ ...dutyReal, dutyName: 'NaN' }).dutyName).toBe('NaN');
  });

  it('field lạ vendor thêm vẫn passthrough', () => {
    const parsed = StaffDutySchema.parse({ ...dutyReal, cotLaVendorThem: 'x' });
    expect((parsed as Record<string, unknown>)['cotLaVendorThem']).toBe('x');
  });
});

describe('vòng 27 S4 — StaffDuty payload lệch spec fail-closed, không thành dòng giả', () => {
  it('dòng {} / thiếu bất kỳ field nào đều bị chặn', () => {
    expect(StaffDutySchema.safeParse({}).success).toBe(false);
    for (const key of Object.keys(dutyReal)) {
      const row: Record<string, unknown> = { ...dutyReal };
      delete row[key];
      expect(StaffDutySchema.safeParse(row).success, `thiếu ${key}`).toBe(false);
    }
  });

  it('zt lệch lọc gốc zt="1" bị chặn (null/0/số/bool/trắng), không hiện chức vụ đã tắt', () => {
    for (const bad of [null, '0', '', ' ', '01', 1, true, {}, []]) {
      expect(StaffDutySchema.safeParse({ ...dutyReal, zt: bad }).success).toBe(false);
    }
  });

  it('organizeId null/trắng/sai kiểu bị chặn (service lọc OrganizeId == orgId)', () => {
    for (const bad of [null, '', '   ', 1, true, {}, []]) {
      expect(StaffDutySchema.safeParse({ ...dutyReal, organizeId: bad }).success).toBe(false);
    }
  });

  it('chuỗi sai kiểu (số/bool/object/mảng/Infinity/NaN số) bị chặn, không ép thành chuỗi/null lặng', () => {
    for (const bad of [1, 0, true, false, {}, [], Infinity, NaN]) {
      expect(StaffDutySchema.safeParse({ ...dutyReal, staffId: bad }).success).toBe(false);
      expect(StaffDutySchema.safeParse({ ...dutyReal, staffName: bad }).success).toBe(false);
      expect(StaffDutySchema.safeParse({ ...dutyReal, dutyCode: bad }).success).toBe(false);
      expect(StaffDutySchema.safeParse({ ...dutyReal, kflb: bad }).success).toBe(false);
    }
  });

  it('mã danh tính staffId/staffGh/dutyCode Infinity/NaN (kể cả khoảng trắng bao) bị chặn', () => {
    for (const bad of ['Infinity', '-Infinity', ' NaN ', '+infinity']) {
      expect(StaffDutySchema.safeParse({ ...dutyReal, staffId: bad }).success).toBe(false);
      expect(StaffDutySchema.safeParse({ ...dutyReal, staffGh: bad }).success).toBe(false);
      expect(StaffDutySchema.safeParse({ ...dutyReal, dutyCode: bad }).success).toBe(false);
    }
  });

  it('trùng danh tính (staffId, dutyCode) ở tầng mảng bị chặn, kể cả khác hoa/thường', () => {
    expect(StaffDutyRowsSchema.safeParse([dutyReal, dutyReal]).success).toBe(false);
    expect(
      StaffDutyRowsSchema.safeParse([
        dutyReal,
        { ...dutyReal2, dutyCode: 'GATJYS', dutyName: 'Ten khac' },
      ]).success,
    ).toBe(false);
  });

  it('mảng thưa có lỗ bị chặn ở tầng mảng, không bỏ lặng thành danh sách thiếu', () => {
    const sparse: unknown[] = [dutyReal];
    sparse.length = 3;
    sparse[2] = dutyReal2;
    expect(StaffDutyRowsSchema.safeParse(sparse).success).toBe(false);
    const sparseTail: unknown[] = [dutyReal, dutyReal2];
    sparseTail.length = 3;
    expect(StaffDutyRowsSchema.safeParse(sparseTail).success).toBe(false);
  });

  it('một dòng rác / Data null trong mảng làm cả danh sách fail, không lọc lặng', () => {
    expect(StaffDutyRowsSchema.safeParse([dutyReal, {}]).success).toBe(false);
    expect(StaffDutyRowsSchema.safeParse([dutyReal, null]).success).toBe(false);
    expect(StaffDutyRowsSchema.safeParse(null).success).toBe(false);
    expect(StaffDutyRowsSchema.safeParse(undefined).success).toBe(false);
  });
});

describe('vòng 27 S4 — DutyStaffSchema bác sĩ theo chức vụ', () => {
  it('dòng đúng spec qua nguyên vẹn; null thật ở cột đã select giữ nguyên', () => {
    expect(DutyStaffSchema.parse(doctorReal)).toEqual(doctorReal);
    const row = { ...doctorReal, staffName: null, staffPY: null, staffGh: null, ks: null, ksmc: null, kspy: null };
    expect(DutyStaffSchema.parse(row)).toEqual(row);
    expect(DutyStaffRowsSchema.parse([doctorReal])).toEqual([doctorReal]);
  });

  it('dutyCode non-null bị chặn (SQL gốc không select DutyCode nên luôn null)', () => {
    for (const bad of ['gatjys', '', 1, true, {}, []]) {
      expect(DutyStaffSchema.safeParse({ ...doctorReal, dutyCode: bad }).success).toBe(false);
    }
  });

  it('dòng {} / thiếu field / sai kiểu / mã Infinity/NaN bị chặn', () => {
    expect(DutyStaffSchema.safeParse({}).success).toBe(false);
    for (const key of Object.keys(doctorReal)) {
      const row: Record<string, unknown> = { ...doctorReal };
      delete row[key];
      expect(DutyStaffSchema.safeParse(row).success, `thiếu ${key}`).toBe(false);
    }
    for (const bad of [1, true, {}, [], Infinity, NaN]) {
      expect(DutyStaffSchema.safeParse({ ...doctorReal, staffGh: bad }).success).toBe(false);
      expect(DutyStaffSchema.safeParse({ ...doctorReal, ks: bad }).success).toBe(false);
      expect(DutyStaffSchema.safeParse({ ...doctorReal, staffName: bad }).success).toBe(false);
    }
    for (const bad of ['Infinity', ' NaN ']) {
      expect(DutyStaffSchema.safeParse({ ...doctorReal, staffGh: bad }).success).toBe(false);
      expect(DutyStaffSchema.safeParse({ ...doctorReal, ks: bad }).success).toBe(false);
    }
    expect(DutyStaffSchema.parse({ ...doctorReal, staffName: 'Infinity' }).staffName).toBe('Infinity');
  });

  it('trùng nguyên bộ cột DISTINCT / mảng thưa bị chặn ở tầng mảng', () => {
    expect(DutyStaffRowsSchema.safeParse([doctorReal, doctorReal]).success).toBe(false);
    const sparse: unknown[] = [doctorReal];
    sparse.length = 2;
    expect(DutyStaffRowsSchema.safeParse(sparse).success).toBe(false);
    expect(DutyStaffRowsSchema.safeParse([doctorReal, null]).success).toBe(false);
    expect(DutyStaffRowsSchema.safeParse(null).success).toBe(false);
  });
});

describe('vòng 27 S4 — nối route + lỗi tiếng Việt có dấu', () => {
  it('route chuc-vu / bac-si-theo-chuc-vu nối schema mảng (chốt trùng/thưa ở đường thật)', () => {
    const chucVu = readFileSync(join(process.cwd(), 'src/app/api/danh-muc/chuc-vu/route.ts'), 'utf8');
    expect(chucVu).toContain('StaffDutyRowsSchema');
    expect(chucVu).toContain('GetsysStaffDutyList');
    const bacSi = readFileSync(
      join(process.cwd(), 'src/app/api/danh-muc/bac-si-theo-chuc-vu/route.ts'),
      'utf8',
    );
    expect(bacSi).toContain('DutyStaffRowsSchema');
    expect(bacSi).toContain('GetStaffByDutyCode');
  });

  it('lỗi BAD_SCHEMA hiện 502 tiếng Việt có dấu qua catalogError, không rỗng giả', async () => {
    const res = catalogError(
      new ApiError('Dữ liệu trả về không đúng định dạng', { code: 'BAD_SCHEMA', status: 502 }),
      'danh sách chức vụ',
    );
    expect(res.status).toBe(502);
    const body = (await res.json()) as { ok: boolean; error: string; kind: string };
    expect(body.ok).toBe(false);
    expect(body.error).toBe('Không tải được danh sách chức vụ');
    expect(body.kind).toBe('UPSTREAM');
  });
});
