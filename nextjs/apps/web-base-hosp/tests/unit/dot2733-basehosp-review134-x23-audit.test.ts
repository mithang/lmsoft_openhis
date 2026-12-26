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
 * dot-2733 (review134 slice1, X-23 audit-display/counts residual,
 * respawn dot-2727 r133 BLOCKED execution-risk).
 *
 * Planning (report r133 slice1, senior tự approve, không đổi
 * UI/UX/flow/nhãn/cột): residual trong lib audit-display sau
 * dot-2678/2690/2696/2702 —
 * (a) offset '-00:00'/'-00'/'-0000' (RFC 3339: unknown local
 *     offset, không phải UTC) đang bị quy như UTC rồi hiển thị
 *     giờ ICT bịa -> fail-closed '—' như offset hỏng khác;
 *     '+00:00'/'Z' là UTC thật, giữ nguyên.
 * (b) mã audit dạng gấp NFKC còn sót (mathematical alphanumeric,
 *     circled/parenthesized, ligature, Roman numeral) hiện
 *     nguyên như identity khác + default-ignorable chưa chặn
 *     (U+180B-180D, U+FFF0-FFF8/FFFC, U+1BCA0-1BCA3,
 *     U+1D173-1D182) -> '—'. So NFKC với NFC để mã tiếng Việt
 *     dạng tổ hợp (decomposed) hợp lệ vẫn qua.
 * (c) ISO lẻ giây không có giây ('T08:00.500', zoned
 *     'T08:00.500+07:00') hợp lệ bị từ chối oan thành '—'
 *     (tiền lệ offset giờ tròn dot-2702) -> nhận dạng, giây=00,
 *     lẻ giây khác 0 lúc nửa đêm vẫn giữ phần giờ.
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

describe('dot-2733 offset -00 unknown local offset fail-closed', () => {
  it('-00:00/-00/-0000 -> —, +00:00/Z vẫn UTC thật', () => {
    expect(auditDateTimeDisplay('2026-12-01T08:00:00-00:00')).toBe('—');
    expect(auditDateTimeDisplay('2026-12-01T08:00:00-00')).toBe('—');
    expect(auditDateTimeDisplay('2026-12-01T08:00:00-0000')).toBe('—');
    expect(auditDateDisplay('2026-12-01T08:00:00-00:00')).toBe('—');
    expect(auditCellDisplay('CreateTime', '2026-12-01T08:00:00-00:00')).toBe('—');
    expect(auditDateTimeDisplay('2026-12-01T08:00:00+00:00')).toBe(
      '01/12/2026 15:00:00',
    );
    expect(auditDateTimeDisplay('2026-12-01T08:00:00Z')).toBe(
      '01/12/2026 15:00:00',
    );
    // Offset âm thật nhỏ nhất vẫn qua.
    expect(auditDateTimeDisplay('2026-12-01T08:00:00-00:30')).toBe(
      '01/12/2026 15:30:00',
    );
  });
});

describe('dot-2733 mã audit gấp NFKC / default-ignorable fail-closed', () => {
  it('mathematical/circled/ligature/Roman numeral -> —', () => {
    expect(auditCodeDisplay('\u{1d41a}\u{1d41d}\u{1d426}\u{1d422}\u{1d427}')).toBe('—'); // 𝐚𝐝𝐦𝐢𝐧
    expect(auditCodeDisplay('\u24d0\u24d3\u24dc\u24d8\u24dd')).toBe('—'); // ⓐⓓⓜⓘⓝ
    expect(auditCodeDisplay('\u249c\u249e')).toBe('—'); // ⒜⒞ parenthesized
    expect(auditCodeDisplay('\ufb01le')).toBe('—'); // ﬁle
    expect(auditCodeDisplay('admin\u2160')).toBe('—'); // adminⅠ
    expect(auditCellDisplay('CreatorCode', '\u{1d7d8}\u{1d7d8}\u{1d7d8}')).toBe('—'); // 𝟘𝟘𝟘
  });

  it('default-ignorable còn sót -> —', () => {
    expect(auditCodeDisplay('000\u180b000')).toBe('—');
    expect(auditCodeDisplay('000\u180d000')).toBe('—');
    expect(auditCodeDisplay('000\ufff0000')).toBe('—');
    expect(auditCodeDisplay('000\ufff8000')).toBe('—');
    expect(auditCodeDisplay('000\ufffc000')).toBe('—');
    expect(auditCodeDisplay('000\u{1bca0}000')).toBe('—');
    expect(auditCodeDisplay('000\u{1bca3}000')).toBe('—');
    expect(auditCodeDisplay('000\u{1d173}000')).toBe('—');
    expect(auditCodeDisplay('000\u{1d182}000')).toBe('—');
  });

  it('mã thật giữ nguyên, kể cả tiếng Việt dạng tổ hợp', () => {
    expect(auditCodeDisplay('000000')).toBe('000000');
    expect(auditCodeDisplay(' xzadmin ')).toBe('xzadmin');
    expect(auditCodeDisplay('bs.nguyen_van-a')).toBe('bs.nguyen_van-a');
    // Decomposed (e + dấu sắc tổ hợp): NFC = NFKC nên không bị chặn oan.
    expect(auditCodeDisplay('le\u0301')).toBe('le\u0301');
    expect(auditCodeDisplay('lê')).toBe('lê');
  });
});

describe('dot-2733 ISO lẻ giây không có giây', () => {
  it('naive T08:00.500 nhận dạng, hỏng vẫn —', () => {
    expect(auditDateTimeDisplay('2026-12-01T08:00.500')).toBe(
      '01/12/2026 08:00:00',
    );
    expect(auditDateDisplay('2026-12-01T08:00.500')).toBe('01/12/2026');
    expect(auditDateTimeDisplay('2026-12-01 08:00.000')).toBe(
      '01/12/2026 08:00:00',
    );
    // Nửa đêm lẻ giây khác 0 giữ phần giờ (tiền lệ dot-2696).
    expect(auditDateTimeDisplay('2026-12-01T00:00.500')).toBe(
      '01/12/2026 00:00:00',
    );
    expect(auditDateTimeDisplay('2026-12-01T00:00.000')).toBe('01/12/2026');
    expect(auditDateTimeDisplay('2026-02-30T08:00.500')).toBe('—');
    expect(auditDateTimeDisplay('2026-12-01T25:00.500')).toBe('—');
    expect(auditDateTimeDisplay('2026-12-01T08:00.')).toBe('—');
  });

  it('zoned T08:00.500+07:00 quy ICT, -00 vẫn —', () => {
    expect(auditDateTimeDisplay('2026-12-01T08:00.500+07:00')).toBe(
      '01/12/2026 08:00:00',
    );
    expect(auditDateDisplay('2026-12-01T08:00.500+07:00')).toBe('01/12/2026');
    expect(auditDateTimeDisplay('2026-12-01T01:00.500Z')).toBe(
      '01/12/2026 08:00:00',
    );
    // Quy ICT về nửa đêm lẻ giây khác 0 giữ phần giờ.
    expect(auditDateTimeDisplay('2026-11-30T17:00.500Z')).toBe(
      '01/12/2026 00:00:00',
    );
    expect(auditDateTimeDisplay('2026-12-01T08:00.500-00:00')).toBe('—');
    expect(auditDateTimeDisplay('2026-12-01T08:00.500+15:00')).toBe('—');
  });
});

describe('dot-2733 counts tĩnh khớp docs X-23', () => {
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
    expect(doc).toContain('dot-2733');
  });
});
