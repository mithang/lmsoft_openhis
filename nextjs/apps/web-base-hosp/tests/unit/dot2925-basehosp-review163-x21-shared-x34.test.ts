import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2925 (review163 slice6): sàn vùng bấm 44px cho control mặc
 * định (globals @layer base + primitive dùng chung src/components)
 * và verify inventory X-34 tại 459/461. Khóa: sàn không tràn
 * ngang (chỉ min-height), loại trừ .h-6/checkbox đúng thiết kế,
 * residual h-6/min-h-[24px] ghi trung thực, X-34 không xóa MVC
 * và blocker giữ nguyên — không tự promote X-21/X-34.
 * Cập nhật stale lock dot-2950 (review166 slice2b): đếm gốc
 * 15 toàn src / 11 components đã stale sau dot-2934 (r165) sửa
 * 8 checkbox BaseCrudClient h-6 w-6 -> h-11 w-11 p-2.5; sự thật
 * hiện tại 7 toàn src / 3 components (quét lại ở dot-2950),
 * lock dưới đây theo số thật đó.
 */
const root = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');
const globals = read('src/app/globals.css');
const checklist = read('docs/x21-promote-checklist.md');
const matrix = read('docs/test-deploy-matrix.md');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return tsxFiles(p);
    return name.endsWith('.tsx') ? [p] : [];
  });
}
const srcTsx = tsxFiles(join(root, 'src')).map((p) =>
  readFileSync(p, 'utf8'),
);
const componentsTsx = tsxFiles(join(root, 'src', 'components')).map(
  (p) => readFileSync(p, 'utf8'),
);
const count = (haystacks: string[], needle: string) =>
  haystacks.reduce(
    (n, s) => n + (s.split(needle).length - 1),
    0,
  );

describe('dot2925 X-21 sàn 44px control mặc định', () => {
  it('globals: sàn trong @layer base, đủ button/select/textarea/input', () => {
    const layer = (globals.split('@layer base {')[1] ?? '').split('/* dot-2542')[0];
    expect(layer).toContain("button:not(.h-6)");
    expect(layer).toContain('select,');
    expect(layer).toContain('textarea,');
    for (const t of ['checkbox', 'radio', 'hidden', 'range', 'color']) {
      expect(layer).toContain(`[type='${t}']`);
    }
    expect(layer).toContain('min-height: 44px;');
    // Không đặt width/display trong sàn control (tránh tràn ngang);
    // width duy nhất là ô checkbox/radio 1.5rem.
    expect(layer).not.toContain('display:');
    expect(layer.match(/width:/g) ?? []).toHaveLength(1);
    expect(layer).toContain('width: 1.5rem;');
  });

  it('checkbox/radio 24px + nhãn bọc min-height 44px', () => {
    expect(globals).toContain("input[type='checkbox']");
    expect(globals).toContain("label:has(> input[type='checkbox'])");
    expect(globals).toContain("label:has(> input[type='radio'])");
    expect(globals).toContain('height: 1.5rem;');
  });

  it('primitive dùng chung gắn min-h-[44px] tường minh', () => {
    for (const f of [
      'ChargeItemSearch',
      'MaterialSearch',
      'MedicineSearch',
      'SupplierSearch',
      'NoticeSendForm',
      'WardBedClient',
      'BaseDot160Tools',
    ]) {
      expect(read(`src/components/${f}.tsx`)).toContain(
        'min-h-[44px]',
      );
    }
  });

  it('residual khớp quét code: h-6 w-6 và min-h-[24px]', () => {
    // dot-2928 sweep: 26 -> 15/11; dot-2934 sua 8 checkbox
    // BaseCrudClient -> su that 7 toan src / 3 components.
    expect(count(srcTsx, 'h-6 w-6')).toBe(7);
    expect(count(componentsTsx, 'h-6 w-6')).toBe(3);
    // dot-2926/dot-2923 da dong 3 link min-h-[24px] o r163
    expect(count(srcTsx, 'min-h-[24px]')).toBe(0);
    expect(checklist).toContain('28 lần xuất hiện toàn');
    expect(checklist).toContain('3 link `min-h-[24px]`');
    expect(checklist).toContain('X-21 giữ PARTIAL');
    expect(checklist).toContain('không đụng Shell.tsx');
  });
});

describe('dot2925 X-34 inventory verify 459/461, không xóa MVC', () => {
  it('số inventory khớp dry-run --check r163', () => {
    for (const s of [
      '459/461',
      'Web 309/API 38/Infra 348/Base.Web 138',
      'freeze\n> 152 = parity-read 134 + comment-only 18',
      'ProjectReference tới Web = 0',
      'DELETE 8/REPOINT 4/DB-REPOINT',
      'KHÔNG xóa MVC',
      'không tự promote X-34',
    ]) {
      expect(matrix).toContain(s);
    }
  });

  it('4 blocker + checklist parent giữ nguyên', () => {
    for (const s of [
      'gate chưa\n461/461 (còn X-21/X-34) + parent verify',
      'Next chưa có\n`/Login/UALogin`',
      'freeze mới ở mức inventory',
      'URL production\nNext + menu DB chưa repoint',
      'ZZFAKE=0 + rollback',
      'X-34 giữ PARTIAL',
    ]) {
      expect(matrix).toContain(s);
    }
  });
});
