import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ztLabel, lockText } from '@/app/nguoi-dung/UsersClient';
import { adviceTime } from '@/components/DoctorAdviceSearch';
import { catalogRowKey } from '@/components/CatalogClient';
import { filterByOrg, resolveOrganizeId } from '@/lib/catalog';
import { cisWorkspaceColumns } from '@/lib/cis-sensitive';
import {
  coerceWriteArgs,
  validateCisWriteArgs,
  CIS_WRITE_ACTIONS,
} from '@/lib/cis-write';
import { DoctorAdviceSchema, ghztLabel, yzztLabel } from '@/lib/manage-api';
import {
  groupMenuByWorkspace,
  workspaceOf,
  type MenuNode,
} from '@/lib/menu';
import { formatFee, outpRegTotalFee, sortOutpReg } from '@/lib/outp-reg';
import { roundingStatusText, wardOptions } from '@/lib/rounding-list';
import { normalizeSessionOperator, sessionCookieHeader } from '@/lib/session';
import { normalizeOperator, validateSsoToken } from '@/lib/sso-adopt';
import { InHosPatientRowSchema } from '@/lib/settapi';
import {
  cleanSearchFilters,
  firstQueryValue,
  resolveSafeNextPath,
  safeCount,
} from '@/lib/text-normalize';
import {
  joinFormulationUsage,
  parsePaginationParam,
  splitYfCodes,
} from '@/lib/drug-usage-dict';
import { parseAge } from '@/lib/drg-group';

const src = (p: string) =>
  readFileSync(join(process.cwd(), 'src', p), 'utf8');

describe('dot-1662 URL/query/redirect', () => {
  it('safeCount/page chỉ nhận thập phân, kẹp trần', () => {
    expect(safeCount('0x10')).toBe(0);
    expect(safeCount('1e3')).toBe(0);
    expect(safeCount(' 12 ')).toBe(12);
    expect(safeCount(1e20)).toBe(Number.MAX_SAFE_INTEGER);
    expect(parsePaginationParam('0x2', 1)).toBe(1);
    expect(parsePaginationParam('2', 1)).toBe(2);
  });
  it('firstQueryValue param lặp, cleanSearchFilters bỏ khóa nguy hiểm/non-string', () => {
    expect(firstQueryValue(['a', 'b'])).toBe('a');
    expect(firstQueryValue(undefined)).toBeUndefined();
    expect(
      cleanSearchFilters(
        JSON.parse('{"xm":" A ","__proto__":{"x":1},"n":5,"b":true}') as never,
      ),
    ).toEqual({ xm: 'A' });
  });
  it('resolveSafeNextPath chặn encoded separator/control, chuẩn giữ', () => {
    expect(resolveSafeNextPath('/%2fevil.example')).toBe('/');
    expect(resolveSafeNextPath('/%5cevil.example')).toBe('/');
    expect(resolveSafeNextPath('/\x01/evil')).toBe('/');
    expect(resolveSafeNextPath('/danh-sach-noi-tru')).toBe(
      '/danh-sach-noi-tru',
    );
  });
  it('env/SSO URL chuẩn hoá path, page account không double-decode', () => {
    expect(src('lib/env.ts')).toContain('parsed.href');
    expect(src('components/LoginForm.tsx')).toContain('u.href');
    expect(src('app/nguoi-dung/[account]/page.tsx')).not.toContain(
      'decodeURIComponent',
    );
    expect(src('app/page.tsx')).toContain('unambiguousQueryValue(sp.q)'); // dot-1696
    expect(src('app/page.tsx')).toContain('yplxInvalid');
  });
});

