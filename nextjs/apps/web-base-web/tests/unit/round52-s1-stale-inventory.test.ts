import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 52 slice S1 web-base-web: khóa tồn kho hiện tại sau khi cập
 * nhật các kiểm thử cũ fail-soft/stale, để sàn đếm cũ không che
 * việc xóa kiểm thử. Nền V2.2 7c029c263 đo được: 433 tệp kiểm thử
 * đơn vị trước slice này (434 gồm tệp này), 38 trang, 35 tuyến
 * API, 58 tệp thư viện, 4 tệp đầu-cuối dạng spec và 3 tệp setup,
 * 153 tài liệu trước slice này. Sàn dùng mức tối thiểu cho số sẽ
 * tăng khi slice song song hợp nhất; số cấu trúc ổn định khóa
 * đúng. Không khóa số cứng cho tệp đơn vị/thư viện/tài liệu để
 * hợp nhất song song không đỏ oan, nhưng xóa dưới mức nền sẽ đỏ.
 */
const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');

function walk(dir: string): string[] {
  return readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => {
    const rel = `${dir}/${e.name}`;
    return e.isDirectory() ? walk(rel) : [rel];
  });
}

describe('vòng 52 S1 tồn kho kiểm thử/tài liệu đúng thực tế nền 7c029c263', () => {
  it('sàn tệp đơn vị/thư viện/tài liệu không thấp hơn nền, trang/tuyến/đầu-cuối đúng số', () => {
    const unit = readdirSync(join(root, 'tests/unit')).filter((f) => f.endsWith('.test.ts'));
    // Vòng 54 S1: sàn nâng từ 434 lên 447 đúng nền 2aba93792
    // cộng tệp khóa tồn kho vòng 54.
    expect(unit.length).toBeGreaterThanOrEqual(447);
    expect(unit).toContain('round52-s1-stale-inventory.test.ts');
    expect(walk('src/app').filter((f) => f.endsWith('/page.tsx'))).toHaveLength(38);
    expect(walk('src/app/api').filter((f) => f.endsWith('/route.ts'))).toHaveLength(35);
    expect(readdirSync(join(root, 'src/lib')).filter((f) => f.endsWith('.ts')).length)
      .toBeGreaterThanOrEqual(58);
    const e2e = readdirSync(join(root, 'tests/e2e'));
    expect(e2e.filter((f) => f.endsWith('.spec.ts'))).toHaveLength(4);
    expect(e2e.filter((f) => f.endsWith('.setup.ts'))).toHaveLength(3);
    expect(readdirSync(join(root, 'docs')).filter((f) => f.endsWith('.md')).length)
      .toBeGreaterThanOrEqual(157);
  });

  it('khóa cũ đã cập nhật không quay lại dạng fail-soft/stale', () => {
    const r13s4 = read('tests/unit/round13-s4-du-lieu.test.ts');
    expect(r13s4).toContain('expect(scopeFiles).toHaveLength(33)');
    expect(r13s4).not.toContain('đếm dạng viên');
    const r19s2 = read('tests/unit/round19-s2-a11y2.test.ts');
    expect(r19s2).toContain('expect(outlines).toHaveLength(3)');
    expect(r19s2).not.toContain('outlines.length).toBeGreaterThanOrEqual(3)');
    // Cây lựa chọn fail-closed: kiểm thử cũ không còn khẳng định
    // bỏ qua node hỏng hay trả mảng rỗng cho payload lệch dạng.
    for (const f of [
      'tests/unit/dot1444-baseweb-itemstype-tree.test.ts',
      'tests/unit/dot1485-baseweb-parentid-tree.test.ts',
      'tests/unit/dot2052-partial-fix16.test.ts',
    ]) {
      expect(read(f), f).toContain('Dữ liệu cây lựa chọn không hợp lệ');
      expect(read(f), f).toContain('toThrow');
    }
    // Đọc thân yêu cầu có trần byte: không quay lại đọc trực tiếp
    // không trần trong khóa bảo mật BFF.
    expect(read('tests/unit/dot517-bff-security-lock.test.ts'))
      .toContain('readJsonBody(req, BASE_JSON_MAX_BYTES)');
  });
});
