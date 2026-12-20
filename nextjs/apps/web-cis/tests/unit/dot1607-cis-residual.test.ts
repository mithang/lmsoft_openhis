import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { displayText, reasonText, searchText } from '@/lib/text-normalize';
import { redisPassword, svcNextjsPassword } from '@/lib/env';
import { userTokenCacheKey } from '@/lib/operator-identity';
import { adoptTargetFromRequest } from '@/lib/sso-adopt';
import { isCisSensitiveField, stripCisSensitive, stripServerConfigArgs } from '@/lib/cis-sensitive';
import { sanitizeCisInvokeArgs } from '@/lib/cis-api';
import { filterByKeyword, manageEnvelope, yzztLabel } from '@/lib/manage-api';
import { resolveVendorSort, buildSysUserPageBody } from '@/lib/users';
import { workspaceOf } from '@/lib/menu';
import { baseCatalogTabBySlug } from '@/lib/base-catalog';
import { findBlocked } from '@/lib/blocked';
import { findCisWriteAction } from '@/lib/cis-write';
import { buildDrgRecordFromData, calcInHospitalDays, parseAge } from '@/lib/drg-group';
import { filterDrugUsage, paginate, parsePaginationParam } from '@/lib/drug-usage-dict';
import { filterRelationsByKeyword } from '@/lib/ward-bed';
import { formatFee } from '@/lib/outp-reg';
import { decodeJwtExp } from '@/lib/user-token';
import { catalogCellText } from '@/components/CatalogClient';
import { ztLabel } from '@/app/nguoi-dung/UsersClient';

/**
 * dot-1607 residual chắc chắn (stacked dot-1597): trim/rỗng/không-hữu-hạn
 * còn sót sau dot-1597.
 * 1) Token/env: 4 schema token min(1) giữ trắng/đệm gửi Bearer/envelope;
 *    mật khẩu dịch vụ/Redis chỉ-khoảng-trắng qua kiểm tra thiếu; exp JWT
 *    NaN/Infinity làm hạn cache NaN; khóa cache token thiếu fallback
 *    userName nên phiên chỉ-userName dùng chung khóa '@org'.
 * 2) Lỗi nguồn: sub_msg trắng (CIS invoke) hiện hộp lỗi trắng, msg trắng
 *    (Sett) bỏ sub_msg thật; String(reason) hiện 'Error:'/trắng ở trang
 *    chủ + connection-status; note census e.message trắng.
 * 3) So khớp đệm: account dòng người dùng đệm 404, Zxsj trắng hiện
 *    'Thực hiện', Yzlb đệm sai nhánh Dừng/Hủy, sort/order/keyword users
 *    đệm, workspace menu 2 dấu cách/có dấu rơi nhóm Quản trị, slug/id/
 *    action tra bảng đệm trượt, khóa denylist/identity/cấu hình đệm lọt.
 * 4) Tìm kiếm 2 dấu cách trượt dòng 1 dấu cách (LIS/PACS, khu bệnh,
 *    cách dùng thuốc); adopt next trắng chặn kênh deep-link dự phòng.
 * 5) Số/ngày/phân trang: tuổi âm vào engine DRG, ryrq đệm không parse,
 *    ZdOrder trắng xếp đầu chẩn đoán; page/rows thập phân/Infinity/
 *    vượt cuối hiện 'Trang 999/2.5/Infinity' + bảng rỗng; NaN/Infinity
 *    hiện thô ở ô/tiền/zt.
 * Action ghi ngoài allowlist vẫn null (kể cả đệm), Shell không chạm.
 * Simulation tĩnh logic cũ khác 46/46 case, 6 case chuẩn không đổi.
 */

