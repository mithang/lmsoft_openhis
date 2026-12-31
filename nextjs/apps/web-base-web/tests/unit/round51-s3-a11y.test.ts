import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 51 slice S3 web-base-web — accessibility trong
 * src/components/** (trừ Shell.tsx, không globals.css):
 * viền tiêu điểm thật, aria-label, đích chạm ≥44px, tương
 * phản AA.
 *
 * Họ lỗi thật đã sửa: role="alert" (vùng live assertive) bọc
 * cả nút/liên kết hành động ở 7 hộp lỗi còn sót trong
 * components — AppOrgAuthClient (lỗi tải ứng dụng, lỗi tải cơ
 * sở, cảnh báo dữ liệu cũ), BaseCrudClient (banner lỗi kèm
 * nút tải lại), DiagnoseLookup, OrgsClient, SystemAppsClient
 * (lỗi kèm nút thử tải lại) và VisitNumChart (hai liên kết
 * hành động nằm trong Mau3Alert role="alert"). Trình đọc màn
 * hình công bố assertive toàn bộ nội dung hộp kể cả nhãn nút
 * như một thông báo, còn phần tử tương tác trong vùng alert
 * không được công bố/điều hướng ổn định như nút/liên kết
 * thường (cùng nguyên tắc vòng 30 S3 đã sửa cho trang lỗi và
 * vòng 48 S2 đã sửa cho role="status" bọc nút). Nay
 * role="alert" chỉ bọc câu chữ lỗi, nút/liên kết nằm ngoài
 * vùng live nhưng vẫn trong hộp hiển thị, giữ nguyên
 * data-testid, nhãn, đích chạm ≥44px và viền tiêu điểm.
 *
 * Kèm theo cùng họ vùng live: dòng đếm AppOrgAuthClient có
 * role="status" lồng trong role="status" (công bố trùng) —
 * nay chỉ vùng ngoài. Và hai ô tích BaseDot160Tools (cột xuất
 * nhân viên, ghi từ khóa lọc) là ô tích duy nhất trong
 * components chưa tự khai viền focus-visible đặc như mọi ô
 * tích khác, chỉ dựa viền focus-within của nhãn — nay khai
 * outline đặc 2px #003087 lệch ngoài 2px tại chính ô tích.
 *
 * Khóa cũ dot3403 (2 regex) và round20-s3 (1 chuỗi) còn khóa
 * nguyên `data-testid="...-error" role="alert"` trên hộp chứa
 * nút — ngoài phạm vi slice này, parent cập nhật khóa đó khi
 * hợp nhất như tiền lệ vòng 50 S3 với dot3390.
 *
 * Kiểm chứng trình đọc màn hình thật (NVDA/VoiceOver/Orca) và
 * forced-colors thật vẫn BLOCKED trong VM này — guard ở đây
 * là quét tĩnh, không thay thế kiểm chứng đó; web-checker
 * live của vòng cần gây lỗi tải (hoặc xem trạng thái lỗi) xác
 * nhận câu lỗi được công bố và nút thử tải lại tới được bằng
 * Tab với viền tiêu điểm rõ trên desktop và mobile.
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

const OUTLINE =
  'focus-visible:outline-2 focus-visible:outline-offset-2 ' +
  'focus-visible:outline-[#003087]';

describe('vòng 51 S3 — role=alert không bọc nút/liên kết hành động', () => {
  it('hộp lỗi có nút thử tải lại: alert chỉ bọc câu chữ, nút nằm ngoài', () => {
    const cases: [string, string][] = [
      // [tệp, data-testid của hộp lỗi]
      ['src/components/OrgsClient.tsx', 'orgs-error'],
      ['src/components/SystemAppsClient.tsx', 'apps-error'],
      ['src/components/DiagnoseLookup.tsx', 'chan-doan-error'],
      ['src/components/AppOrgAuthClient.tsx', 'app-org-auth-stale'],
    ];
    for (const [file, testid] of cases) {
      const src = read(file);
      // Hộp chứa (giữ data-testid) không còn role="alert".
      expect(src, file).not.toContain(`data-testid="${testid}" role="alert"`);
      expect(src, file).not.toMatch(
        new RegExp(`data-testid="${testid}"[^>]*role="alert"`),
      );
    }
    // Câu chữ lỗi là vùng alert; nút thử tải lại giữ nhãn + 44px.
    expect(read('src/components/OrgsClient.tsx')).toContain(
      '<p role="alert">{error}</p>',
    );
    expect(read('src/components/SystemAppsClient.tsx')).toContain(
      '<p role="alert">{error}</p>',
    );
    const diagnose = read('src/components/DiagnoseLookup.tsx');
    expect(diagnose).toContain('<div role="alert">');
    expect(diagnose.indexOf('</div>', diagnose.indexOf('<div role="alert">'))).toBeLessThan(
      diagnose.indexOf('data-testid="chan-doan-retry"'),
    );
    const appOrg = read('src/components/AppOrgAuthClient.tsx');
    // Hai hộp lỗi AppOrgAuth (tải ứng dụng / tải cơ sở) + hộp dữ
    // liệu cũ: cả ba câu chữ là alert, ba nút nằm ngoài vùng live.
    expect(appOrg.split('<p role="alert">{error}</p>').length - 1).toBe(2);
    expect(appOrg).not.toMatch(/data-testid="app-org-auth-error"[^>]*role="alert"/);
    expect(appOrg).toContain('<p role="alert">');
    expect(appOrg.indexOf('data-testid="app-org-auth-stale-reload"')).toBeGreaterThan(
      appOrg.indexOf('</p>', appOrg.indexOf('<p role="alert">')),
    );
    // Banner lỗi lưới dùng chung: chữ lỗi là alert, nút tải lại ngoài.
    const crud = read('src/components/BaseCrudClient.tsx');
    expect(crud).toContain(
      '<span role="alert" className="min-w-0 flex-1 basis-64 break-words [overflow-wrap:anywhere]">{error}</span>',
    );
    expect(crud).not.toContain(
      '<div role="alert" className="mt-3 flex flex-wrap items-center gap-2',
    );
  });

  it('liên kết hành động biểu đồ nằm ngoài Mau3Alert role=alert', () => {
    const chart = read('src/components/VisitNumChart.tsx');
    // Cả hai trạng thái lỗi: hộp cảnh báo đóng trước hàng liên kết.
    const alertCloses = [...chart.matchAll(/<\/AppAlert>/g)].map((m) => m.index);
    const linkRows = [...chart.matchAll(/<p className="mt-3 flex flex-wrap gap-2">/g)].map(
      (m) => m.index,
    );
    expect(alertCloses).toHaveLength(2);
    expect(linkRows).toHaveLength(2);
    expect(linkRows[0]).toBeGreaterThan(alertCloses[0]);
    expect(linkRows[1]).toBeGreaterThan(alertCloses[1]);
    // Liên kết giữ đích chạm ≥44px và viền tiêu điểm đặc.
    for (const line of chart.split('\n')) {
      if (line.includes('<Link prefetch={false}')) {
        expect(line).toContain('min-h-[44px] min-w-[44px]');
        expect(line).toContain(OUTLINE);
      }
    }
  });

  it('không còn role=status lồng trong role=status ở dòng đếm ủy quyền', () => {
    const appOrg = read('src/components/AppOrgAuthClient.tsx');
    expect(appOrg).toContain('data-testid="app-org-auth-count"');
    expect(appOrg).not.toContain('<span role="status" className="font-medium text-[#212b32]">');
    expect(appOrg).toContain('<span className="font-medium text-[#212b32]">');
  });

  it('mọi ô tích trong components tự khai viền focus-visible đặc', () => {
    const offenders: string[] = [];
    for (const file of componentFiles) {
      const src = read(`src/components/${file}`);
      // Mỗi khối input type=checkbox phải mang outline đặc tại
      // chính ô tích, không chỉ dựa focus-within của nhãn.
      for (const match of src.matchAll(/<input\b[^>]*?type="checkbox"[\s\S]*?\/>/g)) {
        if (!match[0].includes(OUTLINE)) offenders.push(file);
      }
      for (const match of src.matchAll(/<input\b[\s\S]*?type="checkbox"[\s\S]*?\/>/g)) {
        if (!match[0].includes(OUTLINE)) offenders.push(`${file} (id trước type)`);
      }
    }
    expect(offenders).toEqual([]);
    const tools = read('src/components/BaseDot160Tools.tsx');
    expect(tools.split(`h-5 w-5 shrink-0 accent-[#003087] ${OUTLINE}`).length - 1).toBe(2);
  });

  it('nút thử tải lại giữ đích chạm ≥44px, nhãn và tương phản AA', () => {
    for (const file of [
      'src/components/OrgsClient.tsx',
      'src/components/SystemAppsClient.tsx',
      'src/components/DiagnoseLookup.tsx',
      'src/components/AppOrgAuthClient.tsx',
    ]) {
      const src = read(file);
      for (const line of src.split('\n')) {
        if (line.includes('min-h-[44px]') && line.includes('focus-visible:outline-2')) {
          expect(line, `${file}: ${line.trim().slice(0, 60)}`).toContain(
            'focus-visible:outline-[#003087]',
          );
        }
      }
    }
    // Chữ lỗi red-800 (#991b1b) và nút red-700 (#b91c1c) trên trắng.
    expect(contrastRatio('991b1b', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('b91c1c', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    // Viền tiêu điểm #003087 trên trắng và nền xám nhạt.
    expect(contrastRatio('003087', 'ffffff')).toBeGreaterThanOrEqual(3);
    expect(contrastRatio('003087', 'f0f4f5')).toBeGreaterThanOrEqual(3);
    // Chữ trạng thái phụ trên trắng đạt AA.
    expect(contrastRatio('4c6272', 'ffffff')).toBeGreaterThanOrEqual(4.5);
  });

  it('0 ký tự CJK trong các tệp đã sửa', () => {
    for (const file of [
      'AppOrgAuthClient.tsx',
      'BaseCrudClient.tsx',
      'BaseDot160Tools.tsx',
      'DiagnoseLookup.tsx',
      'OrgsClient.tsx',
      'SystemAppsClient.tsx',
      'VisitNumChart.tsx',
    ]) {
      expect(/[\u3400-\u9fff]/.test(read(`src/components/${file}`)), file).toBe(false);
    }
  });
});
