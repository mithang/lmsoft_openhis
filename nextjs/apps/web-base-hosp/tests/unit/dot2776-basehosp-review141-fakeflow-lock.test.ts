import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { mxFromRows } from '@/app/to-chuc/du-an/project-mx';
import { validateRegistorSubmit } from '@/lib/registor-submit';

/**
 * dot-2776 (review141 slice1, respawn dot-2773 r140 slice4): khóa sửa
 * 2 defect giá trị seed ZZFAKE139 — D1 AuthorizedPeriod=12 ngoài miền
 * EnumAuthorizedPeriod gốc 0–3 (nhãn lưới trống, sửa-lưu bị chặn),
 * D2 sys_kmglmx xmdm='ZZFAKE139' không phải id nguyên dương sfxmId/
 * ypId (GetXmandYp lỗi convert 245, mxFromRows MALFORMED, xóa Mx
 * 400). Sửa seed cho khớp miền gốc, KHÔNG nới validator/parser
 * fail-closed. 2 UPDATE sửa-chỉ-dòng-fake cho dòng đã seed trong demo
 * DB (seed idempotent EXISTS không tự sửa giá trị cũ); mọi UPDATE
 * trong seed phải scoped @mark + @org. Script SQL không chạy trong
 * test (không DB ghi — parent chạy seed khi merge).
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

function fakeEntity(period: number): Record<string, unknown> {
  return {
    entity: {
      RegCode: 'ZZFAKE139',
      RegName: 'ZZFAKE139 Dang ky truy cap gia (demo)',
      py: 'ZZFAKE139',
      AuthorizedLev: 1,
      AuthorizedPeriod: period,
      zt: '1',
      px: 9999,
    },
  };
}

describe('dot2776 fake-flow ZZFAKE139 D1/D2 lock', () => {
  it('D1: seed Registor AuthorizedPeriod thuộc miền enum gốc 0–3 (=3 Năm)', () => {
    const insert = seed.match(
      /INSERT INTO NewtouchHIS_Base\.dbo\.xt_accessregistor[\s\S]*?;/,
    )?.[0];
    expect(insert).toBeDefined();
    // VALUES (... @mark, 1, <period>, ...) — AuthorizedLev=1, period kế tiếp
    const m = insert!.match(/@mark,\s*1,\s*(\d+),/);
    expect(m).not.toBeNull();
    expect([0, 1, 2, 3]).toContain(Number(m![1]));
    expect(Number(m![1])).toBe(3);
  });

  it('D2: seed Mx xmdm là sentinel nguyên dương 139139139, không phải @mark', () => {
    expect(seed).toContain("xmdm = '139139139'");
    expect(seed).toContain("VALUES (@mark, '139139139', @now, @mark, @org, 1)");
    expect(seed).not.toContain('WHERE kmdm = @mark AND xmdm = @mark AND OrganizeId = @org)\n    INSERT');
    // sentinel nguyên dương int32 như mxFromRows/validator Mx yêu cầu
    expect(Number.isInteger(Number('139139139'))).toBe(true);
    expect(Number('139139139')).toBeGreaterThan(0);
    expect(Number('139139139')).toBeLessThanOrEqual(2147483647);
  });

  it('seed: đúng 2 UPDATE sửa-chỉ-dòng-fake, mọi UPDATE scoped @mark+@org', () => {
    const updates = seed.match(/^UPDATE [^;]+;/gms) ?? [];
    expect(updates).toHaveLength(2);
    for (const u of updates) {
      expect(u).toContain('@mark');
      expect(u).toContain('@org');
    }
    expect(seed).toContain(
      'UPDATE NewtouchHIS_Base.dbo.xt_accessregistor\n    SET AuthorizedPeriod = 3\n    WHERE RegCode = @mark AND OrganizeId = @org\n      AND AuthorizedPeriod NOT IN (0, 1, 2, 3);',
    );
    expect(seed).toContain(
      "UPDATE NewtouchHIS_Base.dbo.sys_kmglmx\n    SET xmdm = '139139139'\n    WHERE kmdm = @mark AND xmdm = @mark AND OrganizeId = @org;",
    );
    // UPDATE nằm trong transaction seed (trước COMMIT)
    expect(seed.indexOf('UPDATE NewtouchHIS_Base.dbo.xt_accessregistor')).toBeLessThan(
      seed.indexOf('COMMIT TRANSACTION'),
    );
    expect(seed.indexOf('UPDATE NewtouchHIS_Base.dbo.sys_kmglmx')).toBeLessThan(
      seed.indexOf('COMMIT TRANSACTION'),
    );
  });

  it('cleanup: xóa được dòng Mx sentinel + Registor (không lọc xmdm/period)', () => {
    expect(cleanup).toContain(
      'DELETE FROM NewtouchHIS_Base.dbo.sys_kmglmx\n    WHERE kmdm = @mark AND CreatorCode = @mark;',
    );
    expect(cleanup).toContain(
      'DELETE FROM NewtouchHIS_Base.dbo.xt_accessregistor\n    WHERE RegCode = @mark AND CreatorCode = @mark;',
    );
  });

  it('verify: assert đọc period 0–3 + xmdm nguyên, vẫn chỉ SELECT', () => {
    expect(verify).not.toMatch(/INSERT|UPDATE|DELETE|DROP|CREATE|ALTER/i);
    expect(verify).toContain('AuthorizedLev, AuthorizedPeriod');
    expect(verify).toContain('AuthorizedPeriod IN (0, 1, 2, 3)');
    expect(verify).toContain('TRY_CAST(xmdm AS int) IS NOT NULL');
  });

  it('parser thật: mxFromRows nhận dòng fake sentinel, chặn xmdm chữ cũ', () => {
    const mx = mxFromRows(
      [
        {
          kmdm: 'ZZFAKE139',
          xmdm: '139139139',
          zt: 1,
          CreatorCode: 'ZZFAKE139',
          CreateTime: '2026-12-26T00:00:00',
        },
      ],
      'ZZFAKE139',
    );
    expect(mx).toHaveLength(1);
    expect(mx[0].xmdm).toBe('139139139');
    expect(() =>
      mxFromRows(
        [{ kmdm: 'ZZFAKE139', xmdm: 'ZZFAKE139', zt: 1, CreatorCode: 'ZZFAKE139' }],
        'ZZFAKE139',
      ),
    ).toThrow();
  });

  it('validator thật: nhận entity fake period=3, vẫn chặn 12 (không nới)', () => {
    expect(validateRegistorSubmit(fakeEntity(3))).toBeNull();
    expect(validateRegistorSubmit(fakeEntity(12))).not.toBeNull();
  });

  it('docs: ghi D1/D2 + sentinel + không nới validator + residual Consult', () => {
    expect(doc).toContain('139139139');
    expect(doc).toContain('AuthorizedPeriod');
    expect(doc).toContain('không nới validator');
    expect(doc).toContain('Sys_StaffConsult');
  });
});
