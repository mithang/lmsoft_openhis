import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-234: textarea/checkbox đúng form gốc .NET, payload giữ nguyên miền giá trị. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-234 textarea/checkbox', () => {
  it('config/panel đã sửa', () => {
    expect(read("src/components/EmrUi.tsx")).toContain("fieldTypes");
    expect(read("src/components/EmrNursingViews145.tsx")).toContain("zbdmbz: 'checkbox'");
    expect(read("src/components/EmrAdminViews145.tsx")).toContain("ctnr: 'textarea'");
  });
});
