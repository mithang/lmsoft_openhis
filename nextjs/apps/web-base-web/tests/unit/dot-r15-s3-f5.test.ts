import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

const views = 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/';
const repos =
  'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Repository/';

/**
 * Vòng 15 slice S3 — họ F5 vị trí/chẩn đoán/quốc tịch/dân tộc
 * (LC-065 đến LC-084, đợt live L5). Audit đối chiếu gốc, sửa defect
 * thật trong phạm vi 4 danh mục, chuẩn bị live L5:
 * - Quốc tịch/dân tộc không ghi số dòng cứng (262/71) trên giao diện.
 * - Vị trí: placeholder keyword đúng Index gốc "Tên/Mã" (repo lọc
 *   Name/Code), đầu trang có giới thiệu như các trang mẫu 3 khác.
 * - Chẩn đoán: chữ hiển thị nhất quán phần tra cứu chỉ đọc phía trên
 *   với mục quản trị ghi thật bên dưới; tìm lại cùng từ khóa vẫn tải
 *   lại; BFF chặn từ khóa quá dài fail-closed.
 * Placeholder "Tên/Mã/Mã đầu chữ" của chẩn đoán/quốc tịch/dân tộc giữ
 * đúng Index gốc (khóa dot-1710); lưu ý live L5: lưới quản trị quốc
 * tịch/dân tộc gốc chỉ lọc mã + tên, không lọc py — phần danh sách
 * chỉ đọc phía trên mới lọc thêm mã vần ở phía trình duyệt.
 */
describe('dot-r15-s3 F5 gốc: placeholder và trường lọc thật', () => {
  it('Index gốc: Duty Tên/Mã; SysDiagnosis/SysNation/SysNationality Tên/Mã/Mã đầu chữ', () => {
    expect(readRepo(`${views}Duty/Index.cshtml`)).toContain(
      'placeholder="Tên/Mã"',
    );
    for (const v of ['SysDiagnosis', 'SysNation', 'SysNationality']) {
      expect(readRepo(`${views}${v}/Index.cshtml`), v).toContain(
        'placeholder="Tên/Mã/Mã đầu chữ"',
      );
    }
  });

  it('repo gốc: Duty lọc Name/Code; dân tộc/quốc tịch lọc mã + tên, không py', () => {
    expect(
      readRepo(`${repos}SystemManage/SysDutyRepo.cs`),
    ).toContain('Name like @searchKeyword or Code like @searchKeyword');
    expect(
      readRepo(`${repos}SystemManage/SysNationRepo.cs`),
    ).toContain('mzCode like @searchKeyword or mzmc like @searchKeyword');
    expect(
      readRepo(`${repos}SystemManage/SysNationalityRepo.cs`),
    ).toContain('gjCode like @searchKeyword or gjmc like @searchKeyword');
    // Chẩn đoán lọc thêm py + icd10 ở cả hai nhánh phân trang gốc.
    const diag = readRepo(`${repos}Settlement/SysDiagnosisRepo.cs`);
    expect(diag).toContain('py like @searchKeyword or icd10 like @searchKeyword');
  });

  it('form gốc: trường bắt buộc đúng cấu hình Next hiện tại', () => {
    const required: Record<string, string[]> = {
      Duty: ['Name', 'Code'],
      SysDiagnosis: ['zdmc', 'zdCode', 'py'],
      SysNation: ['mzmc', 'mzCode', 'py'],
      SysNationality: ['gjmc', 'gjCode', 'py'],
    };
    for (const [view, fields] of Object.entries(required)) {
      const form = readRepo(`${views}${view}/Form.cshtml`);
      for (const f of fields) {
        expect(form, `${view}.${f}`).toContain(
          `id="${f}" name="${f}" type="text" class="form-control required"`,
        );
      }
      // zt là checkbox Hiệu lực tick sẵn ở cả 4 form gốc.
      expect(form, `${view}.zt`).toContain(
        'id="zt" name="zt" type="checkbox" checked="checked"',
      );
    }
  });
});

