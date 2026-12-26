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
 * dot-2739 (review135 slice1, X-23 audit-display/counts residual).
 *
 * Planning (senior tự approve, không đổi UI/UX/flow/nhãn/cột;
 * không trùng dot-2733 offset -00/NFKC/lẻ-giây-không-giây):
 * (a) mã audit homoglyph script khác (Cyrillic/Greek/Armenian/
 *     Cherokee nhìn như Latin: 'аdmin' chữ а Cyrillic) hiện
 *     nguyên như identity thật nhưng không khớp tài khoản nào
 *     -> '—'. Mã Latin/tiếng Việt/CJK legacy giữ nguyên.
 * (b) mã bắt đầu bằng combining mark (không ký tự nền) hiện
 *     dấu lơ lửng, không thể là identity -> '—'; dạng tổ hợp
 *     hợp lệ sau ký tự nền (le + dấu sắc) vẫn qua.
 * (c) ISO 8601/RFC 3339 chữ 't'/'z' thường hợp lệ bị từ chối
 *     oan thành '—' -> nhận như 'T'/'Z', ngày/giờ/offset hỏng
 *     vẫn fail-closed.
 * Counts tĩnh 184/39/68 + 41/8/19 khóa lại khớp
 * docs/x-coverage-denominators.md; inventory test-deploy-matrix
 * KHÔNG tự sửa (parent chốt khi merge).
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

describe('dot-2739 mã audit homoglyph script khác fail-closed', () => {
  it('Cyrillic/Greek/Armenian/Cherokee giả Latin -> —', () => {
    expect(auditCodeDisplay('\u0430dmin')).toBe('—'); // а Cyrillic
    expect(auditCodeDisplay('adm\u0456n')).toBe('—'); // і Cyrillic
    expect(auditCodeDisplay('\u0410DMIN')).toBe('—'); // А Cyrillic
    expect(auditCodeDisplay('admin\u03bf')).toBe('—'); // ο Greek
    expect(auditCodeDisplay('\u03c1oot')).toBe('—'); // ρ Greek
    expect(auditCodeDisplay('admin\u0585')).toBe('—'); // օ Armenian
    expect(auditCodeDisplay('\u13aadmin')).toBe('—'); // Ꭺ Cherokee
    expect(auditCellDisplay('LastModifierCode', '\u0430dmin')).toBe('—');
  });

  it('mã thật Latin/tiếng Việt/CJK giữ nguyên', () => {
    expect(auditCodeDisplay('000000')).toBe('000000');
    expect(auditCodeDisplay('xzadmin')).toBe('xzadmin');
    expect(auditCodeDisplay('lê.văn-a_1')).toBe('lê.văn-a_1');
    expect(auditCodeDisplay('le\u0301')).toBe('le\u0301');
  });
});

describe('dot-2739 mã audit combining mark không ký tự nền', () => {
  it('dấu tổ hợp đứng đầu/toàn dấu -> —', () => {
    expect(auditCodeDisplay('\u0301')).toBe('—');
    expect(auditCodeDisplay('\u0301\u0300')).toBe('—');
    expect(auditCodeDisplay('\u0301admin')).toBe('—');
    expect(auditCellDisplay('CreatorCode', '\u0301admin')).toBe('—');
  });
});

describe("dot-2739 ISO 't'/'z' thường hợp lệ", () => {
  it('naive t + zoned z quy đúng, hỏng vẫn —', () => {
    expect(auditDateTimeDisplay('2026-12-01t08:00:00')).toBe(
      '01/12/2026 08:00:00',
    );
    expect(auditDateDisplay('2026-12-01t08:00:00')).toBe('01/12/2026');
    expect(auditDateTimeDisplay('2026-12-01t01:00:00z')).toBe(
      '01/12/2026 08:00:00',
    );
    expect(auditDateTimeDisplay('2026-12-01T01:00:00z')).toBe(
      '01/12/2026 08:00:00',
    );
    expect(auditDateTimeDisplay('2026-12-01t08:00:00+07:00')).toBe(
      '01/12/2026 08:00:00',
    );
    expect(auditCellDisplay('CreateTime', '2026-12-01t01:00:00z')).toBe(
      '01/12/2026 08:00:00',
    );
    // Nửa đêm ICT qua z vẫn rút chỉ ngày; lẻ giây giữ giờ.
    expect(auditDateTimeDisplay('2026-11-30t17:00:00z')).toBe('01/12/2026');
    expect(auditDateTimeDisplay('2026-11-30t17:00:00.500z')).toBe(
      '01/12/2026 00:00:00',
    );
    expect(auditDateTimeDisplay('2026-02-30t08:00:00z')).toBe('—');
    expect(auditDateTimeDisplay('2026-12-01t25:00:00z')).toBe('—');
    expect(auditDateTimeDisplay('2026-12-01t08:00:00-00:00')).toBe('—');
    expect(auditDateTimeDisplay('2026-12-01x08:00:00z')).toBe('—');
  });
});

describe('dot-2739 counts tĩnh khớp docs X-23', () => {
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
    expect(doc).toContain('dot-2739');
  });
});
