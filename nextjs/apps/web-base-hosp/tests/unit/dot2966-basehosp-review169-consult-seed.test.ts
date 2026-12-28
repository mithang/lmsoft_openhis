import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2966 (review169 slice1, web-base-hosp): seed ZZFAKE169 chuyen
 * gia Consult de do checkbox. KS01 co 0 chuyen gia zrys/fzrys tren
 * demo DB (kiem chung read-only 2026-12-28) nen panel chuyen gia
 * rong, checkbox consult-expert-check-<gh> khong do live duoc.
 * Senior tu approve: 2 staff ZZFAKE169A/B khoa KS01 noi duty that
 * zrys/fzrys (tai dung catalog, khong tao duty), khong Sys_User/
 * mat khau, khong tao phong xt_zs; py=gh de phong checker tao
 * (zsCode=py+'ZJZS' goc) nam dung pham vi cleanup. Test nay khoa
 * tinh chat an toan cua 3 SQL (guard, idempotent, chi cham dong
 * ZZFAKE169, counts truoc/sau) + tien dieu kien UI checkbox theo gh.
 * Bang chung chay seed that nam trong report slice1 r169, khong
 * suy tu test tinh nay.
 */
const root = join(__dirname, '..', '..');
const seed = readFileSync(
  join(root, 'scripts/fake-seed/seed-zzfake169-consult.sql'),
  'utf8',
);
const verify = readFileSync(
  join(root, 'scripts/fake-seed/verify-zzfake169-consult.sql'),
  'utf8',
);
const cleanup = readFileSync(
  join(root, 'scripts/fake-seed/cleanup-zzfake169-consult.sql'),
  'utf8',
);
const consultClient = readFileSync(
  join(root, 'src/app/he-thong/tu-van/ConsultClient.tsx'),
  'utf8',
);
const consultLib = readFileSync(
  join(root, 'src/app/he-thong/tu-van/consult.ts'),
  'utf8',
);

describe('dot2966 review169 slice1 seed ZZFAKE169 consult', () => {
  it('seed dung 2 staff fake KS01 zrys/fzrys, gh sach cho checkbox/csv', () => {
    for (const gh of ['ZZFAKE169A', 'ZZFAKE169B']) {
      expect(seed).toContain(`'${gh}'`);
      // expertsFromRows cam khoang trang/phay trong gh, buildExpertPayload noi csv.
      expect(gh).not.toMatch(/[\s,]/);
      expect(gh.length).toBeLessThanOrEqual(20); // Sys_Staff.gh varchar(20)
    }
    expect(seed).toContain("'ZZFAKE169 Bac si tu van A (demo)'");
    expect(seed).toContain("'ZZFAKE169 Bac si tu van B (demo)'");
    expect(seed).toContain("DECLARE @dept varchar(20) = 'KS01'");
    expect(seed).toContain("'zrys'");
    expect(seed).toContain("'fzrys'");
    // py = gh de zsCode phong fake = ZZFAKE169AZJZS/BZJZS, cleanup don duoc.
    expect(cleanup).toContain("'ZZFAKE169AZJZS'");
    expect(cleanup).toContain("'ZZFAKE169BZJZS'");
    // UI checkbox locate theo gh (dot-2964), seed cap dung gh do.
    expect(consultClient).toContain(
      'data-testid={`consult-expert-check-${expert.gh}`}',
    );
    expect(consultLib).toContain('/[\\s,]/.test(gh)');
  });

  it('guard fail-closed + idempotent + 1 transaction, counts truoc/sau', () => {
    expect(seed).toContain('SET XACT_ABORT ON');
    expect(seed).toContain('BEGIN TRANSACTION');
    expect(seed).toContain('COMMIT TRANSACTION');
    // Org demo + khoa + duty that dung 1 dong moi loai, trung dong la thi dung.
    expect(seed).toContain("Code = 'DY'");
    expect(seed).toContain('THROW 51690');
    expect(seed).toContain('THROW 51691');
    expect(seed).toContain('THROW 51692');
    expect(seed).toContain('THROW 51693');
    expect(seed).toContain('THROW 51695');
    // Insert chi khi chua co (chay lai khong nhan doi).
    expect(seed).toContain(
      'IF NOT EXISTS (SELECT 1 FROM dbo.Sys_Staff WHERE Id = @staffA)',
    );
    expect(seed).toContain(
      'IF NOT EXISTS (SELECT 1 FROM dbo.Sys_StaffDuty WHERE Id = @linkA)',
    );
    expect(seed).toContain("'BEFORE' AS phase");
    expect(seed).toContain("'AFTER' AS phase");
    expect(seed).toContain('expert_KS01_goc');
  });

  it('khong tai khoan/mat khau/phong, khong cham duty that hay dong that', () => {
    for (const sql of [seed, cleanup]) {
      expect(sql).not.toMatch(/INSERT INTO dbo\.Sys_User/);
      expect(sql).not.toMatch(/INSERT INTO dbo\.Sys_Duty/);
      expect(sql).not.toMatch(/DELETE FROM dbo\.Sys_Duty/);
      expect(sql).not.toMatch(/UPDATE dbo\.Sys_Duty/);
      expect(sql.toLowerCase()).not.toContain('password');
    }
    expect(seed).not.toMatch(/INSERT INTO dbo\.xt_zs/);
    // Moi UPDATE/DELETE deu loc CreatorCode=@mark (dong cua seed).
    expect(seed).toContain('WHERE Id IN (@staffA, @staffB) AND CreatorCode = @mark');
    expect(seed).toContain('WHERE Id IN (@linkA, @linkB) AND CreatorCode = @mark');
    expect(cleanup).toContain('WHERE Id IN (@linkA, @linkB) AND CreatorCode = @mark');
    expect(cleanup).toContain('AND gh IN (\'ZZFAKE169A\', \'ZZFAKE169B\')');
  });

  it('verify mo phong query goc + doi chung am + khong tai khoan', () => {
    expect(verify).toContain("b.Code = 'zrys' OR b.Code = 'fzrys'");
    expect(verify).toContain("c.DepartmentCode = 'KS01'");
    expect(verify).toContain('expert_fake169_ngoai_KS01');
    expect(verify).toContain('user_staff_fake169');
    expect(verify).toContain('xt_zs_fake169');
    // Verify chi doc.
    expect(verify).not.toMatch(/\b(INSERT|UPDATE|DELETE|DROP|ALTER)\b/);
  });

  it('cleanup dao nguoc dung thu tu va no-op khi da don', () => {
    const roomAt = cleanup.indexOf('DELETE FROM dbo.xt_zs');
    const linkAt = cleanup.indexOf('DELETE FROM dbo.Sys_StaffDuty');
    const staffAt = cleanup.indexOf('DELETE FROM dbo.Sys_Staff\n');
    expect(roomAt).toBeGreaterThanOrEqual(0);
    expect(linkAt).toBeGreaterThan(roomAt);
    expect(staffAt).toBeGreaterThan(linkAt);
    expect(cleanup).toContain("'BEFORE' AS phase");
    expect(cleanup).toContain("'AFTER' AS phase");
    expect(cleanup).toContain('BEGIN TRANSACTION');
  });
});
