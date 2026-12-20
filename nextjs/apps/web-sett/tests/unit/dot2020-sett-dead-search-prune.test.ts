import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2020 — 3 search component Sett chết (0 importer trong src/tests,
 * trang thật đã là SettParityPanel dot-154 / QueueBoard / InHosList /
 * AdminOpsDashboard) đã gỡ; BFF registration/in-hos-patients/reg-record
 * vẫn sống vì caller thật khác còn dùng.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2020 Sett gỡ search component chết', () => {
  it('3 component chết không còn, trang parity thật giữ nguyên', () => {
    for (const f of ['InHosPatientSearch', 'RegRecordSearch', 'RegistrationSearch']) {
      expect(existsSync(join(process.cwd(), `src/components/${f}.tsx`)), f).toBe(false);
    }
    expect(src('src/app/dang-ky-ngoai-tru/page.tsx')).toContain('SettParityPanel');
    expect(src('src/app/nhap-vien/page.tsx')).toContain('SettParityPanel');
    expect(src('src/components/QueueBoard.tsx')).toContain('/api/sett/registration?');
    expect(src('src/components/InHosList.tsx')).toContain('/api/sett/in-hos-patients');
    expect(src('src/components/AdminOpsDashboard.tsx')).toContain('/api/sett/reg-record?kh=10000');
  });
});
