import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 46 slice S3 web-base-web — accessibility + tiếng Việt có
 * dấu, mở rộng phạm vi quét của vòng 45 (chỉ page.tsx +
 * components) sang TOÀN BỘ src/**\/*.tsx trừ Shell.tsx (slice
 * khung) — các component lồng trong src/app (CatalogClient,
 * DutyDoctors, UsersClient, ChangePasswordClient,
 * PremiumGuideStrip…) trước đây nằm ngoài guard.
 *
 * Lỗi thật đã sửa:
 * 1) DutyDoctors: vùng bảng bác sĩ cuộn ngang là div thường,
 *    bàn phím không cuộn ngang xem cột khuất được — nay
 *    role=region có nhãn + tabIndex 0 + viền tiêu điểm như mọi
 *    bảng khác của cổng.
 * 2) UsersClient: hai lớp overflow-x-auto lồng nhau, lớp trong
 *    mới là lớp cuộn thật nên tiêu điểm ở vùng ngoài
 *    (role region tabIndex 0) bấm mũi tên không cuộn được; nay
 *    chỉ lớp ngoài cuộn. Ô tổ chức trống đọc rõ "Chưa có tên tổ
 *    chức" thay chỉ dấu gạch.
 * 3) ChangePasswordClient: section tabIndex -1 không có viền
 *    tiêu điểm và aria-label trùng chữ h2 — nay có viền tiêu
 *    điểm và aria-labelledby trỏ tới chính h2.
 * 4) PremiumGuideStrip: tiêu đề "Cách dùng nhanh" chỉ là đoạn
 *    văn in đậm, điều hướng bằng tiêu đề không tới được — nay
 *    là h2 thật.
 * 5) CatalogClient: role=status bọc cả ba thẻ số liệu nên mỗi
 *    ký tự gõ tìm kiếm trình đọc màn hình đọc lại toàn bộ tổng
 *    quan — nay vùng live chỉ bọc câu tổng số khớp/tổng.
 *
 * Kiểm chứng trình đọc màn hình thật (NVDA/VoiceOver/Orca) vẫn
 * BLOCKED trong VM này — guard ở đây là quét tĩnh + tương phản
 * tính toán, không thay thế kiểm chứng đó.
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
const scope = scopeFiles.map((f) => ({
  rel: relative(appRoot, f),
  text: readFileSync(f, 'utf8'),
}));

/** Bỏ chú thích khối/dòng để thẻ nhắc trong comment không bị quét nhầm. */
function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
}

