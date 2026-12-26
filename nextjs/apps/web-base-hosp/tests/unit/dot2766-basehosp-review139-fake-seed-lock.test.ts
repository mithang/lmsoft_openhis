import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2766 (review139 FAKE-SEED ZZFAKE139): khóa script seed/cleanup/
 * verify vendor + danh mục 0 dòng theo decisions-vn-group34.md mục 7.
 * Script SQL không chạy trong test (không DB); test khóa bất biến an
 * toàn của script: dấu ZZFAKE139 mọi đối tượng, idempotent, transaction,
 * guard org demo, không đụng tài khoản/mật khẩu/dòng thật, cleanup chỉ
 * drop đối tượng còn dấu ZZFAKE139 và không còn dòng thật.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const seed = readFileSync(
  join(appRoot, 'scripts/fake-seed/seed-zzfake139.sql'),
  'utf8',
);
const cleanup = readFileSync(
  join(appRoot, 'scripts/fake-seed/cleanup-zzfake139.sql'),
  'utf8',
);
const verify = readFileSync(
  join(appRoot, 'scripts/fake-seed/verify-zzfake139.sql'),
  'utf8',
);
const doc = readFileSync(join(appRoot, 'docs/fake-seed-zzfake139.md'), 'utf8');

const VENDOR_TABLES = [
  'xt_accessregistor',
  'xt_sffl',
  'sys_kmglzb',
  'sys_kmglmx',
  'Sys_StaffConsult',
  'xt_accesscenter',
];

describe('dot2766 fake-seed ZZFAKE139 lock', () => {
  it('seed: guard org demo + transaction + counts trước/sau', () => {
    expect(seed).toContain('6d5752a7-234a-403e-aa1c-df8b45d3469f');
    expect(seed).toContain("Code = 'DY'");
    expect(seed).toContain('BEGIN TRANSACTION');
    expect(seed).toContain('COMMIT TRANSACTION');
    expect(seed).toContain('SET XACT_ABORT ON');
    expect(seed).toContain("'BEFORE'");
    expect(seed).toContain("'AFTER'");
  });

  it('seed: tạo bảng vendor chỉ khi vắng + dấu extended property ZZFAKE139', () => {
    for (const t of VENDOR_TABLES) {
      expect(seed).toContain(`OBJECT_ID('NewtouchHIS_Base.dbo.${t}') IS NULL`);
      expect(seed).toContain(`CREATE TABLE NewtouchHIS_Base.dbo.${t}`);
      expect(seed).toContain(`@level1name = N'${t}'`);
    }
    expect(seed.match(/sp_addextendedproperty/g)?.length).toBeGreaterThanOrEqual(7);
    expect(seed).toContain("@name = N'ZZFAKE139'");
  });

  it('seed: cột zt Dzcf chỉ thêm khi thiếu + dấu trên cột', () => {
    expect(seed).toContain('ALTER TABLE NewtouchHIS_Sett.dbo.Dzcf_CFYP_output ADD zt');
    expect(seed).toContain("@level2name = N'zt'");
  });

  it('seed: mọi INSERT idempotent theo mã ZZFAKE139', () => {
    const inserts = seed.match(/INSERT INTO/g)?.length ?? 0;
    const guards = seed.match(/IF NOT EXISTS \(SELECT 1 FROM/g)?.length ?? 0;
    expect(inserts).toBe(10);
    expect(guards).toBeGreaterThanOrEqual(inserts);
    expect(seed).toContain('ZZFAKE139');
    // Không seed Sys_GlobalConfig (config semantics)
    expect(seed).not.toContain('INSERT INTO NewtouchHIS_Base.dbo.Sys_GlobalConfig');
  });

  it('seed/cleanup: không đụng tài khoản, mật khẩu, dòng thật', () => {
    for (const sql of [seed, cleanup]) {
      expect(sql).not.toMatch(/Sys_User\b/);
      expect(sql).not.toMatch(/UserPassword|UserSecretkey|Locked/);
      expect(sql).not.toMatch(/TRUNCATE/i);
    }
    // dot-2776: cleanup vẫn cấm UPDATE; seed chỉ đúng 2 UPDATE
    // sửa-chỉ-dòng-fake D1/D2, mọi UPDATE scoped @mark + @org
    // (khóa chi tiết ở dot2776 fakeflow lock).
    expect(cleanup).not.toMatch(/^\s*UPDATE\s/im);
    const seedUpdates = seed.match(/^UPDATE [^;]+;/gms) ?? [];
    expect(seedUpdates).toHaveLength(2);
    for (const u of seedUpdates) {
      expect(u).toContain('@mark');
      expect(u).toContain('@org');
    }
    // DELETE trong cleanup luôn kèm điều kiện dấu ZZFAKE139/@mark
    const deletes = cleanup.match(/DELETE FROM[^;]+;/gs) ?? [];
    expect(deletes.length).toBeGreaterThanOrEqual(9);
    for (const d of deletes) {
      expect(d).toMatch(/@mark|ZZFAKE139|13900000/);
    }
  });

  it('cleanup: chỉ drop bảng/cột còn dấu ZZFAKE139 và hết dòng thật', () => {
    for (const t of VENDOR_TABLES) {
      expect(cleanup).toContain(`DROP TABLE NewtouchHIS_Base.dbo.${t}`);
      expect(cleanup).toContain(`KEEP ${t}`);
    }
    expect(cleanup.match(/extended_properties/g)?.length).toBeGreaterThanOrEqual(7);
    expect(cleanup).toContain('DROP COLUMN zt');
    expect(cleanup).toContain('BEGIN TRANSACTION');
    expect(cleanup).toContain('COMMIT TRANSACTION');
  });

  it('verify: chỉ SELECT, mô phỏng query gốc từng flow', () => {
    expect(verify).not.toMatch(/INSERT|UPDATE|DELETE|DROP|CREATE|ALTER/i);
    for (const flow of [
      'A163 Registor',
      'A449 ChargeClassification',
      'Project Zb',
      'Project Mx',
      'StaffConsult',
      'Dzcf zt=1',
    ]) {
      expect(verify).toContain(flow);
    }
  });

  it('docs: residual IsRoot + không tự promote ghi thẳng', () => {
    expect(doc).toContain('IsRoot');
    expect(doc).toContain('không tự promote');
    expect(doc).toContain('Sys_GlobalConfig');
    expect(doc).toContain('ZZFAKE139 = 0');
  });
});
