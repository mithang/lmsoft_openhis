import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-225: qx 1/2/0, zdlx 1/2, mjzbz 1/2 theo form gốc EMR. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-225 select EMR', () => {
  it('Field hỗ trợ options; qx/zdlx/mjzbz là select', () => {
    expect(read('src/components/EmrUi.tsx')).toContain('options?: { value: string; label: string }[]');
    const t = read('src/components/EmrAdminViews145.tsx');
    expect(t).toContain("{ value: '1', label: '1 — Cá nhân' }, { value: '2', label: '2 — Khoa' }, { value: '0', label: '0 — Toàn viện' }");
    expect(t).toContain("{ value: '1', label: '1 — Chẩn đoán Tây y' }");
    expect(t).toContain("{ value: '1', label: '1 — Ngoại trú' }, { value: '2', label: '2 — Cấp cứu' }");
    expect(t).toContain("const [qx, setQx] = useState('1')");
    expect(t).toContain("fieldOptions={{ mlqx:");
  });
});
