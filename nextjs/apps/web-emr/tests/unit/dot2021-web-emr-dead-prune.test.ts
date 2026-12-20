import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BLOCKED_INTEGRATIONS } from '@/lib/blocked';

// dot-2021: component chết 0 importer (trang thật đã dùng parity grid /
// BlockedPanel trực tiếp; header cũ còn ghi BLOCKED-NO-API sai trạng thái)
// đã gỡ, tiền lệ dot-2009/2010. Route BFF thật + catalog chặn thật giữ nguyên.
const DEAD_FILES = ['src/components/BlockedActionForm.tsx', 'src/components/PatientSearch.tsx', 'src/components/BridgePanel.tsx', 'src/lib/emr-bridge.ts'];
const DEAD_NAMES = ['BlockedActionForm', 'PatientSearch', 'BridgePanel', 'emr-bridge'];

describe('dot-2021 web-emr dead component prune', () => {
  it('file chết đã gỡ và không còn tham chiếu trong src', () => {
    for (const f of DEAD_FILES) expect(existsSync(join(process.cwd(), f)), f).toBe(false);
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
      );
    for (const f of walk(join(process.cwd(), 'src')).filter((f) => /\.tsx?$/.test(f))) {
      const text = readFileSync(f, 'utf-8');
      for (const n of DEAD_NAMES) expect(text, `${f} còn ${n}`).not.toContain(n);
    }
  });

  it('catalog chặn thật giữ nguyên', () => {
    expect(BLOCKED_INTEGRATIONS.map((b) => b.id)).toEqual(['emr-template', 'emr-dcsoft', 'emr-default', 'emr-tocs']);
  });
});
