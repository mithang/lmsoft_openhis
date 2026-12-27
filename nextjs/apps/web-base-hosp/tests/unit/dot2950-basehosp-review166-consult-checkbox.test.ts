import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2950 (review166 slice2b, X-21, respawn dot-2944 blocked):
 * checkbox chuyen gia tu-van con `h-11 w-11 shrink-0` tran —
 * cung benh radio to-hop dot-2934: hop native van do 24x24 live
 * r164 du class 44px, phai them p-2.5 (mau vai-tro/tu-dien/
 * to-hop/BaseCrudClient under44=0) moi du hop 44x44, glyph giu
 * 24px. Senior tu approve (WCAG 2.5.5): chi doi class kich
 * thuoc ConsultClient, giu nguyen nhan/aria/handler/keyboard/
 * nghiep vu/API. Stale lock dot2923 (radio to-hop da p-2.5 tu
 * dot-2934) + dot2925 (dem h-6 w-6 15->7 toan src, 11->3
 * components sau khi dot-2934 sua 8 checkbox BaseCrudClient)
 * cap nhat theo su that, ghi ro trong tung test. X-21 giu
 * PARTIAL 459/461 toi re-sweep live sau rebuild (parent).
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

function checkTags(src: string): string[] {
  const tags: string[] = [];
  for (const m of src.matchAll(/<input\b/g)) {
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
    const raw = src.slice(m.index, i + 1);
    if (raw.includes('type="checkbox"') || raw.includes('type="radio"')) {
      tags.push(raw);
    }
  }
  return tags;
}

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return tsxFiles(p);
    return name.endsWith('.tsx') ? [p] : [];
  });
}
const countIn = (dir: string, needle: string) =>
  tsxFiles(join(root, dir)).reduce(
    (n, p) => n + readFileSync(p, 'utf8').split(needle).length - 1,
    0,
  );

describe('dot2950 review166 slice2b consult checkbox 44px', () => {
  it('tu-van: checkbox chuyen gia hop 44x44 (h-11 w-11 shrink-0 p-2.5), khong con class tran', () => {
    const checks = checkTags(consult).filter((t) =>
      t.includes('type="checkbox"'),
    );
    expect(checks).toHaveLength(1);
    expect(checks[0]).toContain(
      'className="h-11 w-11 shrink-0 p-2.5 accent-teal-700"',
    );
    expect(consult).not.toContain(
      'className="h-11 w-11 shrink-0 accent-teal-700"',
    );
    expect(consult).not.toContain('h-6 w-6');
  });

  it('tu-van: nhan/aria/handler/nghiep vu giu nguyen', () => {
    const checks = checkTags(consult).filter((t) =>
      t.includes('type="checkbox"'),
    );
    expect(checks[0]).toContain('data-consult-expert-check=""');
    expect(checks[0]).toContain(
      'aria-invalid={expertPickError ? true : undefined}',
    );
    expect(checks[0]).toContain('checked={picked.includes(expert.gh)}');
    expect(checks[0]).toContain('setExpertPickError');
    expect(checks[0]).toContain('setPicked');
    expect(consult).toContain(
      '<label className="flex min-h-[44px] items-center gap-2 text-sm text-slate-900">',
    );
    expect(consult).toContain('dot-2950 (review166 slice2b X-21)');
  });

  it('su that sau dot-2934: radio to-hop da p-2.5, residual h-6 w-6 = 7 src / 3 components', () => {
    const radios = checkTags(combo).filter((t) => t.includes('type="radio"'));
    expect(radios).toHaveLength(1);
    expect(radios[0]).toContain(
      'className="h-11 w-11 shrink-0 p-2.5 accent-teal-700"',
    );
    expect(countIn('src', 'h-6 w-6')).toBe(7);
    expect(countIn('src/components', 'h-6 w-6')).toBe(3);
  });
});
