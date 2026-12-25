import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2139 partial-fix93 (verify133): guard truthy `!<bien>.ok` trên
 * envelope BFF (tên biến khác json? — json/j/aJson/rJson/pJson/regJson/
 * inhJson/res-envelope) ở web-base-hosp — ok:'false'/1 (truthy) từng qua guard
 * như thành công. Đối chiếu spec BFF: mọi endpoint client gọi đều là
 * /api/* nội bộ và mọi `ok:` trong src/app/api + src/lib đều là literal
 * true/false (không passthrough envelope upstream), nên guard chặt
 * `<bien>.ok !== true` đúng spec (mẫu dot-2138 !json?.ok).
 * !res.ok/!r.ok của fetch Response (boolean HTTP) giữ nguyên.
 */
describe('dot-2139 web-base-hosp envelope ok phải đúng true', () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
  // [file, biến envelope, tổng số `<bien>.ok !== true` trong file sau dot-2139]
  const files: [string, string, number][] = [
    ['src/components/ChargeItemSearch.tsx', 'json', 1],
    // dot-2184: guard json.ok chuyển vào lib/diagnose-page.ts
    // (diagnosePageState), component còn 0 — vẫn cấm !json.ok.
    ['src/components/DiagnoseLookup.tsx', 'json', 0],
    ['src/components/LoginForm.tsx', 'json', 1],
    ['src/components/MaterialSearch.tsx', 'json', 1],
    ['src/components/MedicineSearch.tsx', 'json', 2],
    // dot-2473: guard chuyen vao lib/notice-center.ts (obj.ok !== true),
    ['src/components/NoticeCenter.tsx', 'json', 0],
    ['src/components/SupplierSearch.tsx', 'json', 1],
    ['src/components/SysDictionary.tsx', 'json', 1],
    ['src/components/WardBedClient.tsx', 'aJson', 1],
    ['src/components/WardBedClient.tsx', 'rJson', 1],
    ['src/components/WardBedClient.tsx', 'pJson', 1],
  ];

  it('không còn guard truthy !<bien>.ok, đủ số <bien>.ok !== true', () => {
    for (const [rel, v, n] of files) {
      const s = read(rel);
      expect(s, rel).not.toContain(`!${v}.ok`);
      expect(s, rel).not.toContain(`!${v}?.ok`);
      const pat = new RegExp(`${v.replace('?', '\\?')}` + '\\.ok !== true', 'g');
      expect(s.match(pat) ?? [], rel).toHaveLength(n);
    }
  });

  it('spec BFF: mọi ok: trong api/lib là literal boolean', () => {
    const walk = (dir: string): string[] =>
      readdirSync(join(process.cwd(), dir), { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.ts') ? [join(dir, e.name)] : [],
      );
    for (const rel of [...walk('src/app/api'), ...walk('src/lib')]) {
      for (const m of read(rel).matchAll(/\bok:\s*(?!boolean\s*[;,])([A-Za-z_$][\w$]*)/g)) {
        expect(['true', 'false'], `${rel}: ok: ${m[1]}`).toContain(m[1]);
      }
    }
  });
});
