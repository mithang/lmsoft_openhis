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
 * dot-2751 (review137 slice1, X-23 audit-display residual).
 *
 * Planning (senior tự approve, không đổi UI/UX/flow/nhãn/cột;
 * không trùng dot-2745 Other/Coptic/braille-blank + ISO
 * decimal-comma):
 * (a) mã audit chứa dấu phân cách giả mạo còn sót: gạch
 *     U+2010/2012-2015 + minus U+2212 nhìn như '-', chấm
 *     U+3002 + chấm giữa U+00B7/0387/2027/22C5 nhìn như '.',
 *     slash U+2044/2215 + backslash U+29F5, gạch dưới
 *     U+02CD — hiện nguyên như mã thật nhưng không khớp tài
 *     khoản nào -> '—'. Phân cách ASCII thật -_./\ giữ nguyên.
 * (b) homoglyph Lisu (ꓮ/ꓪ) + Canadian Aboriginal (ᐊ/ᐸ)
 *     còn sót ngoài các script dot-2739/2745 -> '—';
 *     Latin/tiếng Việt/CJK legacy giữ nguyên.
 * (c) ISO 8601 giờ rút gọn chỉ giờ 'T08' (naive + zoned,
 *     kể cả 't08' thường) hợp lệ trước bị từ chối oan thành
 *     '—' -> nhận phút/giây = 00 như offset giờ tròn
 *     dot-2702; ngày/giờ/offset hỏng vẫn fail-closed.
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

describe('dot-2751 mã audit dấu phân cách giả mạo fail-closed', () => {
  it('gạch/minus giả hyphen -> —', () => {
    expect(auditCodeDisplay('admin\u20101')).toBe('—'); // hyphen
    expect(auditCodeDisplay('admin\u20121')).toBe('—'); // figure dash
    expect(auditCodeDisplay('admin\u20131')).toBe('—'); // en dash
    expect(auditCodeDisplay('admin\u20141')).toBe('—'); // em dash
    expect(auditCodeDisplay('admin\u20151')).toBe('—'); // horizontal bar
    expect(auditCodeDisplay('admin\u22121')).toBe('—'); // minus sign
    expect(auditCellDisplay('CreatorCode', 'admin\u20131')).toBe('—');
  });

  it('chấm/slash/backslash/gạch dưới giả -> —', () => {
    expect(auditCodeDisplay('le\u3002van')).toBe('—'); // ideographic full stop
    expect(auditCodeDisplay('le\u00b7van')).toBe('—'); // middle dot
    expect(auditCodeDisplay('le\u0387van')).toBe('—'); // Greek ano teleia
    expect(auditCodeDisplay('le\u2027van')).toBe('—'); // hyphenation point
    expect(auditCodeDisplay('le\u22c5van')).toBe('—'); // dot operator
    expect(auditCodeDisplay('admin\u20441')).toBe('—'); // fraction slash
    expect(auditCodeDisplay('admin\u22151')).toBe('—'); // division slash
    expect(auditCodeDisplay('domain\u29f5admin')).toBe('—'); // reverse solidus op
    expect(auditCodeDisplay('admin\u02cd1')).toBe('—'); // modifier low macron
    expect(auditCellDisplay('LastModifierCode', 'le\u3002van')).toBe('—');
  });

  it('mã thật ASCII/tiếng Việt/CJK giữ nguyên', () => {
    expect(auditCodeDisplay('000000')).toBe('000000');
    expect(auditCodeDisplay('bs.nguyen_van-a')).toBe('bs.nguyen_van-a');
    expect(auditCodeDisplay('domain\\admin')).toBe('domain\\admin');
    expect(auditCodeDisplay('le\u0301')).toBe('le\u0301');
    expect(auditCodeDisplay('张三')).toBe('张三');
  });
});

describe('dot-2751 mã audit homoglyph Lisu/Canadian fail-closed', () => {
  it('Lisu/Canadian Aboriginal giả Latin -> —', () => {
    expect(auditCodeDisplay('\ua4eedmin')).toBe('—'); // ꓮ như A
    expect(auditCodeDisplay('adm\ua4ean')).toBe('—'); // ꓪ như I
    expect(auditCodeDisplay('\u140admin')).toBe('—'); // ᐊ
    expect(auditCodeDisplay('\u1438oot')).toBe('—'); // ᐸ
    expect(auditCellDisplay('CreatorCode', '\ua4eedmin')).toBe('—');
  });
});

describe('dot-2751 ISO giờ rút gọn chỉ giờ hợp lệ', () => {
  it('naive + zoned chỉ giờ quy đúng, hỏng vẫn —', () => {
    expect(auditDateTimeDisplay('2026-12-01T08')).toBe('01/12/2026 08:00:00');
    expect(auditDateDisplay('2026-12-01T08')).toBe('01/12/2026');
    expect(auditDateTimeDisplay('2026-12-01t08')).toBe('01/12/2026 08:00:00');
    expect(auditDateTimeDisplay('2026-12-01 08')).toBe('01/12/2026 08:00:00');
    expect(auditDateTimeDisplay('2026-12-01T00')).toBe('01/12/2026');
    expect(auditDateTimeDisplay('2026-12-01T01Z')).toBe('01/12/2026 08:00:00');
    expect(auditDateTimeDisplay('2026-12-01T01z')).toBe('01/12/2026 08:00:00');
    expect(auditDateTimeDisplay('2026-12-01T08+07')).toBe('01/12/2026 08:00:00');
    expect(auditDateTimeDisplay('2026-12-01T08+07:00')).toBe(
      '01/12/2026 08:00:00',
    );
    expect(auditCellDisplay('CreateTime', '2026-12-01T01Z')).toBe(
      '01/12/2026 08:00:00',
    );
    // Nửa đêm ICT từ zoned chỉ giờ rút thành chỉ ngày.
    expect(auditDateTimeDisplay('2026-11-30T17Z')).toBe('01/12/2026');
    expect(auditDateTimeDisplay('2026-12-01T25')).toBe('—');
    expect(auditDateTimeDisplay('2026-12-01T25Z')).toBe('—');
    expect(auditDateTimeDisplay('2026-02-30T08')).toBe('—');
    expect(auditDateTimeDisplay('2026-02-30T08Z')).toBe('—');
    expect(auditDateTimeDisplay('2026-12-01T08+15')).toBe('—');
    expect(auditDateTimeDisplay('2026-12-01T08-00')).toBe('—');
    expect(auditDateTimeDisplay('2026-12-01T08:60Z')).toBe('—');
  });
});

describe('dot-2751 counts tĩnh khớp docs X-23', () => {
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
    expect(doc).toContain('dot-2751');
  });
});