describe('dot-r15-s3 F5 Next: sửa defect chuẩn bị live L5', () => {
  it('quốc tịch/dân tộc: không còn số dòng cứng trên giao diện', () => {
    const qt = read('src/app/du-lieu-co-ban/quoc-tich/page.tsx');
    const dt = read('src/app/du-lieu-co-ban/dan-toc/page.tsx');
    expect(qt).not.toContain('262');
    expect(dt).not.toContain('71 dòng');
    expect(dt).not.toContain('71 dân tộc');
    expect(qt).toContain('tổng số dòng hiển thị theo dữ liệu tải về');
    expect(dt).toContain('tổng số dòng hiển thị theo dữ liệu tải về');
    // Action quản trị gốc giữ nguyên.
    expect(qt).toContain("listAction: 'SysNationality_GetGridJson'");
    expect(dt).toContain("listAction: 'SysNation_GetGridJson'");
  });

  it('vị trí: placeholder Tên/Mã đúng gốc + đầu trang mẫu 3 có giới thiệu', () => {
    const page = read('src/app/du-lieu-co-ban/vi-tri/page.tsx');
    expect(page).toContain("keywordPlaceholder: 'Tên/Mã'");
    expect(page).toContain('tìm theo tên hoặc mã');
    expect(page).toContain("listAction: 'Duty_GetGridJson'");
    expect(page).toContain("submitAction: 'Duty_SubmitForm'");
    // Đầu trang dùng thành phần chung (tên export giữ nguyên), phần
    // trình bày của nó nay là mẫu 3 vòng 37 S2, không còn ocean cũ.
    expect(page).toContain('<PremiumCatalogHero');
    expect(page).toContain('intro=');
    const header = read('src/app/du-lieu-co-ban/PremiumCatalogHero.tsx');
    expect(header).toContain('theo mẫu 3 đã chọn');
    expect(header).toContain(
      'w-full min-w-0 max-w-none rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white',
    );
    expect(header).toContain('shadow-none');
    expect(header).not.toContain('--his-ocean');
    expect(header).not.toMatch(/bg-gradient|linear-gradient/);
    expect(page).not.toContain('--his-ocean');
  });

  it('chẩn đoán: chữ nhất quán tra cứu chỉ đọc + quản trị ghi thật', () => {
    const page = read('src/app/du-lieu-co-ban/chan-doan/page.tsx');
    expect(page).toContain('phần chỉ đọc phía trên');
    expect(page).toContain('Thêm/sửa chẩn đoán ở mục quản trị bên dưới');
    expect(page).not.toContain('chờ quyết ghi #1');
    expect(page).toContain("listAction: 'SysDiagnosis_GetGridJson'");
    const lookup = read('src/components/DiagnoseLookup.tsx');
    expect(lookup).not.toContain('ghi chờ quyết #1');
    expect(lookup).toContain('ghi thật ở mục');
  });

  it('DiagnoseLookup: tìm lại cùng từ khóa ở trang 1 tải lại tường minh', () => {
    const lookup = read('src/components/DiagnoseLookup.tsx');
    expect(lookup).toContain('if (q === appliedQ && page === 1)');
    expect(lookup).toContain('void load(q, 1);');
    // Đổi từ khóa vẫn reset về trang 1 qua effect như cũ.
    expect(lookup).toContain('setAppliedQ(q);');
  });

  it('BFF chẩn đoán: từ khóa giới hạn 200 ký tự, lỗi 400 tiếng Việt có dấu', () => {
    const route = read('src/app/api/danh-muc/chan-doan/route.ts');
    expect(route).toContain('keyword: z.string().max(200).optional()');
    expect(route).toContain("error: 'Tham số truy vấn không hợp lệ'");
    expect(route).toContain("error: 'Phiên đăng nhập không hợp lệ'");
  });

  it('bốn trang F5: tiếng Việt hiển thị đủ dấu, không chuỗi không dấu mới', () => {
    for (const p of [
      'src/app/du-lieu-co-ban/vi-tri/page.tsx',
      'src/app/du-lieu-co-ban/chan-doan/page.tsx',
      'src/app/du-lieu-co-ban/quoc-tich/page.tsx',
      'src/app/du-lieu-co-ban/dan-toc/page.tsx',
    ]) {
      const page = read(p);
      expect(page, p).not.toMatch(/Danh sach|Tim kiem|Quan tri|Trang thai/);
    }
  });
});
