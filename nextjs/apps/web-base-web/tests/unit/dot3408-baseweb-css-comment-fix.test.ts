import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import postcss from 'postcss';
import { describe, expect, it } from 'vitest';

/**
 * dot-3408 (slice sửa defect vòng 10 web-base-web): chú thích CSS
 * trong globals.css bị đóng sớm bởi cách viết tắt selector họ
 * his-nav kèm dấu sao và gạch chéo (merge dot-3396), khiến bản
 * dựng Next.js lỗi "Unknown word" tại dòng 1076 cột 15.
 * Planning: defect thuần cú pháp chú thích, không đổi giao diện,
 * nghiệp vụ hay dữ liệu; cách sửa là viết lại câu chú thích bằng
 * chữ thường, không dùng dấu sao kèm gạch chéo.
 * Review (senior tự approve): giữ nguyên toàn bộ selector và
 * khai báo CSS, chỉ sửa chữ trong chú thích; khóa hồi quy bằng
 * kiểm tra quét toàn file để lỗi tương tự không quay lại.
 * Development: chỉ globals.css và file kiểm tra này.
 * Testing: PostCSS phân tích toàn file, quét chú thích đóng sớm,
 * cân ngoặc nhọn, selector ngay sau khối chú thích còn nguyên.
 * Review (kết quả): đối chiếu diff chỉ gồm chữ chú thích.
 * Publishing: commit local cho parent xét duyệt, không tự
 * merge/push; bản dựng Next.js đầy đủ do controller chạy theo
 * cổng bộ nhớ dùng chung.
 */
const css = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8');

interface ScanResult {
  opens: number;
  closes: number;
  strayCloseLines: number[];
  unterminatedCommentLine: number | null;
  braceOpens: number;
  braceCloses: number;
  minBraceDepth: number;
  finalBraceDepth: number;
}

/** Quét toàn file: chú thích, chuỗi ký tự và ngoặc nhọn. */
function scanCss(source: string): ScanResult {
  const result: ScanResult = {
    opens: 0,
    closes: 0,
    strayCloseLines: [],
    unterminatedCommentLine: null,
    braceOpens: 0,
    braceCloses: 0,
    minBraceDepth: 0,
    finalBraceDepth: 0,
  };
  let depth = 0;
  let line = 1;
  let i = 0;
  while (i < source.length) {
    const ch = source[i] as string;
    const next = source[i + 1] ?? '';
    if (ch === '\n') {
      line += 1;
      i += 1;
    } else if (ch === '/' && next === '*') {
      result.opens += 1;
      const startLine = line;
      const end = source.indexOf('*/', i + 2);
      if (end === -1) {
        result.unterminatedCommentLine = startLine;
        break;
      }
      result.closes += 1;
      line += source.slice(i, end + 2).split('\n').length - 1;
      i = end + 2;
    } else if (ch === '*' && next === '/') {
      // Đóng chú thích lạc: dấu hiệu chú thích trước đó đã bị
      // đóng sớm (ví dụ viết tắt selector bằng dấu sao/gạch chéo).
      result.strayCloseLines.push(line);
      i += 2;
    } else if (ch === '"' || ch === "'") {
      // Bỏ qua nội dung chuỗi, kể cả ký tự thoát.
      i += 1;
      while (i < source.length && source[i] !== ch) {
        if (source[i] === '\\') i += 1;
        if (source[i] === '\n') line += 1;
        i += 1;
      }
      i += 1;
    } else if (ch === '{') {
      result.braceOpens += 1;
      depth += 1;
      i += 1;
    } else if (ch === '}') {
      result.braceCloses += 1;
      depth -= 1;
      result.minBraceDepth = Math.min(result.minBraceDepth, depth);
      i += 1;
    } else {
      i += 1;
    }
  }
  result.finalBraceDepth = depth;
  return result;
}

describe('dot-3408 sửa chú thích CSS đóng sớm trong globals.css', () => {
  it('không còn cách viết tắt selector bằng dấu sao kèm gạch chéo', () => {
    expect(css).not.toContain('.his-nav-*/');
    expect(css).not.toContain('.his-home-*/');
    // Mọi selector viết tắt kiểu ".tên-*/" đều đóng chú thích sớm.
    expect(css.match(/\.[a-z][a-z0-9-]*-\*\//g) ?? []).toEqual([]);
    expect(css).toContain('Chỉ các selector họ his-brand,');
    expect(css).toContain('his-menu-group và his-login');
  });

  it('quét toàn file: không đóng chú thích lạc, không chú thích dở dang', () => {
    const scan = scanCss(css);
    expect(scan.strayCloseLines).toEqual([]);
    expect(scan.unterminatedCommentLine).toBeNull();
    expect(scan.opens).toBeGreaterThan(0);
    expect(scan.opens).toBe(scan.closes);
    // Số lần xuất hiện thô phải khớp: không còn cặp đóng thừa.
    expect(css.split('/*').length - 1).toBe(scan.opens);
    expect(css.split('*/').length - 1).toBe(scan.closes);
  });

  it('ngoặc nhọn cân bằng toàn file, không âm ở bất kỳ điểm nào', () => {
    const scan = scanCss(css);
    expect(scan.braceOpens).toBeGreaterThan(0);
    expect(scan.braceOpens).toBe(scan.braceCloses);
    expect(scan.minBraceDepth).toBe(0);
    expect(scan.finalBraceDepth).toBe(0);
  });

  it('PostCSS phân tích được toàn file, hết lỗi Unknown word', () => {
    const root = postcss.parse(css, { from: 'src/app/globals.css' });
    const selectors: string[] = [];
    root.walkRules((rule) => {
      selectors.push(rule.selector);
    });
    expect(selectors.length).toBeGreaterThan(100);
    // Selector ngay sau khối chú thích dot-3396 còn nguyên, chứng
    // tỏ phần CSS sau chú thích không bị nuốt hay cắt cụt.
    expect(selectors).toContain('.his-brand::after');
    expect(selectors).toContain('.his-nav-chevron');
    expect(selectors).toContain('.his-topbar');
  });
});