describe('dot-1607 hiển thị/lỗi/tìm kiếm', () => {
  it('displayText NaN/Infinity -> —, giá trị chuẩn giữ nguyên', () => {
    expect(displayText(NaN)).toBe('—');
    expect(displayText(Infinity)).toBe('—');
    expect(displayText(' A Binh ')).toBe('A Binh');
    expect(displayText(0)).toBe('0');
  });

  it('reasonText: Error/trỗi trắng lùi fallback, lỗi thật trim', () => {
    expect(reasonText('Không rõ lỗi', new Error('   '))).toBe('Không rõ lỗi');
    expect(reasonText('Không rõ lỗi', '   ')).toBe('Không rõ lỗi');
    expect(reasonText('Không rõ lỗi', new Error(' Lỗi gốc '))).toBe('Lỗi gốc');
    expect(reasonText('Không rõ lỗi', null)).toBe('Không rõ lỗi');
  });

  it('searchText gộp khoảng trắng; lọc LIS/khu/thuốc khớp 2 dấu cách', () => {
    expect(searchText('  Khoa   Noi ')).toBe('khoa noi');
    expect(
      filterByKeyword([{ KSMC: 'Khoa Noi' }], 'khoa  noi', ['KSMC']),
    ).toHaveLength(1);
    expect(
      filterRelationsByKeyword(
        [{ ks: 'KS01', ksmc: 'Khoa Noi', bq: 'B1', bqmc: 'Khu 1' }],
        'khoa  noi',
      ),
    ).toHaveLength(1);
    expect(
      filterDrugUsage(
        [{ yfCode: '1', yfmc: 'Uong sau an', py: 'USA', yplx: '1' } as never],
        'uong  sau',
        '',
      ),
    ).toHaveLength(1);
  });
});

describe('dot-1607 env/token/cache/adopt', () => {
  it('mật khẩu dịch vụ/Redis trắng = thiếu, đệm giữ nguyên văn', () => {
    const saved = { ...process.env };
    try {
      process.env.SVC_NEXTJS_PASSWORD = '   ';
      expect(() => svcNextjsPassword()).toThrow('Thiếu cấu hình SVC_NEXTJS_PASSWORD');
      process.env.SVC_NEXTJS_PASSWORD = ' pass co dem ';
      expect(svcNextjsPassword()).toBe(' pass co dem ');
      process.env.REDIS_PASSWORD = '   ';
      expect(redisPassword()).toBe('');
      process.env.REDIS_PASSWORD = ' redis co dem ';
      expect(redisPassword()).toBe(' redis co dem ');
    } finally {
      process.env = saved;
    }
  });

  it('decodeJwtExp token đệm đọc exp, exp không hữu hạn -> null', () => {
    const payload = Buffer.from(JSON.stringify({ exp: 1893456000 })).toString('base64url');
    expect(decodeJwtExp(`  a.${payload}.c  `)).toBe(1893456000);
    const bad = Buffer.from('{"exp":1e999}').toString('base64url');
    expect(decodeJwtExp(`a.${bad}.c`)).toBeNull();
  });

  it('khóa cache token lùi userName khi thiếu userId/userCode', () => {
    expect(userTokenCacheKey({ userName: ' user1 ' }, ' ORG ')).toBe('user1@ORG');
    expect(userTokenCacheKey({ userId: ' ', userCode: ' 000000 ' }, 'ORG')).toBe('000000@ORG');
  });

  it('adopt next trắng không chặn header deep-link thật', () => {
    const req = {
      nextUrl: { searchParams: new URLSearchParams({ next: '   ' }) },
      url: 'http://127.0.0.1:3000/api/auth/sso-adopt?next=%20%20',
      headers: { get: (n: string) => (n === 'x-adopt-next' ? '/dang-ky-kham' : null) },
    };
    expect(adoptTargetFromRequest(req)).toBe('/dang-ky-kham');
  });
});

describe('dot-1607 denylist/identity/cấu hình khóa đệm', () => {
  it('khóa đệm vẫn bị strip mọi tầng', () => {
    expect(isCisSensitiveField(' zjh ')).toBe(true);
    expect(stripCisSensitive({ ' zjh ': 'x', xm: 'A' })).toEqual({ xm: 'A' });
    expect(stripServerConfigArgs({ ' hospitalname ': 'x', zyh: '01000' })).toEqual({ zyh: '01000' });
    expect(sanitizeCisInvokeArgs({ entity: { ' OrganizeId ': 'x', zyh: '01000' } })).toEqual({
      entity: { zyh: '01000' },
    });
  });
});

