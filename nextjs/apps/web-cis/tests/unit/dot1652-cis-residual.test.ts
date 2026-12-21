import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  compareIsoDateParam,
  objectRows,
} from '@/lib/text-normalize';
import { baseApiUrl } from '@/lib/env';
import { sortOutpReg } from '@/lib/outp-reg';
import type { OutpReg } from '@/lib/manage-api';
import {
  DoctorAdviceSchema,
  DrgGroupResultSchema,
  OutpRegSchema,
} from '@/lib/manage-api';
import { calcInHospitalDays, parseAge } from '@/lib/drg-group';
import { resolveSessionOrg } from '@/lib/session-org';
import {
  groupMenuByWorkspace,
  normalizeMenuNode,
  orgStatusLabel,
  type MenuNode,
} from '@/lib/menu';
import {
  findCisWriteAction,
  validateCisWriteArgs,
  verifyConsultationStatusResult,
} from '@/lib/cis-write';
import {
  filterDrugUsage,
  filterJoinedFormulations,
  joinFormulationUsage,
  splitYfCodes,
} from '@/lib/drug-usage-dict';
import { catalogCellText } from '@/components/CatalogClient';
import { userTokenCacheKey } from '@/lib/operator-identity';
import { serviceTokenCacheKey } from '@/lib/user-token';
import { adviceTime } from '@/components/DoctorAdviceSearch';
import { sexLabel, zybzLabel } from '@/components/InpatientInfoSearch';
import { normalizeRoleIdList } from '@/lib/baseapi';
import { normalizeOperator } from '@/lib/sso-adopt';
import { SysUserRowSchema } from '@/lib/users';
import { PatiAreaSchema, WardDeptRelationSchema } from '@/lib/ward-bed';
import { NationSchema, StaffDutySchema } from '@/lib/base-catalog';
import { DepartSchema } from '@/lib/catalog';

/**
 * dot-1652 residual chắc chắn (stacked dot-1640): URL env/SSO rỗng
 * '?/#/@', slug prototype-key vỡ 500, ngày hậu tố rác/cuộn ngày,
 * khoảng ngày bằng nhau khác format, trùng identical org qua top,
 * nhãn cắt ngắn mã ngắn, schema menu/manage/users/catalog kiểu
 * số-chuỗi, tìm kiếm khớp giả qua ranh giới field, mã yfCode trùng,
 * khóa cache va chạm '@', cache hết hạn phình, account double-decode,
 * khu bệnh không lọc org, filter bỏ qua im lặng (encounter mzh+xm,
 * yplx lạ), dòng null trong mảng BFF, nhãn sex/zybz/adviceTime,
 * menu trùng gốc nhân đôi con, identity số SSO/login.
 * Shell/HO71/sett-query F-API-01/KcApply không chạm.
 */

