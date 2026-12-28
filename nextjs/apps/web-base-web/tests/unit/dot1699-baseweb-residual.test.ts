import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');
const views = 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/';

/**
 * dot-1699 — placeholder ô keyword đúng Index gốc từng trang thay
 * mặc định chung 'Tìm theo mã / tên' (gây hiểu nhầm: ChargeCategory
 * keyword chỉ lọc dlmc nên gốc chỉ ghi 'Tên'; SysChargeItem/
 * SysMedicine gốc ghi 'Tên/Mã/Mã đầu chữ' — backend lọc thêm
 * ybdm/gjybdm(/sccj) nhưng giữ nguyên chữ gốc, không tự mở rộng).
 * Thêm keywordPlaceholder vào BaseCrudConfig, trang không khai giữ
 * mặc định cũ. Kèm sửa comment stale test dot1685 theo verify
 * dot-1685 (dot-1691 fix-forward dot1626 nhưng sót comment này).
 * Không mở flCode/badlCode/nbdlCode/isKss/kssId.
 */
describe('dot-1699 keyword placeholder đúng Index gốc', () => {
  it('provenance: placeholder gốc 3 trang + ChargeCategory chỉ lọc dlmc', () => {
    expect(readRepo(`${views}ChargeCategory/Index.cshtml`)).toContain(
      'placeholder="Tên"',
    );
    for (const v of ['SysChargeItem', 'SysMedicine']) {
      expect(readRepo(`${views}${v}/Index.cshtml`)).toContain(
        'placeholder="Tên/Mã/Mã đầu chữ"',
      );
    }
    const api = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Settlement.cs',
    );
    expect(api).toContain('t.dlmc.Contains(keyword)');
  });

  it('FE: keywordPlaceholder chỉ 3 trang, client fallback mặc định cũ', () => {
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client).toContain('keywordPlaceholder?: string;');
    expect(client).toContain(
      "placeholder={config.keywordPlaceholder ?? 'Tìm theo mã / tên'}",
    );
    expect(read('src/app/du-lieu-co-ban/nhom-thu-phi/page.tsx')).toContain(
      "keywordPlaceholder: 'Tên',",
    );
    for (const p of [
      'src/app/danh-muc-thu-phi/page.tsx',
      'src/app/danh-muc-thuoc/page.tsx',
    ]) {
      const page = read(p);
      expect(page.match(/keywordPlaceholder:/g)).toHaveLength(1);
      expect(page).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ',");
      for (const blocked of ['flCode', 'badlCode', 'nbdlCode', 'isKss', 'kssId']) {
        expect(page).not.toContain(`name: '${blocked}'`);
      }
    }
  });

  it('comment stale dot1685 đã sửa, không còn khẳng định sai', () => {
    const t = read('tests/unit/dot1685-baseweb-residual.test.ts');
    expect(t).not.toContain('không có verify-report dot-1678');
    expect(t).toContain('comment stale này sửa ở dot-1699');
  });
});
