import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 53 slice S4 web-base-web — rà a11y/tương phản trạng
 * thái success/connected/badge/chip sau khi bỏ xanh lá, trong
 * src/components/** (trừ Shell.tsx, không globals.css).
 *
 * Kết quả rà: thông báo thành công/trạng thái và chip/huy hiệu
 * trong components đã là chữ tối/xanh biển #003087 trên trắng
 * hoặc xám nhạt #f0f4f5 (đều đạt AA), chip/chữ trạng thái cao
 * tối thiểu 44px, không còn lớp xanh lá/teal/emerald tại chỗ.
 * Khuyết thật còn sót ở primitive nút dùng chung:
 * (1) DiagnoseLookup dùng AppButton nguyên variant gốc (nền
 * teal, chữ/viền slate) — nơi duy nhất trong components chưa
 * khai tường minh màu mẫu 3 như ChargeFee/ServerPaged;
 * (2) hằng nút mẫu 3 của ChargeFee/ServerPaged và nút đăng
 * xuất chưa tự khai đích chạm ≥44px cả hai chiều, chỉ dựa
 * min-height của AppButton gốc;
 * (3) nút khóa (aria-disabled) ở BaseDot160Tools, phân trang
 * ChargeFee/Diagnose, nút tải lại ClientsDataPanel, nút đăng
 * nhập/đăng xuất còn mờ opacity-70 — tương phản chữ phụ
 * thuộc nền trang phía sau thay vì cặp màu cố định đạt AA.
 * Nay khai tường minh tại nơi dùng: một xanh #003087, chữ
 * trắng/xanh trên trắng, khóa dùng chữ #425466 trên xám nhạt,
 * đích chạm ≥44px, viền focus-visible đặc 2px #003087.
 * Thông báo thành công BaseCrudClient thêm vạch trái xanh +
 * chiều cao tối thiểu 44px khớp các hộp trạng thái khác.
 * Không đổi logic/API/nhãn/data-testid.
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM) hay web-checker live của vòng.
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

describe('vòng 53 S4 — success/connected/badge/chip không xanh lá, chữ đạt AA', () => {
  it('components (trừ Shell) không còn lớp màu xanh lá/teal/emerald', () => {
    for (const file of componentFiles) {
      const src = read(`src/components/${file}`);
      expect(src, file).not.toMatch(
        /(?:bg|text|border|ring|accent|fill|stroke)-(?:green|emerald|lime|teal)-\d/,
      );
      expect(src, file).not.toMatch(/--his-success|his-kpi-status|his-badge/);
    }
  });

  it('cặp chữ/nền trạng thái, chip và nút khóa đều đạt AA (≥4,5:1)', () => {
    const pairs: [string, string][] = [
      ['003087', 'ffffff'], // chữ xanh biển / chip trên trắng
      ['ffffff', '003087'], // chữ trắng trên nút chính
      ['212b32', 'ffffff'], // chữ tối trên trắng
      ['212b32', 'f0f4f5'], // chữ tối trên xám nhạt (thông báo/chip)
      ['4c6272', 'f0f4f5'], // chữ phụ trạng thái trên xám nhạt
      ['425466', 'f0f4f5'], // chữ nút khóa/phân trang biên
      ['425466', 'e5e9ec'], // chữ nút chính khi khóa
      ['b91c1c', 'ffffff'], // đỏ lỗi/chưa kết nối trên trắng
    ];
    for (const [fg, bg] of pairs) {
      expect(contrastRatio(fg, bg), `#${fg} trên #${bg}`).toBeGreaterThanOrEqual(4.5);
    }
    // Viền điều khiển #768692 trên trắng đạt ngưỡng 3:1 của
    // thành phần giao diện (không phải chữ).
    expect(contrastRatio('768692', 'ffffff')).toBeGreaterThanOrEqual(3);
  });

  it('chip/huy hiệu/chữ trạng thái cao tối thiểu 44px, chữ tối/xanh trên trắng', () => {
    const visit = read('src/components/VisitNumChart.tsx');
    expect(visit).toContain(
      // Vòng 74 S2: huy hiệu phạm vi thành hàng trắng hết ngang căn trái.
      'flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-3 py-1 text-left text-xs font-bold text-[#003087] shadow-none',
    );
    expect(visit).toContain('bg-[#003087]');
    const detail = read('src/components/DetailGroups.tsx');
    expect(detail).toContain(
      'inline-flex min-h-[44px] shrink-0 items-center text-sm font-semibold tabular-nums text-[#4c6272]',
    );
    const dot160 = read('src/components/BaseDot160Tools.tsx');
    // Vòng 59 S2: hộp thông báo trắng vạch một xanh, min-h 72px
    // (≥44px), chữ thật tối trong span — anchor theo hộp mới.
    expect(dot160).toContain(
      'role="status" aria-live="polite" className="mt-3 flex min-h-[72px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-4 text-left text-sm font-medium leading-relaxed text-[#003087] shadow-none"',
    );
  });

  it('thông báo thành công BaseCrud: vạch trái xanh, ≥44px, focus-visible rõ', () => {
    const crud = read('src/components/BaseCrudClient.tsx');
    expect(crud).toContain(
      'role="status" className="mt-3 flex min-h-[44px] items-center rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-3 py-2 text-sm font-medium text-[#003087] focus:outline-none ' + // vòng 84 S2: rounded-none về rounded-sm
        OUTLINE +
        '"',
    );
  });
});

describe('vòng 53 S4 — primitive nút dùng chung: 44px, focus, khóa không mờ opacity', () => {
  it('DiagnoseLookup khai tường minh nút mẫu 3 thay variant teal/slate gốc', () => {
    const src = read('src/components/DiagnoseLookup.tsx');
    expect(src).toContain(
      "const mau3PrimaryBtnCls =\n  'min-h-[44px] min-w-[44px] !bg-[#003087] ![background-image:none] !text-white",
    );
    expect(src).toContain(
      "const mau3SecondaryBtnCls =\n  'min-h-[44px] min-w-[44px] !bg-white ![background-image:none] !text-[#003087] !border !border-[#768692]",
    );
    expect(src).toContain('className={mau3PrimaryBtnCls}');
    expect(src).toContain('className={mau3SecondaryBtnCls}');
    expect(src).toContain('`${mau3SecondaryBtnCls} ${mau3PaginationDisabledCls}`');
    expect(src).toContain('aria-disabled:!text-[#425466]');
  });

  it('hằng nút mẫu 3 ChargeFee/ServerPaged tự khai đích chạm ≥44px hai chiều', () => {
    for (const file of ['ChargeFeeBrowse.tsx', 'ServerPagedBrowse.tsx']) {
      const src = read(`src/components/${file}`);
      expect(src, file).toContain(
        "const mau3PrimaryBtnCls =\n  'min-h-[44px] min-w-[44px] !bg-[#003087]",
      );
      expect(src, file).toContain(
        "const mau3SecondaryBtnCls =\n  'min-h-[44px] min-w-[44px] !bg-white",
      );
      expect(src, file).toContain(OUTLINE);
    }
  });

  it('không nút nào còn aria-disabled:opacity — khóa dùng cặp màu cố định', () => {
    for (const file of componentFiles) {
      const src = read(`src/components/${file}`);
      for (const line of src.split('\n')) {
        if (!line.includes('aria-disabled:opacity')) continue;
        // Chỉ ô tích 20px trong nhãn ≥44px còn mờ khi khóa
        // (không phải chữ); mọi nút/chữ phải là màu cố định.
        expect(line, `${file}: ${line.trim()}`).toContain('h-5 w-5');
      }
    }
    const logout = read('src/components/LogoutButton.tsx');
    expect(logout).toContain('his-session-action min-h-[44px] min-w-[44px]');
    expect(logout).toContain('aria-disabled:text-[#425466]');
    const login = read('src/components/LoginForm.tsx');
    expect(login).toContain(
      'aria-disabled:bg-[#e5e9ec] aria-disabled:text-[#425466]',
    );
    const panel = read('src/components/ClientsDataPanel.tsx');
    expect(panel).toContain(
      'aria-disabled:bg-[#e5e9ec] aria-disabled:text-[#425466]',
    );
  });
});
