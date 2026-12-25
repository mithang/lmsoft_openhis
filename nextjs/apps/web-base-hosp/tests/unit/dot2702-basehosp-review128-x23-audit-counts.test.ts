import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  auditCellDisplay,
  auditCodeDisplay,
  auditDateDisplay,
  auditDateTimeDisplay,
} from '@/lib/audit-display';

/**
 * dot-2702 (review128 slice6, X-23 audit-display fail-closed/counts).
 *
 * Planning: sau dot-2678/2690/2696 mọi bề mặt cột audit (5 chuyên
 * biệt + lưới BaseCrudClient 184 cấu hình) đã qua audit-display.
 * Quét residual trong chính lib: (1) auditCodeDisplay hiện nguyên
 * mã chứa bidi/zero-width/fullwidth/control/whitespace nội bộ —
 * '000000' giả mạo nhìn như mã thật khác identity (tiền lệ
 * alias-guard dot-2659: identity/FK dạng đó không thể tồn tại);
 * (2) ISO múi giờ quy về Asia/Ho_Chi_Minh vượt miền năm .NET
 * 0001-9999 hiện '01/01/10000' hoặc năm BC hiện như năm 1;
 * (3) offset ISO giờ tròn '+07' hợp lệ bị từ chối thành '—'
 * dù instant rõ ràng.
 * Review (senior tự approve): mã hỏng dạng trên -> '—' (tái dùng
 * isBadKeyText alias-guard + chặn bidi/fullwidth tại audit-display,
 * không sửa package chung); năm quy đổi ngoài 0001-9999 -> '—';
 * offset giờ tròn nhận như +07:00, offset hỏng vẫn '—'. Mã thật
 * (000000/xzadmin, gạch dưới/gạch ngang/chấm) và thời gian hợp lệ
 * giữ nguyên hiển thị. Counts tĩnh 184/39/68 + 41/8/19 khóa lại
 * khớp docs/x-coverage-denominators.md; inventory
 * test-deploy-matrix KHÔNG tự sửa (parent chốt khi merge).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(join(appRoot, dir), { withFileTypes: true })) {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) out.push(...walk(rel));
    else if (e.name.endsWith('.tsx') || e.name.endsWith('.ts')) out.push(rel);
  }
  return out;
}

describe('dot-2702 mã audit giả mạo fail-closed', () => {
  it('bidi/zero-width/fullwidth/control/whitespace nội bộ -> —', () => {
    expect(auditCodeDisplay('000000\u202e')).toBe('—');
    expect(auditCodeDisplay('\u2066000000\u2069')).toBe('—');
    expect(auditCodeDisplay('000\u200b000')).toBe('—');
    expect(auditCodeDisplay('００００００')).toBe('—');
    expect(auditCodeDisplay('admin\n000000')).toBe('—');
    expect(auditCodeDisplay('000 000')).toBe('—');
    expect(auditCodeDisplay('000,000')).toBe('—');
    expect(auditCodeDisplay('&nbsp;')).toBe('—');
    expect(auditCellDisplay('CreatorCode', 'xz\ufeffadmin')).toBe('—');
    expect(auditCellDisplay('lastModifierCode', 'a'.repeat(257))).toBe('—');
  });

  it('mã thật giữ nguyên', () => {
    expect(auditCodeDisplay('000000')).toBe('000000');
    expect(auditCodeDisplay(' xzadmin ')).toBe('xzadmin');
    expect(auditCodeDisplay('bs.nguyen_van-a')).toBe('bs.nguyen_van-a');
  });
});

describe('dot-2702 năm quy đổi múi giờ ngoài miền fail-closed', () => {
  it('vượt 9999 hoặc trước 0001 sau quy ICT -> —', () => {
    expect(auditDateTimeDisplay('9999-12-31T23:00:00-12:00')).toBe('—');
    expect(auditDateDisplay('9999-12-31T23:00:00-12:00')).toBe('—');
    expect(auditDateTimeDisplay('0001-01-01T00:00:00+14:00')).toBe('—');
    expect(auditDateDisplay('0001-01-01T00:00:00+14:00')).toBe('—');
  });

  it('biên trong miền vẫn hiện đúng', () => {
    expect(auditDateTimeDisplay('9999-12-31T10:00:00Z')).toBe(
      '31/12/9999 17:00:00',
    );
    expect(auditDateTimeDisplay('2026-12-01T01:00:00Z')).toBe(
      '01/12/2026 08:00:00',
    );
  });
});

describe('dot-2702 offset ISO giờ tròn', () => {
  it('+07/-05 nhận như +07:00/-05:00, hỏng vẫn —', () => {
    expect(auditDateTimeDisplay('2026-12-01T08:00:00+07')).toBe(
      '01/12/2026 08:00:00',
    );
    expect(auditDateTimeDisplay('2026-12-01T08:00:00-05')).toBe(
      '01/12/2026 20:00:00',
    );
    expect(auditDateTimeDisplay('2026-12-01T08:00:00+15')).toBe('—');
    expect(auditDateTimeDisplay('2026-12-01T08:00:00-13')).toBe('—');
  });
});

describe('dot-2702 counts tĩnh khớp docs X-23', () => {
  it('184 cấu hình cột audit (49/48/44/43), auditShape 39, 68 page', () => {
    const counts: Record<string, number> = {};
    for (const f of walk('src')) {
      for (const m of read(f).matchAll(
        /name: '(CreatorCode|CreateTime|LastModifierCode|LastModifyTime)'/g,
      )) {
        counts[m[1]] = (counts[m[1]] ?? 0) + 1;
      }
    }
    expect(counts).toEqual({
      CreateTime: 49,
      LastModifyTime: 48,
      CreatorCode: 44,
      LastModifierCode: 43,
    });
    expect(read('src/lib/base-api.ts').match(/\.\.\.auditShape/g)).toHaveLength(39);
    expect(walk('src/app').filter((f) => f.endsWith('/page.tsx'))).toHaveLength(68);
    const doc = read('docs/x-coverage-denominators.md');
    expect(doc).toContain('184 cấu hình cột audit (CreateTime 49, LastModifyTime 48,');
    expect(doc).toContain('41/68');
    expect(doc).toContain('dot-2702');
  });
});