/** Trích mọi thẻ mở JSX (tới dấu > ở độ sâu ngoặc 0, tôn trọng chuỗi). */
function openingTags(text: string): string[] {
  const tags: string[] = [];
  for (const m of text.matchAll(/<([A-Za-z][\w.]*)\b/g)) {
    let i = m.index + m[0].length;
    let depth = 0;
    let quote: string | null = null;
    while (i < text.length) {
      const ch = text[i];
      if (quote) {
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'" || ch === '`') quote = ch;
      else if (ch === '{') depth += 1;
      else if (ch === '}') depth -= 1;
      else if (ch === '>' && depth === 0) break;
      i += 1;
    }
    tags.push(text.slice(m.index, i + 1).replace(/\s+/g, ' '));
  }
  return tags;
}

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 46 S3 — sửa khuyết thật ở component lồng trong src/app', () => {
  it('DutyDoctors: vùng bảng cuộn ngang có nhãn + tabIndex + viền tiêu điểm', () => {
    const duty = read('src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx');
    expect(duty).toContain(
      'role="region" aria-label="Bảng danh sách bác sĩ ngoại trú theo chức vụ, cuộn ngang để xem thêm cột" tabIndex={0}',
    );
    expect(duty).toContain('data-testid="duty-doctors-table"');
    // Vòng 47 S7 (buildfix): nhánh else của ternary mở bằng
    // comment JSX đứng trước <div role="region"> mà không bọc
    // fragment là lỗi cú pháp JSX (build: Expected '</', got
    // 'role') — guard tĩnh vòng 46 đọc text nên đã bỏ sót.
    // Khóa đúng dạng đã sửa: fragment bọc comment + div region,
    // đóng fragment trước khi đóng ternary.
    expect(duty).toMatch(
      /\) : \(\s*<>\s*\{\/\* Vòng 46 S3 \(a11y\)[\s\S]*?\*\/\}\s*<div role="region"/,
    );
    expect(duty).toMatch(/<\/div>\s*<\/>\s*\)\}\s*<\/section>/);
    expect(duty).not.toMatch(/\) : \(\s*\{\/\*/);
  });

  it('UsersClient: chỉ một lớp cuộn ngang, ô tổ chức trống đọc rõ', () => {
    const users = read('src/app/quan-tri/nguoi-dung/UsersClient.tsx');
    expect(users).toContain(
      'data-testid="nguoi-dung-table" className="his-crud-table min-w-0 max-w-full rounded-[2px]"',
    );
    expect(users).toContain(
      '<span aria-hidden="true">—</span><span className="sr-only">Chưa có tên tổ chức</span>',
    );
  });

  it('ChangePasswordClient: section có viền tiêu điểm, tên từ h2', () => {
    const change = read('src/app/doi-mat-khau/ChangePasswordClient.tsx');
    expect(change).toContain('aria-labelledby="change-password-heading"');
    expect(change).toContain('<h2 id="change-password-heading"');
    expect(change).not.toContain('aria-label="Đổi mật khẩu cá nhân"');
  });

  it('PremiumGuideStrip: tiêu đề hướng dẫn là h2 thật', () => {
    const strip = read('src/app/danh-muc-thuoc/PremiumGuideStrip.tsx');
    expect(strip).toMatch(/<h2 className="[^"]*">\s*Cách dùng nhanh\s*<\/h2>/);
  });

  it('CatalogClient: vùng live chỉ bọc câu tổng số, không cả ba thẻ', () => {
    const catalog = read('src/app/du-lieu-co-ban/CatalogClient.tsx');
    expect(catalog).toContain('<div data-testid={`${testId}-count`}');
    expect(catalog).not.toContain(
      '<div role="status" aria-live="polite" data-testid={`${testId}-count`}',
    );
    expect(catalog).toContain(
      '<p role="status" aria-live="polite" className="mt-1 text-sm text-[#4c6272]">',
    );
  });
});

describe('vòng 46 S3 — quét toàn src (trừ Shell): cuộn, tiêu điểm, đích chạm', () => {
  it('mọi vùng overflow-x-auto đều tới được bằng bàn phím (region + tabIndex)', () => {
    const offenders: string[] = [];
    for (const { rel, text } of scope) {
      const stripped = stripComments(text);
      for (const tag of openingTags(stripped)) {
        if (!tag.includes('overflow-x-auto')) continue;
        if (tag.includes('tabIndex={0}') && tag.includes('aria-label')) continue;
        offenders.push(`${rel}: ${tag.slice(0, 160)}`);
      }
      // Hằng lớp bảng dùng chung (mau3TableCls) chứa overflow-x-auto
      // ngoài thẻ: tệp định nghĩa nó phải gắn nó vào vùng region
      // tabIndex 0 có nhãn.
      if (stripped.includes('const mau3TableCls')) {
        expect(stripped, rel).toMatch(
          /role="region"[^>]*tabIndex=\{0\}[^>]*mau3TableCls|mau3TableCls[^>]*tabIndex=\{0\}/,
        );
      }
    }
    expect(offenders).toEqual([]);
  });

  it('mọi phần tử tabIndex -1 đều có viền tiêu điểm (trừ khung đăng nhập)', () => {
    const offenders: string[] = [];
    for (const { rel, text } of scope) {
      for (const tag of openingTags(stripComments(text))) {
        if (!tag.includes('tabIndex={-1}')) continue;
        // Khung chứa biểu mẫu đăng nhập là đích nhảy trang cố ý
        // không vẽ viền quanh cả khung (outline-none tường minh).
        if (tag.includes('id="bieu-mau-dang-nhap"')) continue;
        if (/focus(-visible)?:outline/.test(tag)) continue;
        offenders.push(`${rel}: ${tag.slice(0, 160)}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('mọi control tương tác đạt đích chạm ≥44px, không min-h dưới 44px', () => {
    const knownClass =
      /\b(btnCls|btnGhostCls|btnDangerCls|formBtnCls|formBtnGhostCls|formInputCls|inputCls|mau3\w*Cls|his-session-action)\b/;
    const offenders: string[] = [];
    for (const { rel, text } of scope) {
      for (const m of text.matchAll(/min-h-\[(\d+)px\]/g)) {
        expect(Number(m[1]), `${rel}: ${m[0]}`).toBeGreaterThanOrEqual(44);
      }
      for (const tag of openingTags(stripComments(text))) {
        if (!/^<(button|input|select|textarea|a|Link|summary)\b/.test(tag)) continue;
        if (tag.includes('type="hidden"') || tag.includes('type="checkbox"')) continue;
        if (/min-h-\[(44|48|56)px\]/.test(tag)) continue;
        if (knownClass.test(tag)) continue;
        // Tab dạng bào chế dùng hằng lớp `btn` khai min-h 44px
        // trong cùng tệp (kiểm chứng ngay dưới).
        if (tag.includes('className={`${btn}')) continue;
        offenders.push(`${rel}: ${tag.slice(0, 160)}`);
      }
    }
    expect(offenders).toEqual([]);
    expect(read('src/app/du-lieu-co-ban/dang-bao-che/DrugFormulationTabs.tsx')).toContain(
      "'inline-flex min-h-[44px] min-w-[44px]",
    );
  });
});

describe('vòng 46 S3 — tiếng Việt có dấu, CJK, tương phản AA', () => {
  it('0 ký tự CJK trong toàn bộ src (trừ Shell)', () => {
    for (const { rel, text } of scope) {
      expect(/[\u3400-\u9fff]/.test(text), rel).toBe(false);
    }
  });

  it('không cụm tiếng Việt thiếu dấu hiển thị trong toàn bộ src (trừ Shell)', () => {
    const undiacritized = [
      'dang nhap', 'mat khau', 'tim kiem', 'nguoi dung', 'du lieu co ban',
      'danh muc', 'trang thai', 'ket noi', 'chua co du lieu', 'them moi',
      'cap nhat', 'huy bo', 'quay lai', 'chi tiet', 'phan quyen',
      'tai khoan', 'benh nhan', 'thong tin', 'cau hinh', 'he thong',
      'quan tri', 'tu dien', 'gioi thieu', 'xac nhan', 'thanh cong',
      'that bai', 'vui long', 'tat ca', 'hien thi', 'ghi chu',
      'dang xuat', 'mo khoa', 'cach dung nhanh', 'chua co ten to chuc',
    ];
    for (const { rel, text } of scope) {
      const lower = text.toLowerCase();
      for (const phrase of undiacritized) {
        expect(lower.includes(phrase), `${rel}: "${phrase}"`).toBe(false);
      }
    }
  });

  it('mọi màu chữ hex và placeholder đạt ≥4,5:1 trên trắng, viền điều khiển ≥3:1', () => {
    const colors = new Set<string>();
    for (const { text } of scope) {
      for (const m of text.matchAll(/(?:placeholder:)?text-\[#([0-9A-Fa-f]{6})\]/g)) {
        colors.add(m[1].toUpperCase());
      }
    }
    expect(colors.size).toBeGreaterThan(0);
    for (const hex of colors) {
      expect(contrast(hex, 'FFFFFF'), `#${hex}`).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast('FFFFFF', '003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('768692', 'FFFFFF')).toBeGreaterThanOrEqual(3);
  });
});