describe('dot-1662 số/tiền/nhãn sai kiểu', () => {
  it('formatFee/total nhận chuỗi thập phân, chặn hex, không -0', () => {
    expect(formatFee('100')).toBe('100');
    expect(formatFee(-0.001)).toBe('0');
    expect(formatFee('0x10')).toBe('—');
    expect(outpRegTotalFee({ ghf: '100', zlf: 50, ckf: null, gbf: undefined })).toBe(150);
  });
  it('sortOutpReg giữ mili giây + offset, chuẩn không đổi', () => {
    const rows = [
      { mzh: 'A', ghrq: '2026-12-20 08:00:00.100' },
      { mzh: 'B', ghrq: '2026-12-20 08:00:00.900' },
      { mzh: 'C', ghrq: '2026-12-20T09:00:00+01:00' },
    ];
    expect(sortOutpReg(rows).map((r) => r.mzh)).toEqual(['B', 'A', 'C']);
  });
  it('ghzt/yzzt/zt/lock boolean-object-prototype không hiện raw', () => {
    expect(ghztLabel('constructor')).toBe('Không rõ (constructor)');
    expect(ghztLabel(true as never)).toBe('Không rõ');
    expect(ghztLabel(1 as never)).toBe('Đã quyết toán');
    expect(yzztLabel('3' as never, { Yzlb: 'Dài hạn', Zxsj: null })).toBe(
      'Duyệt',
    );
    expect(yzztLabel(true as never)).toBe('Không rõ');
    expect(ztLabel({} as never)).toBe('');
    expect(ztLabel('1')).toBe('Đang dùng');
    expect(lockText(1 as never)).toBe('Đã khóa');
    expect(lockText(' false ' as never)).toBe('Không khóa');
  });
  it('schema boolean không vỡ cả danh sách, zyts trắng là null', () => {
    const advice = DoctorAdviceSchema.parse({
      Yzzt: true,
      Yzlb: false,
      Yznr: 'A',
    });
    expect(advice.Yzzt).toBeNull();
    expect(advice.Yzlb).toBeNull();
    expect(InHosPatientRowSchema.parse({ zyts: ' ', zybz: true }).zyts).toBeNull();
    expect(InHosPatientRowSchema.parse({ zyts: ' ', zybz: true }).zybz).toBeNull();
  });
  it('rounding object không hiện [object Object], ward số đọc được', () => {
    expect(roundingStatusText({ zybz: {} } as never)).not.toContain('object');
    expect(wardOptions([{ bqmc: 8 } as never])).toEqual(['8']);
  });
  it('adviceTime số/object an toàn', () => {
    expect(adviceTime(20261220 as never)).toBe('20261220');
    expect(adviceTime({} as never)).toBe('—');
  });
});

describe('dot-1662 org/menu/catalog', () => {
  it('filterByOrg org số khác phiên không fail-open', () => {
    const rows = [
      { OrganizeId: 123, TopOrganizeId: null },
      { OrganizeId: '456', TopOrganizeId: null },
    ] as never[];
    expect(filterByOrg(rows, '456')).toHaveLength(1);
    expect(resolveOrganizeId({ OrganizeId: 123 })).toBe('123');
  });
  it('workspaceOf khớp ranh giới từ, cây sâu không tràn stack', () => {
    expect(workspaceOf('Noi truong hoc')).toBe('Quản trị, mẫu & kỹ thuật');
    expect(workspaceOf('Danh sach noi tru')).toBe('Nội trú');
    // Chuỗi phẳng id/parentId sâu 20000 (đúng shape MenuNode thật) —
    // duyệt DFS stack tường minh không tràn.
    const nodes: MenuNode[] = [
      { id: 'root', name: 'Noi tru', parentId: null } as MenuNode,
    ];
    for (let i = 0; i < 20000; i++) {
      nodes.push({
        id: `n${i}`,
        name: `N${i}`,
        parentId: i === 0 ? 'root' : `n${i - 1}`,
      } as MenuNode);
    }
    const grouped = groupMenuByWorkspace(nodes);
    expect(grouped.orphans).toEqual([]);
    expect(
      grouped.groups.flatMap((g) => g.roots).flatMap((r) => r.children),
    ).toHaveLength(20000);
  });
  it('catalogRowKey boolean/NaN không trùng mã thật; columns union', () => {
    expect(catalogRowKey({ code: true }, ['code'], 3)).toBe('3');
    expect(catalogRowKey({ code: NaN }, ['code'], 4)).toBe('4');
    expect(catalogRowKey({ code: 'A' }, ['code'], 5)).toBe('A');
    expect(
      cisWorkspaceColumns([{ a: 1 }, { b: 2 }, null as never], -1),
    ).toEqual([]);
    expect(cisWorkspaceColumns([{ a: 1 }, { b: 2 }])).toEqual(['a', 'b']);
  });
});

