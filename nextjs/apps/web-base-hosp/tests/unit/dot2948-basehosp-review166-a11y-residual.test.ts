import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2948 (review166 slice6, residual a11y shared components dot2939).
 * Phạm vi CHỈ SysDictionary/DiagnoseLookup/BaseCrudClient (pagination),
 * ngoài globals/Consult/harness/Shell.
 * Audit tại base cb6fb5c79 (senior tự approve):
 * - 44px: mọi button/input/select/textarea/AppButton trong 3 file đều
 *   min-h-[44px] trực tiếp, qua btnCls/btnGhostCls/inputCls, AppButton
 *   dùng chung, hoặc checkbox h-11 w-11 — 0 offender (khóa ở dưới).
 * - Tên rỗng: 0 nút không tên; input/select đều trong <label> hoặc
 *   htmlFor. Defect thật còn lại:
 *   1. Phân trang chính BaseCrudClient tên chung "Phân trang danh
 *      sách"/"Trang trước/sau": trang chẩn đoán có DiagnoseLookup +
 *      2 BaseCrudClient (Quản trị chẩn đoán + Quản trị phẫu thuật),
 *      trang loại từ điển có SysDictionary + BaseCrudClient — 2-3 cụm
 *      trùng tên nút, nav của 2 BaseCrud trùng hệt (dot2939 mới tách
 *      panel quyền ủy quyền; tiền lệ dot2652 đặt tên theo đối tượng).
 *   2. SysDictionary/DiagnoseLookup nút "Trang trước/sau" trùng tên
 *      với phân trang BaseCrud cùng trang.
 *   3. DiagnoseLookup ô tìm có <label htmlFor> "Tìm theo mã hoặc tên
 *      chẩn đoán" nhưng aria-label khác đè tên truy cập — nhãn hiển
 *      thị không nằm trong tên (WCAG 2.5.3 Label in Name, điều khiển
 *      giọng nói gọi theo nhãn nhìn thấy sẽ trượt).
 *   4. SysDictionary vùng cuộn bảng + caption luôn ghi "mục từ điển"
 *      kể cả mức 1 đang liệt kê LOẠI từ điển — tên vùng/caption sai
 *      đối tượng ở mức loại.
 * - focus-visible: globals :focus-visible outline + forced-colors
 *   (chỉ đọc kiểm chứng), BaseCrud/AppButton ring riêng; SysDictionary/
 *   DiagnoseLookup không outline-none nên hưởng outline toàn portal.
 * Residual: screen-reader thật BLOCKED trong VM, live boundingBox do
 * web-checker; X-21 giữ PARTIAL, không tuyên bố đóng mục.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const sysDict = read('src/components/SysDictionary.tsx');
const diagnose = read('src/components/DiagnoseLookup.tsx');
const baseCrud = read('src/components/BaseCrudClient.tsx');

describe('dot2948 audit khóa nền: 44px + focus-visible giữ nguyên', () => {
  it('3 file: mọi control đều có 44px tường minh', () => {
    const offenders: string[] = [];
    for (const [name, src] of [
      ['SysDictionary.tsx', sysDict],
      ['DiagnoseLookup.tsx', diagnose],
      ['BaseCrudClient.tsx', baseCrud],
    ] as const) {
      for (const m of src.matchAll(/<(button|input|select|textarea|AppButton)\b/g)) {
        let depth = 0;
        let i = m.index;
        while (i < src.length) {
          if (src[i] === '{') depth += 1;
          else if (src[i] === '}') depth -= 1;
          else if (src[i] === '>' && depth === 0) break;
          i += 1;
        }
        const tag = src.slice(m.index, i + 1);
        const ok =
          tag.includes('min-h-[44px]') ||
          tag.includes('h-11 w-11') ||
          m[1] === 'AppButton' ||
          /\b(btnCls|btnGhostCls|inputCls)\b/.test(tag);
        if (!ok) offenders.push(`${name}:${src.slice(0, m.index).split('\n').length}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('focus-visible: globals outline + forced-colors; 2 file không outline-none', () => {
    const globals = read('src/app/globals.css');
    expect(globals).toContain(':focus-visible');
    expect(globals).toContain('forced-colors: active');
    expect(sysDict).not.toContain('outline-none');
    expect(diagnose).not.toContain('outline-none');
    expect(baseCrud).toContain('focus-visible:ring-2');
  });
});

describe('dot2948 fix 1: phân trang chính BaseCrud phân biệt đối tượng', () => {
  it('nav + nút prev/next gắn config.title, giữ nhãn hiển thị đầu tên', () => {
    expect(baseCrud).toContain('aria-label={`Phân trang danh sách ${config.title}`}');
    expect(baseCrud).toContain('aria-label={`Trang trước ${config.title}`}');
    expect(baseCrud).toContain('aria-label={`Trang sau ${config.title}`}');
    expect(baseCrud).not.toContain('aria-label="Phân trang danh sách"');
  });
});

describe('dot2948 fix 2: nút phân trang SysDictionary/DiagnoseLookup riêng tên', () => {
  it('SysDictionary prev/next gắn "từ điển"', () => {
    expect(sysDict).toContain('aria-label="Trang trước từ điển"');
    expect(sysDict).toContain('aria-label="Trang sau từ điển"');
    expect(sysDict).toContain('aria-label="Phân trang từ điển"');
  });

  it('DiagnoseLookup prev/next gắn "kết quả tra cứu chẩn đoán"', () => {
    expect(diagnose).toContain('aria-label="Trang trước kết quả tra cứu chẩn đoán"');
    expect(diagnose).toContain('aria-label="Trang sau kết quả tra cứu chẩn đoán"');
    expect(diagnose).toContain('aria-label="Phân trang kết quả tra cứu chẩn đoán"');
  });
});

describe('dot2948 fix 3: DiagnoseLookup nhãn hiển thị là tên truy cập', () => {
  it('ô tìm không còn aria-label đè <label htmlFor>', () => {
    expect(diagnose).toContain('htmlFor="chan-doan-search-input"');
    expect(diagnose).toContain('Tìm theo mã hoặc tên chẩn đoán');
    expect(diagnose).not.toContain('aria-label="Từ khóa tìm kiếm (mã hoặc tên chẩn đoán)"');
  });
});

describe('dot2948 fix 4: SysDictionary vùng bảng/caption đúng mức loại/mục', () => {
  it('aria-label vùng cuộn + caption đổi theo selectedType', () => {
    expect(sysDict).toContain("'Bảng danh sách loại từ điển (cuộn ngang)'");
    expect(sysDict).toContain("'Bảng danh sách mục từ điển (cuộn ngang)'");
    expect(sysDict).toContain("'Danh sách loại từ điển'");
    expect(sysDict).toContain("'Danh sách mục từ điển'");
    expect(sysDict).not.toContain('aria-label="Bảng danh sách mục từ điển (cuộn ngang)"');
    expect(sysDict).not.toContain('<caption className="sr-only">Danh sách mục từ điển</caption>');
  });
});