describe('dot-1607 so khớp đệm/trắng', () => {
  it('yzztLabel: Zxsj trắng = Duyệt, Yzlb đệm đúng nhánh Dừng', () => {
    expect(yzztLabel(3, { Yzlb: 'Dài hạn', Zxsj: '   ' })).toBe('Duyệt');
    expect(yzztLabel(3, { Yzlb: 'Dài hạn', Zxsj: '2026-12-20 08:00:00' })).toBe('Thực hiện');
    expect(yzztLabel(4, { Yzlb: ' Dài hạn ', Zxsj: null })).toBe('Dừng');
    expect(yzztLabel(4, { Yzlb: ' Tạm thời ', Zxsj: null })).toBe('Hủy bỏ');
  });

  it('users: sort/keyword/order/offset/limit/organize đệm-thập phân chuẩn hoá', () => {
    expect(resolveVendorSort(' name ')).toBe('Name');
    expect(resolveVendorSort('constructor')).toBe('Account');
    const body = buildSysUserPageBody(' ORG ', {
      offset: 2.9,
      limit: Infinity,
      sort: ' name ',
      order: ' ASC ' as never,
      keyword: '   ',
    }) as { OrganizeId: string; Data: Record<string, unknown> };
    expect(body.OrganizeId).toBe('ORG');
    expect(body.Data).toMatchObject({ offset: 2, limit: 1, sort: 'Name', order: 'asc', queryParams: {} });
    const body2 = buildSysUserPageBody('ORG', { offset: -1, limit: 10, keyword: ' 000000 ' }) as {
      Data: Record<string, unknown>;
    };
    expect(body2.Data).toMatchObject({ offset: 0, queryParams: { keyword: '000000' } });
  });

  it('menu workspace 2 dấu cách/có dấu; slug/id/action đệm tra đúng, ngoài allowlist vẫn null', () => {
    expect(workspaceOf('Noi  tru')).toBe('Nội trú');
    expect(workspaceOf('Khám ngoại trú')).toBe('Khám ngoại trú');
    expect(workspaceOf('Benh an noi tru')).toBe('Nội trú');
    expect(baseCatalogTabBySlug(' dan-toc ')?.label).toBe('Dân tộc');
    expect(findBlocked(' cis-default ')?.id).toBe('cis-default'); // dot-2008: cis-patients ma đã prune, trim vẫn đúng
    expect(findCisWriteAction(' kham-benh ', ' SaveMedicalRecord ')?.action).toBe('SaveMedicalRecord');
    expect(findCisWriteAction('kham-benh', ' KhongCoAction ')).toBeNull();
  });

  it('manageEnvelope OrganizeId đệm trim', () => {
    expect(manageEnvelope({}, ' ORG ').OrganizeId).toBe('ORG');
  });
});

describe('dot-1607 DRG số/ngày/thứ tự', () => {
  it('parseAge âm -> null, chuẩn giữ nguyên', () => {
    expect(parseAge(-5)).toBeNull();
    expect(parseAge('-5 tuoi')).toBeNull();
    expect(parseAge('25 tuoi')).toBe(25);
    expect(parseAge(0)).toBe(0);
  });

  it('calcInHospitalDays ryrq đệm parse đúng, trắng -> null', () => {
    const now = new Date(2026, 11, 13);
    expect(calcInHospitalDays(' 2024-10-16 16:28:56.000 ', now)).toBe(788);
    expect(calcInHospitalDays('   ', now)).toBeNull();
  });

  it('ZdOrder trắng xuống cuối, không xếp đầu chẩn đoán', () => {
    const rec = buildDrgRecordFromData(
      '01000',
      { Age: '25', DeptCode: 'KS01', Sex: '1', Ryrq: '2024-10-16 00:00:00' } as never,
      [
        { Zddm: 'B', ZdOrder: '   ' },
        { Zddm: 'A', ZdOrder: 1 },
        { Zddm: 'C', ZdOrder: '2' },
      ] as never,
      new Date(2026, 11, 13),
    );
    expect(rec.zdList).toEqual(['A', 'C', 'B']);
  });
});

