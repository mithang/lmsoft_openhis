import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-2065 (verify60 residual): web-sample placeholder '...' -> '…'. */
describe('dot-2065 web-sample placeholder ellipsis', () => {
  it('placeholder tìm kiếm dùng …', () => {
    const src = readFileSync(join(process.cwd(), 'src/app/page.tsx'), 'utf8');
    expect(src).toContain('placeholder="Tìm theo tên / mã / mã vần…"');
    expect(src).not.toContain('placeholder="Tìm theo tên / mã / mã vần..."');
  });
});
