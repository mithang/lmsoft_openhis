import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2788 (review142 slice7): khóa sửa defect thứ tự seed ZZFAKE139
 * (log verify-r142-seed-zzfake139-log.md). Trên DB còn dòng cũ
 * sys_kmglmx xmdm='ZZFAKE139' (D2 dot-2776), INSERT sentinel mục 3 cũ
 * chạy trước UPDATE sửa dòng cũ mục 5, guard INSERT lại lọc thêm
 * xmdm='139139139' nên không thấy dòng cũ -> INSERT dòng sentinel mới,
 * rồi UPDATE đổi dòng cũ thành sentinel: 2 dòng trùng xmdm=139139139.
 * Sửa: (a) 2 UPDATE sửa-dòng-cũ chạy TRƯỚC mọi INSERT dòng fake,
 * (b) guard INSERT sys_kmglmx chỉ theo kmdm=@mark + OrganizeId=@org
 * (bất kỳ dòng fake Mx nào của org cũng chặn INSERT trùng).
 * Script SQL không chạy trong test (không DB); mô phỏng dưới đây suy
 * thứ tự bước + ngữ nghĩa guard trực tiếp từ text seed.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const seed = readFileSync(
  join(appRoot, 'scripts/fake-seed/seed-zzfake139.sql'),
  'utf8',
);

const MX_UPDATE =
  "UPDATE NewtouchHIS_Base.dbo.sys_kmglmx\n    SET xmdm = '139139139'\n    WHERE kmdm = @mark AND xmdm = @mark AND OrganizeId = @org;";
const REG_UPDATE =
  'UPDATE NewtouchHIS_Base.dbo.xt_accessregistor\n    SET AuthorizedPeriod = 3\n    WHERE RegCode = @mark AND OrganizeId = @org\n      AND AuthorizedPeriod NOT IN (0, 1, 2, 3);';
const MX_INSERT = 'INSERT INTO NewtouchHIS_Base.dbo.sys_kmglmx';
const REG_INSERT = 'INSERT INTO NewtouchHIS_Base.dbo.xt_accessregistor';

/** Guard ngay trước INSERT sys_kmglmx (câu IF NOT EXISTS ...). */
function mxInsertGuard(): string {
  const insertIdx = seed.indexOf(MX_INSERT);
  expect(insertIdx).toBeGreaterThan(-1);
  const guardStart = seed.lastIndexOf('IF NOT EXISTS', insertIdx);
  expect(guardStart).toBeGreaterThan(-1);
  return seed.slice(guardStart, insertIdx);
}

type MxRow = { kmdm: string; xmdm: string; OrganizeId: string };

/**
 * Mô phỏng 2 bước Mx theo đúng thứ tự xuất hiện trong seed và đúng
 * ngữ nghĩa guard đã parse: guard có lọc xmdm sentinel thì chỉ dòng
 * sentinel mới chặn INSERT; guard chỉ kmdm+org thì mọi dòng fake của
 * org đều chặn.
 */
function simulateMx(initial: MxRow[]): MxRow[] {
  const rows = initial.map((r) => ({ ...r }));
  const guardFiltersSentinel = mxInsertGuard().includes("xmdm = '139139139'");
  const steps = [
    { at: seed.indexOf(MX_UPDATE), run: () => {
        for (const r of rows) {
          if (r.kmdm === 'ZZFAKE139' && r.xmdm === 'ZZFAKE139' && r.OrganizeId === '@org') {
            r.xmdm = '139139139';
          }
        }
      } },
    { at: seed.indexOf(MX_INSERT), run: () => {
        const exists = rows.some(
          (r) =>
            r.kmdm === 'ZZFAKE139' &&
            r.OrganizeId === '@org' &&
            (!guardFiltersSentinel || r.xmdm === '139139139'),
        );
        if (!exists) {
          rows.push({ kmdm: 'ZZFAKE139', xmdm: '139139139', OrganizeId: '@org' });
        }
      } },
  ].sort((a, b) => a.at - b.at);
  for (const s of steps) {
    expect(s.at).toBeGreaterThan(-1);
    s.run();
  }
  return rows;
}

describe('dot2788 seed ZZFAKE139 order/guard lock', () => {
  it('UPDATE sửa dòng cũ chạy trước INSERT (Mx + Registor), sau DDL, trước COMMIT', () => {
    expect(seed.indexOf(MX_UPDATE)).toBeGreaterThan(-1);
    expect(seed.indexOf(REG_UPDATE)).toBeGreaterThan(-1);
    expect(seed.indexOf(MX_UPDATE)).toBeLessThan(seed.indexOf(MX_INSERT));
    expect(seed.indexOf(REG_UPDATE)).toBeLessThan(seed.indexOf(REG_INSERT));
    // Bảng phải đã được tạo (mục DDL) trước khi UPDATE chạm vào
    expect(seed.indexOf(MX_UPDATE)).toBeGreaterThan(
      seed.indexOf('CREATE TABLE NewtouchHIS_Base.dbo.sys_kmglmx'),
    );
    expect(seed.indexOf(REG_UPDATE)).toBeGreaterThan(
      seed.indexOf('CREATE TABLE NewtouchHIS_Base.dbo.xt_accessregistor'),
    );
    expect(seed.indexOf(MX_UPDATE)).toBeLessThan(seed.indexOf('COMMIT TRANSACTION'));
    expect(seed.indexOf(REG_UPDATE)).toBeLessThan(seed.indexOf('COMMIT TRANSACTION'));
  });

  it('guard INSERT sys_kmglmx chỉ theo kmdm=@mark + OrganizeId=@org, không lọc xmdm', () => {
    const guard = mxInsertGuard();
    expect(guard).toContain(
      'IF NOT EXISTS (SELECT 1 FROM NewtouchHIS_Base.dbo.sys_kmglmx\n               WHERE kmdm = @mark AND OrganizeId = @org)',
    );
    expect(guard).not.toContain('xmdm');
    expect(seed).not.toContain(
      "WHERE kmdm = @mark AND xmdm = '139139139' AND OrganizeId = @org",
    );
    // Dòng INSERT vẫn là sentinel nguyên dương, dấu fake ở kmdm/CreatorCode
    expect(seed).toContain("VALUES (@mark, '139139139', @now, @mark, @org, 1)");
  });

  it('mô phỏng DB còn dòng cũ xmdm=ZZFAKE139: đúng 1 dòng sentinel, không trùng', () => {
    const rows = simulateMx([
      { kmdm: 'ZZFAKE139', xmdm: 'ZZFAKE139', OrganizeId: '@org' },
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0].xmdm).toBe('139139139');
  });

  it('mô phỏng DB trống và DB đã sentinel: đều đúng 1 dòng (idempotent)', () => {
    expect(simulateMx([])).toEqual([
      { kmdm: 'ZZFAKE139', xmdm: '139139139', OrganizeId: '@org' },
    ]);
    expect(
      simulateMx([{ kmdm: 'ZZFAKE139', xmdm: '139139139', OrganizeId: '@org' }]),
    ).toHaveLength(1);
  });

  it('vẫn đúng 2 UPDATE scoped @mark+@org, 10 INSERT idempotent', () => {
    const updates = seed.match(/^UPDATE [^;]+;/gms) ?? [];
    expect(updates).toHaveLength(2);
    for (const u of updates) {
      expect(u).toContain('@mark');
      expect(u).toContain('@org');
    }
    expect(seed.match(/INSERT INTO/g)?.length).toBe(10);
  });
});
