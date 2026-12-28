import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2632 (review111 slice3, X-21 + X-23): đóng triage mẫu số con.
 *
 * Planning: X-21 còn 23 file phân loại tìm kiếm/lọc (17/40
 * aria-invalid); X-23 còn 31 page chưa đủ 4 cột audit theo đếm
 * cũ chỉ quét `name: '<audit>'` trong page.tsx (37 đủ/6 một
 * phần/25 không). Chọn X-23 vì đóng trọn được nhiều nhất, kèm
 * verify lại X-21.
 * Review (senior UI/UX tự approve): cột audit chỉ thêm khi lưới
 * gốc có cột đó và dữ liệu đã có trong row (không thêm cột giả
 * vào trang tĩnh/chi tiết/cây quyền; mẫu BaseCrudClient audit
 * hideInForm ở cuối bảng như các page đủ 4 cột khác). Đếm hiển
 * thị phải tính cả client component của page (RoleClient/
 * ModuleButtonClient/ItemsDataByType/ConsultClient/
 * ProjectMxClient dùng camelCase hoặc config ngoài page.tsx) —
 * đếm cũ sót 3 page đủ 4 + 2 page một phần.
 * Development: Staff/Index gốc đủ 4 cột audit nhưng config
 * /to-chuc/nhan-vien thiếu cả 4 (actionable duy nhất) -> thêm
 * 4 cột hideInForm; 8 page một phần khớp đúng lưới gốc 2 cột
 * (riêng du-an: view Project chết ở gốc, Mx hiện Creator/Create,
 * schema còn LastModierCode lệch tên nên không bịa cột sửa);
 * 19 page không cột = tĩnh/đăng nhập/chi tiết/cây/lưới gốc
 * không cột audit. Kết quả hiển thị thật: đủ 41/68, một phần
 * 8/68, không 19/68, triage 31/31, 0 chưa phân loại.
 * X-21 verify lại: 23 file phân loại không file nào có
 * failField/fieldError/validate gắn ô (select chỉ điều hướng,
 * checkbox quan hệ lưu được cả rỗng, form CRUD thật nằm ở
 * BaseCrudClient đã có aria-invalid) nên giữ 17/40, không gắn
 * aria-invalid giả. Residual: strict 54/100 + ghi live đảo
 * ngược (X-23), live 136 lượt + Shell aside (X-21) — cả hai
 * mục giữ PARTIAL, không tự promote.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(appRoot, '../../..');
const hospWeb = join(
  repoRoot,
  'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot',
);
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const readWeb = (p: string) => readFileSync(join(hospWeb, p), 'utf8');
const doc = read('docs/x-coverage-denominators.md');

const AUDIT = [
  'CreatorCode',
  'CreateTime',
  'LastModifierCode',
  'LastModifyTime',
] as const;

function walkTsx(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...walkTsx(p));
    else if (e.name.endsWith('.tsx')) out.push(relative(appRoot, p));
  }
  return out;
}

/** Cột audit khai trong một file tsx (config name: hoặc row.<field>). */
function auditColsIn(src: string): string[] {
  return AUDIT.filter(
    (c) =>
      src.includes(`name: '${c}'`) ||
      src.includes(`.${c}`) ||
      src.includes(`.${c[0].toLowerCase()}${c.slice(1)}`),
  );
}

/** Cột audit trong lưới gốc .cshtml (label/name, bỏ sortname). */
function auditColsInCshtml(src: string): string[] {
  return AUDIT.filter((c) =>
    new RegExp(`name:\\s*['"]${c}['"]`).test(src),
  );
}

// 3 page đủ 4 cột ở client component mà đếm page.tsx cũ sót.
const FULL_IN_CLIENT: Array<[string, string]> = [
  ['src/app/to-chuc/vai-tro/page.tsx', 'src/app/to-chuc/vai-tro/RoleClient.tsx'],
  [
    'src/app/to-chuc/nut-chuc-nang/page.tsx',
    'src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx',
  ],
  ['src/app/tu-dien/page.tsx', 'src/components/ItemsDataByType.tsx'],
];

// 7 page một phần khớp đúng lưới gốc 2 cột:
// [page, file hiển thị, view gốc]
const PARTIAL_MATCH_ORIGINAL: Array<[string, string, string]> = [
  [
    'src/app/du-lieu-co-ban/phuong-thuc-nhap-xuat/page.tsx',
    'src/app/du-lieu-co-ban/phuong-thuc-nhap-xuat/page.tsx',
    'Areas/PharmacyDrugStorage/Views/SysMedicineStorageIOMode/Index.cshtml',
  ],
  [
    'src/app/he-thong/cau-hinh-toan-cuc/page.tsx',
    'src/app/he-thong/cau-hinh-toan-cuc/page.tsx',
    'Areas/Sys/Views/SysGlobalConfig/Index.cshtml',
  ],
  [
    'src/app/phuc-hoi/hang-muc-phi/page.tsx',
    'src/app/phuc-hoi/hang-muc-phi/page.tsx',
    'Views/RehabChargeItem/Index.cshtml',
  ],
  [
    'src/app/phuc-hoi/phan-loai-phi/page.tsx',
    'src/app/phuc-hoi/phan-loai-phi/page.tsx',
    'Views/RehabChargeClassification/Index.cshtml',
  ],
  [
    'src/app/thanh-toan/danh-muc-phan-loai-phi/page.tsx',
    'src/app/thanh-toan/danh-muc-phan-loai-phi/page.tsx',
    'Views/SysChargeClassification/Index.cshtml',
  ],
  [
    'src/app/to-chuc/ung-dung/page.tsx',
    'src/app/to-chuc/ung-dung/page.tsx',
    'Areas/Sys/Views/Application/Index.cshtml',
  ],
  [
    'src/app/he-thong/tu-van/page.tsx',
    'src/app/he-thong/tu-van/ConsultClient.tsx',
    'Views/Consult/Index.cshtml',
  ],
];

