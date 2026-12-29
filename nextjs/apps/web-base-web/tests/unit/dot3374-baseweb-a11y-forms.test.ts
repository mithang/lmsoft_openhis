import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3374 slice 6/6 web-base-web vòng 5 — trợ năng biểu mẫu/trang
 * trong login, gioi-thieu, tu-dien, co-so (chỉ các thư mục này).
 * Senior tự duyệt (workflow 6 bước): không còn window.confirm sót
 * trong phạm vi (đã chuyển OceanConfirmDialog ở dot-3365, nay khóa
 * guard); login thêm liên kết bỏ qua tới biểu mẫu vì trang không có
 * Shell; hero/thẻ dùng aria-labelledby trỏ tới tiêu đề thật thay
 * nhãn trùng; liên kết duy nhất giữ đích chạm ≥44px + vòng focus và
 * có aria-describedby; trường biểu mẫu ủy quyền BaseCrudClient đều
 * có nhãn tiếng Việt có dấu và placeholder bổ sung không thay nhãn.
 */
const read = (path: string) => readFileSync(path, 'utf8');
const SCOPE_DIRS = [
  'src/app/login',
  'src/app/gioi-thieu',
  'src/app/tu-dien',
  'src/app/co-so',
];
const scopeFiles = SCOPE_DIRS.flatMap((dir) =>
  readdirSync(dir, { recursive: true })
    .map(String)
    .filter((f) => /\.(ts|tsx)$/.test(f))
    .map((f) => join(dir, f)),
);

describe('dot-3374 không còn hộp thoại trình duyệt trong phạm vi', () => {
  it('mọi file login/gioi-thieu/tu-dien/co-so không có confirm/alert/prompt', () => {
    expect(scopeFiles.length).toBe(6);
    for (const f of scopeFiles) {
      const src = read(f);
      expect(src, f).not.toContain('window.confirm(');
      expect(src, f).not.toContain('window.alert(');
      expect(src, f).not.toContain('window.prompt(');
    }
  });

  it('phần tử tương tác trong phạm vi đều có đích chạm ≥44px và focus rõ', () => {
    for (const f of scopeFiles) {
      const src = read(f);
      // Chỉ liên kết viết trực tiếp trong trang; nút/trường còn lại
      // ủy quyền component dùng chung (đã khóa 44px ở dot-3359/3365).
      for (const tag of src.match(/<(?:a|Link)\b[\s\S]*?>/g) ?? []) {
        expect(tag, f).toContain('min-h-[44px]');
        expect(tag, f).toMatch(/focus(-visible)?:/);
      }
    }
  });
});

describe('dot-3374 login: bỏ qua tới biểu mẫu, nhãn danh sách', () => {
  const src = read('src/app/login/page.tsx');

  it('liên kết bỏ qua trỏ tới đích nhận focus, hiện khi focus bàn phím', () => {
    expect(src).toContain('href="#bieu-mau-dang-nhap"');
    expect(src).toContain('Bỏ qua phần giới thiệu — tới biểu mẫu đăng nhập');
    expect(src).toContain('sr-only focus:not-sr-only');
    expect(src).toContain('focus:min-h-[44px]');
    expect(src).toContain('id="bieu-mau-dang-nhap" tabIndex={-1}');
  });

  it('danh sách điểm chính có nhãn; h1 duy nhất vẫn ở LoginForm', () => {
    expect(src).toContain('<ul aria-label="Điểm chính"');
    expect(src).not.toContain('<h1');
    expect(read('src/components/LoginForm.tsx')).toContain('<h1');
  });
});

describe('dot-3374 gioi-thieu/tu-dien: aria-labelledby tới tiêu đề thật', () => {
  it('gioi-thieu: từng thẻ trỏ tới h2, không nhãn trùng', () => {
    const src = read('src/app/gioi-thieu/page.tsx');
    expect(src).toContain('aria-labelledby={`gioi-thieu-the-${index}`}');
    expect(src).toContain('<h2 id={`gioi-thieu-the-${index}`}');
    expect(src).not.toContain('aria-label={card.title}');
  });

  it('tu-dien: mục dùng chung + liên kết có mô tả, giữ 44px/focus', () => {
    const src = read('src/app/tu-dien/page.tsx');
    expect(src).toContain('aria-labelledby="tu-dien-dung-chung-tieu-de"');
    expect(src).toContain('<h2 id="tu-dien-dung-chung-tieu-de"');
    expect(src).toContain('aria-describedby="tu-dien-dung-chung-mo-ta"');
    expect(src).toContain('<p id="tu-dien-dung-chung-mo-ta"');
    expect(src).toContain('min-h-[44px]');
    expect(src).toContain('focus-visible:ring-2');
    expect(src).toContain("placeholder: 'Vui lòng nhập mô tả'");
    expect(src).toContain("placeholder: 'Vui lòng nhập thứ tự'");
  });
});

describe('dot-3374 co-so: hero có nhãn, trường đều có nhãn tiếng Việt', () => {
  const pages: [string, string][] = [
    ['src/app/co-so/page.tsx', 'co-so-tieu-de'],
    ['src/app/co-so/chi-tiet/page.tsx', 'co-so-chi-tiet-tieu-de'],
    ['src/app/co-so/ung-dung/page.tsx', 'co-so-ung-dung-tieu-de'],
  ];

  it('ba trang hero aria-labelledby khớp id h1', () => {
    for (const [file, id] of pages) {
      const src = read(file);
      expect(src, file).toContain(`aria-labelledby="${id}"`);
      expect(src, file).toContain(`<h1 id="${id}"`);
    }
  });

  it('mọi trường khai báo đều có label; placeholder bổ sung có dấu', () => {
    for (const [file] of [...pages, ['src/app/tu-dien/page.tsx', ''] as [string, string]]) {
      const src = read(file);
      const fields = src.match(/\{ name: '[^']+'[^}]*\}/g) ?? [];
      expect(fields.length, file).toBeGreaterThan(0);
      for (const field of fields) {
        expect(field, `${file}: ${field}`).toMatch(/label: '[^']+'/);
      }
    }
    const coSo = read('src/app/co-so/page.tsx');
    for (const placeholder of [
      'Vui lòng nhập tên ngắn',
      'Vui lòng nhập mã quốc gia',
      'Vui lòng nhập số điện thoại',
      'Vui lòng nhập địa chỉ email',
      'Vui lòng nhập giới thiệu',
    ]) {
      expect(coSo).toContain(`placeholder: '${placeholder}'`);
    }
    const ungDung = read('src/app/co-so/ung-dung/page.tsx');
    expect(ungDung).toContain("placeholder: 'Vui lòng nhập tên ứng dụng'");
    expect(ungDung).toContain("placeholder: 'Vui lòng nhập địa chỉ máy chủ'");
  });
});
