import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BLOCKED_INTEGRATIONS } from '@/lib/blocked';

// dot-2010: BlockedActionForm Sett chết (0 importer — mọi panel chặn thật
// dùng BlockedPanel/catalog trực tiếp) đã gỡ; catalog chặn thật giữ nguyên.
describe('dot-2010 Sett dead form prune', () => {
  it('BlockedActionForm đã gỡ và không còn importer nào', () => {
    expect(existsSync(join(process.cwd(), 'src/components/BlockedActionForm.tsx'))).toBe(false);
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
      );
    for (const f of walk(join(process.cwd(), 'src')).filter((f) => /\.tsx?$/.test(f))) {
      expect(readFileSync(f, 'utf-8')).not.toContain('BlockedActionForm');
    }
  });

  it('catalog chặn thật Sett giữ nguyên (giường/hạn thuốc/ghi tiền chờ quyết)', () => {
    const ids = BLOCKED_INTEGRATIONS.map((b) => b.id);
    for (const id of ['bed-occupancy-pct', 'drug-expiry', 'sett-write', 'sett-booking', 'sett-register']) {
      expect(ids).toContain(id);
    }
  });
});
