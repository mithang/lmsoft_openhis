import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 48 slice S2 web-base-web — accessibility bảng/form trong
 * src/components/** (trừ Shell.tsx).
 *
 * Lỗi thật đã sửa: role="status" gắn thẳng lên phần tử cấu trúc
 * bảng/danh sách ở hai nơi duy nhất còn sót:
 * 1) BaseCrudClient: ô td "Đang tải dữ liệu thật…" mang
 *    role="status", ghi đè vai trò ô bảng (cell) — trình đọc màn
 *    hình mất ngữ nghĩa bảng khi điều hướng theo ô/cột, và vùng
 *    live nằm ngay trên ô bảng không được công bố ổn định. Nay
 *    vùng trạng thái lịch sự là span trong ô, td giữ vai trò gốc
 *    (vùng bảng đã có aria-busy khi đang tải).
 * 2) AppOrgAuthClient: li rỗng "Không tìm thấy cơ sở…" mang
 *    role="status", ghi đè vai trò mục danh sách (listitem) và
 *    nuốt cả nút "Xóa từ khóa" vào vùng live — nội dung con của
 *    status bị coi là trình bày nên nút có thể không được công
 *    bố đúng. Nay chỉ câu thông báo là vùng trạng thái, li và
 *    nút giữ ngữ nghĩa gốc.
 *
 * Phần còn lại đã đạt tại nền và được khóa guard ở đây: bảng
 * gốc có caption + th scope="col", vùng cuộn ngang có
 * role="region" + aria-label tiếng Việt + tabIndex 0 + viền
 * focus-visible, đích chạm nút trong hai nơi sửa ≥44px, tương
 * phản chữ trạng thái ≥4,5:1, 0 ký tự CJK.
 *
 * Kiểm chứng trình đọc màn hình thật (NVDA/VoiceOver/Orca) vẫn
 * BLOCKED trong VM này — guard ở đây là quét tĩnh, không thay
 * thế kiểm chứng đó.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const componentFiles = readdirSync(join(appRoot, 'src/components'))
  .filter((f) => f.endsWith('.tsx') && f !== 'Shell.tsx')
  .sort();

function contrastRatio(fg: string, bg: string): number {
  const lum = (hex: string) => {
    const channels = [0, 2, 4].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 48 S2 — vùng trạng thái không ghi đè vai trò ô bảng/mục danh sách', () => {
  it('không còn role gắn thẳng lên td/th/tr/li trong components (trừ Shell)', () => {
    const offenders: string[] = [];
    for (const file of componentFiles) {
      const text = read(`src/components/${file}`);
      for (const match of text.matchAll(/<(td|th|tr|li)\b[^>]*\brole=/g)) {
        offenders.push(`${file}: <${match[1]} role=…>`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('BaseCrudClient: trạng thái đang tải là span trong ô, td giữ vai trò gốc', () => {
    const crud = read('src/components/BaseCrudClient.tsx');
    expect(crud).toContain(
      '<td className="bg-white px-3 py-6 text-left text-sm text-[#425466]" colSpan={columns.length + 1}>' + // vòng 74 S2: căn trái nền trắng
        '<span role="status" aria-live="polite">' +
        '<span className="his-crud-spinner" aria-hidden="true" />Đang tải dữ liệu thật…</span></td>',
    );
    expect(crud).not.toContain('colSpan={columns.length + 1} role="status"');
    // Vùng bảng vẫn báo bận khi đang tải và cuộn ngang bằng bàn phím được.
    expect(crud).toContain('aria-busy={loading || undefined} role="region"');
    expect(crud).toContain('tabIndex={0}');
  });

  it('AppOrgAuthClient: chỉ câu thông báo là vùng trạng thái, nút xóa ngoài vùng live', () => {
    const auth = read('src/components/AppOrgAuthClient.tsx');
    expect(auth).toContain(
      '<li className="border-l-4 border-l-[#003087] forced-colors:border-l-[Highlight] bg-white px-4 py-4 text-left text-sm font-medium text-[#212b32]">',
    );
    expect(auth).toContain(
      '<p role="status" aria-live="polite">Không tìm thấy cơ sở nào khớp từ khóa hiện tại.</p>',
    );
    expect(auth).not.toContain('<li role="status"');
    // Nút xóa từ khóa giữ đích chạm ≥44px, nhãn và viền tiêu điểm.
    expect(auth).toContain('aria-label="Xóa từ khóa tìm cơ sở ủy quyền"');
    expect(auth).toContain(
      'mt-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center',
    );
    expect(auth).toContain(
      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]',
    );
  });

  it('bảng gốc có caption và th scope="col"', () => {
    for (const rel of [
      'src/components/BaseCrudClient.tsx',
      'src/components/BaseDot160Tools.tsx',
      'src/components/ClientsDataPanel.tsx',
    ]) {
      const text = read(rel);
      expect(text, rel).toContain('<caption className="sr-only">');
      expect(text, rel).toContain('scope="col"');
      expect(text, rel).not.toMatch(/<th[\s>](?![^>]*scope=)[^>]*>/);
    }
  });

  it('vùng cuộn ngang có nhãn tiếng Việt, tabIndex 0 và viền focus-visible', () => {
    const regions: Array<[string, string]> = [
      ['src/components/BaseCrudClient.tsx', 'aria-label={`Bảng dữ liệu: ${config.title}`}'],
      ['src/components/BaseDot160Tools.tsx', 'aria-label="Bảng tỉ lệ BHYT theo tính chất"'],
      ['src/components/ChargeFeeBrowse.tsx', 'aria-label="Bảng nhóm thu phí, cuộn ngang để xem thêm cột"'],
      ['src/components/ClientsDataPanel.tsx', 'aria-label="Bảng cơ sở cấp cao nhất"'],
      ['src/components/DiagnoseLookup.tsx', 'aria-label="Bảng danh mục chẩn đoán, cuộn ngang để xem thêm cột"'],
      ['src/components/OrgsClient.tsx', 'aria-label="Danh sách cơ sở y tế, cuộn ngang để xem thêm cột"'],
      ['src/components/ServerPagedBrowse.tsx', 'aria-label={`Bảng dữ liệu: ${caption}, cuộn ngang để xem thêm cột`}'],
      ['src/components/SystemAppsClient.tsx', 'aria-label="Danh sách ứng dụng hệ thống, cuộn ngang để xem thêm cột"'],
    ];
    for (const [rel, label] of regions) {
      const text = read(rel);
      expect(text, rel).toContain('role="region"');
      expect(text, rel).toContain(label);
      expect(text, rel).toContain('tabIndex={0}');
      expect(text, rel).toContain(
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]',
      );
      expect(text, rel).toContain('overflow-x-auto');
    }
  });

  it('tương phản chữ trạng thái/bảng ≥4,5:1 trên nền trắng và xám nhạt', () => {
    for (const fg of ['425466', '4c6272', '212b32', '1f2a33', '003087']) {
      expect(contrastRatio(fg, 'ffffff'), `#${fg} trên trắng`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(fg, 'f0f4f5'), `#${fg} trên xám nhạt`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('0 ký tự CJK trong components (trừ Shell)', () => {
    for (const file of componentFiles) {
      expect(/[\u3400-\u9fff]/.test(read(`src/components/${file}`)), file).toBe(false);
    }
  });
});