describe('dot-1607 phân trang + format không hữu hạn', () => {
  it('parsePaginationParam thập phân/Infinity/trắng/âm/trần', () => {
    expect(parsePaginationParam('2.9', 1)).toBe(2);
    expect(parsePaginationParam('Infinity', 1)).toBe(1);
    expect(parsePaginationParam('   ', 10, 50)).toBe(10);
    expect(parsePaginationParam('-3', 1)).toBe(1);
    expect(parsePaginationParam('999', 10, 50)).toBe(50);
    expect(parsePaginationParam(' 3 ', 1)).toBe(3);
  });

  it('paginate kẹp page cuối + rows thập phân/NaN chuẩn hoá', () => {
    expect(paginate([1, 2, 3, 4, 5], 999, 2)).toEqual({
      pageRows: [5], total: 5, page: 3, totalPages: 3,
    });
    expect(paginate([1, 2, 3, 4, 5], NaN, 2.5)).toEqual({
      pageRows: [1, 2], total: 5, page: 1, totalPages: 3,
    });
    expect(paginate([1, 2, 3], 2, 2).pageRows).toEqual([3]);
  });

  it('formatFee/catalog keys/ztLabel NaN-Infinity không hiện thô', () => {
    expect(formatFee(NaN)).toBe('—');
    expect(formatFee(Infinity)).toBe('—');
    expect(catalogCellText({ a: 1, '  ': 2, ' b ': 3 }, 'keys')).toBe('a, b');
    expect(catalogCellText(NaN, 'text')).toBe('—');
    expect(ztLabel(NaN)).toBe('');
    expect(ztLabel(' 1 ')).toBe('Đang dùng');
  });
});

describe('dot-1607 guard tĩnh', () => {
  const src = join(process.cwd(), 'src');
  const read = (p: string) => readFileSync(join(src, p), 'utf8');

  it('4 schema token trim; lỗi nguồn qua errorText; không String(reason)', () => {
    expect(read('lib/catalog.ts')).toContain('Token: z.string().trim().min(1)');
    expect(read('lib/manage-api.ts')).toContain('Token: z.string().trim().min(1)');
    expect(read('lib/user-token.ts')).toContain('Token: z.string().trim().min(1)');
    expect(read('lib/cis-api.ts')).toContain('token: z.string().trim().min(1)');
    expect(read('lib/cis-api.ts')).toContain('`Dịch vụ khám chữa bệnh trả mã ${json.code ?? `HTTP ${res.status}`}`');
    expect(read('lib/cis-api.ts')).toContain('json.sub_msg,\n        json.msg,');
    expect(read('lib/settapi.ts')).toContain('env.msg, env.sub_msg');
    expect(read('app/page.tsx')).not.toContain('String(orgRes.reason)');
    expect(read('app/api/connection-status/route.ts')).toContain("reasonText('Không rõ lỗi', r.reason)");
  });

  it('phân trang/account/groupNo qua helper-trim', () => {
    expect(read('app/api/drug-usage/route.ts')).toContain("parsePaginationParam(sp.get('page'), 1)");
    expect(read('app/api/drug-formulations/route.ts')).toContain("parsePaginationParam(sp.get('rows'), 10, 50)");
    expect(read('app/page.tsx')).toContain('paginate(filtered ?? [], page, rowsPerPage)');
    expect(read('app/api/nguoi-dung/[account]/route.ts')).toContain('r.account.trim().toLowerCase()');
    expect(read('app/api/cis/write/route.ts')).toContain('groupNo: groupNo.trim()');
  });
});
