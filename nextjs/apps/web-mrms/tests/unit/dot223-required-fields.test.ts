import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-223: trường bắt buộc form gốc .NET phải có trong config Next.js. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-223 trường bắt buộc MRMS', () => {
  it('ParityWriteForm chặn required; mapping JBMC/diagCode đúng DTO', () => {
    const t = read('src/components/MrmsParity.tsx');
    expect(t).toContain('required?: boolean');
    expect(t).toContain('JBMC: v.zdmc');
    // dot-1980: assertion cũ 'Code: v.diagCode' stale từ trước dot-1325.
    // Gốc MainEdit.cshtml SubmitZdList gửi hằng "Code": "DiagnosticSave";
    // backend ParityDtos nhận field diagCode -> diagCode: 'DiagnosticSave'
    // (dot1325 test cũng assert đúng hằng này + not diagCode: v.diagCode).
    expect(t).toContain("diagCode: 'DiagnosticSave'");
    expect(t).not.toContain('diagCode: v.diagCode');
  });
});
