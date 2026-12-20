import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
describe('dot-2057 formatter guard SSO', () => {
  it('SysLog text guard bool/object/Infinity -> —, hết JSON thô', () => {
    const s = read('src/app/quan-tri/nhat-ky/SysLogClient.tsx');
    expect(s).not.toContain('JSON.stringify(v)');
    expect(s).toContain("typeof v === 'boolean' || typeof v === 'object') return '—'");
    expect(s).toContain('(Infinity|NaN)');
  });
});
