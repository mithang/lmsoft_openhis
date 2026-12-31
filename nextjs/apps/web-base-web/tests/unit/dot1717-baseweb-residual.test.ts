import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

/**
 * dot-1717 — audit placeholder ô form (residual sau dot-1699/1710
 * placeholder keyword): Form gốc (Base.Web ưu tiên, HOSP.Web cho
 * ChargeCategory/SysChargeItem/Department/Ward/User/SysMedicine —
 * form thuốc gốc là SysMedicineAdd.cshtml) khai placeholder khác
 * rỗng cho 58 field trên 24 trang, FE trước đây chỉ có
 * UserPassword, còn lại rơi về placeholder=label. Nay khai đúng
 * nguyên văn gốc qua BaseField.placeholder sẵn có (client
 * `f.placeholder ?? f.label` x3: textarea/input form/input search);
 * payload không đổi. Trang gốc placeholder rỗng/không khai
 * (SysMedicineUsage, Rehab x2, Application) giữ fallback nhãn,
 * không bịa. Không mở flCode/badlCode/nbdlCode/isKss/kssId.
 * Assert exact cũ dot1571 (WeChat), dot1626 (sn/zycls/mzcls),
 * dot1635 (kcyjz/bzs/zycls/mzcls) cập nhật theo object mới.
 */
