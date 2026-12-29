import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2139 partial-fix93 (verify133): guard truthy `!<bien>.ok` trên
 * envelope BFF (tên biến khác json? — json/j/aJson/rJson/pJson/regJson/
 * inhJson/res-envelope) ở web-base-web — ok:'false'/1 (truthy) từng qua guard
 * như thành công. Đối chiếu spec BFF: mọi endpoint client gọi đều là
 * /api/* nội bộ và mọi `ok:` trong src/app/api + src/lib đều là literal
 * true/false (không passthrough envelope upstream), nên guard chặt
 * `<bien>.ok !== true` đúng spec (mẫu dot-2138 !json?.ok).
 * !res.ok/!r.ok của fetch Response (boolean HTTP) giữ nguyên.
 */
describe('dot-2139 web-base-web envelope ok phải đúng true', () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
  // [file, biến envelope, tổng số `<bien>.ok !== true` trong file sau dot-2139]
  const files: [string, string, number][] = [
    ['src/components/ChargeFeeBrowse.tsx', 'json', 1],
    ['src/components/LoginForm.tsx', 'json', 1],
    ['src/components/ServerPagedBrowse.tsx', 'json', 1],
  ];

  it('không còn guard truthy !<bien>.ok, đủ số <bien>.ok !== true', () => {
    for (const [rel, v, n] of files) {
      const s = read(rel);
      expect(s, rel).not.toContain(`!${v}.ok`);
      expect(s, rel).not.toContain(`!${v}?.ok`);
      const pat = new RegExp(`${v.replace('?', '\\?')}` + '\\.ok !== true', 'g');
      expect(s.match(pat), rel).toHaveLength(n);
    }
    // dot-3409: DiagnoseLookup không còn guard tại chỗ từ dot-2183 —
    // envelope được kiểm fail-closed trong lib/diagnose-page.ts
    // (json.ok !== true đúng 1 chỗ), component chỉ dùng kết quả parse.
    const lookup = read('src/components/DiagnoseLookup.tsx');
    expect(lookup).not.toContain('!json.ok');
    expect(lookup).not.toContain('!json?.ok');
    expect(lookup).toContain('diagnosePageState(json, p, pageSize)');
    const diagnosePage = read('src/lib/diagnose-page.ts');
    expect(diagnosePage.match(/json\.ok !== true/g)).toHaveLength(1);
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
