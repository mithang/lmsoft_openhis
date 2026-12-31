import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 56 slice S3 web-base-web — rà accessibility/diacritics
 * (focus, aria, đích chạm 44px, tương phản, tiếng Việt có dấu,
 * 0 CJK) ngoài Shell.tsx/globals.css.
 *
 * Khuyết thật còn sót sau vòng 51/55 S3 (role="alert" không bọc
 * nút/liên kết hành động): Mau3ErrorState (Mau3States.tsx, mới
 * thêm vòng 55 S2) đặt role="alert" lên cả hộp chứa nút
 * "Thử lại", và cả 7 nơi dùng đều truyền onRetry nên nút luôn
 * nằm trong vùng live assertive — trình đọc màn hình đọc dồn
 * nút cùng thông báo lỗi và khó tới bằng điều hướng nút. Nay
 * role="alert" chỉ bọc tiêu đề + mô tả, nút nằm ngoài vùng
 * live nhưng vẫn trong hộp trắng vạch đỏ; khối alert gỡ vạch
 * trái/đệm trái mà globals.css gắn cho mọi [role='alert']
 * trong main (!border-l-0 !pl-0) để không thành vạch đỏ thứ
 * hai lồng trong hộp. Không đổi chữ, onRetry hay nơi dùng.
 *
 * Rà soát không thấy khuyết khác trong phạm vi: 0 CJK trong
 * src, chữ hiển thị có dấu, cặp chữ/nền đang dùng đạt AA,
 * không tabIndex dương. Guard quét tĩnh, không thay kiểm
 * chứng trình đọc màn hình thật (BLOCKED trong VM) hay
 * web-checker live của vòng.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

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

const states = read('src/components/Mau3States.tsx');
const errorState = states.slice(states.indexOf('export function Mau3ErrorState'));

describe('vòng 56 S3 — Mau3ErrorState: nút Thử lại ngoài role="alert"', () => {
  it('chỉ một role="alert", bọc tiêu đề + mô tả, không bọc nút', () => {
    expect(errorState.match(/<div role="alert"/g) ?? []).toHaveLength(1);
    const alertStart = errorState.indexOf('<div role="alert"');
    const alertEnd = errorState.indexOf('</div>', alertStart);
    expect(alertStart).toBeGreaterThan(-1);
    const alertBlock = errorState.slice(alertStart, alertEnd);
    expect(alertBlock).toContain('{title}');
    expect(alertBlock).toContain('{description}');
    expect(alertBlock).not.toContain('<button');
    expect(alertBlock).not.toContain('onRetry');
    // Nút nằm sau khối alert đóng, vẫn trong hộp lỗi.
    const buttonAt = errorState.indexOf('<button');
    expect(buttonAt).toBeGreaterThan(alertEnd);
  });

  it('hộp ngoài giữ nguyên trắng/vạch đỏ, khối alert gỡ vạch globals gắn thêm', () => {
    expect(errorState).toContain(
      // Vòng 71 S2: hộp lỗi căn trái tường minh.
      'w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 border-l-red-700 bg-white px-4 py-4 text-left text-red-800 shadow-none',
    );
    // Hộp ngoài không còn mang role="alert" (chỉ khối chữ bên trong).
    expect(errorState).not.toMatch(/<div\s+role="alert"\s+className="w-full/);
    expect(errorState).toContain('<div role="alert" className="!border-l-0 !pl-0">');
  });

  it('nút Thử lại giữ nguyên chữ/onRetry, đích chạm 44px hai chiều + focus đặc 2px', () => {
    expect(errorState).toContain('type="button"');
    expect(errorState).toContain('onClick={onRetry}');
    expect(errorState).toContain('Thử lại');
    expect(errorState).toContain('min-h-[44px] min-w-[44px]');
    expect(errorState).toContain('focus-visible:outline-2');
    expect(errorState).toContain('focus-visible:outline-[#003087]');
    // Chữ lỗi đỏ, chữ mô tả tối, chữ nút xanh biển trên trắng đều đạt AA.
    expect(contrastRatio('991b1b', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('212b32', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('003087', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('003087', 'f0f4f5')).toBeGreaterThanOrEqual(4.5);
  });

  it('trạng thái tải giữ nguyên role="status" lịch sự, vòng quay trang trí', () => {
    const loading = states.slice(0, states.indexOf('export function Mau3ErrorState'));
    expect(loading).toContain('role="status"');
    expect(loading).toContain('aria-live="polite"');
    expect(loading).toContain('aria-hidden="true"');
    expect(loading).toContain('motion-reduce:animate-none');
    expect(loading).not.toContain('<button');
  });

  it('cả 7 nơi dùng truyền onRetry với tiêu đề tiếng Việt có dấu', () => {
    const callSites: Array<[string, string]> = [
      ['src/app/du-lieu-co-ban/CatalogClient.tsx', 'Không tải được danh sách'],
      ['src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx', 'Không tải được danh sách bác sĩ'],
      [
        'src/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink.tsx',
        'Không tải được liên hệ dạng bào chế – cách dùng',
      ],
      ['src/app/quan-tri/nguoi-dung/UsersClient.tsx', 'Không tải được danh sách người dùng'],
      [
        'src/app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx',
        'Không tải được hồ sơ người dùng',
      ],
      ['src/components/ChargeFeeBrowse.tsx', 'Không tải được nhóm thu phí'],
      ['src/components/ServerPagedBrowse.tsx', 'Không tải được dữ liệu'],
    ];
    for (const [rel, title] of callSites) {
      const src = read(rel);
      expect(src, rel).toContain(`title="${title}"`);
      expect(src, rel).toMatch(/<ErrorState[\s\S]{0,200}?onRetry=/);
    }
    // Chữ mặc định của hộp có dấu đầy đủ.
    expect(states).toContain("label = 'Đang tải…'");
    expect(states).toContain("title = 'Đã xảy ra lỗi'");
  });
});

describe('vòng 56 S3 — 0 CJK, không tabIndex dương trong src (trừ Shell)', () => {
  it('quét toàn bộ .ts/.tsx', () => {
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
      );
    const files = walk(join(appRoot, 'src')).filter(
      (f) => /\.(ts|tsx)$/.test(f) && !f.endsWith('Shell.tsx'),
    );
    expect(files.length).toBeGreaterThan(50);
    for (const file of files) {
      const src = readFileSync(file, 'utf8');
      expect(src, file).not.toMatch(/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/);
      expect(src, file).not.toMatch(/tabIndex=\{[1-9]/);
    }
  });
});