const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-1652 env/SSO URL + ngày/giờ', () => {
  it('env URL ?/#/@ rỗng, khoảng trắng, backslash bị chặn; chuẩn giữ', () => {
    const old = process.env.BASE_API_URL;
    try {
      for (const bad of [
        'http://127.0.0.1:7001/?',
        'http://127.0.0.1:7001/#',
        'http://@127.0.0.1:7001',
        'http://127.0.0.1:7001 /api',
        'http://127.0.0.1:7001\\api',
      ]) {
        process.env.BASE_API_URL = bad;
        expect(() => baseApiUrl()).toThrow();
      }
      process.env.BASE_API_URL = 'http://127.0.0.1:7001/prefix/';
      expect(baseApiUrl()).toBe('http://127.0.0.1:7001/prefix');
    } finally {
      if (old === undefined) delete process.env.BASE_API_URL;
      else process.env.BASE_API_URL = old;
    }
    expect(src('components/LoginForm.tsx')).toContain("authority.includes('@')");
  });

  it('sortOutpReg hậu tố rác xuống cuối, mili giây thật vẫn xếp đúng', () => {
    const rows = [
      { mzh: 'junk', ghrq: '2026-01-10junk' },
      { mzh: 'new', ghrq: '2026-01-09 10:00:00.123' },
      { mzh: 'old', ghrq: '2026-01-08 10:00:00' },
    ] as OutpReg[];
    expect(sortOutpReg(rows).map((r) => r.mzh)).toEqual(['new', 'old', 'junk']);
  });

  it('parseAge/calcInHospitalDays biên + ngày cuộn + ISO Z', () => {
    expect(parseAge('25 tuoi')).toBe(25);
    expect(parseAge('+25')).toBe(25);
    expect(parseAge('25abc')).toBeNull();
    expect(parseAge('25.9')).toBeNull();
    const now = new Date(2026, 11, 13);
    expect(calcInHospitalDays('2024-10-16T00:00:00Z', now)).toBe(788);
    expect(calcInHospitalDays('2026/02/30', now)).toBeNull();
    expect(calcInHospitalDays('2026-2-30', now)).toBeNull();
    expect(calcInHospitalDays('02/30/2026', now)).toBeNull();
    expect(calcInHospitalDays('2024-10-16 16:28:56.000', now)).toBe(788);
  });

  it('compareIsoDateParam mốc bằng nhau khác format = 0', () => {
    expect(compareIsoDateParam('2026-01-05 10:00:00', '2026-01-05T10:00')).toBe(0);
    expect(compareIsoDateParam('2026-01-05', '2026-01-05 00:00:00')).toBe(0);
    expect(compareIsoDateParam('2026-01-06', '2026-01-05 23:59')).toBeGreaterThan(0);
    expect(src('app/api/cis/patients/route.ts')).toContain('compareIsoDateParam(ksrq, jsrq)');
  });

  it('adviceTime ngày/giờ không tồn tại giữ nguyên văn', () => {
    expect(adviceTime('2026-02-30 25:99:99.123')).toBe('2026-02-30 25:99:99.123');
    expect(adviceTime('2026-01-05 10:00:00.123')).toBe('2026-01-05 10:00:00');
  });
});

describe('dot-1652 org/menu/nhãn', () => {
  it('trùng identical qua top không ambiguous, khác tên vẫn ambiguous', () => {
    const org = { organizeId: 'child', topOrganizeId: 'root', name: 'Co so that' };
    expect(
      resolveSessionOrg([org, { ...org }], { topOrganizeId: 'root' }),
    ).toEqual({ status: 'ok', name: 'Co so that' });
    expect(
      resolveSessionOrg([org, { ...org, organizeId: 'child2' }], {
        topOrganizeId: 'root',
      }),
    ).toEqual({ status: 'blocked', reason: 'org-ambiguous' });
  });

  it('orgStatusLabel mã ngắn không thêm dấu cắt', () => {
    expect(orgStatusLabel(' ', 'abc')).toBe('abc');
    expect(orgStatusLabel(' ', '12345678')).toBe('12345678');
    expect(orgStatusLabel(' ', '123456789')).toBe('12345678…');
    expect(orgStatusLabel(' Co so ', 'abc')).toBe('Co so');
  });

  it('menu field số + px chuỗi không vỡ; trùng gốc không nhân đôi con', () => {
    const node = normalizeMenuNode({
      id: 1,
      parentId: 0,
      name: 'Noi tru',
      code: 12,
      zt: 1,
      px: '3',
      urlAddress: 99,
    });
    expect(node.parentId).toBe('0');
    expect(node.code).toBe('12');
    expect(node.px).toBe(3);
    const root = {
      id: 'r',
      name: 'Noi tru',
      parentId: null,
    } as MenuNode;
    const child = { id: 'c', name: 'Con', parentId: 'r' } as MenuNode;
    const { groups } = groupMenuByWorkspace([root, { ...root }, child]);
    const children = groups.flatMap((g) => g.roots.flatMap((r) => r.children));
    expect(children.map((c) => c.id)).toEqual(['c']);
  });

  it('sex/zybz object/boolean/NaN hiện —, mã chuẩn giữ', () => {
    expect(sexLabel(true as never)).toBe('—');
    expect(sexLabel(NaN)).toBe('—');
    expect(sexLabel(1)).toBe('Nam');
    expect(zybzLabel({} as never)).toBe('—');
    expect(zybzLabel(NaN)).toBe('—');
    expect(zybzLabel(3)).toBe('Đã xuất viện (mã 3)');
  });
});

