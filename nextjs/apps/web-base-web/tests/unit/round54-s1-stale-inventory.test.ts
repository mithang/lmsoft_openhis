import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 54 slice S1 web-base-web: khóa tồn kho hiện tại sau khi
 * cập nhật các khẳng định cũ stale do vòng 52/53 hợp nhất, để
 * sàn đếm cũ không che việc xóa kiểm thử. Nền V2.2 2aba93792
 * đo được: 446 tệp kiểm thử đơn vị trước slice này (447 gồm
 * tệp này), 38 trang, 35 tuyến API, 58 tệp thư viện, 4 tệp
 * đầu-cuối dạng spec và 3 tệp setup, 156 tài liệu trước slice
 * này (157 gồm tài liệu vòng 54). Sàn dùng mức tối thiểu cho
 * số sẽ tăng khi slice song song hợp nhất; số cấu trúc ổn định
 * khóa đúng. Không khóa số cứng cho tệp đơn vị/thư viện/tài
 * liệu để hợp nhất song song không đỏ oan, nhưng xóa dưới mức
 * nền sẽ đỏ.
 */
const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');

function walk(dir: string): string[] {
  return readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => {
    const rel = `${dir}/${e.name}`;
    return e.isDirectory() ? walk(rel) : [rel];
  });
}

describe('vòng 54 S1 tồn kho kiểm thử/tài liệu đúng thực tế nền 2aba93792', () => {
  it('sàn tệp đơn vị/thư viện/tài liệu không thấp hơn nền, trang/tuyến/đầu-cuối đúng số', () => {
    const unit = readdirSync(join(root, 'tests/unit')).filter((f) => f.endsWith('.test.ts'));
    expect(unit.length).toBeGreaterThanOrEqual(447);
    expect(unit).toContain('round54-s1-stale-inventory.test.ts');
    expect(walk('src/app').filter((f) => f.endsWith('/page.tsx'))).toHaveLength(38);
    expect(walk('src/app/api').filter((f) => f.endsWith('/route.ts'))).toHaveLength(35);
    expect(readdirSync(join(root, 'src/lib')).filter((f) => f.endsWith('.ts')).length)
      .toBeGreaterThanOrEqual(58);
    const e2e = readdirSync(join(root, 'tests/e2e'));
    expect(e2e.filter((f) => f.endsWith('.spec.ts'))).toHaveLength(4);
    expect(e2e.filter((f) => f.endsWith('.setup.ts'))).toHaveLength(3);
    const docs = readdirSync(join(root, 'docs')).filter((f) => f.endsWith('.md'));
    expect(docs.length).toBeGreaterThanOrEqual(157);
    expect(docs).toContain('round54-s1.md');
  });

  it('khóa cũ đã cập nhật không quay lại dạng stale', () => {
    // Nút khóa màu xám tường minh vòng 53 S4, không làm mờ.
    expect(read('tests/unit/round39-s5-a11y.test.ts'))
      .toContain('toHaveLength(5)');
    expect(read('tests/unit/round39-s5-a11y.test.ts'))
      .not.toContain('toHaveLength(14)');
    expect(read('tests/unit/round28-s4-a11y.test.ts'))
      .toContain('aria-disabled:text-[#425466]');
    // Mốc cắt thương hiệu và lát cắt lớp CSS có chặn cuối.
    expect(read('tests/unit/round32-s1-brand.test.ts'))
      .toContain("shell.indexOf('<div className=\"his-brand')");
    expect(read('tests/unit/round45-s5-css.test.ts'))
      .toContain("css.indexOf('Vòng 46 S5 web-base-web')");
    expect(read('tests/unit/round46-s5-css.test.ts'))
      .toContain("css.indexOf('Vòng 49 S2 web-base-web')");
    // Danh sách cho phép CJK gồm hai tệp tài liệu vòng 52/53.
    const diacritics = read('tests/unit/round19-s4-diacritics2.test.ts');
    expect(diacritics).toContain('tests/unit/round52-s5-docs.test.ts');
    expect(diacritics).toContain('tests/unit/round53-s6-docs.test.ts');
    // Sàn tồn kho cũ đã nâng đúng nền, không quay lại mức thấp.
    expect(read('tests/unit/dot3354-baseweb-docs-guard.test.ts'))
      .toContain('toBeGreaterThanOrEqual(447)');
    expect(read('tests/unit/round52-s1-stale-inventory.test.ts'))
      .toContain('toBeGreaterThanOrEqual(447)');
  });
});
