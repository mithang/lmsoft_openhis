import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { STATUS_CODES } from '../../src/lib/staff-handbook';

const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

describe('dot-257 CJK giao diện', () => {
  it('sổ tay Sett và placeholder/ví dụ hiển thị không còn CJK', () => {
    expect(JSON.stringify(STATUS_CODES)).not.toMatch(CJK);
    const files = [
      ['web-cis', 'src/lib/rounding-list.ts'],
      ['web-emr', 'src/app/xem-y-lenh/page.tsx'],
      ['web-or', 'src/components/ChargeItemSearch.tsx'],
      ['web-mrqc', 'src/app/cay-benh-an/page.tsx'],
      ['web-mrqc', 'src/app/ho-so/xem-truoc/page.tsx'],
      ['web-mrqc', 'src/app/y-lenh/page.tsx'],
      ['web-base-hosp', 'src/components/ChargeItemSearch.tsx'],
      ['web-base-web', 'src/components/ChargeFeeBrowse.tsx'],
    ] as const;
    for (const [app, file] of files) {
      const src = readFileSync(join(process.cwd(), '..', app, file), 'utf8');
      const visible = src
        .split('\n')
        .filter((line) => !line.trim().startsWith('*') && !line.trim().startsWith('//'))
        .join('\n');
      expect(visible, `${app}/${file}`).not.toMatch(CJK);
    }
  });
});
