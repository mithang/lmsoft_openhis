import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-223: trường bắt buộc form gốc .NET phải có trong config Next.js. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-223 trường bắt buộc EMR', () => {
  it('EntityForm có requiredFields và caller quy tắc/điều dưỡng áp dụng', () => {
    expect(read('src/components/EmrUi.tsx')).toContain('requiredFields');
    expect(read('src/components/EmrAdminViews145.tsx')).toContain("requiredFields={['bllx','rulesType','rulesDay','remark']}");
    expect(read('src/components/EmrNursingViews145.tsx')).toContain("requiredFields={['zyh','xm','rq','sj']}");
  });
});
