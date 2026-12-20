import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BLOCKED_INTEGRATIONS, findBlocked } from '@/lib/blocked';

/**
 * dot-2001 (verify27 #4, base V2.2 a718059fa): gỡ stub BFF
 * `cis/sett-query` 503 chết (grep caller src = 0, chỉ comment/test cũ)
 * + entry `cis-sett` trong lib/blocked.ts. Panel F-API-01 ở trang chủ
 * và /hang-doi là props cứng, không qua entry này — giữ nguyên, không
 * giả vờ 5 action Sett.API đã mở. Không chạm Shell/HO71.
 */
const app = process.cwd();
const src = (rel: string) => readFileSync(join(app, 'src', rel), 'utf8');

describe('dot-2001 sett-query stub + cis-sett entry đã gỡ', () => {
  it('route sett-query không còn, entry cis-sett không còn', () => {
    expect(existsSync(join(app, 'src/app/api/cis/sett-query/route.ts'))).toBe(false);
    expect(findBlocked('cis-sett')).toBeUndefined();
    expect(BLOCKED_INTEGRATIONS.some((b) => b.id === 'cis-sett')).toBe(false);
    expect(src('lib/blocked.ts')).not.toContain('SETT_UNLOCK');
  });

  it('panel F-API-01 trang chủ + hàng đợi giữ nguyên', () => {
    expect(src('app/page.tsx')).toContain('quyết F-API-01');
    expect(src('app/hang-doi/page.tsx')).toContain('quyết F-API-01');
    expect(src('app/hang-doi/page.tsx')).toContain('BlockedActionForm');
  });
});
