import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');

/**
 * dot-3369 vòng 5 slice 1/6 — khóa delta thật vòng 4 đã merge vào
 * ma trận review100 web-base-web: dot-3362..3368 đều nằm ngoài
 * denominator (ma trận, premium ocean, hộp thoại xác nhận, typed
 * parser fail-closed, quét tiếng Việt có dấu) hoặc không có commit
 * riêng (dot-3364, đầu nhánh vẫn là fa489b739), nên không mục nào
 * đổi trạng thái. Trạng thái sau vòng 4 giữ nguyên như sau vòng 3:
 * PASS-code 112 / PARTIAL 0 / MISSING 1 / BLOCKED 18 = 131; mẫu số
 * hiệu lực đề xuất 113 vẫn chưa ký, mục còn lại duy nhất trên mẫu số
 * hiệu lực là Login/GetUALoginAddres MISSING. Mọi PASS vẫn là
 * PASS-code, chưa live-check vòng review100.
 */
describe('dot-3369 ma trận review100 web-base-web sau vòng 4', () => {
  const rows = [
    ...doc.matchAll(
      /^\| (\d+) \| `([A-Za-z]+)\/([A-Za-z]+)` \|.*\| (PASS|PARTIAL|MISSING|BLOCKED) \|/gm,
    ),
  ];
  const byKey = new Map(rows.map((r) => [`${r[2]}/${r[3]}`, r[4]]));
  const count = (s: string) => rows.filter((r) => r[4] === s).length;

  it('đủ 131 mục và số đếm theo trạng thái giữ nguyên 112/0/1/18 sau vòng 4', () => {
    expect(rows).toHaveLength(131);
    expect(rows.map((r) => Number(r[1]))).toEqual(
      Array.from({ length: 131 }, (_, i) => i + 1),
    );
    expect(count('PASS')).toBe(112);
    expect(count('PARTIAL')).toBe(0);
    expect(count('MISSING')).toBe(1);
    expect(count('BLOCKED')).toBe(18);
    expect(doc).toContain('PASS 112 + PARTIAL 0 + MISSING 1 + BLOCKED 18 = 131');
    expect(doc).toContain(
      'Tổng sau delta thật vòng 4: PASS-code 112 / PARTIAL 0 / MISSING 1 / BLOCKED 18 = 131',
    );
    expect(doc).toContain('## Trạng thái hiện tại sau vòng 4 đã merge');
    expect(doc).toContain('vòng 5 slice 1/6 dot-3369, từ V2.2 `93acf56af`');
  });

  it('delta vòng 4 ghi đủ dot-3362..3368, tất cả ngoài denominator', () => {
    expect(doc).toContain('## Delta thật vòng 4 đã merge (dot-3362..3368)');
    for (const dot of [
      'dot-3362',
      'dot-3363',
      'dot-3364',
      'dot-3365',
      'dot-3366',
      'dot-3367',
      'dot-3368',
    ]) {
      expect(doc).toContain(`| ${dot} | Ngoài denominator |`);
    }
    expect(doc).toContain(
      'Vòng 4 không đóng thêm mục nào trong denominator và không phát sinh PARTIAL/MISSING/BLOCKED mới',
    );
  });

  it('dot-3364 ghi trung thực không có commit riêng, premium dữ liệu vào bằng dot-3368', () => {
    expect(doc).toContain('Không có commit riêng trên V2.2');
    expect(doc).toContain('đầu nhánh `dot-3364-baseweb-premium-dulieu` vẫn là `fa489b739`');
    expect(doc).toContain('phần premium dữ liệu cơ bản/thuốc/thu phí thực tế đã vào bằng dot-3368');
    // Bằng chứng code của dot-3368 đã merge thật trên V2.2.
    expect(existsSync(join(root, 'src/app/du-lieu-co-ban/PremiumCatalogHero.tsx'))).toBe(true);
    const shell = readFileSync(join(root, 'src/app/du-lieu-co-ban/CatalogPageShell.tsx'), 'utf8');
    expect(shell).toContain('<PremiumCatalogHero');
  });

  it('bằng chứng code vòng 4 đã merge: hộp thoại xác nhận và typed parser fail-closed', () => {
    const crud = readFileSync(join(root, 'src/components/BaseCrudClient.tsx'), 'utf8');
    expect(crud).toContain('OceanConfirmDialog');
    const baseApi = readFileSync(join(root, 'src/lib/base-api.ts'), 'utf8');
    expect(baseApi).toContain('fail-closed');
  });

  it('mẫu số hiệu lực đề xuất 113 chưa ký, mục còn lại là GetUALoginAddres MISSING', () => {
    expect(doc).toContain('| **Tổng denominator** | **131** |');
    expect(doc).toContain('131 − 18 BLOCKED chết/hard-ban');
    expect(doc).toContain('mẫu số hiệu lực đề xuất 113 (chưa ký)');
    expect(doc).toContain('PASS-code 112/113');
    expect(doc).toContain('cần user ký; slice này không tự loại');
    expect(byKey.get('Login/GetUALoginAddres')).toBe('MISSING');
    expect(byKey.get('ClientsData/GetClientsDataJson')).toBe('PASS');
    const missing = rows.filter((r) => r[4] === 'MISSING').map((r) => `${r[2]}/${r[3]}`);
    expect(missing).toEqual(['Login/GetUALoginAddres']);
    const blocked = rows.filter((r) => r[4] === 'BLOCKED').map((r) => `${r[2]}/${r[3]}`);
    expect(blocked.filter((x) => x.endsWith('/Details'))).toHaveLength(16);
    expect(blocked).toContain('Login/GetAuthCode');
    expect(blocked).toContain('Home/GetNewFieldUniqueValue');
    expect(blocked).not.toContain('ClientsData/GetClientsDataJson');
  });

  it('ghi rõ PASS-code chưa live-check, không nâng khống', () => {
    expect(doc).toContain('mọi PASS vẫn là PASS-code, chưa live-check vòng review100');
    expect(doc).toContain('không tự loại và không tự nâng PASS');
    expect(doc).toContain('181 file `tests/unit/*.test.ts` tại dot-3369');
  });
});
