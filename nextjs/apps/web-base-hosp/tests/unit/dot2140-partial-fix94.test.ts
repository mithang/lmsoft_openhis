import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2140 partial-fix94 (verify134): guard duong truthy `<bien>.ok` /
 * `<bien>?.ok` tren envelope BFF o web-base-hosp — ok:'false'/1 (truthy) tung
 * qua guard nhu thanh cong (residual verify133 sau dot-2139 guard am).
 * Doi chieu spec BFF: moi endpoint client goi deu la /api/* noi bo va
 * moi `ok:` trong src/app/api + src/lib deu literal true/false (1.177
 * literal toan he, 0 passthrough bien, 0 NextResponse.json(bien)), nen
 * guard chat `<bien>.ok === true` dung spec. res.ok/r.ok cua fetch
 * Response (boolean HTTP) va local discriminated union giu nguyen;
 * Shell.tsx cam cham (residual Shell MRMS/MRQC cho parent).
 */
describe('dot-2140 web-base-hosp envelope ok phai dung true (guard duong)', () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
  // [file, bien envelope (ke ca ?. neu co), tong so `<bien>.ok === true` sau dot-2140]
  const files: [string, string, number][] = [
    // dot-2217: guard nhom thu phi chuyen vao chargeCategoriesOf (j.ok !== true),
    // load() dung json.ok !== true — ca hai deu chat, khong con === true.
    ['src/components/ChargeItemSearch.tsx', 'json', 0],
    ['src/components/ChargeItemSearch.tsx', 'j', 0],
    // dot-2473: guard chuyen vao lib/notice-send.ts (obj.ok !== true),
    ['src/components/NoticeSendForm.tsx', 'json?', 1], // dot-2559: guard chat json?.ok === true con o form
  ];

  it('khong con guard duong truthy <bien>.ok, du so === true', () => {
    for (const [rel, v, n] of files) {
      const s = read(rel);
      const esc = v.replace(/[.?]/g, '\\$&');
      // guard duong con sot: <bien>.ok khong theo sau === / !==
      expect(s.match(new RegExp(esc + '\\.ok(?!\\s*(?:===|!==))', 'g')), rel).toBeNull();
      expect(s.match(new RegExp(esc + '\\.ok === true', 'g')) ?? [], rel).toHaveLength(n);
    }
  });

  it('spec BFF: moi ok: trong api/lib la literal boolean', () => {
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
