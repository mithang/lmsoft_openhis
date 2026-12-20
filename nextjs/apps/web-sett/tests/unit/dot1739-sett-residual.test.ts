import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1739 Sett residual (stacked dot-1734 d4711e91d, base V2.2 544f734ca;
 * verify dot-1728 CONDITIONAL PASS không fix-forward code/test mới, điều
 * kiện parent heavy/merge chain/guard 1302; chưa có verify dot-1734).
 * Residual chắc chắn còn sót:
 * 1) AccessibilityToolbar: nút bấm được trước khi mount-effect đọc lựa chọn
 *    đã lưu → update() tính từ mặc định, ghi đè mất cỡ chữ/chế độ đã lưu;
 *    tab khác đổi trợ năng thì tab này giữ state cũ, bấm một nút là ghi đè
 *    lựa chọn mới của tab kia. Nay nút disabled tới khi hydrated + nghe sự
 *    kiện storage để đồng bộ (chỉ đọc, không ghi ngược).
 * 2) PrintHeader: ngày in tính một lần lúc render, trang mở qua đêm in hôm
 *    sau vẫn ghi ngày hôm trước. Nay làm mới ở beforeprint + kiểm mỗi phút.
 * Không quyết: schema allowlist, manual selector existence/readonly,
 * formatCellValue package, svcOrganizeId fallback org demo.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1739 AccessibilityToolbar không ghi đè lựa chọn đã lưu/tab khác', () => {
  const s = src('src/components/AccessibilityToolbar.tsx');

  it('cả 4 nút disabled tới khi hydrated (font/contrast/theme/reset)', () => {
    expect(s.match(/disabled=\{!hydrated\}/g)).toHaveLength(4);
    expect(s).toContain('aria-pressed={hydrated && settings.contrast === \'high\'}');
    expect(s).toContain('aria-pressed={hydrated && settings.theme === \'dark\'}');
  });

  it('nghe storage đúng key (key null = clear), parse newValue, không ghi ngược', () => {
    expect(s).toContain("window.addEventListener('storage', onStorage);");
    expect(s).toContain("window.removeEventListener('storage', onStorage);");
    expect(s).toContain('if (e.key !== null && e.key !== A11Y_STORAGE_KEY) return;');
    const handler = s.slice(s.indexOf('const onStorage'), s.indexOf("window.addEventListener('storage'"));
    expect(handler).toContain('parseAccessibilitySettings(e.newValue)');
    expect(handler).toContain('setSettings(next);');
    expect(handler).toContain('applyToDocument(next);');
    expect(handler).not.toContain('localStorage.setItem');
    // Đường ghi gốc khi người dùng bấm nút vẫn nguyên.
    expect(s).toContain('window.localStorage.setItem(A11Y_STORAGE_KEY, serializeAccessibilitySettings(parsed));');
  });
});

describe('dot-1739 PrintHeader ngày in không đóng băng qua đêm', () => {
  const s = src('src/components/PrintButton.tsx');
  const header = s.slice(s.indexOf('export function PrintHeader'));

  it('printedOn là state, làm mới ở beforeprint + interval 60s, cleanup đủ', () => {
    expect(header).toContain("useState(() => new Date().toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }))"); // dot-2047 gio benh vien
    expect(header).toContain("window.addEventListener('beforeprint', refresh);");
    expect(header).toContain("window.removeEventListener('beforeprint', refresh);");
    expect(header).toContain('window.setInterval(refresh, 60_000)');
    expect(header).toContain('window.clearInterval(id);');
    expect(header).toContain('setPrintedOn((prev) => (prev === today ? prev : today));');
    expect(header).toContain('Bản in sao dữ liệu tra cứu · In ngày {printedOn}');
  });
});
