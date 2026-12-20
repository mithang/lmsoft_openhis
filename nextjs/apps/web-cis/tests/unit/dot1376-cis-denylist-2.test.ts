import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isCisSensitiveField, stripCisSensitive } from '@/lib/cis-sensitive';
import { filterByKeyword, paginateRows, LIS_PACS_SEARCH_FIELDS } from '@/lib/manage-api';
import { publicInpatientBaseInfo, publicTreatmentInfo } from '@/lib/cis-api';
import { toPublicUser } from '@/lib/users';
import { toRoundingRow } from '@/lib/rounding-list';
import { catalogOk } from '@/lib/catalog';

/**
 * dot-1376 — denylist CIS residual sau dot-1336: các đường payload KHÔNG qua
 * invokeCis (LIS/PACS paginateRows, treatment/inpatient public*, catalog,
 * users, census) còn lọt trường nhạy cảm/kỹ thuật không consumer hiển thị.
 * Fixture sentinel chứng minh lộ trước (khóa có mặt trong row gốc) + sạch sau.
 */
const S = 'SENTINEL-NHAY-CAM';
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('dot-1376 denylist mở rộng', () => {
  it('biến thể tiền tố/bí mật/địa chỉ thuộc denylist, consumer thật thì không', () => {
    for (const f of ['BRSFZH','BRLXDH','BRTXDZ','RYLXDH','KSLXDH','mobile','YLJGDM',
      'UserPassword','PASSWORD','pwd','Token','access_token','userSecretkey',
      'Lxrdz','Gzdwjdz','Sbkh','address']) {
      expect(isCisSensitiveField(f), f).toBe(true);
    }
    // Consumer tường minh giữ: kh/BRKH Số thẻ, birth/BRCSRQ/csrq lâm sàng, account
    for (const f of ['kh','BRKH','birth','BRCSRQ','csrq','account','xm','zyh']) {
      expect(isCisSensitiveField(f), f).toBe(false);
    }
  });

  it('keep giữ đúng consumer tường minh, vẫn strip phần còn lại', () => {
    const out = stripCisSensitive(
      { organizeId: 'org1', topOrganizeId: 'org2', userPassword: S, name: 'A' },
      new Set(['organizeid', 'toporganizeid']),
    ) as Record<string, unknown>;
    expect(out).toEqual({ organizeId: 'org1', topOrganizeId: 'org2', name: 'A' });
  });
});

describe('dot-1376 LIS/PACS paginateRows (sau lọc keyword BFF-side)', () => {
  const patient = {
    BRBH: 'BN1', BRXM: 'BN A', BRKH: 'the1', BRCSRQ: '2000-01-01',
    BRSFZH: S, BRLXDH: S, BRTXDZ: S, YLJGDM: S, ZDMC: 'Chan doan',
  };
  it('tìm theo BRSFZH vẫn chạy server-side, payload trả browser sạch', () => {
    const filtered = filterByKeyword([patient], S, LIS_PACS_SEARCH_FIELDS['his-patient-info']);
    expect(filtered).toHaveLength(1); // consumer tìm kiếm BFF-side còn nguyên
    const page = paginateRows(filtered, 1, 15);
    expect(JSON.stringify(page)).not.toContain(S);
    expect(page.data[0]).toEqual({
      BRBH: 'BN1', BRXM: 'BN A', BRKH: 'the1', BRCSRQ: '2000-01-01', ZDMC: 'Chan doan',
    });
  });
  it('RYLXDH/mobile/OrganizeId PACS bị strip, cột hiển thị giữ', () => {
    const page = paginateRows([
      { RYDM: 'bs01', RYXM: 'BS A', RYLXDH: S },
      { code: 'lis1', name: 'BS LIS', mobile: S },
      { ks: 'K01', ksmc: 'Khoa A', OrganizeId: S },
    ], 1, 15);
    expect(JSON.stringify(page)).not.toContain(S);
    expect(page.data[0]).toEqual({ RYDM: 'bs01', RYXM: 'BS A' });
    expect(page.data[2]).toEqual({ ks: 'K01', ksmc: 'Khoa A' });
  });
});

