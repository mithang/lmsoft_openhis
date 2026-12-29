import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiError, baseBffErrorStatus } from '@/lib/base-api';
import { validateCombinationRead } from '@/lib/combination-read';
import {
  COMBINATION_VENDOR_MISSING_SUB_CODE,
  combinationVendorMissingEmpty,
} from '@/lib/combination-vendor-missing';

/**
 * dot-3091 (pilot vòng 91, slice 2): vòng 91 FAIL 4 action
 * Combination_GetMldzxxList/GetYpypxxList/GetYbclxxList/
 * GetYbxmxxList 502 vì bảng/view vendor vắng (xt_mldz,
 * vw_gb_ypxx/clxx/sfxm). Audit tại base 83ea59d50: đúng 4 action
 * này ĐÃ được dot-3075 degrade (HOSP.API bắt SqlException 208 ->
 * Fail VENDOR_TABLE_MISSING nêu bảng; BFF map rỗng + ghi chú) và
 * retest live vòng 37/38 cùng payload đã PASS 200 count0; số FAIL
 * vòng 91 là số cũ chờ retest live, không còn action Combination
 * nào sót: 3 lưới hệ thống GetYpxxList/GetClxxList/GetXmxxList
 * chỉ đọc xt_yp/xt_ypsx/xt_sfxm (không join bảng vendor) nên
 * không degrade — lỗi ở đó là lỗi thật, giữ 502 fail-closed.
 *
 * Khóa hồi quy đúng ma trận vòng 91 (payload pilot: type qb/101,
 * datasource "1", keyword/gjybdm ZZFAKE): validator nhận cả 7
 * action; 4 action vendor (kể cả dataSource "2" bảng G_yb_ và
 * type 102/201/301 của lưới danh mục) thành rỗng + ghi chú tiếng
 * Việt có dấu trung thực; lỗi hệ thống thật / bảng lạ / action hệ
 * thống vẫn null -> baseBffErrorStatus 502. Không bịa DDL/catalog,
 * production vẫn cần DDL vendor thật.
 */

const ZZ = 'ZZFAKE3091';

const missing = (table: string) =>
  new BaseApiError(
    `Bảng danh mục BHYT (${table}) chưa có trong cơ sở dữ liệu của môi trường này. Cần cài đặt/nạp bảng vendor rồi thử lại.`,
    40004,
    COMBINATION_VENDOR_MISSING_SUB_CODE,
  );

describe('dot3091 vòng 91: payload pilot 7 action Combination hợp lệ', () => {
  it('validator nhận đúng payload vòng 91 (datasource thường -> dataSource)', () => {
    const cases: Array<[string, Record<string, unknown>]> = [
      ['Combination_GetYpxxList', { type: 'qb', keyword: ZZ, page: '1', rows: '5' }],
      ['Combination_GetClxxList', { type: 'qb', keyword: ZZ, page: '1', rows: '5' }],
      ['Combination_GetXmxxList', { type: 'qb', keyword: ZZ, page: '1', rows: '5' }],
      ['Combination_GetMldzxxList', { type: '101', keyword: ZZ, page: '1', rows: '5' }],
      ['Combination_GetYpypxxList', { datasource: '1', gjybdm: ZZ }],
      ['Combination_GetYbclxxList', { datasource: '1', gjybdm: ZZ }],
      ['Combination_GetYbxmxxList', { datasource: '1', gjybdm: ZZ }],
    ];
    for (const [action, payload] of cases) {
      expect(validateCombinationRead(action, payload), action).toBeNull();
    }
    const yb: Record<string, unknown> = { datasource: '2', gjybdm: ZZ };
    expect(validateCombinationRead('Combination_GetYpypxxList', yb)).toBeNull();
    expect(yb.dataSource).toBe('2');
  });
});

describe('dot3091 vòng 91: 4 action vendor vắng degrade rỗng + ghi chú', () => {
  it('GetMldzxxList (xt_mldz, mọi type danh mục) -> paged rỗng + ghi chú có dấu', () => {
    for (const type of ['101', '102', '201', '301']) {
      const payload: Record<string, unknown> = { type, keyword: ZZ, page: '1', rows: '5' };
      expect(validateCombinationRead('Combination_GetMldzxxList', payload)).toBeNull();
      const out = combinationVendorMissingEmpty(
        'Combination_GetMldzxxList',
        missing('xt_mldz'),
      );
      expect(out?.kind).toBe('VENDOR_TABLE_MISSING');
      expect(out?.data).toEqual({ rows: [], total: 0, records: 0, page: 1 });
      expect(out?.notice).toContain('xt_mldz');
      expect(out?.notice).toContain('chưa có trong cơ sở dữ liệu');
      expect(out?.notice).toContain('không phải dữ liệu BHYT thật');
    }
  });

  it('3 lưới BHYT dataSource 1/2 -> mảng rỗng + ghi chú nêu đúng view/bảng', () => {
    const cases: Array<[string, string]> = [
      ['Combination_GetYpypxxList', 'vw_gb_ypxx'],
      ['Combination_GetYpypxxList', 'G_yb_wm_tcmpat_info_b'],
      ['Combination_GetYbclxxList', 'vw_gb_clxx'],
      ['Combination_GetYbclxxList', 'G_yb_mcs_info_b'],
      ['Combination_GetYbxmxxList', 'vw_gb_sfxm'],
      ['Combination_GetYbxmxxList', 'G_yb_ylfuxm_new_list_b'],
    ];
    for (const [action, table] of cases) {
      const out = combinationVendorMissingEmpty(action, missing(table));
      expect(out?.data, `${action}/${table}`).toEqual([]);
      expect(out?.notice, `${action}/${table}`).toContain(table);
      expect(out?.notice).toContain('chưa có trong cơ sở dữ liệu');
      expect(out?.notice).toContain('không phải dữ liệu BHYT thật');
    }
  });
});

