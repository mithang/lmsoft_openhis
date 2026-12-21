import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DepartmentSchema, PatiAreaSchema, WardDeptRelationSchema } from '@/lib/admin-ops';
import { ChargeItemSchema } from '@/lib/manage-api';

/**
 * dot-1764 Sett residual (stacked dot-1754 8e5387aa9, base V2.2 544f734ca;
 * verify dot-1754 CONDITIONAL PASS, không fix-forward mới).
 * 1) Catalogue allowlist nơi schema trong repo chứng minh được: khoa/khu/
 *    quan hệ khoa-khu (admin-ops) + hạng mục phí (manage-api) + app-token
 *    hai client `.strip()` thay `.passthrough()` — consumer chỉ đọc đúng
 *    field đã khai (DepartmentCatalog/AdminOps/filterByOrg/
 *    ChargeItemCatalog), field lạ vendor trả thêm không lọt về browser.
 *    Catalogue select-* zdinfo/dic_jx/dic_sfdl schema ngoài repo (chỉ
 *    `select top 50 *` ở ParityService.cs) vẫn denylist, không bịa cột.
 * 2) Typed narrowing tĩnh: envelope DepartmentCatalog/ChargeItemCatalog/
 *    UsersClient/UserDetailClient unknown + guard/bffObjectRows/bffCount;
 *    chi tiết người dùng chỉ dựng 12 field UserRow (zt số hữu hạn giữ qua
 *    bffKeyText như looseStr phía BFF), hết cast `as unknown as UserRow`.
 * Không quyết: svcOrganizeId fallback org demo, formatCellValue package.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1764 catalogue allowlist strip (schema đã khai trong repo)', () => {
  it('DepartmentSchema chỉ giữ field đã khai, field lạ bị strip', () => {
    const parsed = DepartmentSchema.parse({
      id: 'D1', code: 'KS01', name: 'Khoa Noi', organizeId: 'ORG1',
      topOrganizeId: 'ORG1', parentId: null, py: 'NK', zt: '1',
      ybksbm: 'A04', zxks: '1', zlks: '1', mzzybz: 0, yjbz: false,
      // dot-2332: du 20/20 field entity da khai.
      creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
      lastModifyTime: null, lastModifierCode: null, px: null,
      iscz: null, ybksbm2: null,
      futureSensitiveField: 'KHONG_DUOC_LO', userPassword: 'HASH_BI_LO',
    }) as Record<string, unknown>;
    expect(Object.keys(parsed).sort()).toEqual([
      'code', 'createTime', 'creatorCode', 'id', 'iscz',
      'lastModifierCode', 'lastModifyTime', 'mzzybz', 'name',
      'organizeId', 'parentId', 'px', 'py', 'topOrganizeId',
      'ybksbm', 'ybksbm2', 'yjbz', 'zlks', 'zt', 'zxks',
    ]);
    expect(parsed['code']).toBe('KS01');
  });

  it('PatiArea/WardDeptRelation chỉ giữ field đã khai', () => {
    const area = PatiAreaSchema.parse({
      bqId: 1, bqCode: 'BQ1', bqmc: 'Khu 1', organizeId: 'ORG1', py: 'K1',
      zt: '1', futureSensitiveField: 'KHONG_DUOC_LO',
    }) as Record<string, unknown>;
    expect(Object.keys(area).sort()).toEqual([
      'bqCode', 'bqId', 'bqmc', 'organizeId', 'py', 'zt',
    ]);
    const rel = WardDeptRelationSchema.parse({
      ks: 'KS01', ksmc: 'Khoa Noi', kspy: 'NK', bq: 'BQ1', bqmc: 'Khu 1',
      bqpy: 'K1', futureSensitiveField: 'KHONG_DUOC_LO',
    }) as Record<string, unknown>;
    expect(Object.keys(rel).sort()).toEqual([
      'bq', 'bqmc', 'bqpy', 'ks', 'ksmc', 'kspy',
    ]);
  });

  it('ChargeItemSchema chỉ giữ field đã khai, field lạ bị strip', () => {
    const parsed = ChargeItemSchema.parse({
      sfxmId: 1, sfxmCode: '20240613', sfxmmc: 'Phi kham', sfdlCode: '01',
      py: 'PK', dw: 'lan', dj: 50000, zfbl: 0.2, zfxz: '0', mzzybz: '1',
      sfbz: '1', ybdm: 'YB1', gg: null, sccj: null, dllx: 'A',
      futureSensitiveField: 'KHONG_DUOC_LO', costPriceInternal: 1,
    }) as Record<string, unknown>;
    expect(Object.keys(parsed).sort()).toEqual([
      'dj', 'dllx', 'dw', 'gg', 'mzzybz', 'py', 'sccj', 'sfbz', 'sfdlCode',
      'sfxmCode', 'sfxmId', 'sfxmmc', 'ybdm', 'zfbl', 'zfxz',
    ]);
    expect(parsed['dj']).toBe(50000);
  });

  it('admin-ops/manage-api không còn passthrough thật (chỉ comment lịch sử)', () => {
    for (const rel of ['src/lib/admin-ops.ts', 'src/lib/manage-api.ts']) {
      const s = src(rel);
      expect(s).not.toContain('  .passthrough();');
      expect(s).not.toContain('}).passthrough()');
      expect(s).toContain('.strip()');
    }
  });
});

describe('dot-1764 typed narrowing envelope client', () => {
  it('DepartmentCatalog/ChargeItemCatalog envelope unknown + guard', () => {
    const dept = src('src/components/DepartmentCatalog.tsx');
    expect(dept).toContain('ok?: unknown; error?: unknown; data?: unknown');
    expect(dept).not.toContain('ok: boolean; error?: string; data?: Department[]');
    expect(dept).toContain('bffObjectRows<Department>(json.data)');

    const charge = src('src/components/ChargeItemCatalog.tsx');
    expect(charge).toContain('total?: unknown;');
    expect(charge).not.toContain('data?: ChargeItem[];');
    expect(charge).toContain('bffObjectRows<ChargeItem>(json.data)');
    // literal dot1602 giữ nguyên
    expect(charge).toContain('bffCount(json.totalPages, 1)');
    expect(charge).toContain('bffCount(json.total, rows.length)');
  });

  it('UsersClient/UserDetailClient envelope unknown, detail dựng 12 field', () => {
    const list = src('src/app/nguoi-dung/UsersClient.tsx');
    expect(list).toContain('data?: unknown;');
    expect(list).not.toContain('data?: UserRow[];');
    // sort canonical dot-1754 giữ nguyên
    expect(list).toContain("sort: 'account'");

    const detail = src('src/app/nguoi-dung/[account]/UserDetailClient.tsx');
    expect(detail).toContain('data?: unknown;');
    expect(detail).not.toContain('as unknown as UserRow');
    expect(detail).toContain('setRow(toUserRow(data))');
    expect(detail).toContain('zt: bffKeyText(data.zt)');
    expect(detail).toContain("locked: typeof data.locked === 'boolean' ? data.locked : null");
  });
});
