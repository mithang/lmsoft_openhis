import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 49 slice S3 web-base-web — accessibility trong
 * src/components/** (trừ Shell.tsx): viền tiêu điểm nhìn thấy,
 * nhãn nút biểu tượng, tương phản, đích chạm ≥44px, thứ tự
 * tiêu đề.
 *
 * Lỗi thật đã sửa: summary "Loại từ điển" trong ClientsDataPanel
 * trải hết chiều rộng li overflow-hidden và khi đóng còn chiếm
 * hết chiều cao li, nhưng viền tiêu điểm lại lệch ra ngoài
 * (focus-visible:outline-offset-1, cùng quy tắc summary trong
 * globals.css) nên bị li cắt mất toàn bộ — đi bàn phím tới
 * summary không thấy viền, nền hover cũng trùng nền thường.
 * Nay viền vẽ vào trong bằng outline-offset âm kèm ring inset
 * như summary hướng dẫn trang cơ sở đã sửa ở vòng 42 S4; dấu !
 * để thắng quy tắc summary không phân tầng trong globals.css
 * (kiểm chứng Tailwind sinh outline-offset: -2px !important).
 *
 * Phần còn lại đã đạt tại nền và được khóa guard ở đây: thứ tự
 * tiêu đề không nhảy cấp, biểu tượng trang trí ẩn khỏi trình
 * đọc màn hình, nút Hiện/Ẩn mật khẩu có nhãn tiếng Việt và
 * đích chạm ≥44px, tương phản chữ/viền tiêu điểm đạt AA.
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

describe('vòng 49 S3 — viền tiêu điểm summary không bị khung cắt', () => {
  it('summary duy nhất trong components vẽ viền vào trong, đích chạm ≥44px', () => {
    const summaries: string[] = [];
    for (const file of componentFiles) {
      const text = read(`src/components/${file}`);
      for (const match of text.matchAll(/<summary\b[^>]*>/g)) {
        summaries.push(`${file}: ${match[0]}`);
      }
    }
    expect(summaries).toHaveLength(1);
    const [summary] = summaries;
    expect(summary).toContain('ClientsDataPanel.tsx');
    expect(summary).toContain('min-h-[44px]');
    expect(summary).toContain('focus-visible:outline-2');
    expect(summary).toContain('focus-visible:!outline-offset-[-2px]');
    expect(summary).toContain('focus-visible:outline-[#003087]');
    expect(summary).toContain('focus-visible:ring-2');
    expect(summary).toContain('focus-visible:ring-inset');
    expect(summary).toContain('focus-visible:ring-[#003087]');
    // Không còn offset dương bị li overflow-hidden cắt mất.
    expect(summary).not.toContain('outline-offset-1');
    expect(summary).not.toContain('outline-offset-2');
  });

  it('li chứa summary vẫn overflow-hidden bo góc, tiền tố ẩn giữ ngữ cảnh', () => {
    const clients = read('src/components/ClientsDataPanel.tsx');
    expect(clients).toContain(
      '<li key={typeCode} className="overflow-hidden rounded-sm border border-[#d8dde0] bg-white shadow-none">',
    );
    expect(clients).toContain('<span className="sr-only">Loại từ điển: </span>');
  });

  it('component không tương tác không giả vờ có tiêu điểm, còn lại có focus-visible', () => {
    for (const file of componentFiles) {
      const text = read(`src/components/${file}`);
      const interactive = /<(button|input|select|textarea|summary|Link|AppButton)\b/.test(text);
      if (interactive) {
        expect(text, file).toContain('focus-visible:');
      }
    }
    // DetailGroups/Mau3Alert chỉ trình bày: không phần tử tương tác.
    for (const file of ['DetailGroups.tsx', 'Mau3Alert.tsx']) {
      const text = read(`src/components/${file}`);
      expect(/<(button|input|select|textarea|summary)\b/.test(text), file).toBe(false);
    }
  });
});

describe('vòng 49 S3 — thứ tự tiêu đề, nhãn biểu tượng, đích chạm, tương phản', () => {
  it('tiêu đề trong từng component không nhảy cấp', () => {
    for (const file of componentFiles) {
      const text = read(`src/components/${file}`);
      const levels = [...text.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
      if (levels.length === 0) continue;
      expect(levels[0], `${file} tiêu đề đầu`).toBeLessThanOrEqual(2);
      for (let i = 1; i < levels.length; i += 1) {
        expect(levels[i] - levels[i - 1], `${file} h${levels[i - 1]}->h${levels[i]}`).toBeLessThanOrEqual(1);
      }
    }
    // Chỉ biểu mẫu đăng nhập mang h1 của trang; component còn lại
    // bắt đầu từ h2 dưới h1 của trang chứa nó.
    const withH1 = componentFiles.filter((f) => /<h1\b/.test(read(`src/components/${f}`)));
    expect(withH1).toEqual(['LoginForm.tsx']);
  });

  it('biểu tượng trang trí ẩn, biểu đồ có nhãn, nút Hiện/Ẩn có nhãn và ≥44px', () => {
    for (const file of ['ChargeFeeBrowse.tsx', 'DiagnoseLookup.tsx']) {
      expect(read(`src/components/${file}`), file).toContain('<svg aria-hidden="true"');
    }
    const login = read('src/components/LoginForm.tsx');
    // Hai biểu tượng người dùng/khóa nằm trong span aria-hidden.
    expect(login.match(/<span aria-hidden="true" className="pointer-events-none absolute left-3/g)).toHaveLength(2);
    expect(login).toContain("aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}");
    expect(login).toContain('aria-pressed={showPassword}');
    expect(login).toContain('inline-flex min-h-[44px] min-w-[44px] items-center justify-center');
    const chart = read('src/components/VisitNumChart.tsx');
    expect(chart).toContain('role="img"');
    expect(chart).toContain('aria-label={`Biểu đồ đường số lượng người khám 12 tháng:');
  });

  it('đích chạm nhãn hộp kiểm và nút chi tiết ≥44px', () => {
    const auth = read('src/components/AppOrgAuthClient.tsx');
    // Vòng 55 S3: con trỏ nhãn ô tích theo điều kiện khóa.
    expect(auth).toContain("flex min-h-[44px] ${busy || staleAuth ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-[#f0f4f5]'} items-center gap-3");
    const tools = read('src/components/BaseDot160Tools.tsx');
    expect(tools).toContain("flex min-h-[44px] min-w-[44px] ${busy ? 'cursor-not-allowed' : 'cursor-pointer hover:");
    for (const file of ['OrgsClient.tsx', 'SystemAppsClient.tsx']) {
      const text = read(`src/components/${file}`);
      expect(text, file).toContain('inline-flex min-h-[44px] min-w-[44px] items-center justify-center');
      expect(text, file).toContain('focus-visible:outline-[#003087]');
    }
  });

  it('tương phản chữ đạt AA và viền tiêu điểm đạt ngưỡng phi văn bản', () => {
    // Chữ thường trên trắng/xám nhạt mẫu 3.
    for (const fg of ['212b32', '1f2a33', '4c6272', '425466', '5a6b76', '003087', 'b91c1c']) {
      expect(contrastRatio(fg, 'ffffff'), `#${fg} trên trắng`).toBeGreaterThanOrEqual(4.5);
    }
    for (const fg of ['212b32', '4c6272', '003087']) {
      expect(contrastRatio(fg, 'f0f4f5'), `#${fg} trên xám nhạt`).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrastRatio('ffffff', '003087'), 'trắng trên xanh biển').toBeGreaterThanOrEqual(4.5);
    // Viền tiêu điểm #003087 trên nền summary xám nhạt và nền trắng.
    expect(contrastRatio('003087', 'f0f4f5')).toBeGreaterThanOrEqual(3);
    expect(contrastRatio('003087', 'ffffff')).toBeGreaterThanOrEqual(3);
  });

  it('0 ký tự CJK trong components (trừ Shell)', () => {
    for (const file of componentFiles) {
      expect(/[\u3400-\u9fff]/.test(read(`src/components/${file}`)), file).toBe(false);
    }
  });
});
