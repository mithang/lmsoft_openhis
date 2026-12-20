import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1850 (stacked dot-1846 ec30f2822, base V2.2 544f734ca; chưa có
 * verify dot-1846 trong vòng nên không fix-forward bắt buộc) — align
 * cột lưới còn lệch gốc, residual dot-1846 ghi lại (align right px
 * quay-thuoc vs gốc left; align center audit/px). Đối chiếu colModel
 * gốc: px align 'left' ở cả PharmacyWindow/Index, Dictionaries/
 * syyy và PharmacyDepartment/Index nhưng FE align 'right' cả 3 trang
 * (quay-thuoc/tu-dien/kho-duoc); zt align 'center' ở cả 3 panel
 * Dictionaries (syyy/Fypz/KsFypz) + PharmacyDepartment/Index nhưng FE
 * không align; audit LastModifierCode/LastModifyTime kho-duoc gốc
 * align 'left' nhưng FE 'center' (mượn precedent danh-muc-he-thong,
 * nơi SysMedicine gốc đúng là center nên trang đó không đụng).
 * quay-thuoc zt gốc align 'left' nên giữ không align — phân biệt với
 * tu-dien/kho-duoc. Nay align đúng gốc từng panel; nhãn/thứ tự/
 * endpoint/rowKey/form giữ nguyên, money2 tổng portal giữ 23 cột
 * dot-1787. Khóa cũ cập nhật theo: px right ở dot1711/dot1719/
 * dot1736/dot1746/dot1753/dot1826/dot1846, zt tu-dien ở dot1835/
 * dot1846, audit kho-duoc ở dot1753. Không đụng Shell/HO71/#106/
 * gys/Shell1495/lsze-money2/UpdateFph.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const count = (src: string, lit: string) => src.split(lit).length - 1;

const PX = "{ key: 'px', header: 'Sắp xếp' }";
const ZT_CENTER =
  "{ key: 'zt', header: 'Hiệu lực', align: 'center', labels: { '1': 'Đang dùng', '0': 'Đã tắt' } }";
const ZT_LEFT =
  "{ key: 'zt', header: 'Hiệu lực', labels: { '1': 'Đang dùng', '0': 'Đã tắt' } }";

describe('dot-1850 PDS align px/zt/audit đúng gốc', () => {
  it('gốc: px left cả 3 view, zt center Dictionaries+PharmacyDepartment, zt/audit left PharmacyWindow/PharmacyDepartment', () => {
    const pw = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyWindow/Index.cshtml',
    );
    expect(pw).toContain(
      "{ label: 'Sắp xếp', name: 'px', width: 55, align: 'left' }",
    );
    expect(pw).toContain('name: "zt", width: 60, align: "left"');
    const syyy = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/Dictionaries/syyy.cshtml',
    );
    expect(syyy).toContain(
      '{ label: "Sắp xếp", name: "px", autowidth: true, align: "left" }',
    );
    for (const view of ['syyy.cshtml', 'FypzIndex.cshtml', 'KsFypzIndex.cshtml']) {
      const src = readRepo(
        `Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/Dictionaries/${view}`,
      );
      expect(src, view).toContain('name: "zt", autowidth: true, align: "center"');
    }
    const pd = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDepartment/Index.cshtml',
    );
    expect(pd).toContain(
      "{ label: 'Sắp xếp', name: 'px', width: 40, align: 'left' }",
    );
    expect(pd).toContain('name: "zt", width: 80, align: "center"');
    expect(pd).toContain(
      "{ label: 'Sửa cuối', name: 'LastModifierCode', width: 100, align: 'left' }",
    );
    expect(pd).toContain(
      "{ label: 'Thời gian sửa cuối', name: 'LastModifyTime', width: 100, align: 'left'",
    );
  });

  it('FE: px không align right ở quay-thuoc/tu-dien/kho-duoc, zt center tu-dien x3 + kho-duoc, quay-thuoc zt giữ left', () => {
    const qt = readApp('src/app/quay-thuoc/page.tsx');
    expect(qt).toContain(PX);
    expect(qt).toContain(ZT_LEFT);
    expect(qt).not.toContain(ZT_CENTER);
    const tu = readApp('src/app/tu-dien/page.tsx');
    expect(tu).toContain(PX);
    expect(count(tu, ZT_CENTER)).toBe(3);
    expect(tu).not.toContain(ZT_LEFT);
    const kd = readApp('src/app/kho-duoc/page.tsx');
    expect(kd).toContain(PX);
    expect(count(kd, ZT_CENTER)).toBe(1);
    expect(kd).toContain("{ key: 'LastModifierCode', header: 'Sửa cuối' }");
    expect(kd).toContain(
      "{ key: 'LastModifyTime', header: 'Thời gian sửa cuối' }",
    );
    for (const src of [qt, tu, kd]) {
      expect(src).not.toContain(
        "{ key: 'px', header: 'Sắp xếp', align: 'right' }",
      );
      expect(src).not.toContain(`format: 'money2'`);
    }
  });

  it('giữ nguyên: endpoint/rowKey 3 trang, precedent danh-muc-he-thong, money2 giữ 23', () => {
    expect(readApp('src/app/quay-thuoc/page.tsx')).toContain(
      "listEndpoint: '/api/PharmacyWindow/GetWindowsInformation', paged: true,",
    );
    expect(readApp('src/app/tu-dien/page.tsx')).toContain(
      "listEndpoint: '/api/Dictionaries/GetKsFypzGridJson', paged: true,",
    );
    const kd = readApp('src/app/kho-duoc/page.tsx');
    expect(kd).toContain(
      "listEndpoint: '/api/PharmacyDepartment/GetGridJson', paged: true,",
    );
    expect(kd).toContain("rowKey: 'yfbmId'");
    // danh-muc-he-thong: SysMedicine gốc audit center + px left, không đụng.
    const dm = readApp('src/app/danh-muc-he-thong/page.tsx');
    expect(dm).toContain(PX);
    expect(dm).toContain(
      "{ key: 'LastModifierCode', header: 'Sửa cuối', align: 'center' }",
    );
    let money2 = 0;
    const walk = (dir: string) => {
      for (const entry of readdirSync(join(process.cwd(), dir), {
        withFileTypes: true,
      })) {
        const rel = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(rel);
        else if (entry.name.endsWith('.tsx')) {
          money2 += count(readApp(rel), `format: 'money2'`);
        }
      }
    };
    walk('src/app');
    expect(money2).toBe(23);
  });
});
