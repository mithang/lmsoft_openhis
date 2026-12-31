import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 47 slice S2 web-base-web — accessibility phân trang.
 *
 * Lỗi thật đã sửa: vòng 43 S1 đã quyết định nhãn trạng thái
 * phân trang dạng chữ (không phải liên kết/nút chọn trang)
 * không gắn aria-current="page" — thuộc tính đó dành cho mục
 * hiện tại trong một tập liên kết điều hướng (menu, breadcrumb
 * ở Shell); gắn lên dòng chữ "Trang x / y" khiến trình đọc màn
 * hình công bố thừa "trang hiện tại" cho một phần tử không
 * điều hướng được, và không nhất quán với trang chủ đã sửa.
 * Sáu nơi còn sót nay bỏ thuộc tính, giữ nguyên role="status"
 * (nơi đã có) để đổi trang vẫn được đọc lịch sự qua chữ
 * "Trang x / y", giữ nguyên đích chạm ≥44px và viền tiêu điểm
 * của các dòng trạng thái nhận tiêu điểm khi tới biên.
 *
 * Kèm theo: landmark phân trang của lưới dùng chung
 * (BaseCrudClient) trước đây tên chung chung "Phân trang danh
 * sách" — người dùng điều hướng theo landmark không biết đang
 * phân trang danh mục nào; nay nêu tên danh mục như
 * CatalogClient/ServerPagedBrowse ("Phân trang <tên>").
 *
 * Kiểm chứng trình đọc màn hình thật (NVDA/VoiceOver/Orca) vẫn
 * BLOCKED trong VM này — guard ở đây là quét tĩnh, không thay
 * thế kiểm chứng đó.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const scopeFiles = walk(join(appRoot, 'src'))
  .filter((f) => f.endsWith('.tsx') && !f.endsWith('/Shell.tsx'))
  .sort();

const paginationFiles = [
  'src/app/du-lieu-co-ban/CatalogClient.tsx',
  'src/app/quan-tri/nguoi-dung/UsersClient.tsx',
  'src/components/BaseCrudClient.tsx',
  'src/components/ChargeFeeBrowse.tsx',
  'src/components/DiagnoseLookup.tsx',
  'src/components/ServerPagedBrowse.tsx',
];

describe('vòng 47 S2 — nhãn trạng thái phân trang không aria-current', () => {
  it('không còn aria-current="page" ngoài Shell (menu/breadcrumb)', () => {
    const offenders = scopeFiles
      .filter((f) => readFileSync(f, 'utf8').includes('aria-current="page"'))
      .map((f) => relative(appRoot, f));
    expect(offenders).toEqual([]);
    // Shell giữ aria-current đúng chỗ: liên kết menu đang mở và
    // mục cuối breadcrumb — không thuộc phạm vi sửa này.
    const shell = read('src/components/Shell.tsx');
    expect(shell).toContain("aria-current={active ? 'page' : undefined}");
  });

  it('sáu nơi phân trang giữ chữ Trang x/y và vùng trạng thái lịch sự', () => {
    for (const rel of paginationFiles) {
      const text = read(rel);
      expect(text, rel).not.toContain('aria-current');
      expect(text, rel).toMatch(/Trang \{|trang \{page/);
    }
    for (const rel of paginationFiles.filter(
      (f) => !f.endsWith('UsersClient.tsx'),
    )) {
      expect(read(rel), rel).toContain('role="status" aria-live="polite"');
    }
    // Người dùng: tổng số đã qua vùng trạng thái riêng, nhãn
    // phân trang là chữ thường tránh đọc trùng hai vùng live.
    expect(read('src/app/quan-tri/nguoi-dung/UsersClient.tsx')).toContain(
      '<span>Trang {page} / {totalPages} — tổng {total} người dùng.</span>',
    );
  });

  it('dòng trạng thái nhận tiêu điểm khi tới biên vẫn có viền + đích chạm 44px', () => {
    for (const rel of [
      'src/app/du-lieu-co-ban/CatalogClient.tsx',
      'src/components/ChargeFeeBrowse.tsx',
    ]) {
      const text = read(rel);
      expect(text, rel).toContain('ref={pageStatusRef} tabIndex={-1}');
      expect(text, rel).toContain('min-h-[44px] items-center');
      expect(text, rel).toContain(
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]',
      );
    }
  });

  it('landmark phân trang nêu tên danh mục, không tên chung chung', () => {
    const crud = read('src/components/BaseCrudClient.tsx');
    expect(crud).toContain(
      '<nav aria-label={`Phân trang ${config.title}`}',
    );
    expect(crud).not.toContain('aria-label="Phân trang danh sách"');
    expect(read('src/app/du-lieu-co-ban/CatalogClient.tsx')).toContain(
      'aria-label={`Phân trang ${caption}`}',
    );
    expect(read('src/components/ServerPagedBrowse.tsx')).toContain(
      'aria-label={`Phân trang ${caption}`}',
    );
  });

  it('0 ký tự CJK trong phạm vi quét (trừ Shell)', () => {
    for (const f of scopeFiles) {
      expect(/[\u3400-\u9fff]/.test(readFileSync(f, 'utf8')), relative(appRoot, f)).toBe(false);
    }
  });
});
