import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-225: Target menu select 6 giá trị theo SysModule/Form gốc SSO. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-225 select SSO', () => {
  it('menu-target là select expand/iframe/open/blank/subpage/toplocation', () => {
    const t = read('src/app/quan-tri/menu/MenuWriteClient.tsx');
    expect(t).toContain('<select data-testid="menu-target"');
    for (const v of ['expand', 'iframe', 'open', 'blank', 'subpage', 'toplocation']) {
      expect(t).toContain(`<option value="${v}">`);
    }
    expect(t).not.toContain('placeholder="expand / iframe..."');
  });
});
