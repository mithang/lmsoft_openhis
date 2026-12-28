import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS } from '@/lib/base-actions';
import { validateAntibioticTypeSubmit } from '@/lib/antibiotic-type-submit';
import { validateApplicationSubmit } from '@/lib/application-submit';
import { validateDepartmentSubmit } from '@/lib/department-submit';
import { validateDutySubmit } from '@/lib/duty-submit';
import { validateMedicineSupplierSubmit } from '@/lib/medicine-supplier-submit';
import { validateModuleSubmit } from '@/lib/module-submit';
import { validatePharmacyWindowSubmit } from '@/lib/pharmacy-window';

/**
 * dot-3049 pilot batch A (respawn dot-3046 bị execution-risk block,
 * giữ nguyên không đụng): khóa 25 vòng pilot 1–25 web-base-hosp
 * (họ tổ chức 11 trang + dữ liệu cơ bản 18 trang = 29 trang) từ
 * report verify-demo-slice4-pilot1-25.md (25/25 PASS static,
 * 0 defect) thành test unit, cộng validator simulation cho 7 họ
 * ghi phía BFF mà batch gốc chưa chạy (department/duty/
 * antibiotic/module/application/supplier/pharmacy-window).
 * Static simulation: KHÔNG login, KHÔNG POST, KHÔNG build nặng.
 * Live desktop/mobile/session thuộc web-checker riêng.
 *
 * Tiêu chí mỗi vòng: (a) requireOperator + Shell; (b) metadata
 * title = h1 + hậu tố "| Base HOSP", tiếng Việt có dấu; (c)
 * listAction/formAction/optionsAction/suggestionsAction thuộc
 * allowlist đọc (170), submitAction/rowActions thuộc allowlist
 * ghi (101), hai allowlist không giao nhau; (d) field trong cùng
 * một config không trùng tên trừ mẫu tách form/bảng
 * (hideInForm + hideInTable), mọi field có label, không
 * required + hideInForm; (e) 0 CJK, 0 cụm tiếng Việt không dấu;
 * (f) client chuyên biệt có aria-label, đích chạm min-h-[44px],
 * xác nhận trước xóa/lưu.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const readSrc = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const pageSrc = (route: string) => readSrc(`src/app/${route}/page.tsx`);

// 25 vòng pilot batch A: [vòng, persona/ca mô phỏng, trang]
const ROUNDS: [number, string, string[]][] = [
  [1, 'P1 cây khoa/phòng, tìm khoa, form sửa, liên kết khu bệnh', ['to-chuc/khoa-phong']],
  [2, 'P1 tra nhân viên, form hồ sơ + quan hệ nhân viên', ['to-chuc/nhan-vien']],
  [3, 'P1 quản trị người dùng, đổi/reset mật khẩu dừng ở gate', ['to-chuc/nguoi-dung']],
  [4, 'P1 vai trò, xóa có xác nhận 2 bước', ['to-chuc/vai-tro']],
  [5, 'P1 gán quyền theo cây cho vai trò, lưu có confirm', ['to-chuc/phan-quyen']],
  [6, 'P1 quản trị menu chức năng', ['to-chuc/menu']],
  [7, 'P1 nút chức năng + ủy quyền cơ sở, xóa có confirm', ['to-chuc/nut-chuc-nang']],
  [8, 'P1 ứng dụng hệ thống + ủy quyền tổ chức', ['to-chuc/ung-dung']],
  [9, 'P1 danh mục chức vụ + gán nhân viên', ['to-chuc/chuc-vu']],
  [10, 'P1 dự án/gói mẫu + chi tiết gói', ['to-chuc/du-an']],
  [11, 'P2 tổ hợp mẫu gộp: chọn hạng mục, lưu tổ hợp', ['to-chuc/to-hop']],
  [12, 'P2 dân tộc + quốc tịch', ['du-lieu-co-ban/dan-toc', 'du-lieu-co-ban/quoc-tich']],
  [13, 'P2 danh mục chẩn đoán ICD', ['du-lieu-co-ban/chan-doan']],
  [14, 'P2 danh mục thuốc + kháng sinh điều kiện', ['du-lieu-co-ban/danh-muc-thuoc']],
  [15, 'P2 thuốc (danh mục) + BHYT', ['du-lieu-co-ban/thuoc']],
  [16, 'P2 danh mục vật tư', ['du-lieu-co-ban/vat-tu']],
  [17, 'P2 danh mục hạng mục thu phí', ['du-lieu-co-ban/danh-muc-thu-phi']],
  [18, 'P2 nhà cung cấp thuốc', ['du-lieu-co-ban/nha-cung-cap-thuoc']],
  [19, 'P2 dạng bào chế + đơn vị thuốc', ['du-lieu-co-ban/dang-bao-che', 'du-lieu-co-ban/don-vi-thuoc']],
  [20, 'P2 cách dùng thuốc', ['du-lieu-co-ban/cach-dung-thuoc']],
  [21, 'P2 phân loại thuốc + loại kháng sinh', ['du-lieu-co-ban/phan-loai-thuoc', 'du-lieu-co-ban/loai-khang-sinh']],
  [22, 'P1 khoa dược + cửa sổ phát thuốc', ['du-lieu-co-ban/khoa-duoc', 'du-lieu-co-ban/cua-so-phat-thuoc']],
  [23, 'P2 chứng hậu Đông y', ['du-lieu-co-ban/chung-hau-dong-y']],
  [24, 'P2/P5 đơn thuốc điện tử chỉ đọc, không nút ghi giả', ['du-lieu-co-ban/don-thuoc-dien-tu']],
  [25, 'P2 phương thức nhập/xuất + rà chéo toàn họ', ['du-lieu-co-ban/phuong-thuc-nhap-xuat']],
];

const ALL_ROUTES = ROUNDS.flatMap(([, , routes]) => routes);
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;
const DIACRITIC =
  /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;
// Cụm tiếng Việt không dấu chắc chắn sai (thuật ngữ ASCII như
// ICD10/BHYT/CMND/CCCD/Email/Url không nằm trong danh sách này).
const UNDIACRITIZED = [
  'Danh sach',
  'Tim kiem',
  'Vui long',
  'Them moi',
  'Cap nhat',
  'Hieu luc',
  'Quan tri',
  'Danh muc',
  'Nhan vien',
  'Vai tro',
  'Phan quyen',
];

function checkPage(route: string): void {
  const src = pageSrc(route);
  // (a) cổng đăng nhập + khung portal
  expect(src, route).toContain('requireOperator');
  expect(src, route).toContain('<Shell');
  // (b) title = h1 + hậu tố, có dấu
  const title = /title:\s*'([^']+)'/.exec(src)?.[1];
  const h1 = /<h1[^>]*>([^<]+)<\/h1>/.exec(src)?.[1]?.trim();
  expect(title, route).toBeTruthy();
  expect(h1, route).toBeTruthy();
  expect(title, route).toBe(`${h1} | Base HOSP`);
  expect(DIACRITIC.test(h1 ?? ''), route).toBe(true);
  // (c) action đúng phía allowlist đọc/ghi
  for (const m of src.matchAll(
    /(listAction|formAction|optionsAction|suggestionsAction):\s*'([^']+)'/g,
  )) {
    expect(BASE_READ_ACTIONS, `${route} ${m[1]}=${m[2]}`).toHaveProperty(m[2]);
    expect(BASE_WRITE_ACTIONS, `${route} ${m[2]}`).not.toHaveProperty(m[2]);
  }
  for (const m of src.matchAll(/submitAction:\s*'([^']+)'/g)) {
    expect(BASE_WRITE_ACTIONS, `${route} submit=${m[1]}`).toHaveProperty(m[1]);
    expect(BASE_READ_ACTIONS, `${route} ${m[1]}`).not.toHaveProperty(m[1]);
  }
  for (const m of src.matchAll(/rowActions:[\s\S]*?action:\s*'([^']+)'/g)) {
    expect(BASE_WRITE_ACTIONS, `${route} row=${m[1]}`).toHaveProperty(m[1]);
  }
  // (d) field từng config BaseCrudClient (searchFields tách riêng)
  for (const segment of src.split('<BaseCrudClient').slice(1)) {
    const head = segment.split('searchFields:')[0];
    const fields = [
      ...head.matchAll(/\{ name: '([^']+)', label: '([^']*)'([^}]*)\}/g),
    ].map((m) => ({ name: m[1], label: m[2], rest: m[3] }));
    const byName = new Map<string, typeof fields>();
    for (const field of fields) {
      expect(field.label.trim(), `${route} ${field.name}`).not.toBe('');
      expect(
        field.rest.includes('required: true') &&
          field.rest.includes('hideInForm: true'),
        `${route} ${field.name} required+hideInForm`,
      ).toBe(false);
      byName.set(field.name, [...(byName.get(field.name) ?? []), field]);
    }
    for (const [name, dup] of byName) {
      if (dup.length < 2) continue;
      // Trùng tên chỉ hợp lệ ở mẫu tách form/bảng.
      expect(
        dup.some((f) => f.rest.includes('hideInForm: true')) &&
          dup.some((f) => f.rest.includes('hideInTable: true')),
        `${route} trùng field ${name} không tách form/bảng`,
      ).toBe(true);
    }
  }
  // Cột CatalogClient không trùng key, header có nội dung
  const columns = [...src.matchAll(/\{ key: '([^']+)', header: '([^']*)'/g)];
  expect(new Set(columns.map((c) => c[1])).size, route).toBe(columns.length);
  for (const column of columns) expect(column[2].trim(), route).not.toBe('');
  // (e) 0 CJK, 0 cụm không dấu
  expect(CJK.test(src), `${route} còn CJK`).toBe(false);
  for (const phrase of UNDIACRITIZED) {
    expect(
      new RegExp(`\\b${phrase}\\b`).test(src),
      `${route} còn "${phrase}" không dấu`,
    ).toBe(false);
  }
}

describe('dot-3049 pilot batch A: 25 vòng / 29 trang', () => {
  it('catalog đủ 25 vòng, 29 trang, khớp đĩa (tổ chức 11 + cơ bản 18)', () => {
    expect(ROUNDS.map(([n]) => n)).toEqual(
      Array.from({ length: 25 }, (_, i) => i + 1),
    );
    expect(ALL_ROUTES).toHaveLength(29);
    expect(new Set(ALL_ROUTES).size).toBe(29);
    const onDisk = (family: string) =>
      readdirSync(join(appRoot, 'src/app', family), { withFileTypes: true })
        .filter(
          (e) =>
            e.isDirectory() &&
            existsSync(join(appRoot, 'src/app', family, e.name, 'page.tsx')),
        )
        .map((e) => `${family}/${e.name}`)
        .sort();
    expect(onDisk('to-chuc')).toHaveLength(11);
    expect(onDisk('du-lieu-co-ban')).toHaveLength(18);
    expect([...ALL_ROUTES].sort()).toEqual(
      [...onDisk('to-chuc'), ...onDisk('du-lieu-co-ban')].sort(),
    );
  });

  it('allowlist đọc 170 / ghi 101, giao nhau 0', () => {
    const read = Object.keys(BASE_READ_ACTIONS);
    const write = Object.keys(BASE_WRITE_ACTIONS);
    expect(read).toHaveLength(170);
    expect(write).toHaveLength(101);
    expect(read.filter((k) => write.includes(k))).toEqual([]);
  });

  for (const [round, scenario, routes] of ROUNDS) {
    it(`vòng ${round}: ${scenario}`, () => {
      for (const route of routes) checkPage(route);
    });
  }

  it('29/29 title duy nhất (rà chéo vòng 25)', () => {
    const titles = ALL_ROUTES.map(
      (route) => /title:\s*'([^']+)'/.exec(pageSrc(route))?.[1],
    );
    expect(new Set(titles).size).toBe(29);
  });

  it('(f) client chuyên biệt: aria-label, min-h-[44px], xác nhận xóa/lưu', () => {
    const specialized: [string, string[]][] = [
      [
        'src/app/to-chuc/vai-tro/RoleClient.tsx',
        ['confirmDeleteId', 'min-h-[44px]'],
      ],
      [
        'src/app/to-chuc/phan-quyen/PermissionTreeClient.tsx',
        ['window.confirm', 'min-h-[44px]', 'Role_GetGridJson'],
      ],
      [
        'src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx',
        ['window.confirm', 'min-h-[44px]'],
      ],
      ['src/app/to-chuc/to-hop/CombinationClient.tsx', ['min-h-[44px]']],
      [
        'src/app/du-lieu-co-ban/loai-khang-sinh/AntibioticTypeClient.tsx',
        ['confirmDelete', 'pendingFocusRef', 'min-h-[44px]'],
      ],
    ];
    for (const [file, needles] of specialized) {
      const src = readSrc(file);
      expect(
        (src.match(/aria-label/g) ?? []).length,
        `${file} aria-label`,
      ).toBeGreaterThanOrEqual(file.includes('PermissionTree') ? 1 : 12);
      for (const needle of needles) expect(src, file).toContain(needle);
      expect(CJK.test(src), `${file} còn CJK`).toBe(false);
    }
    // Nút chức năng: 3 điểm xác nhận như report vòng 7.
    const moduleButton = readSrc(
      'src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx',
    );
    expect(
      (moduleButton.match(/window\.confirm/g) ?? []).length,
    ).toBeGreaterThanOrEqual(3);
  });

  it('client kèm theo từng vòng còn gắn trên trang', () => {
    const companions: [string, string][] = [
      ['to-chuc/khoa-phong', 'DeptWardClient'],
      ['to-chuc/nguoi-dung', 'UsersClient'],
      ['to-chuc/nguoi-dung', 'ChangePasswordClient'],
      ['to-chuc/nguoi-dung', 'AdminResetPasswordClient'],
      ['to-chuc/ung-dung', 'ApplicationOrganizeAuth'],
      ['to-chuc/chuc-vu', 'ChucVuClient'],
      ['to-chuc/du-an', 'ProjectMxClient'],
      ['du-lieu-co-ban/nha-cung-cap-thuoc', 'SupplierSearch'],
      ['du-lieu-co-ban/cach-dung-thuoc', 'DRUG_USAGE_BFF_ROWS'],
    ];
    for (const [route, needle] of companions) {
      expect(pageSrc(route), route).toContain(needle);
    }
    // Vòng 12: tìm dân tộc theo tên/mã/mã vần.
    expect(pageSrc('du-lieu-co-ban/dan-toc')).toContain(
      "searchKeys={['mzmc', 'mzCode', 'py']}",
    );
    // Vòng 14: trường kháng sinh chỉ hiện khi isKss = 1.
    expect(pageSrc('du-lieu-co-ban/danh-muc-thuoc')).toContain(
      "showWhen: { field: 'isKss', equals: '1' }",
    );
  });

  it('vòng 24 đơn thuốc điện tử chỉ đọc: không submit, note YiBao rõ', () => {
    const src = pageSrc('du-lieu-co-ban/don-thuoc-dien-tu');
    expect(src).not.toContain('submitAction');
    expect(src).not.toContain('rowActions');
    expect(src).toContain('YiBao');
    expect(src).toContain('searchFields');
  });

  it('ô số BaseCrudClient là text + inputMode decimal (jl không bị chặn thập phân)', () => {
    const crud = readSrc('src/components/BaseCrudClient.tsx');
    expect(crud).toContain("f.step === '1' ? 'numeric' : 'decimal'");
    expect(crud).toContain('min-h-[44px]');
  });
});

describe('dot-3049 validator simulation 7 họ ghi (không POST)', () => {
  const cases: [
    string,
    (payload: Record<string, unknown>) => string | null,
    Record<string, unknown>,
    Record<string, unknown>,
  ][] = [
    [
      'department (vòng 1)',
      validateDepartmentSubmit,
      {
        entity: {
          Name: 'Khoa A',
          Code: 'K01',
          py: 'KA',
          mzzybz: '0',
          ParentId: '',
        },
      },
      { entity: { Code: 'K01', py: 'KA', mzzybz: '0' } },
    ],
    [
      'duty (vòng 9)',
      validateDutySubmit,
      { entity: { Name: 'Bác sĩ', Code: 'BS' } },
      { entity: { Code: 'BS' } },
    ],
    [
      'module (vòng 6)',
      validateModuleSubmit,
      { entity: { Name: 'Menu con', Target: 'iframe', ParentId: 'm0' } },
      { entity: { Target: 'iframe', ParentId: 'm0' } },
    ],
    [
      'application (vòng 8)',
      validateApplicationSubmit,
      { entity: { name: 'Ứng dụng mẫu', host: 'http://127.0.0.1:3533/' } },
      { entity: { name: 'Ứng dụng mẫu' } },
    ],
    [
      'supplier (vòng 18)',
      validateMedicineSupplierSubmit,
      {
        entity: {
          gysmc: 'Công ty Dược phẩm Mẫu',
          gysCode: 'NCC-01',
          Dz: 'Số 1, Đường Mẫu, Quận 1',
          Lxdh: '090 123 4567',
          py: 'CTDPM',
        },
      },
      {
        entity: {
          gysmc: 'Công ty Dược phẩm Mẫu',
          gysCode: 'NCC 01',
          py: 'CTDPM',
        },
      },
    ],
    [
      'pharmacy-window (vòng 22)',
      validatePharmacyWindowSubmit,
      { entity: { yfckmc: 'Cửa sổ phát thuốc 1', yfckcode: 'YFCK01' } },
      { entity: { yfckmc: 'Cửa sổ phát thuốc 1', yfckcode: 'YFCK 01' } },
    ],
    [
      'antibiotic (vòng 21)',
      validateAntibioticTypeSubmit,
      {
        entity: {
          typeName: 'Beta-lactam',
          typelevel: '1',
          qxjb: '1',
          qxjbmc: 'Thuốc dùng hạn chế',
        },
      },
      {
        entity: {
          typeName: 'Beta-lactam',
          typelevel: '1',
          qxjb: '1',
          qxjbmc: 'Thuốc dùng hạn chế',
          truongLa: 'x',
        },
      },
    ],
  ];

  for (const [name, validate, valid, invalid] of cases) {
    it(`${name}: payload hợp lệ qua, payload invalid bị chặn có dấu`, () => {
      expect(validate(structuredClone(valid))).toBeNull();
      const error = validate(structuredClone(invalid));
      expect(error).toBeTruthy();
      expect(DIACRITIC.test(error ?? '')).toBe(true);
      expect(CJK.test(error ?? '')).toBe(false);
    });
  }
});