const CASES: Array<[string, string, Array<[string, string]>]> = [
  ['cau-hinh-toan-cuc', 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/SysGlobalConfig/Form.cshtml', [['Name', 'Vui lòng nhập tên'], ['Code', 'Vui lòng nhập mã'], ['Value', 'Vui lòng nhập giá trị']]],
  ['co-so', 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/Organize/Form.cshtml', [['Name', 'Vui lòng nhập tên'], ['Code', 'Vui lòng nhập mã'], ['WeChat', 'Vui lòng nhập số WeChat chính thức'], ['Address', 'Vui lòng nhập địa chỉ']]],
  ['co-so/chi-tiet', 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/Organize/Form.cshtml', [['Name', 'Vui lòng nhập tên'], ['Code', 'Vui lòng nhập mã'], ['WeChat', 'Vui lòng nhập số WeChat chính thức'], ['Address', 'Vui lòng nhập địa chỉ']]],
  ['danh-muc-thu-phi', 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/SysChargeItem/Form.cshtml', [['sfxmCode', 'Vui lòng nhập mã']]],
  ['du-lieu-co-ban/chan-doan', 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/SysDiagnosis/Form.cshtml', [['zdmc', 'Vui lòng nhập tên'], ['zdCode', 'Vui lòng nhập mã']]],
  ['du-lieu-co-ban/chuc-vu', 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/Duty/Form.cshtml', [['Name', 'Vui lòng nhập tên'], ['Code', 'Vui lòng nhập mã']]],
  ['du-lieu-co-ban/chung-hau-dong-y', 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/SysTCMSyndrome/Form.cshtml', [['zhmc', 'Vui lòng nhập tên'], ['zhCode', 'Vui lòng nhập mã']]],
  ['du-lieu-co-ban/dan-toc', 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/SysNation/Form.cshtml', [['mzmc', 'Vui lòng nhập tên'], ['mzCode', 'Vui lòng nhập mã']]],
  ['du-lieu-co-ban/dang-bao-che', 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/SysMedicineFormulation/Form.cshtml', [['jxmc', 'Vui lòng nhập tên'], ['jxCode', 'Vui lòng nhập mã']]],
  ['du-lieu-co-ban/don-vi-thuoc', 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/SysMedicineUnit/Form.cshtml', [['ypdwmc', 'Vui lòng nhập tên'], ['ypdwCode', 'Vui lòng nhập mã']]],
  ['du-lieu-co-ban/khoa', 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/Department/Form.cshtml', [['Name', 'Vui lòng nhập tên'], ['Code', 'Vui lòng nhập mã']]],
  ['du-lieu-co-ban/khu-benh', 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/Ward/Form.cshtml', [['bqmc', 'Vui lòng nhập tên'], ['bqCode', 'Vui lòng nhập mã']]],
  ['du-lieu-co-ban/ma-loi', 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/ItemsData/Form.cshtml', [['Name', 'Vui lòng nhập tên'], ['Code', 'Vui lòng nhập mã']]],
  ['du-lieu-co-ban/nhom-thu-phi', 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/ChargeCategory/Form.cshtml', [['dlmc', 'Vui lòng nhập tên'], ['dlCode', 'Vui lòng nhập mã'], ['sn', 'Giữ tối đa 4 chữ số thập phân']]],
  ['du-lieu-co-ban/phan-loai-thuoc', 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/SysMedicineClassification/Form.cshtml', [['ypflmc', 'Vui lòng nhập tên'], ['ypflCode', 'Vui lòng nhập mã']]],
  ['du-lieu-co-ban/phuong-thuc-nhap-xuat', 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/SysMedicineStorageIOMode/Form.cshtml', [['crkfsmc', 'Vui lòng nhập tên'], ['crkfsCode', 'Vui lòng nhập mã']]],
  ['du-lieu-co-ban/phuong-thuc-tra-tien-mat', 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/ItemsData/Form.cshtml', [['Name', 'Vui lòng nhập tên'], ['Code', 'Vui lòng nhập mã']]],
  ['du-lieu-co-ban/quoc-tich', 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/SysNationality/Form.cshtml', [['gjmc', 'Vui lòng nhập tên'], ['gjCode', 'Vui lòng nhập mã']]],
  ['du-lieu-co-ban/sys-items', 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/ItemsType/Form.cshtml', [['Name', 'Vui lòng nhập tên'], ['Code', 'Vui lòng nhập mã']]],
  ['du-lieu-co-ban/tinh-chat-benh-nhan', 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/ItemsData/Form.cshtml', [['Name', 'Vui lòng nhập tên'], ['Code', 'Vui lòng nhập mã']]],
  ['du-lieu-co-ban/vi-tri', 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/Duty/Form.cshtml', [['Name', 'Vui lòng nhập tên'], ['Code', 'Vui lòng nhập mã']]],
  ['quan-tri/nguoi-dung', 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/User/Form.cshtml', [['Account', 'Vui lòng nhập tài khoản'], ['UserPassword', 'Vui lòng nhập mật khẩu']]],
  ['tu-dien', 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/ItemsData/Form.cshtml', [['Name', 'Vui lòng nhập tên'], ['Code', 'Vui lòng nhập mã']]],
  ['danh-muc-thuoc', 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/SysMedicine/SysMedicineAdd.cshtml', [['kcyjz', 'Đặt giá trị theo đơn vị nhỏ nhất'], ['zycldw', 'Đơn vị nội trú'], ['zycls', 'Hệ số chuyển đổi nội trú'], ['mzcldw', 'Đơn vị ngoại trú'], ['mzcls', 'Hệ số chuyển đổi ngoại trú'], ['bzdw', 'Đơn vị kho thuốc'], ['bzs', 'Hệ số chuyển đổi kho thuốc']]],
];

describe('dot-1717 placeholder form đúng Form gốc', () => {
  it('provenance: id + placeholder gốc từng field', () => {
    for (const [, form, fields] of CASES) {
      const orig = readRepo(form);
      for (const [name, ph] of fields) {
        expect(orig, `${form}#${name}`).toMatch(
          new RegExp(`id="${name}"[^>]*placeholder="${ph}"`),
        );
      }
    }
  });

  it('FE: mỗi field khai placeholder gốc đúng 1 lần trong object, blocked vắng mặt', () => {
    for (const [page, , fields] of CASES) {
      const fe = read(`src/app/${page}/page.tsx`);
      for (const [name, ph] of fields) {
        const m = fe.match(new RegExp(`\\{ name: '${name}'.*?\\}(?=, \\{ name:|\\],)`, 's'));
        expect(m, `${page} ${name}`).not.toBeNull();
        expect(m![0]).toContain(`placeholder: '${ph}'`);
        expect(m![0].match(/placeholder:/g)).toHaveLength(1);
      }
      for (const blocked of ['flCode', 'badlCode', 'nbdlCode', 'isKss', 'kssId']) {
        expect(fe, page).not.toContain(`name: '${blocked}'`);
      }
    }
  });

  it('guard: trang gốc không placeholder form giữ fallback nhãn; client fallback x3', () => {
    for (const page of [
      'du-lieu-co-ban/cach-dung-thuoc',
      'phuc-hoi/khoan-thu',
      'phuc-hoi/phan-loai-phi',
    ]) {
      expect(read(`src/app/${page}/page.tsx`), page).not.toContain('placeholder:');
    }
    // dot-3417: co-so/ung-dung đã khai placeholder tiếng Việt có dấu
    // (dot-3374) nên rời danh sách trên; khóa đúng placeholder hiện tại.
    // Vòng 36 S1: ung-dung cũng đã khai placeholder có dấu như co-so/ung-dung.
    const ungDungCoSo = read('src/app/ung-dung/co-so/page.tsx');
    expect(ungDungCoSo).toContain("placeholder: 'Vui lòng nhập tên ứng dụng'");
    const ungDung = read('src/app/ung-dung/page.tsx');
    expect(ungDung).toContain("placeholder: 'Vui lòng nhập tên ứng dụng'");
    expect(ungDung).toContain("placeholder: 'Vui lòng nhập địa chỉ máy chủ'");
    const coSoUngDung = read('src/app/co-so/ung-dung/page.tsx');
    expect(coSoUngDung).toContain("placeholder: 'Vui lòng nhập tên ứng dụng'");
    expect(coSoUngDung).toContain("placeholder: 'Vui lòng nhập địa chỉ máy chủ'");
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client.match(/placeholder=\{f\.placeholder \?\? f\.label\}/g)).toHaveLength(3);
  });
});