describe('dot-1652 slug/write/account/filter im lặng', () => {
  it('findCisWriteAction slug prototype trả null không vỡ', () => {
    expect(findCisWriteAction('constructor', 'SaveYy')).toBeNull();
    expect(findCisWriteAction('toString', 'SaveYy')).toBeNull();
    expect(findCisWriteAction('__proto__', 'SaveYy')).toBeNull();
    expect(src('app/api/danh-muc/[slug]/route.ts')).toContain('Object.hasOwn(SLUGS, slug)');
    expect(src('components/CisWorkspace.tsx')).toContain('Object.hasOwn(CIS_WORKSPACES');
    expect(src('components/CisWriteForm.tsx')).toContain('Object.hasOwn(CIS_WRITE_ACTIONS');
  });

  it('verify sqzt boolean không xác nhận giả; text NaN bị chặn', () => {
    expect(verifyConsultationStatusResult(1, { sqzt: true })).toContain('Chưa xác nhận được');
    expect(verifyConsultationStatusResult(2, { sqzt: '2' })).toBeNull();
    const cfg = findCisWriteAction('di-ung', 'DeleteExecutedGmxx')!;
    const textField = cfg.fields.find((f) => !f.type || f.type === 'text')!;
    expect(validateCisWriteArgs(cfg, { [textField.name]: NaN })?.error).toContain(
      'Giá trị không hợp lệ',
    );
  });

  it('account không double-decode; encounter/yplx/khu org tường minh', () => {
    expect(src('app/api/nguoi-dung/[account]/route.ts')).not.toContain('decodeURIComponent');
    expect(src('app/api/cis/encounter/route.ts')).toContain('Chỉ tra theo một trong hai');
    expect(src('app/api/drug-usage/route.ts')).toContain('yplx chỉ nhận 1');
    expect(src('app/api/drug-formulations/route.ts')).toContain('yplx chỉ nhận 1');
    expect(src('app/api/quan-ly-giuong/route.ts')).toContain('filterByOrg(');
  });
});

describe('dot-1652 tìm kiếm/mã thuốc/cache', () => {
  it('filterDrugUsage không khớp qua ranh giới field', () => {
    const rows = [
      { yfCode: '123', yfmc: 'abc', py: 'xy', yplx: '1' },
    ] as never[];
    expect(filterDrugUsage(rows, 'c 1', '')).toHaveLength(0);
    expect(filterDrugUsage(rows, 'abc', '')).toHaveLength(1);
    expect(filterDrugUsage(rows, '123', '')).toHaveLength(1);
  });

  it('splitYfCodes dedupe + filterJoined không khớp ranh giới', () => {
    expect(splitYfCodes('5, 5,402,5')).toEqual(['5', '402']);
    const joined = joinFormulationUsage(
      [{ jxCode: '33', yfCode: '5,5', zt: null }] as never[],
      [{ yfCode: '5', yfmc: 'Uong', py: 'U', yplx: '1' }] as never[],
    );
    expect(joined[0].usageCount).toBe(1);
    expect(filterJoinedFormulations(joined, '3 5', '')).toHaveLength(0);
    expect(filterJoinedFormulations(joined, 'uong', '')).toHaveLength(1);
  });

  it('catalogCell boolean count/keys + search từng field', () => {
    expect(catalogCellText(true, 'count')).toBe('Có');
    expect(catalogCellText(false, 'keys')).toBe('Không');
    expect(catalogCellText({ a: 1, b: 2 }, 'count')).toBe('2 mục');
    expect(src('components/CatalogClient.tsx')).toContain("cell !== '—'");
  });

  it('khóa cache encode @ + dọn hết hạn', () => {
    expect(
      userTokenCacheKey({ userId: 'a@b' }, 'c'),
    ).not.toBe(userTokenCacheKey({ userId: 'a' }, 'b@c'));
    expect(serviceTokenCacheKey('c', 'a@b')).not.toBe(
      serviceTokenCacheKey('b@c', 'a'),
    );
    expect(src('lib/user-token.ts')).toContain('serviceTokenCache.delete(k)');
    expect(src('lib/manage-api.ts')).toContain('fullListCache.delete(k)');
  });

  it('objectRows chỉ giữ dòng object thật', () => {
    expect(objectRows([null, 1, 'x', [], { a: 1 }])).toEqual([{ a: 1 }]);
    for (const f of [
      // dot-2187: DictionaryLookup/LisPacsBrowser bỏ objectRows
      // lọc lặng, fail-closed lisPacsPageState
      // (dot2187-partial-fix140).
      // dot-2189: DoctorAdviceSearch bỏ objectRows lọc lặng,
      // fail-closed doctorAdvicePageState (dot2189-partial-fix142;
      // gỡ khỏi danh sách ở dot-2191).
      'components/RoundingList.tsx',
      // dot-2195: WardBedClient bỏ objectRows lọc lặng,
      // fail-closed wardBedPageState (dot2195-partial-fix148).
      // dot-2185: DrugUsageDictionary bỏ objectRows lọc lặng,
      // fail-closed drugDictPageState (dot2185-partial-fix138).
      // dot-2191: OutpRegSearch bỏ objectRows lọc lặng,
      // fail-closed outpRegPageState (dot2191-partial-fix144).
      // dot-2199: TreatmentInfoSearch + tab lượt khám Patient360 bỏ
      // objectRows lọc lặng, fail-closed treatmentInfoPageState
      // (dot2199-partial-fix152).
      // dot-2201: tab y lệnh Patient360 bỏ nốt objectRows/safeCount,
      // fail-closed doctorAdvicePageState (dot2201-partial-fix154)
      // nên gỡ khỏi danh sách.
    ]) {
      expect(src(f)).toContain('objectRows');
    }
  });
});

