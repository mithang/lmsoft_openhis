import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  deptOptionsFromRows,
  deptOptionsNextOffset,
} from '@/app/nguoi-dung/UsersClient';
import { stripServerConfigArgs } from '@/lib/cis-sensitive';
import { pickInvokeArgs } from '@/lib/cis-workspaces';
import { conflictingQueryParams } from '@/lib/text-normalize';

const src = (p: string) =>
  readFileSync(join(process.cwd(), 'src', p), 'utf8');

describe('dot-1690 dept options cap 100', () => {
  it('gom tiếp trang khi total > 100, dừng đúng trần/hết dữ liệu', () => {
    // Cũ: chỉ offset 0 limit 100 -> khoa của user 101+ thiếu dropdown.
    // dot-1704: tham số đầu là offset hiện tại (cửa sổ vendor), bước
    // offset+limit — các kỳ vọng dưới là cùng kịch bản dot-1690 viết
    // lại theo chữ ký mới, không nới điều kiện dừng.
    expect(deptOptionsNextOffset(0, 150, 100)).toBe(100);
    expect(deptOptionsNextOffset(100, 150, 50)).toBeNull();
    expect(deptOptionsNextOffset(0, 100, 100)).toBeNull();
    expect(deptOptionsNextOffset(900, 5000, 100)).toBeNull();
    // dot-1704 (verify dot-1690 §3): trang ngắn do BFF lọc null mà
    // total còn -> gom tiếp, không còn coi là hết dữ liệu.
    expect(deptOptionsNextOffset(100, 5000, 30)).toBe(200);
    const rows = [
      ...Array.from({ length: 100 }, () => ({
        departmentCode: 'A',
        departmentName: 'Khoa A',
      })),
      { departmentCode: 'B', departmentName: 'Khoa B' },
    ];
    expect(deptOptionsFromRows(rows).map((d) => d.code)).toEqual(['A', 'B']);
    expect(src('app/nguoi-dung/UsersClient.tsx')).toContain(
      'deptOptionsNextOffset(',
    );
  });
});

describe('dot-1690 duplicate query param API route', () => {
  it('mâu thuẫn -> khóa lỗi, giống hệt/đệm/param lạ không lỗi', () => {
    const sp = (q: string) => new URLSearchParams(q);
    expect(conflictingQueryParams(sp('zyh=001&zyh=002'), ['zyh'])).toEqual([
      'zyh',
    ]);
    // Trắng che mã thật từng bị sp.get() lấy '' bỏ 002 im lặng.
    expect(conflictingQueryParams(sp('zyh=&zyh=002'), ['zyh'])).toEqual([
      'zyh',
    ]);
    expect(conflictingQueryParams(sp('page=1&page=1'), ['page'])).toEqual([]);
    expect(conflictingQueryParams(sp('page=%201%20&page=1'), ['page'])).toEqual(
      [],
    );
    expect(conflictingQueryParams(sp('utm=a&utm=b&page=1'), ['page'])).toEqual(
      [],
    );
    expect(
      conflictingQueryParams(sp('limit=5&limit=100&order=asc&order=desc'), [
        'limit',
        'order',
      ]),
    ).toEqual(['limit', 'order']);
  });

  it('mọi route đọc searchParams (trừ sett-query không chạm) đều wiring 400', () => {
    const routes = [
      'app/api/cis/dang-ky-kham/route.ts',
      'app/api/cis/encounter/route.ts',
      'app/api/cis/inpatient-info/route.ts',
      'app/api/cis/nhom-drg/route.ts',
      'app/api/cis/patients/route.ts',
      'app/api/cis/treatment-info/route.ts',
      'app/api/cis/y-lenh-noi-tru/route.ts',
      'app/api/drug-formulations/route.ts',
      'app/api/drug-usage/route.ts',
      'app/api/lis-pacs/his-dept/route.ts',
      'app/api/lis-pacs/his-diagnose/route.ts',
      'app/api/lis-pacs/his-doctor/route.ts',
      'app/api/lis-pacs/his-operation/route.ts',
      'app/api/lis-pacs/his-patient-info/route.ts',
      'app/api/lis-pacs/his-user-dept/route.ts',
      'app/api/lis-pacs/lis-dept/route.ts',
      'app/api/lis-pacs/lis-doctor/route.ts',
      'app/api/lis-pacs/lis-fee-item/route.ts',
      'app/api/lis-pacs/pacs-dept/route.ts',
      'app/api/lis-pacs/pacs-doc/route.ts',
      'app/api/nguoi-dung/route.ts',
    ];
    for (const r of routes) {
      expect(src(r), r).toContain('conflictingQueryParams(');
      expect(src(r), r).toContain('bị lặp với giá trị khác nhau');
    }
  });
});

