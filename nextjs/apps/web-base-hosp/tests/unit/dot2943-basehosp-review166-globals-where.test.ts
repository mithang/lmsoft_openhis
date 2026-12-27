import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2943 (review166 slice1, X-21): selector base
 * `input[type='checkbox'], input[type='radio']` trong globals.css
 * co specificity (0,1,1) — cao hon utility Tailwind `.h-11`/`.w-11`
 * (0,1,0). Tailwind v3 khong phat cascade layer goc (chi sap xep
 * base truoc utilities trong output), nen specificity quyet dinh:
 * utility h-11 w-11 tran bi base 1.5rem de, o tich van do 24x24
 * live r164 (CombinationClient ghi nhan; cac cho phai them p-2.5
 * lam workaround, ConsultClient h-11 w-11 khong p-2.5 van 24px).
 * Fix: boc selector base trong :where(...) — specificity (0,0,0)
 * — utility kich thuoc luon thang, khong gan utility thi mac dinh
 * van 1.5rem = 24px, h-6/w-6 = 1.5rem giu nguyen 24px (nhan boc
 * min-h-[44px] la target o cac cay chon). Senior tu approve
 * (WCAG 2.5.5): chi doi specificity, khong doi gia tri mac dinh,
 * nhan/aria/handler/nghiep vu. X-21 giu PARTIAL toi re-sweep live
 * sau rebuild (parent).
 */
const root = join(__dirname, '..', '..');
const globals = readFileSync(join(root, 'src/app/globals.css'), 'utf8');

/** Rule base checkbox/radio: selector + than khai bao width/height. */
function checkBaseRule(): { selector: string; body: string } {
  const noComments = globals.replace(/\/\*[\s\S]*?\*\//g, '');
  const m = noComments.match(
    /([^{}]*input\[type='checkbox'\][^{}]*)\{([^}]*width:[^}]*)\}/,
  );
  expect(m, 'khong tim thay rule base checkbox/radio co width').not.toBeNull();
  return { selector: m![1].trim(), body: m![2] };
}

/**
 * Specificity (id, class/attr/pseudo-class, element) cho cac dang
 * selector lien quan: :where(...) dong gop 0 theo CSS Selectors 4;
 * phan con lai dem class/attribute va element don gian.
 */
function specificity(selector: string): [number, number, number] {
  const stripped = selector.replace(/:where\([^)]*\)/g, '');
  const classes = (stripped.match(/\.[a-zA-Z0-9_-]+|\[[^\]]+\]|:[a-z-]+/g) ?? [])
    .length;
  const elements = (
    stripped.replace(/\.[a-zA-Z0-9_-]+|\[[^\]]+\]|:[a-z-]+/g, ' ').match(
      /\b[a-z][a-z0-9]*\b/g,
    ) ?? []
  ).length;
  return [0, classes, elements];
}

function compareSpec(
  a: [number, number, number],
  b: [number, number, number],
): number {
  for (let i = 0; i < 3; i += 1) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

/**
 * Mo phong cascade width/height: base khai bao truoc, utility
 * Tailwind sau; specificity cao hon thang, bang nhau thi sau thang.
 * Thang spacing mac dinh Tailwind (preset khong override spacing):
 * h-6/w-6 = 1.5rem, h-11/w-11 = 2.75rem.
 */
function cascadedSizeRem(
  baseSelector: string,
  baseRem: number,
  utilityClass: string | null,
  utilityRem: number | null,
): number {
  if (!utilityClass || utilityRem === null) return baseRem;
  return compareSpec(specificity(baseSelector), specificity(`.${utilityClass}`)) >
    0
    ? baseRem
    : utilityRem;
}

describe('dot2943 review166 slice1 globals :where checkbox/radio', () => {
  it('selector base boc :where(...) cho ca checkbox va radio, khong con selector tran', () => {
    const { selector } = checkBaseRule();
    expect(selector.replace(/\s+/g, ' ')).toBe(
      ":where(input[type='checkbox'], input[type='radio'])",
    );
    // Khong con rule tran input[type=...] { width... } nao de utility.
    expect(globals).not.toMatch(
      /(^|\n)\s*input\[type='(checkbox|radio)'\][^{]*\{[^}]*width:/,
    );
    // Specificity :where = (0,0,0), thap hon utility (0,1,0).
    expect(specificity(selector)).toEqual([0, 0, 0]);
    expect(
      compareSpec(specificity(selector), specificity('.h-11')),
    ).toBeLessThan(0);
    // Chung minh defect cu: selector tran (0,1,1) thang .h-11 (0,1,0).
    expect(specificity("input[type='checkbox']")).toEqual([0, 1, 1]);
    expect(
      compareSpec(specificity("input[type='checkbox']"), specificity('.h-11')),
    ).toBeGreaterThan(0);
  });

  it('mac dinh van 24px, h-11/w-11 thang thanh 44px, h-6/w-6 giu 24px', () => {
    const { selector, body } = checkBaseRule();
    expect(body).toContain('width: 1.5rem;');
    expect(body).toContain('height: 1.5rem;');
    expect(body).toContain('flex-shrink: 0;');
    const baseRem = 1.5;
    // Khong utility: mac dinh 1.5rem = 24px.
    expect(cascadedSizeRem(selector, baseRem, null, null) * 16).toBe(24);
    // h-11/w-11 (2.75rem) thang base: 44px that, khong can p-2.5.
    expect(cascadedSizeRem(selector, baseRem, 'h-11', 2.75) * 16).toBe(44);
    expect(cascadedSizeRem(selector, baseRem, 'w-11', 2.75) * 16).toBe(44);
    // h-6/w-6 (1.5rem) bang mac dinh: van 24px nhu truoc.
    expect(cascadedSizeRem(selector, baseRem, 'h-6', 1.5) * 16).toBe(24);
    expect(cascadedSizeRem(selector, baseRem, 'w-6', 1.5) * 16).toBe(24);
  });

  it('khong hoi quy selector lien quan: san min-height 44 + nhan boc giu nguyen', () => {
    // San min-height control mac dinh (dot-2925) con nguyen, van
    // loai tru checkbox/radio/hidden/range/color va button.h-6.
    expect(globals).toContain('button:not(.h-6)');
    expect(globals).toContain("[type='checkbox']");
    expect(globals).toContain("[type='range']");
    expect(globals).toMatch(/min-height: 44px;/);
    // Nhan boc checkbox/radio van min-height 44px (target cho o 24px).
    expect(globals).toMatch(
      /label:has\(> input\[type='checkbox'\]\),\s*\n\s*label:has\(> input\[type='radio'\]\) \{\s*\n\s*min-height: 44px;/,
    );
  });
});
