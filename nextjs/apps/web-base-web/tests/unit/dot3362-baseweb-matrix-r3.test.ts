import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');

/**
 * dot-3362 vòng 4 slice 1/6 — khóa delta thật vòng 3 đã merge vào
 * ma trận review100 web-base-web: dot-3355 đóng mục 13
 * ClientsData/GetClientsDataJson từ BLOCKED thành PASS-code;
 * dot-3357/3358/3359/3360/3361 nằm ngoài denominator nên không
 * đổi số mục. Trạng thái sau vòng 3: PASS-code 112 / PARTIAL 0 /
 * MISSING 1 / BLOCKED 18 = 131; mẫu số hiệu lực đề xuất 113 vẫn
 * chưa ký, mục còn lại duy nhất trên mẫu số hiệu lực là
 * Login/GetUALoginAddres MISSING. Mọi PASS vẫn là PASS-code,
 * chưa live-check vòng review100.
 */
describe('dot-3362 ma trận review100 web-base-web sau vòng 3', () => {
  const rows = [
    ...doc.matchAll(
      /^\| (\d+) \| `([A-Za-z]+)\/([A-Za-z]+)` \|.*\| (PASS|PARTIAL|MISSING|BLOCKED) \|/gm,
    ),
  ];
  const byKey = new Map(rows.map((r) => [`${r[2]}/${r[3]}`, r[4]]));
  const count = (s: string) => rows.filter((r) => r[4] === s).length;

  it('đủ 131 mục và số đếm theo trạng thái là 112/0/1/18', () => {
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
      'Tổng sau delta thật vòng 3: PASS-code 112 / PARTIAL 0 / MISSING 1 / BLOCKED 18 = 131',
    );
  });

  it('mục 13 ClientsData đã đóng PASS-code nhờ dot-3355, có endpoint và caller thật', () => {
    expect(byKey.get('ClientsData/GetClientsDataJson')).toBe('PASS');
    expect(doc).toContain('dot-3355 đóng `ClientsData/GetClientsDataJson` (mục 13)');
    expect(doc).toContain('BLOCKED thành PASS-code');
    const allowlist = readFileSync(join(root, 'src/lib/base-actions.ts'), 'utf8');
    expect(allowlist).toContain("'ClientsData_GetClientsDataJson'");
    const panel = readFileSync(join(root, 'src/components/ClientsDataPanel.tsx'), 'utf8');
    expect(panel).toContain('/api/base?action=ClientsData_GetClientsDataJson');
    const page = readFileSync(join(root, 'src/app/tu-dien/page.tsx'), 'utf8');
    expect(page).toContain('<ClientsDataPanel />');
  });

  it('dot-3357..3361 ngoài denominator, không đổi số mục', () => {
    for (const dot of ['dot-3357', 'dot-3358', 'dot-3359', 'dot-3360', 'dot-3361']) {
      expect(doc).toContain(`| ${dot} | Ngoài denominator |`);
    }
    expect(doc).toContain('nằm ngoài denominator nên không đổi số mục');
  });

  it('mẫu số hiệu lực đề xuất 113 chưa ký, mục còn lại là GetUALoginAddres MISSING', () => {
    expect(doc).toContain('| **Tổng denominator** | **131** |');
    expect(doc).toContain('131 − 18 BLOCKED chết/hard-ban');
    expect(doc).toContain('mẫu số hiệu lực đề xuất 113 (chưa ký)');
    expect(doc).toContain('PASS-code 112/113');
    expect(doc).toContain('cần user ký; slice này không tự loại');
    expect(byKey.get('Login/GetUALoginAddres')).toBe('MISSING');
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
  });
});
