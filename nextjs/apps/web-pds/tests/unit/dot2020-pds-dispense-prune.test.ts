import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2020 — GET /api/pds/dispense trùng đường đọc WaitingDispenseMedicineQuery
 * và 0 caller UI (UI gọi POST /api/pds/outpatient-pharmacy dot-163) đã gỡ;
 * ghi Updatefyzt vẫn chờ quyết F-API-01, không mở ở vòng này.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2020 PDS gỡ BFF dispense trùng', () => {
  it('route trùng không còn, đường outpatient-pharmacy thật giữ nguyên', () => {
    expect(existsSync(join(process.cwd(), 'src/app/api/pds/dispense/route.ts'))).toBe(false);
    expect(src('src/components/OutpatientPharmacyClient.tsx')).toContain("fetch('/api/pds/outpatient-pharmacy'");
    expect(src('src/components/OutpatientPharmacyClient.tsx')).toContain('WaitingDispenseMedicineQuery');
    expect(src('src/lib/outpatient-pharmacy.ts')).toContain("'WaitingDispenseMedicineQuery'");
    expect(src('tests/e2e/pds.spec.ts')).not.toContain("page.request.get('/api/pds/dispense");
  });
});