// 19 page không cột audit trực tiếp, phân loại trong doc.
const NONE_CLASSIFIED = [
  'src/app/chon-co-so/page.tsx',
  'src/app/du-lieu-co-ban/danh-muc-thu-phi/[sfxmCode]/page.tsx',
  'src/app/du-lieu-co-ban/danh-muc-thuoc/[ypCode]/page.tsx',
  'src/app/du-lieu-co-ban/don-thuoc-dien-tu/page.tsx',
  'src/app/du-lieu-co-ban/loai-khang-sinh/page.tsx',
  'src/app/du-lieu-co-ban/nha-cung-cap-thuoc/[gysCode]/page.tsx',
  'src/app/forbidden/page.tsx',
  'src/app/gioi-thieu/page.tsx',
  'src/app/he-thong/bao-cao/page.tsx',
  'src/app/login/page.tsx',
  'src/app/page.tsx',
  'src/app/phuc-hoi/doi-chieu-hang-muc/page.tsx',
  'src/app/thanh-toan/co-so-bao-hiem-y-te/page.tsx',
  'src/app/thanh-toan/du-lieu-bao-hiem-y-te/page.tsx',
  'src/app/thanh-toan/quan-he-uy-quyen-thuoc/page.tsx',
  'src/app/thong-bao/page.tsx',
  'src/app/to-chuc/nguoi-dung/[account]/page.tsx',
  'src/app/to-chuc/phan-quyen/page.tsx',
  'src/app/to-chuc/to-hop/page.tsx',
];

// Lưới gốc của các page none có lưới entity: đều 0 cột audit.
const NONE_ORIGINAL_GRIDS: Array<[string, string]> = [
  [
    'src/app/du-lieu-co-ban/don-thuoc-dien-tu/page.tsx',
    'Views/SysMedicineElectronicPrescription/Index.cshtml',
  ],
  [
    'src/app/du-lieu-co-ban/loai-khang-sinh/page.tsx',
    'Views/AntibioticType/AntibioticTypeQuerry.cshtml',
  ],
  ['src/app/he-thong/bao-cao/page.tsx', 'Views/ReportManagement/Index.cshtml'],
  [
    'src/app/phuc-hoi/doi-chieu-hang-muc/page.tsx',
    'Views/RehabChargeItemComparison/Index.cshtml',
  ],
  [
    'src/app/thanh-toan/quan-he-uy-quyen-thuoc/page.tsx',
    'Views/SysMedicineAuthorityRelation/Index.cshtml',
  ],
];

const X21_CLASSIFIED = [
  'src/app/page.tsx',
  'src/app/san-pham/don-vi-san-pham/ProductUnitSelectClient.tsx',
  'src/app/thanh-toan/khu-phong/WardHeadSelectClient.tsx',
  'src/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/AgriSelectClient.tsx',
  'src/app/to-chuc/OrganizeLookup.tsx',
  'src/app/to-chuc/du-an/ProjectMxClient.tsx',
  'src/app/to-chuc/nguoi-dung/UserRelationsClient.tsx',
  'src/app/to-chuc/nguoi-dung/UsersClient.tsx',
  'src/app/to-chuc/nhan-vien/StaffClient.tsx',
  'src/app/to-chuc/nhan-vien/StaffRelationsClient.tsx',
  'src/app/to-chuc/to-hop/CombinationClient.tsx',
  'src/app/to-chuc/vai-tro/PermissionTree.tsx',
  'src/components/CatalogClient.tsx',
  'src/components/ChargeItemSearch.tsx',
  'src/components/DiagnoseLookup.tsx',
  'src/components/ItemsDataByType.tsx',
  'src/components/MaterialSearch.tsx',
  'src/components/MedicineSearch.tsx',
  'src/components/OrgsClient.tsx',
  'src/components/SupplierSearch.tsx',
  'src/components/SysDictionary.tsx',
  'src/components/SystemAppsClient.tsx',
  'src/components/WardBedClient.tsx',
];

