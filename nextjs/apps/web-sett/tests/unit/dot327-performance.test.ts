import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const apps = join(process.cwd(), '..');
const read = (p: string) => readFileSync(join(apps, p), 'utf8');
const count = (s: string, needle: string) => s.split(needle).length - 1;

describe('dot-327 hiệu năng trang chủ', () => {
  it('EMR tải danh mục và bệnh nhân trong một đợt song song', () => {
    const page = read('web-emr/src/app/page.tsx');
    expect(count(page, 'await Promise.allSettled([')).toBe(1);
    expect(page).toContain('appsRes, patRes, myPatRes]');
    expect(page).toContain("getPatList({ page: 1, rows: 10, type: '1' }, emrCtx)");
    expect(page).toContain('getMyPatients({ page: 1, rows: 1 }, emrCtx)');
  });

  it('OR tải danh mục và lịch mổ trong một đợt song song', () => {
    const page = read('web-or/src/app/page.tsx');
    expect(count(page, 'await Promise.allSettled([')).toBe(1);
    expect(page).toContain('appsRes, patRes, arrangeRes]');
    expect(page).toContain("'/api/ORPatient/ORPatList'");
    expect(page).toContain("'/api/OpArrangement/GetGridList'");
  });
});
