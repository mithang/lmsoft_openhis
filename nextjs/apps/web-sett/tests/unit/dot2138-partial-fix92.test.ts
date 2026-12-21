import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2138 partial-fix92 (verify132): 28 guard `!json?.ok` truthy
 * ở web-sett — ok:'false'/1 (truthy) từng qua guard như thành công.
 * Đối chiếu spec BFF: mọi endpoint client gọi đều là /api/* nội bộ và
 * mọi `ok:` trong src/app/api + src/lib đều là literal true/false
 * (không passthrough envelope upstream), nên guard chặt
 * `json?.ok !== true` đúng spec, như CIS dot-1775/1792.
 */
describe('dot-2138 web-sett ok phải đúng true (28 chỗ)', () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
  // [file, tổng số `json?.ok !== true` trong file sau dot-2138]
  const files: [string, number][] = [
    ['src/components/AdminOpsDashboard.tsx', 1],
    ['src/components/BillUnpaidLookup.tsx', 2],
    ['src/components/CashierDesk.tsx', 1],
    ['src/components/ChangePasswordForm.tsx', 1],
    ['src/components/ChargeItemCatalog.tsx', 1],
    ['src/components/DepartmentCatalog.tsx', 1],
    ['src/components/DeptWaitingBoard.tsx', 1],
    ['src/components/DischargeList.tsx', 1],
    ['src/components/DoctorSchedule.tsx', 1],
    ['src/components/DrugUsageDictionary.tsx', 3],
    ['src/components/InHosList.tsx', 1],
    ['src/components/ItemizedStatement.tsx', 4],
    ['src/components/LisReportSearch.tsx', 2],
    ['src/components/LoginForm.tsx', 1],
    ['src/components/OpsDashboard.tsx', 1],
    ['src/components/OrderSearch.tsx', 1],
    ['src/components/PatientLookup.tsx', 2],
    ['src/components/QueueBoard.tsx', 1],
    ['src/components/ShiftHandoverBoard.tsx', 2],
  ];

  it('không còn guard truthy !json?.ok, đủ số json?.ok !== true', () => {
    for (const [rel, n] of files) {
      const s = read(rel);
      expect(s, rel).not.toContain('!json?.ok');
      expect(s.match(/json\?\.ok !== true/g), rel).toHaveLength(n);
    }
  });

  it('spec BFF: mọi ok: trong api/lib là literal boolean', () => {
    const walk = (dir: string): string[] =>
      readdirSync(join(process.cwd(), dir), { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.ts') ? [join(dir, e.name)] : [],
      );
    for (const rel of [...walk('src/app/api'), ...walk('src/lib')]) {
      for (const m of read(rel).matchAll(/\bok:\s*([A-Za-z_$][\w$]*)/g)) {
        expect(['true', 'false'], `${rel}: ok: ${m[1]}`).toContain(m[1]);
      }
    }
  });
});