describe('dot-1662 drug/session/SSO/write/DRG', () => {
  it('join trùng yfCode khác nhau mơ hồ, giống hệt vẫn join', () => {
    const form = [{ jxCode: '1', yfCode: '1', zt: '1' }];
    const ambiguous = joinFormulationUsage(form, [
      { yfCode: '1', yfmc: 'Uống', yplx: '1' },
      { yfCode: '1', yfmc: 'Tiêm', yplx: '1' },
    ]);
    expect(ambiguous[0].yfNames).toEqual([null]);
    const same = joinFormulationUsage(form, [
      { yfCode: 1 as never, yfmc: 'Uống', yplx: 1 as never },
      { yfCode: '1', yfmc: 'Uống', yplx: '1' },
    ]);
    expect(same[0].yfNames).toEqual(['Uống']);
    expect(splitYfCodes(12 as never)).toEqual(['12']);
  });
  it('session __proto__/mảng rác/trùng, cookie NaN', () => {
    const op = normalizeSessionOperator(
      JSON.parse(
        '{"userId":"u1","__proto__":{"userId":"evil"},"roleIdList":["r1",null,{}, "r1"]}',
      ),
    ) as Record<string, unknown>;
    expect(op.userId).toBe('u1');
    expect(op.roleIdList).toEqual(['r1']);
    expect(sessionCookieHeader('x', NaN)).toContain('Max-Age=0');
  });
  it('normalizeOperator asBool đệm + role scalar', () => {
    const op = normalizeOperator({
      UserId: 'u1',
      IsAdministrator: ' 1 ',
      RoleIdList: 'r1',
    }) as Record<string, unknown>;
    expect(op.isAdministrator).toBe(true);
    expect(op.roleIdList).toEqual(['r1']);
  });
  it('SSO expire trả 0 (key đã bị đá) không adopt', async () => {
    const redis = {
      get: async () =>
        JSON.stringify({ UserId: 'u1', OrganizeId: 'org1' }),
      expire: async () => 0,
    };
    await expect(
      validateSsoToken('token-dai-du-de-hop-le', redis as never),
    ).resolves.toBeNull();
  });
  it('write số hex bị chặn, thập phân chuẩn qua', () => {
    const cfg = Object.values(CIS_WRITE_ACTIONS)
      .flat()
      .find((c) => c.fields.some((f) => f.type === 'number'));
    if (cfg) {
      const field = cfg.fields.find((f) => f.type === 'number')!;
      const base = Object.fromEntries(
        cfg.fields.map((f) => [f.name, f.type === 'number' ? '2' : 'x']),
      );
      expect(
        'error' in coerceWriteArgs(cfg, { ...base, [field.name]: '0x10' }),
      ).toBe(true);
      expect(validateCisWriteArgs(cfg, { ...base, [field.name]: '1e3' })).not.toBeNull();
    }
  });
  it('parseAge boolean/object null, chuẩn giữ', () => {
    expect(parseAge(true as never)).toBeNull();
    expect(parseAge({} as never)).toBeNull();
    expect(parseAge('40')).toBe(40);
  });
});

describe('dot-1662 khóa tĩnh component/route', () => {
  it('advice total, race invalid, found/data, account limit', () => {
    expect(src('components/DoctorAdviceSearch.tsx')).toContain('setTotal');
    expect(src('components/PatientRecord360Search.tsx')).toContain(
      'adviceTotal',
    );
    expect(src('components/OutpRegSearch.tsx')).toContain(
      'seqRef.current += 1;\n      setLoading(false);',
    );
    expect(src('components/InpatientInfoSearch.tsx')).toContain(
      '!foundFlagConsistent(json.found, json.data != null)',
    );
    expect(src('components/EncounterSearch.tsx')).toContain(
      'json.data !== undefined',
    );
    expect(src('app/api/nguoi-dung/[account]/route.ts')).toContain(
      'limit: 1000',
    );
    expect(src('components/WardBedClient.tsx')).toContain(
      "const ALL_AREAS = '';",
    );
    expect(src('lib/baseapi.ts')).toContain("'false',");
    expect(src('lib/baseapi.ts')).toContain(
      "if (typeof raw === 'number') return Number.isFinite(raw) && raw !== 0;",
    );
    expect(src('lib/drg-group.ts')).toContain('exactPatients');
  });
});
