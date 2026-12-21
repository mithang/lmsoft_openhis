import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2140 partial-fix94 (verify134): guard duong truthy `<bien>.ok` /
 * `<bien>?.ok` tren envelope BFF o web-emr — ok:'false'/1 (truthy) tung
 * qua guard nhu thanh cong (residual verify133 sau dot-2139 guard am).
 * Doi chieu spec BFF: moi endpoint client goi deu la /api/* noi bo va
 * moi `ok:` trong src/app/api + src/lib deu literal true/false (1.177
 * literal toan he, 0 passthrough bien, 0 NextResponse.json(bien)), nen
 * guard chat `<bien>.ok === true` dung spec. res.ok/r.ok cua fetch
 * Response (boolean HTTP) va local discriminated union giu nguyen;
 * Shell.tsx cam cham (residual Shell MRMS/MRQC cho parent).
 */
describe('dot-2140 web-emr envelope ok phai dung true (guard duong)', () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
  // [file, bien envelope (ke ca ?. neu co), tong so `<bien>.ok === true` sau dot-2140]
  const files: [string, string, number][] = [
    ['src/components/EmrAdminViews145.tsx', 'r', 4],
    ['src/components/EmrAdminViews145.tsx', 'j', 1],
    // dot-2209: count stale sẵn ở base 50929c56f — thực tế 2.
    ['src/components/EmrNursingViews145.tsx', 'j', 2],
    ['src/components/EmrNursingViews145.tsx', 'r', 2],
    ['src/components/EmrRecordViews.tsx', 'res?', 1],
    ['src/components/EmrRecordViews145.tsx', 'j', 6],
    ['src/components/EmrRecordViews145.tsx', 'res', 2],
    ['src/components/EmrRecordViews145.tsx', 'r', 2],
    ['src/components/EmrUi.tsx', 'res', 1],
    ['src/components/EmrUi.tsx', 'res?', 1],
    // dot-2209: PatientInsuranceFeeView chuyển sang parsed?.ok === true
    // (parsePatientInsuranceFeeResp); dot-2211 fee view cũng sang
    // parsed?.ok === true (parsePatientFeeResp) — còn 0 res?.ok === true.
    ['src/components/PatientFeeViews.tsx', 'res?', 0],
    ['src/components/PrintDataView.tsx', 'inpat.res?', 1],
    ['src/components/SysStaffClient.tsx', 'res?', 1],
  ];

  it('khong con guard duong truthy <bien>.ok, du so === true', () => {
    for (const [rel, v, n] of files) {
      const s = read(rel);
      const esc = v.replace(/[.?]/g, '\\$&');
      // guard duong con sot: <bien>.ok khong theo sau === / !==
      expect(s.match(new RegExp(esc + '\\.ok(?!\\s*(?:===|!==))', 'g')), rel).toBeNull();
      // dot-2211: count 0 (PatientFeeViews) -> match null, coalesce như dot-2139.
      expect(s.match(new RegExp(esc + '\\.ok === true', 'g')) ?? [], rel).toHaveLength(n);
    }
  });

  it('spec BFF: moi ok: trong api/lib la literal boolean', () => {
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
