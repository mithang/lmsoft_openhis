import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-225: trường select/radio/checkbox cố định ở form gốc .NET Base không để text tự do. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-225 select cố định Base HOSP', () => {
  it('khoa dược: ynwbz/yjbmjb/fybz/mzzybz là select theo PharmacyDepartment/Form', () => {
    const t = read('src/app/du-lieu-co-ban/khoa-duoc/page.tsx');
    expect(t).toContain("name: 'ynwbz', label: 'Cờ trong/ngoài viện', type: 'checkbox', defaultValue: '1'");
    expect(t).toContain("name: 'yjbmjb', label: 'Cấp khoa dược', type: 'select', required: true");
    expect(t).toContain("name: 'fybz', label: 'Cờ phát thuốc', type: 'checkbox', defaultValue: '1'");
    expect(t).toContain("{ value: '3', label: 'Dùng chung ngoại trú/nội trú' }");
    expect(t).not.toContain("label: 'Cờ BHYT'");
  });
  it('qxjb/crkbz/rel_lxcode/zbz/zxzqdw có default gốc, Target/ssdj/mzzybz select required', () => {
    // dot-2415: loai-khang-sinh client master-detail rieng, qxjb select
    // 0/1/2 mac dinh '0' o AntibioticTypeClient + QXJB_OPTIONS lib.
    expect(read('src/lib/antibiotic-type.ts')).toContain("{ value: '0', label: 'Thuốc dùng không hạn chế' }");
    expect(read('src/app/du-lieu-co-ban/loai-khang-sinh/AntibioticTypeClient.tsx')).toContain("qxjb: '0'");
    expect(read('src/app/san-pham/phuong-thuc-nhap-xuat/page.tsx')).toContain("name: 'crkbz', label: 'Cờ xuất/nhập kho', type: 'select', required: true, defaultValue: '0'");
    expect(read('src/app/thanh-toan/uy-quyen-thuoc/page.tsx')).toContain("name: 'rel_lxcode', label: 'Loại', type: 'select', required: true, hideInTable: true, defaultValue: '1'");
    const freq = read('src/app/thanh-toan/tan-suat-y-lenh/page.tsx');
    expect(freq).toContain("name: 'zxzqdw'");
    expect(freq).toContain("{ value: '3', label: 'Phút' }");
    expect(freq).toContain("name: 'zbz', label: 'Cờ tuần', type: 'select', required: true, defaultValue: '1'");
    expect(read('src/app/to-chuc/menu/page.tsx')).toContain("{ value: 'iframe', label: 'Trang khung' }");
    const fee = read('src/app/thanh-toan/hang-muc-phi/page.tsx');
    // dot-2559: ssdj select tuy chon (option rong goc), khong required.
    expect(fee).toContain("name: 'ssdj', label: 'Cấp phẫu thuật', type: 'select', options:");
    expect(fee).not.toContain("label: 'Đơn giá chuẩn'");
    for (const p of ['src/app/thanh-toan/phan-loai-phi/page.tsx', 'src/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/page.tsx']) {
      expect(read(p)).toContain("name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', required: true");
    }
  });
  it('BaseCrudClient nạp defaultValue khi thêm mới', () => {
    expect(read('src/components/BaseCrudClient.tsx')).toContain('f.defaultValue ??');
  });
});
