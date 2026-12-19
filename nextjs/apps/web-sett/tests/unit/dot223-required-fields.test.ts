import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-223: trường bắt buộc form gốc .NET phải có trong config Next.js. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-223 trường bắt buộc Sett', () => {
  it('BHYT/BH thương mại có zcs/sycs; thu ngân có zfje/xjzffs/fph', () => {
    // dot-1412: blh gốc chỉ là ô tra cứu lấy patId, backend FilingSubmit
    // không đọc/ghi blh — không còn field blh ở form submit hồ sơ.
    for (const f of ['zcs','sycs']) expect(read('src/app/bao-hiem-y-te/page.tsx')).toContain(`name: '${f}'`);
    for (const f of ['zfje','xjzffs','fph']) expect(read('src/app/thu-ngan-ngoai-tru/page.tsx')).toContain(`name: '${f}'`);
    expect(read('src/app/dang-ky-ngoai-tru/page.tsx')).toContain("name: 'brxz'");
    expect(read('src/app/he-thong/page.tsx')).toContain("name: 'Target'");
  });
});
