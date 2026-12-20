import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1858 (stacked dot-1850 78a5a3a93, base V2.2 544f734ca; chưa có
 * verify dot-1850 trong vòng nên không fix-forward bắt buộc) —
 * (1) placeholder quay-thuoc: gốc PharmacyWindow/Index
 * placeholder="Tên/Mã" nhưng FE 'Mã/tên cửa sổ' ngược thứ tự
 * (residual verify dot-1846) -> nay 'Tên/Mã' đúng gốc.
 * (2) align còn sót danh-muc-he-thong đối chiếu colModel gốc
 * SysMedicine/Index: lsj/mzcls/zycls/zfbl/cxjje gốc align 'left'
 * nhưng FE 'right'; zt gốc align "center" nhưng FE không align.
 * ypgg + audit LastModifierCode/LastModifyTime gốc 'center' vốn
 * đúng nên giữ. Nhãn/thứ tự/endpoint/rowKey/form giữ nguyên
 * (nhãn zt 'Trạng thái' vs gốc 'Hiệu lực' là residual riêng),
 * money2 tổng portal giữ 23 cột dot-1787. Khóa cũ cập nhật theo:
 * placeholder dot1826/dot1846, align dot1665/dot1673. Không đụng
 * Shell/HO71/#106/gys/Shell1495/lsze-money2/UpdateFph.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const count = (src: string, lit: string) => src.split(lit).length - 1;

describe('dot-1858 PDS placeholder quay-thuoc + align danh-muc-he-thong đúng gốc', () => {
  it('gốc: PharmacyWindow placeholder Tên/Mã; SysMedicine lsj/mzcls/zycls/zfbl/cxjje left, zt/ypgg/audit center', () => {
    const pw = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyWindow/Index.cshtml',
    );
    expect(pw).toContain('placeholder="Tên/Mã"');
    const sm = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/SysMedicine/Index.cshtml',
    );
    expect(sm).toContain(
      'label: "Giá bán lẻ", name: "lsj", width: 60, align: \'left\'',
    );
    expect(sm).toContain(
      "{ label: 'Số lẻ ngoại trú', name: 'mzcls', width: 90, align: 'left' }",
    );
    expect(sm).toContain(
      "{ label: 'Số lẻ nội trú', name: 'zycls', width: 70, align: 'left' }",
    );
    expect(sm).toContain(
      "{ label: 'Tỷ lệ tự trả', name: 'zfbl', width: 70, align: 'left' }",
    );
    expect(sm).toContain(
      'label: \'Giá trần BHYT\', name: \'cxjje\', width: 90, align: \'left\',',
    );
    expect(sm).toContain('name: "zt", width: 60, align: "center"');
    expect(sm).toContain(
      "{ label: 'Quy cách thuốc', name: 'ypgg', width: 95, align: 'center' }",
    );
    expect(sm).toContain(
      "{ label: 'Sửa cuối', name: 'LastModifierCode', width: 60, align: 'center' }",
    );
  });

  it('FE quay-thuoc: placeholder Tên/Mã, không còn Mã/tên cửa sổ', () => {
    const qt = readApp('src/app/quay-thuoc/page.tsx');
    expect(qt).toContain("searchPlaceholder: 'Tên/Mã',");
    expect(qt).not.toContain("searchPlaceholder: 'Mã/tên cửa sổ'");
    expect(qt).toContain(
      "listEndpoint: '/api/PharmacyWindow/GetWindowsInformation', paged: true,",
    );
    expect(qt).toContain("rowKey: 'yfckId'");
  });

  it('FE danh-muc-he-thong: 5 cột bỏ align right, zt center, ypgg/audit center giữ, 0 money2', () => {
    const dm = readApp('src/app/danh-muc-he-thong/page.tsx');
    for (const col of [
      "{ key: 'lsj', header: 'Giá bán lẻ' }",
      "{ key: 'mzcls', header: 'Số lẻ ngoại trú' }",
      "{ key: 'zycls', header: 'Số lẻ nội trú' }",
      "{ key: 'zfbl', header: 'Tỷ lệ tự trả' }",
      "{ key: 'cxjje', header: 'Giá trần BHYT', labels: { '0': '0.00' } }",
      "{ key: 'zt', header: 'Trạng thái', align: 'center', labels: { '1': 'Đang dùng', '0': 'Đã tắt' } }",
      "{ key: 'ypgg', header: 'Quy cách thuốc', align: 'center' }",
      "{ key: 'LastModifierCode', header: 'Sửa cuối', align: 'center' }",
      "{ key: 'LastModifyTime', header: 'Thời gian sửa cuối', align: 'center' }",
    ]) {
      expect(dm).toContain(col);
    }
    expect(dm).not.toContain("align: 'right'");
    expect(dm).toContain(
      "listEndpoint: '/api/SysMedicine/GetGridJson', paged: true,",
    );
    expect(dm).toContain("rowKey: 'ypId'");
    expect(dm).not.toContain(`format: 'money2'`);
  });

  it('money2 tổng portal giữ 23', () => {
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
