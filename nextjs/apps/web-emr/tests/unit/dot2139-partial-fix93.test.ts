import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2139 partial-fix93 (verify133): guard truthy `!<bien>.ok` trên
 * envelope BFF (tên biến khác json? — json/j/aJson/rJson/pJson/regJson/
 * inhJson/res-envelope) ở web-emr — ok:'false'/1 (truthy) từng qua guard
 * như thành công. Đối chiếu spec BFF: mọi endpoint client gọi đều là
 * /api/* nội bộ và mọi `ok:` trong src/app/api + src/lib đều là literal
 * true/false (không passthrough envelope upstream), nên guard chặt
 * `<bien>.ok !== true` đúng spec (mẫu dot-2138 !json?.ok).
 * !res.ok/!r.ok của fetch Response (boolean HTTP) giữ nguyên.
 */
describe('dot-2139 web-emr envelope ok phải đúng true', () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
  // [file, biến envelope, tổng số `<bien>.ok !== true` trong file sau dot-2139]
  const files: [string, string, number][] = [
    // dot-2209: count stale sẵn ở base 50929c56f (dot-2204 chuyển
    // DoctorAdviceView sang parseSrlSclResp) — thực tế 0, guard
    // !json.ok vẫn kiểm ở dưới.
    ['src/components/DoctorAdviceView.tsx', 'json', 0],
    ['src/components/EmrAdminViews145.tsx', 'j', 4],
    ['src/components/LoginForm.tsx', 'json', 1],
    ['src/components/EmrRecordViews.tsx', 'res?', 1],
    ['src/components/EmrUi.tsx', 'res', 1],
    // dot-2209: PatientInsuranceFeeView chuyển sang parsed.ok !== true
    // (parsePatientInsuranceFeeResp); dot-2211 fee view cũng sang
    // parsed.ok !== true (parsePatientFeeResp) — còn 0 res.ok !== true.
    ['src/components/PatientFeeViews.tsx', 'res', 0],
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
      for (const m of read(rel).matchAll(/\bok:\s*([A-Za-z_$][\w$]*)/g)) {
        expect(['true', 'false'], `${rel}: ok: ${m[1]}`).toContain(m[1]);
      }
    }
  });
});
