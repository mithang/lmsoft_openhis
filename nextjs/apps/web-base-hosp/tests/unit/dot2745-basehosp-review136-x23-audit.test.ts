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
 * dot-2745 (review136 slice1, X-23 audit-display residual).
 *
 * Planning (senior tự approve, không đổi UI/UX/flow/nhãn/cột;
 * không trùng dot-2739 homoglyph 4 script/combining đầu +
 * ISO t/z thường):
 * (a) mã audit chứa ký tự loại Other còn sót ngoài danh sách
 *     liệt kê của alias-guard/audit-display: format control
 *     Cf U+0600-0605/06DD/070F/0890-0891/08E2/110BD/
 *     13430-13438 (bidi/format vô hình), private-use
 *     U+E000/F8FF và unassigned U+0378 (không glyph chuẩn)
 *     hiện nguyên như identity thật nhưng không khớp tài
 *     khoản nào -> '—' qua \p{C} tổng quát thay vì liệt kê
 *     tiếp. Braille blank U+2800 (glyph trống) cũng -> '—'.
 * (b) homoglyph Coptic (ⲁ/ⲟ/ⲣ nhìn như a/o/p Latin) còn sót
 *     ngoài 4 script dot-2739 -> '—'; Latin/tiếng Việt/CJK
 *     legacy giữ nguyên.
 * (c) ISO 8601 lẻ giây dấu phẩy thập phân 'T08:00:00,500'
 *     (naive + zoned, dấu phẩy là dấu thập phân vi-VN) hợp lệ
 *     trước bị từ chối oan thành '—' -> nhận như dấu chấm,
 *     ngày/giờ/offset hỏng vẫn fail-closed.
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

describe('dot-2745 mã audit ký tự Other/format còn sót fail-closed', () => {
  it('format control Cf ngoài danh sách liệt kê -> —', () => {
    expect(auditCodeDisplay('admin\u0600')).toBe('—'); // Arabic number sign
    expect(auditCodeDisplay('\u0601admin')).toBe('—');
    expect(auditCodeDisplay('adm\u0605in')).toBe('—');
    expect(auditCodeDisplay('admin\u06dd')).toBe('—'); // end of ayah
    expect(auditCodeDisplay('admin\u070f')).toBe('—'); // Syriac abbrev mark
    expect(auditCodeDisplay('admin\u0890')).toBe('—');
    expect(auditCodeDisplay('admin\u0891')).toBe('—');
    expect(auditCodeDisplay('admin\u08e2')).toBe('—');
    expect(auditCodeDisplay('admin\u{110bd}')).toBe('—');
    expect(auditCodeDisplay('admin\u{13430}')).toBe('—'); // Egyptian format
    expect(auditCodeDisplay('admin\u{13438}')).toBe('—');
    expect(auditCellDisplay('CreatorCode', 'admin\u0600')).toBe('—');
  });

  it('private-use/unassigned/braille-blank không glyph chuẩn -> —', () => {
    expect(auditCodeDisplay('admin\ue000')).toBe('—');
    expect(auditCodeDisplay('\uf8ffadmin')).toBe('—');
    expect(auditCodeDisplay('admin\u0378')).toBe('—'); // unassigned
    expect(auditCodeDisplay('\u2800')).toBe('—'); // braille blank
    expect(auditCodeDisplay('admin\u2800')).toBe('—');
    expect(auditCellDisplay('LastModifierCode', 'admin\u2800')).toBe('—');
  });

  it('mã thật Latin/tiếng Việt/CJK giữ nguyên', () => {
    expect(auditCodeDisplay('000000')).toBe('000000');
    expect(auditCodeDisplay('xzadmin')).toBe('xzadmin');
    expect(auditCodeDisplay('lê.văn-a_1')).toBe('lê.văn-a_1');
    expect(auditCodeDisplay('le\u0301')).toBe('le\u0301');
    expect(auditCodeDisplay('张三')).toBe('张三');
  });
});

describe('dot-2745 mã audit homoglyph Coptic fail-closed', () => {
  it('Coptic giả Latin -> —', () => {
    expect(auditCodeDisplay('\u2c81dmin')).toBe('—'); // ⲁ như a
    expect(auditCodeDisplay('adm\u2c9fn')).toBe('—'); // ⲟ như o
    expect(auditCodeDisplay('\u2ca3oot')).toBe('—'); // ⲣ như p
    expect(auditCellDisplay('CreatorCode', '\u2c81dmin')).toBe('—');
  });
});

describe('dot-2745 ISO lẻ giây dấu phẩy thập phân hợp lệ', () => {
  it('naive + zoned dấu phẩy quy đúng, hỏng vẫn —', () => {
    expect(auditDateTimeDisplay('2026-12-01T08:00:00,500')).toBe(
      '01/12/2026 08:00:00',
    );
    expect(auditDateDisplay('2026-12-01T08:00:00,500')).toBe('01/12/2026');
    expect(auditDateTimeDisplay('2026-12-01T08:00,500')).toBe(
      '01/12/2026 08:00:00',
    );
    expect(auditDateTimeDisplay('2026-12-01T01:00:00,500Z')).toBe(
      '01/12/2026 08:00:00',
    );
    expect(auditDateTimeDisplay('2026-12-01T08:00:00,500+07:00')).toBe(
      '01/12/2026 08:00:00',
    );
    expect(auditCellDisplay('CreateTime', '2026-12-01T01:00:00,500Z')).toBe(
      '01/12/2026 08:00:00',
    );
    // Nửa đêm ICT lẻ giây khác 0 qua dấu phẩy vẫn giữ phần giờ.
    expect(auditDateTimeDisplay('2026-11-30T17:00:00,500Z')).toBe(
      '01/12/2026 00:00:00',
    );
    expect(auditDateTimeDisplay('2026-12-01T00:00:00,500')).toBe(
      '01/12/2026 00:00:00',
    );
    expect(auditDateTimeDisplay('2026-02-30T08:00:00,500Z')).toBe('—');
    expect(auditDateTimeDisplay('2026-12-01T25:00:00,500')).toBe('—');
    expect(auditDateTimeDisplay('2026-12-01T08:00:00,500-00:00')).toBe('—');
    expect(auditDateTimeDisplay('2026-12-01T08:00:00,500+15:00')).toBe('—');
    expect(auditDateTimeDisplay('2026-12-01T08:00:00,Z')).toBe('—');
    expect(auditDateTimeDisplay('2026-12-01T08:00:00,,500')).toBe('—');
  });
});

describe('dot-2745 counts tĩnh khớp docs X-23', () => {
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
    expect(doc).toContain('dot-2745');
  });
});
