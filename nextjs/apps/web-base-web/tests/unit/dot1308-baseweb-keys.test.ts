import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DutyStaffSchema, FailedCodeMessageSchema } from '@/lib/catalog';

/**
 * dot-1308 (W144, theo rà W137) — khóa 2 key sai tên field Base Web:
 * 1. Mã lỗi: SysFailedCodeMessageMappEntity chỉ có `code`/`msg`,
 *    không có `message` → cột + searchKeys phải là `msg`.
 * 2. Bác sĩ theo chức vụ: SysDutyStaffVO chỉ có `DutyCode`
 *    (BaseAPI camelCase → `dutyCode`), không có `DutyName`/`StaffId`
 *    → cột/render/getRowKey phải dùng `dutyCode`/`staffGh`.
 *
 * LƯU Ý TRUNG THỰC: cả hai nguồn thật hiện đang rỗng (bảng mã lỗi trống;
 * GetStaffByDutyCode luôn trả rỗng do bug vendor) nên row dưới đây là
 * fixture đúng SHAPE VO/entity để khóa contract, không phải dữ liệu thật
 * và không chứng minh live.
 */

const readSrc = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1308 mã lỗi: msg thay message', () => {
  it('FailedCodeMessageSchema parse row đúng shape entity {code,msg}', () => {
    const row = {
      id: 'fixture-id',
      organizeId: 'fixture-org',
      topOrganizeId: 'fixture-top-org',
      code: 'E001',
      msg: 'Thông báo lỗi mẫu (fixture shape)',
      px: 1,
      createTime: '2026-12-20T00:00:00',
    };
    const parsed = FailedCodeMessageSchema.parse(row);
    expect(parsed.code).toBe('E001');
    expect(parsed.msg).toBe('Thông báo lỗi mẫu (fixture shape)');
    expect(parsed).not.toHaveProperty('message');
  });

  it('ma-loi/page.tsx dùng key/searchKeys msg, không còn message', () => {
    const src = readSrc('src/app/du-lieu-co-ban/ma-loi/page.tsx');
    expect(src).toContain("searchKeys={['code', 'msg']}");
    expect(src).toContain("{ key: 'msg', header: 'Thông báo' }");
    expect(src).not.toContain("key: 'message'");
    expect(src).not.toContain("'code', 'message'");
  });
});

describe('dot-1308 bác sĩ theo chức vụ: dutyCode thay dutyName/staffId', () => {
  it('DutyStaffSchema parse row đúng shape SysDutyStaffVO camelCase', () => {
    const row = {
      staffName: 'Bác sĩ mẫu (fixture shape)',
      staffPY: 'BSM',
      staffGh: 'BS001',
      ks: 'KS01',
      ksmc: 'Khoa mẫu',
      kspy: 'KM',
      // Vòng 27 S4: SQL gốc không select DutyCode nên dutyCode
      // luôn null — fixture cũ 'gatjys' lệch spec, nay fail-closed.
      dutyCode: null,
    };
    const parsed = DutyStaffSchema.parse(row);
    expect(parsed.dutyCode).toBeNull();
    expect(parsed.staffGh).toBe('BS001');
    expect(parsed).not.toHaveProperty('dutyName');
    expect(parsed).not.toHaveProperty('staffId');
  });

  it('DutyDoctors.tsx cột/render/getRowKey dùng dutyCode, bỏ dutyName/staffId của row', () => {
    const src = readSrc('src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx');
    // dot-1995: render qua cellText + getRowKey trim đệm trắng (dot-1953/1966).
    expect(src).toContain(
      "{ key: 'dutyCode', header: 'Mã chức vụ', render: (r: Row) => cellText(r.dutyCode) }",
    );
    expect(src).toContain(
      "getRowKey={(r, i) => `${identityText(r.staffGh)}-${identityText(r.dutyCode)}-${i}`}", // dot-2054
    );
    expect(src).not.toContain("key: 'dutyName'");
    expect(src).not.toContain('r.dutyName');
    expect(src).not.toContain('r.staffId');
  });
});