describe('dot-1652 identity/schema kiểu số-chuỗi', () => {
  it('role/SSO identity số + cờ admin 1/true', () => {
    expect(normalizeRoleIdList([1, ' 2 ', 1, NaN, ' '])).toEqual(['1', '2']);
    const op = normalizeOperator({
      UserId: 123,
      UserCode: 456,
      RoleIdList: [1, ' 2 ', null],
      IsAdministrator: 1,
      IsRoot: 'false',
      TopOrganizeId: 789,
    });
    expect(op?.userId).toBe('123');
    expect(op?.userCode).toBe('456');
    expect(op?.roleIdList).toEqual(['1', '2']);
    expect(op?.isAdministrator).toBe(true);
    expect(op?.isRoot).toBe(false);
    expect(src('app/api/auth/login/route.ts')).toContain('idText(user?.id)');
    expect(src('lib/baseapi.ts')).toContain("'false',");
    expect(src('lib/baseapi.ts')).toContain('return hasUserInfoPayload(raw);');
  });

  it('schema manage/users/ward/base/catalog ép kiểu đúng', () => {
    const advice = DoctorAdviceSchema.parse({
      Yzlb: 'Dài hạn',
      Yzlx: '2',
      Yzzt: '2',
      Sl: '3.5',
      Zh: '7',
    });
    expect(advice.Yzlx).toBe(2);
    expect(advice.Yzzt).toBe(2);
    expect(advice.Sl).toBe(3.5);
    const reg = OutpRegSchema.parse({ ghnm: '9', ghzt: 1, ghf: '1000' });
    expect(reg.ghnm).toBe(9);
    expect(reg.ghzt).toBe('1');
    expect(reg.ghf).toBe(1000);
    const drg = DrgGroupResultSchema.parse({
      Index: 10000,
      status: 'ok',
      messages: [1],
      mdc: 0,
      adrg: '00',
      drg: '0000',
    });
    expect(drg.Index).toBe('10000');
    expect(drg.record).toBeNull();

    const user = SysUserRowSchema.parse({
      account: 123,
      gh: 456,
      departmentCode: 789,
      locked: 1,
      zt: 1,
    });
    expect(user.account).toBe('123');
    expect(user.locked).toBe(true);
    expect(user.zt).toBe(1);

    expect(PatiAreaSchema.parse({ bqId: '12', bqCode: 34 }).bqId).toBe(12);
    expect(PatiAreaSchema.parse({ bqCode: 34 }).bqCode).toBe('34');
    expect(WardDeptRelationSchema.parse({ ks: 1, bq: 2 }).ks).toBe('1');
    expect(NationSchema.parse({ mzId: '5', mzCode: 6 }).mzId).toBe(5);
    expect(StaffDutySchema.parse({ dutyCode: 7 }).dutyCode).toBe('7');
    // dot-2316: DepartSchema catalog strict theo spec .NET
    // (code String/mzzybz Int32/yjbz Boolean NOT NULL) — lệch
    // kiểu fail-closed thay vì ép kiểu như dot-1652.
    expect(DepartSchema.safeParse({ code: 8, mzzybz: '1', yjbz: 1 }).success).toBe(false);
  });
});