describe('dot3091 vòng 91: lỗi thật vẫn fail-closed 502', () => {
  it('3 lưới hệ thống không degrade (không đọc bảng vendor)', () => {
    for (const action of [
      'Combination_GetYpxxList',
      'Combination_GetClxxList',
      'Combination_GetXmxxList',
    ]) {
      const err = missing('xt_mldz');
      expect(combinationVendorMissingEmpty(action, err), action).toBeNull();
      expect(baseBffErrorStatus(action, err), action).toBe(502);
    }
  });

  it('lỗi DB hệ thống / bảng lạ / sai sub_code giữ 502, không rỗng giả', () => {
    const sysErr = new BaseApiError(
      'Không kết nối được cơ sở dữ liệu, vui lòng liên hệ quản trị viên',
      20000,
      'INTERNAL_SERVER_ERROR',
    );
    expect(
      combinationVendorMissingEmpty('Combination_GetMldzxxList', sysErr),
    ).toBeNull();
    expect(baseBffErrorStatus('Combination_GetMldzxxList', sysErr)).toBe(502);

    const strangeTable = missing('Sys_User');
    expect(
      combinationVendorMissingEmpty('Combination_GetYpypxxList', strangeTable),
    ).toBeNull();
    expect(baseBffErrorStatus('Combination_GetYpypxxList', strangeTable)).toBe(502);

    const noSub = new BaseApiError('Bảng (vw_gb_ypxx) chưa có', 40004);
    expect(
      combinationVendorMissingEmpty('Combination_GetYpypxxList', noSub),
    ).toBeNull();

    const wrongSub = new BaseApiError(
      'Bảng (vw_gb_clxx) chưa có',
      40004,
      'IDENTITY_SIG_INVALID',
    );
    expect(
      combinationVendorMissingEmpty('Combination_GetYbclxxList', wrongSub),
    ).toBeNull();
    expect(baseBffErrorStatus('Combination_GetYbclxxList', wrongSub)).toBe(502);
  });
});

describe('dot3091 wiring: không action Combination đọc nào sót degrade', () => {
  const root = process.cwd();
  const api = readFileSync(
    join(
      root,
      '../../../Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys2.cs',
    ),
    'utf8',
  );
  const service = readFileSync(
    join(
      root,
      '../../../Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/DomainServices/PharmacyDrugStorage/SysMedicineDmnService.cs',
    ),
    'utf8',
  );
  const bff = readFileSync(join(root, 'src/lib/base-bff.ts'), 'utf8');

  it('API bọc CombinationVendorRead đúng 4 action vendor, 3 hệ thống đọc thẳng', () => {
    expect(api).toContain('CombinationVendorRead<T>('); // định nghĩa helper
    expect(api.match(/CombinationVendorRead\(/g)).toHaveLength(4); // đúng 4 action vendor
    for (const action of [
      'Combination_GetMldzxxList',
      'Combination_GetYpypxxList',
      'Combination_GetYbclxxList',
      'Combination_GetYbxmxxList',
    ]) {
      expect(api, action).toContain(`[HttpPost("${action}")]`);
    }
    expect(api).toMatch(/if \(!IsMissingTableError\(ex\)\) throw;/);
    expect(bff).toContain('combinationVendorMissingEmpty(action, e)');
  });

  it('service: chỉ 4 lưới vendor chạm xt_mldz/vw_gb_, lưới hệ thống không', () => {
    const systemSql = service.slice(
      service.indexOf('GetPaginationListdm'),
      service.indexOf('GetPaginationListMldzxx'),
    );
    expect(systemSql).not.toContain('xt_mldz');
    expect(systemSql).not.toContain('vw_gb_');
    expect(service).toContain('left join  xt_mldz');
    expect(service).toContain('from dbo.vw_gb_ypxx');
    expect(service).toContain('from vw_gb_clxx');
    expect(service).toContain('from vw_gb_sfxm');
  });
});
