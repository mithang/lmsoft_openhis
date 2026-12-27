import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2934 (review165 slice1, X-21): 4 control 24x24 con lai theo
 * sweep live r164 (desktop+mobile giong het): /to-chuc/to-hop 3
 * radio qb/yd/wd + /he-thong/thu-vien-chung 1 checkbox (value mac
 * dinh "on", o chon-tat-ca cua grid BaseCrudClient dung chung).
 * Nguyen nhan: radio to-hop da h-11 w-11 nhung thieu p-2.5 nen
 * hop native van do 24px live (mau da chung minh o vai-tro/
 * tu-dien r164 under44=0: h-11 w-11 shrink-0 p-2.5, glyph giu
 * 24px); checkbox BaseCrudClient con h-6 w-6 (8 cho: chon-tat-ca,
 * chon dong, uy quyen khoa duoc, cach dung, quyen nhom+la, vi tri
 * truc, truong form) — sua ca 8 trong shared component de dong
 * grid/dialog mo ra khong tai phat 24px. Senior tu approve
 * (WCAG 2.5.5): chi doi class kich thuoc, giu nguyen nhan/aria/
 * handler/keyboard/nghiep vu/API. X-21 giu PARTIAL toi re-sweep
 * live sau rebuild (parent).
 */
const root = join(__dirname, '..', '..');
const combo = readFileSync(
  join(root, 'src/app/to-chuc/to-hop/CombinationClient.tsx'),
  'utf8',
);
const crud = readFileSync(join(root, 'src/components/BaseCrudClient.tsx'), 'utf8');

/** The mo JSX cua input checkbox/radio (can bang {} va chuoi). */
function checkTags(src: string): string[] {
  const tags: string[] = [];
  const re = /<input\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    let i = m.index;
    let depth = 0;
    let quote: string | null = null;
    while (i < src.length) {
      const c = src[i];
      if (quote) {
        if (c === quote) quote = null;
      } else if (c === '"' || c === "'" || c === '`') {
        quote = c;
      } else if (c === '{') {
        depth += 1;
      } else if (c === '}') {
        depth -= 1;
      } else if (c === '>' && depth === 0) {
        break;
      }
      i += 1;
    }
    const raw = src.slice(m.index, i + 1);
    if (raw.includes('type="checkbox"') || raw.includes('type="radio"')) {
      tags.push(raw);
    }
  }
  return tags;
}

describe('dot2934 review165 slice1 checkbox/radio 44px', () => {
  it('to-hop: radio qb/yd/wd hop 44x44 (h-11 w-11 p-2.5), nhan/handler giu nguyen', () => {
    const radios = checkTags(combo);
    expect(radios).toHaveLength(1);
    expect(radios[0]).toContain('type="radio"');
    expect(radios[0]).toContain('className="h-11 w-11 shrink-0 p-2.5 accent-teal-700"');
    expect(radios[0]).toContain('name={`combination-type-${tab.id}`}');
    expect(radios[0]).toContain('value={o.value}');
    expect(radios[0]).toContain('checked={type === o.value}');
    expect(radios[0]).toContain('searchSystem(keyword, o.value)');
    // Nhan boc van min-h 44 + text nhan, fieldset/legend giu nguyen.
    expect(combo).toContain(
      '<label key={o.value} className="flex min-h-[44px] items-center gap-1.5 text-sm">',
    );
    expect(combo).not.toContain('h-6 w-6');
  });

  it('BaseCrudClient (thu-vien-chung dung chung): moi checkbox 44x44, khong con h-6 w-6', () => {
    const checks = checkTags(crud).filter((t) => t.includes('type="checkbox"'));
    expect(checks).toHaveLength(8);
    for (const tag of checks) {
      expect(tag, tag.replace(/\s+/g, ' ').slice(0, 200)).toContain(
        'className="h-11 w-11 shrink-0 p-2.5"',
      );
    }
    expect(crud).not.toContain('h-6 w-6');
  });

  it('BaseCrudClient: aria/handler chon-tat-ca + chon dong + form giu nguyen', () => {
    expect(crud).toContain('aria-label="Chọn tất cả bản ghi trên trang"');
    expect(crud).toContain('checked={allPageSelected}');
    expect(crud).toContain(
      'onChange={(e) => setSelectedIds(e.target.checked ? pageIds : [])}',
    );
    expect(crud).toContain('aria-label={`Chọn bản ghi ${identityText(row[idField])}`}');
    expect(crud).toContain('checked={selectedIds.includes(identityText(row[idField]))}');
    expect(crud).toContain("setForm({ ...form, [f.name]: e.target.checked ? '1' : '0' })");
    expect(crud).toContain('id={`${datalistIdPrefix}-field-${f.name}`}');
  });
});
