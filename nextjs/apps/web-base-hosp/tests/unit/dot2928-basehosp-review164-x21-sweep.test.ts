import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2928 (review164 slice2, X-21): ra soat tinh toan portal
 * control <44px con lai sau r163 (san globals dot-2925 phu
 * button/select/textarea/input tru checkbox/radio/.h-6; link
 * khong duoc san phu). Pham vi sua: src/app tru file dialog
 * (UserSelectorDialog/UserSelectorTree), AgriSelectClient;
 * src/components (shared/WardBed/Shell) thuoc slice khac.
 * Senior tu approve (WCAG 2.5.5, mau dot-2922/2923): link
 * inline -> inline-flex min-h/min-w-[44px]; checkbox hop
 * 44x44 p-2.5 giu glyph 24px; nut mo nhanh cay 44x44 +
 * spacer la cay cung be rong de can cot. Khong doi nghiep
 * vu/aria/handler/nhan. X-21 giu PARTIAL toi live boundingBox.
 */
const root = join(__dirname, '..', '..');
const appDir = join(root, 'src', 'app');
const EXCLUDED = [
  'to-chuc/nguoi-dung/UserSelectorDialog.tsx',
  'to-chuc/nguoi-dung/UserSelectorTree.tsx',
  'thanh-toan/phan-loai-bao-hiem-nong-nghiep/AgriSelectClient.tsx',
];

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return tsxFiles(p);
    return name.endsWith('.tsx') ? [p] : [];
  });
}

/** Bo comment khoi de the mau trong comment khong bi dem. */
const stripBlockComments = (src: string) =>
  src.replace(/\/\*[\s\S]*?\*\//g, '');

/** The mo JSX cua control (can bang {} va chuoi). */
function controlTags(src: string): { tag: string; raw: string }[] {
  const out: { tag: string; raw: string }[] = [];
  const re = /<(button|a|Link|input|select|textarea|summary)(?=[\s/>])/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src)) !== null) {
    let depth = 0;
    let quote: string | null = null;
    let i = m.index;
    for (; i < src.length; i += 1) {
      const ch = src[i];
      if (quote) {
        if (ch === quote && src[i - 1] !== '\\') quote = null;
      } else if (ch === '"' || ch === "'" || ch === '`') quote = ch;
      else if (ch === '{') depth += 1;
      else if (ch === '}') depth -= 1;
      else if (ch === '>' && depth === 0) break;
    }
    out.push({ tag: m[1], raw: src.slice(m.index, i + 1) });
  }
  return out;
}

const files = tsxFiles(appDir)
  .map((p) => ({
    rel: relative(appDir, p).split('\\').join('/'),
    src: stripBlockComments(readFileSync(p, 'utf8')),
  }))
  .filter((f) => !EXCLUDED.includes(f.rel));

const globals = readFileSync(join(appDir, 'globals.css'), 'utf8');

describe('dot2928 X-21 sweep tinh src/app residual <44px = 0', () => {
  it('pham vi quet that: >90 file, loai tru dung dialog/tree/Agri', () => {
    expect(files.length).toBeGreaterThan(90);
    for (const rel of EXCLUDED) {
      expect(files.some((f) => f.rel === rel)).toBe(false);
    }
    const total = files.reduce(
      (n, f) => n + controlTags(f.src).length,
      0,
    );
    expect(total).toBeGreaterThan(200);
  });

  it('san globals con nguyen cho button/select/textarea/input', () => {
    expect(globals).toContain('button:not(.h-6)');
    expect(globals).toContain('min-height: 44px;');
    expect(globals).toContain("label:has(> input[type='checkbox'])");
  });

  it('khong min-h/min-w duoi 44px, khong h-6 w-6 trong pham vi', () => {
    const bad: string[] = [];
    for (const f of files) {
      if (/min-[hw]-\[(?:[0-9]|[12][0-9]|3[0-9]|4[0-3])px\]/.test(f.src)) {
        bad.push(`${f.rel}: min-h/min-w <44px`);
      }
      if (f.src.includes('h-6 w-6')) bad.push(`${f.rel}: h-6 w-6`);
    }
    expect(bad).toEqual([]);
  });

  it('moi link a/Link co min-h-[44px] hoac style minHeight 44', () => {
    const bad: string[] = [];
    for (const f of files) {
      for (const { tag, raw } of controlTags(f.src)) {
        if (tag !== 'a' && tag !== 'Link') continue;
        if (raw.includes('sr-only')) continue;
        if (
          !raw.includes('min-h-[44px]') &&
          !raw.includes('minHeight: 44')
        ) {
          bad.push(`${f.rel}: ${raw.replace(/\s+/g, ' ').slice(0, 120)}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it('moi checkbox/radio hop 44x44 (h-11 w-11), button khong h-6', () => {
    const bad: string[] = [];
    for (const f of files) {
      for (const { tag, raw } of controlTags(f.src)) {
        if (
          tag === 'input' &&
          (raw.includes('type="checkbox"') ||
            raw.includes('type="radio"')) &&
          !raw.includes('h-11 w-11')
        ) {
          bad.push(`${f.rel}: ${raw.replace(/\s+/g, ' ').slice(0, 120)}`);
        }
        if (tag === 'button' && /(?<![\w-])h-6(?![\w-])/.test(raw)) {
          bad.push(`${f.rel}: button h-6`);
        }
        if (tag === 'summary') bad.push(`${f.rel}: summary chua ra`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('3 link sot r163 + nut cay + spacer can cot 44px', () => {
    const read = (rel: string) =>
      readFileSync(join(appDir, rel), 'utf8');
    expect(read('du-lieu-co-ban/khoa-duoc/page.tsx')).toContain(
      'inline-flex min-h-[44px] min-w-[44px] items-center text-blue-700 underline',
    );
    expect(
      read('du-lieu-co-ban/khoa-duoc/danh-sach-mo/page.tsx'),
    ).toContain(
      'inline-flex min-h-[44px] min-w-[44px] items-center text-blue-700 underline',
    );
    expect(read('thanh-toan/du-lieu-bao-hiem-y-te/page.tsx')).toContain(
      'mt-2 inline-flex min-h-[44px] min-w-[44px] items-center font-semibold text-teal-700 underline',
    );
    const tree = read('to-chuc/vai-tro/PermissionTree.tsx');
    expect(tree).toContain(
      'flex h-11 w-11 shrink-0 items-center justify-center',
    );
    expect(tree).toContain('<span className="w-11 shrink-0"');
    expect(tree).toContain('className="h-11 w-11 shrink-0 p-2.5"');
  });
});