describe('dot-2632 review111 X-23 triage 31/31 + X-21 verify 23/23', () => {
  it('Staff actionable: lưới gốc đủ 4 cột, config Next thêm 4 cột hideInForm đúng nhãn', () => {
    expect(auditColsInCshtml(readWeb('Views/Staff/Index.cshtml'))).toEqual([
      ...AUDIT,
    ]);
    const page = read('src/app/to-chuc/nhan-vien/page.tsx');
    for (const [name, label] of [
      ['CreatorCode', 'Người tạo'],
      ['CreateTime', 'Thời gian tạo'],
      ['LastModifierCode', 'Sửa cuối'],
      ['LastModifyTime', 'Thời gian sửa cuối'],
    ]) {
      expect(page).toContain(
        `{ name: '${name}', label: '${label}', hideInForm: true }`,
      );
    }
    // SysStaffVO kế thừa SysStaffEntity (EntityBase audit) nên row
    // lưới đã có sẵn 4 trường, không cần sửa API/schema.
    const vo = readFileSync(
      join(
        repoRoot,
        'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/ValueObjects/SysStaffVO.cs',
      ),
      'utf8',
    );
    expect(vo).toContain('class SysStaffVO : SysStaffEntity');
  });

  it('3 page đủ 4 cột ở client component (đếm page.tsx cũ sót)', () => {
    for (const [page, client] of FULL_IN_CLIENT) {
      expect(auditColsIn(read(page)), page).toHaveLength(0);
      expect(auditColsIn(read(client)), client).toEqual([...AUDIT]);
      expect(doc).toContain(`\`${page}\``);
    }
  });

  it('7 page một phần khớp đúng 2 cột lưới gốc + du-an chết ở gốc', () => {
    for (const [page, display, original] of PARTIAL_MATCH_ORIGINAL) {
      const shown = auditColsIn(read(display));
      expect(shown, page).toHaveLength(2);
      expect(auditColsInCshtml(readWeb(original)), original).toEqual(shown);
      expect(doc).toContain(`\`${page}\``);
    }
    // du-an: không có view Project trong HOSP.Web (chết ở gốc),
    // Mx hiện Creator/Create; schema LastModierCode lệch tên.
    const mx = read('src/app/to-chuc/du-an/ProjectMxClient.tsx');
    expect(auditColsIn(mx)).toEqual(['CreatorCode', 'CreateTime']);
    expect(read('src/lib/base-api.ts')).toContain('LastModierCode');
    expect(doc).toContain('`src/app/to-chuc/du-an/page.tsx`');
  });

  it('19 page không cột audit đều phân loại trong doc, lưới gốc entity 0 cột', () => {
    expect(NONE_CLASSIFIED).toHaveLength(19);
    for (const page of NONE_CLASSIFIED) {
      expect(auditColsIn(read(page)), page).toHaveLength(0);
      expect(doc, page).toContain(`\`${page}\` —`);
    }
    for (const [, original] of NONE_ORIGINAL_GRIDS) {
      expect(auditColsInCshtml(readWeb(original)), original).toEqual([]);
    }
  });

  it('mẫu số con mới: đủ 41/68, một phần 8/68, không 19/68, triage 31/31', () => {
    const pages = walkTsx(join(appRoot, 'src/app')).filter((p) =>
      p.endsWith('/page.tsx'),
    );
    expect(pages).toHaveLength(68);
    // Đếm page.tsx thuần sau khi sửa Staff: 38 đủ/6 một phần/24 không;
    // cộng client component (3 đủ + 2 một phần) = 41/8/19.
    let full = 0;
    let partial = 0;
    let none = 0;
    for (const p of pages) {
      const cols = AUDIT.filter((c) => read(p).includes(`name: '${c}'`));
      if (cols.length === 4) full += 1;
      else if (cols.length > 0) partial += 1;
      else none += 1;
    }
    expect([full, partial, none]).toEqual([38, 6, 24]);
    expect(full + FULL_IN_CLIENT.length).toBe(41);
    expect(partial + 2).toBe(8);
    expect(none - FULL_IN_CLIENT.length - 2).toBe(19);
    for (const needle of [
      '41/68',
      '8/68',
      '19/68',
      'triage 31/31',
      '184 cấu hình',
    ]) {
      expect(doc).toContain(needle);
    }
  });

  it('X-21 verify lại: 23 file phân loại không form validate gắn ô sót', () => {
    const formFiles = walkTsx(join(appRoot, 'src')).filter((p) =>
      /<(input|select|textarea)[\s>]/.test(read(p)),
    );
    expect(formFiles).toHaveLength(40);
    const without = formFiles.filter((p) => !read(p).includes('aria-invalid'));
    expect(without.sort()).toEqual([...X21_CLASSIFIED].sort());
    for (const p of X21_CLASSIFIED) {
      const src = read(p);
      expect(src, p).not.toMatch(/failField|fieldError|aria-invalid/);
      expect(src, p).not.toMatch(/\bvalidate[A-Z]\w*\(/);
      expect(doc, p).toContain(`\`${p}\` —`);
    }
    expect(doc).toContain('17/40');
  });
});