describe('dot-1376 public treatment/inpatient + users + census + catalog', () => {
  it('publicTreatmentInfo strip OrganizeId + passthrough nhạy cảm, ngoài zjh/kh', () => {
    const pub = publicTreatmentInfo({
      mzh: 'M1', xm: 'BN A', zjh: S, kh: S, OrganizeId: S, lxrdh: S, address: S,
    } as never) as Record<string, unknown>;
    expect(pub).toEqual({ mzh: 'M1', xm: 'BN A' });
  });
  it('publicInpatientBaseInfo strip OrganizeId/passthrough, giữ birth', () => {
    const pub = publicInpatientBaseInfo({
      zyh: '01000', xm: 'BN A', sfzh: S, cardno: S, OrganizeId: S, mobile: S,
      birth: '2000-01-01',
    } as never) as Record<string, unknown>;
    expect(pub).toEqual({ zyh: '01000', xm: 'BN A', birth: '2000-01-01' });
  });
  it('toPublicUser strip biến thể case/bí mật, giữ organizeId/topOrganizeId', () => {
    const pub = toPublicUser({
      account: '000000', name: 'Admin', organizeId: 'org1', topOrganizeId: 'org2',
      UserPassword: S, PASSWORD: S, token: S, userSecretkey: S,
    }) as Record<string, unknown>;
    expect(JSON.stringify(pub)).not.toContain(S);
    expect(pub['organizeId']).toBe('org1');
    expect(pub['topOrganizeId']).toBe('org2');
    expect(pub['account']).toBe('000000');
  });
  it('toRoundingRow strip kh census + passthrough nhạy cảm, giữ cột đi buồng', () => {
    const row = toRoundingRow(
      { zyh: '01000', xm: 'BN A', kh: S, zjh: S, lxrdh: S, bqmc: 'Khu A' } as never, 4,
    ) as Record<string, unknown>;
    expect(row).toEqual({ zyh: '01000', xm: 'BN A', bqmc: 'Khu A', cqCount: 4 });
  });
  it('catalogOk strip mặc định; keep organizeId cho cột khoa-phong', async () => {
    const rows = [{ code: 'K01', name: 'Khoa A', organizeId: 'org1', topOrganizeId: S, token: S }];
    const body = (await catalogOk(rows, 'GetsysDepartList').json()) as { data: unknown[] };
    expect(body.data).toEqual([{ code: 'K01', name: 'Khoa A' }]);
    const kept = (await catalogOk(rows, 'GetsysDepartList', {}, new Set(['organizeid'])).json()) as { data: unknown[] };
    expect(kept.data).toEqual([{ code: 'K01', name: 'Khoa A', organizeId: 'org1' }]);
  });
});

describe('dot-1376 khóa tĩnh các đường strip còn lại', () => {
  it('dang-ky-kham/quan-ly-giuong/menu/drug strip ở route, giữ consumer', () => {
    expect(read('src/app/api/cis/dang-ky-kham/route.ts')).toContain('stripCisSensitive(sortOutpReg(rows))');
    expect(read('src/app/api/quan-ly-giuong/route.ts')).toContain('stripCisSensitive({ areas: ownAreas, relations })');
    const menu = read('src/app/api/menu/route.ts');
    expect(menu).toContain("nodes: stripCisSensitive(nodes, new Set(['parentid']))"); // dot-1392 keep parentId cho groupMenuByWorkspace
    expect(menu).toContain('appId: baseApiAppId()'); // cấp trên: RealMenu consumer
    expect(read('src/app/api/drug-usage/route.ts')).toContain('stripCisSensitive(pageRows)');
    expect(read('src/app/api/drug-formulations/route.ts')).toContain('stripCisSensitive(pageRows)');
    expect(read('src/app/api/danh-muc/khoa/route.ts')).toContain("new Set(['organizeid'])");
  });
});
