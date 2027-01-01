import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { containsSampleDataMarker, SAMPLE_DATA_LABEL } from '@/components/toan-van-sample-data';

/**
 * MRQC vòng 22 — S2 UI: màn toàn văn hồ sơ hiển thị nội dung chứa
 * dấu ZZFAKE (dữ liệu mẫu seed theo phép user 2026-12-26) phải có
 * nhãn dữ liệu mẫu rõ ràng, không trình bày dữ liệu mẫu như hồ sơ
 * thật — kể cả khi in. Chỉ sửa src/components/ToanVanHoSo.tsx,
 * không đụng globals.css/src/lib.
 *
 * Defect thật (đọc code nền 5c118b244): ToanVanHoSo render nguyên
 * HTML + meta từ BFF mà không hề kiểm tra dấu ZZFAKE; văn bản mẫu
 * (tên văn bản/người lập/nội dung chứa ZZFAKE) trông y hệt hồ sơ
 * thật trên màn hình và trên bản in (nút In hồ sơ).
 */

const root = process.cwd();
const src = readFileSync(join(root, 'src/components/ToanVanHoSo.tsx'), 'utf8');

describe('MRQC r22 S2 — nhận diện dấu dữ liệu mẫu ZZFAKE trong toàn văn', () => {
  it('bắt ZZFAKE trong nội dung HTML, meta và tham số, không phân biệt hoa thường', () => {
    expect(containsSampleDataMarker('<p>Bệnh nhân ZZFAKE137</p>')).toBe(true);
    expect(containsSampleDataMarker('zzfake01')).toBe(true);
    expect(containsSampleDataMarker(null, undefined, '', 'Hồ sơ ZZFAKE')).toBe(true);
  });

  it('bắt cả khi dấu bị chẻ bởi thẻ HTML, entity số hoặc ký tự zero-width', () => {
    expect(containsSampleDataMarker('<p>ZZ<b>FAKE</b>137</p>')).toBe(true);
    expect(containsSampleDataMarker('<p>ZZ&#70;AKE137</p>')).toBe(true);
    expect(containsSampleDataMarker('<p>ZZ&#x46;AKE137</p>')).toBe(true);
    expect(containsSampleDataMarker('ZZ\u200bFAKE137')).toBe(true);
  });

  it('không gắn nhãn oan cho nội dung thật không chứa dấu', () => {
    expect(containsSampleDataMarker('<p>Hồ sơ bệnh án nội khoa</p>', '01000', null)).toBe(false);
    expect(containsSampleDataMarker()).toBe(false);
    expect(containsSampleDataMarker('ZZ', 'FAKE')).toBe(false);
  });
});

describe('MRQC r22 S2 — nhãn dữ liệu mẫu hiển thị rõ, kể cả khi in', () => {
  it('nhãn tiếng Việt có dấu, nói rõ không phải hồ sơ thật', () => {
    expect(SAMPLE_DATA_LABEL).toContain('Dữ liệu mẫu (ZZFAKE)');
    expect(SAMPLE_DATA_LABEL).toContain('không phải hồ sơ bệnh nhân thật');
    expect(SAMPLE_DATA_LABEL).toContain('không dùng cho khám, chữa bệnh');
  });

  it('banner chỉ hiện khi có dấu, kiểm tra cả HTML + meta + tham số', () => {
    expect(src).toContain('const isSampleData = containsSampleDataMarker(');
    for (const field of ['blid', 'bllx', 'zyh', 'data?.html', 'data?.meta.blmc', 'data?.meta.ysxm']) {
      expect(src).toContain(field);
    }
    expect(src).toContain('{isSampleData ? (');
    expect(src).toContain('{SAMPLE_DATA_LABEL}');
  });

  it('banner nằm trước meta/nội dung và không bị ẩn khi in', () => {
    const banner = src.indexOf('{isSampleData ? (');
    expect(banner).toBeGreaterThan(-1);
    expect(banner).toBeLessThan(src.indexOf('<dl'));
    expect(banner).toBeLessThan(src.indexOf('dangerouslySetInnerHTML'));
    const bannerBlock = src.slice(banner, src.indexOf(') : null}', banner));
    expect(bannerBlock).not.toContain('print:hidden');
    expect(bannerBlock).toContain('role="note"');
  });

  it('mẫu 3 giữ nguyên: trắng, một xanh #003087, không gradient/chữ nhỏ', () => {
    expect(src).not.toContain('gradient');
    expect(src).not.toMatch(/\btext-xs\b/);
    const banner = src.indexOf('{isSampleData ? (');
    const bannerBlock = src.slice(banner, src.indexOf(') : null}', banner));
    expect(bannerBlock).toContain('bg-white');
    expect(bannerBlock).toContain('#003087');
  });
});
