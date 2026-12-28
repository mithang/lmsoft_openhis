import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2923 (review163 slice4, X-21): tu-van + to-hop mọi control
 * hiển thị >=44px. Senior tự approve: r162 live boundingBox
 * tu-van 18 control <44px (nút mã khoa h20, checkbox chuyên gia
 * 24) + to-hop 13 (nút mã h24, radio lọc 24) — nâng nút mã lên
 * min-h/min-w-[44px] và checkbox/radio h-11 w-11 (44px) +
 * accent-teal-700, giữ nguyên business/aria/handler. Control còn
 * lại đã qua inputCls/btnCls/btnGhostCls min-h-[44px] từ trước.
 * dot-2959: class nut ma khoa them disabled:opacity-50 (khoa
 * khi saving) — stale lock cap nhat, 44px giu nguyen.
 * Không shared/globals/Shell/route khác. X-21 giữ PARTIAL tới
 * khi web-checker đo lại boundingBox live + parent promote.
 * Cập nhật stale lock dot-2950 (review166 slice2b): class trần
 * `h-11 w-11 shrink-0 accent-teal-700` khóa ở bản gốc vẫn đo
 * 24x24 live — radio to-hop đã thêm p-2.5 từ dot-2934 (r165)
 * và checkbox tu-van thêm p-2.5 ở dot-2950; lock dưới đây theo
 * sự thật hiện tại `h-11 w-11 shrink-0 p-2.5 accent-teal-700`
 * cho cả hai, không nới lỏng tiêu chí 44px.
 */
const root = join(__dirname, '..', '..');
const consult = readFileSync(
  join(root, 'src/app/he-thong/tu-van/ConsultClient.tsx'),
  'utf8',
);
const combo = readFileSync(
  join(root, 'src/app/to-chuc/to-hop/CombinationClient.tsx'),
  'utf8',
);

function controlTags(src: string): string[] {
  // Quét opening tag có cân bằng {} + chuỗi: handler arrow `=>`
  // chứa `>` nên regex tới `>` đầu tiên sẽ cắt cụt tag.
  const tags: string[] = [];
  for (const m of src.matchAll(/<(?:button|input|select|textarea)\b/g)) {
    let i = m.index;
    let depth = 0;
    let quote = '';
    for (; i < src.length; i += 1) {
      const c = src[i];
      if (quote) {
        if (c === quote && src[i - 1] !== '\\') quote = '';
      } else if (c === '"' || c === "'" || c === '`') quote = c;
      else if (c === '{') depth += 1;
      else if (c === '}') depth -= 1;
      else if (c === '>' && depth === 0) break;
    }
    tags.push(src.slice(m.index, i + 1));
  }
  return tags;
}

describe('dot2923 X-21 tu-van + to-hop control >=44px', () => {
  it.each([
    ['ConsultClient', consult],
    ['CombinationClient', combo],
  ])('%s: hằng class dùng chung đều min-h-[44px]', (_name, src) => {
    for (const cls of ['inputCls', 'btnCls', 'btnGhostCls']) {
      const decl = new RegExp(`const ${cls} =\\s*'([^']+)'`).exec(src)?.[1] ?? '';
      expect(decl, cls).toContain('min-h-[44px]');
    }
  });

  it.each([
    ['ConsultClient', consult],
    ['CombinationClient', combo],
  ])('%s: mọi button/input/select/textarea >=44px, không residual <44', (_name, src) => {
    const tags = controlTags(src);
    expect(tags.length).toBeGreaterThan(10);
    for (const tag of tags) {
      const ok =
        tag.includes('btnCls') ||
        tag.includes('btnGhostCls') ||
        tag.includes('inputCls') ||
        tag.includes('min-h-[44px]') ||
        tag.includes('h-11 w-11');
      expect(ok, tag.replace(/\s+/g, ' ').slice(0, 160)).toBe(true);
    }
    expect(src).not.toContain('min-h-[24px]');
    expect(src).not.toContain('h-6 w-6');
    expect(src).not.toMatch(/min-[hw]-\[(?:[0-9]|[1-3][0-9]|4[0-3])px\]/);
  });

  it('tu-van: nút mã khoa 44x44 + checkbox chuyên gia 44px, business giữ nguyên', () => {
    expect(consult).toContain(
      'className="inline-flex min-h-[44px] min-w-[44px] items-center font-medium text-teal-800 underline disabled:opacity-50"',
    );
    expect(consult).toContain('onClick={() => selectDept(dept)}');
    expect(consult).toContain('aria-pressed={selectedDept?.code === dept.code}');
    const checks = controlTags(consult).filter((t) => t.includes('type="checkbox"'));
    expect(checks).toHaveLength(1);
    expect(checks[0]).toContain('className="h-11 w-11 shrink-0 p-2.5 accent-teal-700"');
    expect(checks[0]).toContain('checked={picked.includes(expert.gh)}');
  });

  it('to-hop: 2 nút mã 44x44 + radio lọc 44px, business giữ nguyên', () => {
    expect(
      combo.match(
        /className="inline-flex min-h-\[44px\] min-w-\[44px\] items-center font-medium text-teal-800 underline"/g,
      ),
    ).toHaveLength(2);
    expect(combo).toContain('aria-label={`Chọn dòng ${cellText} để tra cứu BHYT tương ứng`}');
    expect(combo).toContain('aria-label={`Chọn dòng mẫu ${row.name} để xem đối chiếu`}');
    const radios = controlTags(combo).filter((t) => t.includes('type="radio"'));
    expect(radios).toHaveLength(1);
    expect(radios[0]).toContain('className="h-11 w-11 shrink-0 p-2.5 accent-teal-700"');
    expect(radios[0]).toContain('checked={type === o.value}');
  });
});