describe('dot-1690 invoke args pick + strip đệ quy', () => {
  it('chỉ field khai báo + rows/page kẹp; khóa lạ/organizeId bị bỏ', () => {
    expect(
      pickInvokeArgs('IReportDmnService', 'ReportList', {
        keyword: ' x ',
        organizeId: 'OTHER',
        topOrganizeId: 'OTHER',
        userCode: 'admin',
        hospitalCode: 'FAKE',
        rows: 99999,
        page: 0,
      }),
    ).toEqual({ ok: true, args: { rows: 100, page: 1, keyword: 'x' } });
    // Chuẩn CisWorkspace giữ nguyên.
    expect(
      pickInvokeArgs('IReportDmnService', 'ReportList', {
        rows: 20,
        page: 1,
        keyword: 'abc',
      }),
    ).toEqual({ ok: true, args: { rows: 20, page: 1, keyword: 'abc' } });
    // Workspace không field: không arg nghiệp vụ nào lọt.
    expect(
      pickInvokeArgs('ISysUserDmnService', 'GetStaffListByOrg', {
        organizeId: 'OTHER',
        keyword: 'x',
      }),
    ).toEqual({ ok: true, args: { rows: 20, page: 1 } });
    // Ngoài allowlist -> null (route 403).
    expect(pickInvokeArgs('IFoo', 'Bar', {})).toBeNull();
    expect(
      pickInvokeArgs('IReportDmnService', 'KhongCo', {}),
    ).toBeNull();
  });

  it('field sai kiểu/ngoài options lỗi tường minh, số ép chuỗi, trắng bỏ', () => {
    expect(
      pickInvokeArgs('IReportDmnService', 'ReportList', {
        keyword: { x: 1 },
      })?.ok,
    ).toBe(false);
    expect(
      pickInvokeArgs('IReportDmnService', 'ReportList', { keyword: true })?.ok,
    ).toBe(false);
    expect(
      pickInvokeArgs('IPrepareMedicineApp', 'GetLossProfitReasonListByType', {
        sylx: '9',
      })?.ok,
    ).toBe(false);
    expect(
      pickInvokeArgs('IPrepareMedicineApp', 'GetLossProfitReasonListByType', {
        sylx: 1,
      }),
    ).toEqual({ ok: true, args: { rows: 20, page: 1, sylx: '1' } });
    expect(
      pickInvokeArgs('IReportDmnService', 'ReportList', { keyword: '  ' }),
    ).toEqual({ ok: true, args: { rows: 20, page: 1 } });
    // Rehab: zyh client bị bỏ, route tiêm org session sau pick.
    expect(
      pickInvokeArgs('IDoctorserviceDmnService', 'GetSfxmZxksSelectJson', {
        zyh: 'OTHER-ORG',
        kspy: 'dien',
      }),
    ).toEqual({ ok: true, args: { rows: 20, page: 1, kspy: 'dien' } });
    expect(src('app/api/cis/invoke/route.ts')).toContain('pickInvokeArgs(');
  });

  it('stripServerConfigArgs đệ quy object/mảng + khóa nguy hiểm', () => {
    const input = JSON.parse(
      '{"keyword":"x","pagination":{"hospitalCode":"FAKE","page":1},' +
        '"items":[{"confLinkToOr":true,"id":1},{" HospitalName ":"FAKE"}],' +
        '"__proto__":{"polluted":true},"nested":{"constructor":1,"keep":2}}',
    ) as Record<string, unknown>;
    const out = stripServerConfigArgs(input);
    expect(out).toEqual({
      keyword: 'x',
      pagination: { page: 1 },
      items: [{ id: 1 }, {}],
      nested: { keep: 2 },
    });
    expect(
      ({} as Record<string, unknown>).polluted,
    ).toBeUndefined();
    // Không mutate input.
    expect(
      (input.pagination as Record<string, unknown>).hospitalCode,
    ).toBe('FAKE');
  });
});
