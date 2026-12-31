import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

// dot-1343 (BaseWeb mirror hideInTable/hideInForm, FE-only) theo
// basehosp-tier2-scan.md §4.2/5.2 (W222), copy đúng ngữ nghĩa dot-1329
// BaseHosp: hideInTable = form-only (ẩn cột, vẫn nhập/gửi/validate),
// hideInForm = cột-only (không render form, không validate, không vào
// payload). Mirror tối thiểu: KHÔNG hideEdit/updateAction/formActionParams
// (BaseWeb không có trang tạo-only/Node cần chúng). Áp jxmc ở
// danh-muc-thuoc như dot-1340 BaseHosp: jxmc chỉ ở SysMedicineVO, service
// chỉ đọc model.jx (grep model.jxmc = 0) nên ô tên required cũ chặn lưu
// oan; jx là mã ghi thật (dot-1515: selector nhãn "Dạng bào chế"), không hideInTable (cột
// mã trống là lỗi SQL backend, dot riêng). Không tier-2b, không backend.
vi.mock('@his-next/i18n', () => ({
  fieldLabel: (k: string) => k,
  formatCellValue: (v: unknown) => String(v ?? ''),
  friendlyErrorMessage: (e: unknown, fallback: string) =>
    e instanceof Error && e.message ? e.message : fallback,
}));

import { formFields, tableFields, type BaseField } from '@/components/BaseCrudClient';

const srcDir = join(dirname(fileURLToPath(import.meta.url)), '../../src');
const appDir = join(srcDir, 'app');
const page = (rel: string) => readFileSync(join(appDir, rel, 'page.tsx'), 'utf8');
const client = readFileSync(join(srcDir, 'components/BaseCrudClient.tsx'), 'utf8');

/**
 * Trích đoạn fields: [{...}] của config CRUD cân bằng ngoặc (bỏ qua
 * options lồng). Neo 'fields: [{' vì danh-muc-thuoc còn fields: ['jl',...]
 * của ServerPagedBrowse đứng trước config.
 */
function fieldsSegment(src: string): string {
  const start = src.indexOf('fields: [{');
  expect(start).toBeGreaterThanOrEqual(0);
  let depth = 0;
  let quote = '';
  for (let i = start + 'fields: '.length; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === quote && src[i - 1] !== '\\') quote = '';
    } else if (c === "'" || c === '"' || c === '`') quote = c;
    else if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') {
      depth--;
      if (depth === 0) return src.slice(start, i + 1);
    }
  }
  throw new Error('fields segment không đóng ngoặc');
}

interface ParsedField {
  name: string;
  label: string;
  hideInTable: boolean;
  hideInForm: boolean;
  required: boolean;
  createOnly: boolean;
  submitAs: boolean;
  password: boolean;
}

function parseFields(src: string): ParsedField[] {
  const seg = fieldsSegment(src);
  const starts = [...seg.matchAll(/\{ name: '([^']+)', label: '([^']+)'/g)];
  return starts.map((m, i) => {
    const chunk = seg.slice(m.index, starts[i + 1]?.index ?? seg.length);
    return {
      name: m[1],
      label: m[2],
      hideInTable: /hideInTable: true/.test(chunk),
      hideInForm: /hideInForm: true/.test(chunk),
      required: /required: true/.test(chunk),
      createOnly: /createOnly: true/.test(chunk),
      submitAs: /submitAs:/.test(chunk),
      password: /type: 'password'/.test(chunk),
    };
  });
}

const tuples = (rel: string) =>
  parseFields(page(rel)).map((f) => [f.name, f.label, f.hideInTable, f.hideInForm, f.required]);

const asBaseFields = (rel: string): BaseField[] =>
  parseFields(page(rel)).map((f) => ({
    name: f.name,
    label: f.label,
    hideInTable: f.hideInTable || undefined,
    hideInForm: f.hideInForm || undefined,
    required: f.required || undefined,
  }));

function allCrudPages(dir: string, prefix = ''): { rel: string; src: string }[] {
  const out: { rel: string; src: string }[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...allCrudPages(join(dir, e.name), rel));
    else if (e.name === 'page.tsx') {
      const src = readFileSync(join(dir, e.name), 'utf8');
      if (src.includes('BaseCrudClient config')) out.push({ rel, src });
    }
  }
  return out;
}

describe('dot-1343 helper thuần tableFields/formFields (mirror dot-1329)', () => {
  const fields: BaseField[] = [
    { name: 'colOnly', label: 'Cột', hideInForm: true },
    { name: 'formOnly', label: 'Form', hideInTable: true, required: true },
    { name: 'both', label: 'Cả hai' },
    { name: 'pw', label: 'Mật khẩu', type: 'password', createOnly: true },
    { name: 'createOnlyText', label: 'Chỉ tạo', createOnly: true },
  ];

  it('tableFields loại hideInTable/createOnly/password, giữ hideInForm', () => {
    expect(tableFields(fields).map((f) => f.name)).toEqual(['colOnly', 'both']);
  });

  it('formFields loại hideInForm, giữ hideInTable+required và createOnly/password', () => {
    expect(formFields(fields).map((f) => f.name)).toEqual([
      'formOnly',
      'both',
      'pw',
      'createOnlyText',
    ]);
  });

  it('config cũ không flag: cột/form giữ nguyên hành vi trước mirror', () => {
    // Trước dot-1343: cột = fields.filter(!createOnly && type!=='password'),
    // form/submit/validate duyệt toàn bộ fields.
    const old: BaseField[] = [
      { name: 'code', label: 'Mã', required: true },
      { name: 'name', label: 'Tên', required: true },
      { name: 'UserPassword', label: 'Mật khẩu', type: 'password', createOnly: true },
      { name: 'zt', label: 'Trạng thái' },
    ];
    expect(tableFields(old).map((f) => f.name)).toEqual(['code', 'name', 'zt']);
    expect(formFields(old).map((f) => f.name)).toEqual(['code', 'name', 'UserPassword', 'zt']);
    expect(tableFields([])).toEqual([]);
    expect(formFields([])).toEqual([]);
  });
});

describe('dot-1343 cấu trúc BaseCrudClient (mirror tối thiểu)', () => {
  it('cột duyệt tableFields; openAdd/openEdit/submit/xóa-mật-khẩu/render duyệt formFields', () => {
    expect(client.match(/tableFields\(config\.fields\)/g)).toHaveLength(1);
    // 9 chỗ duyệt form (dot-1752 fix-forward verify dot-1745: pin cũ 5
    // đã đỏ sẵn ở parent 7, tip dot-1745 thành 8; vòng 42 S2 thêm vòng
    // lặp kiểm ô chọn tĩnh trước khi gửi, vòng 45 S1 nâng pin lên 9):
    // openAdd, openEdit init, precheck positiveInteger dot-1745,
    // kiểm ô chọn tĩnh vòng 42 S2, submitForm validate+payload,
    // optional-text-clear dot-1571, optional-number-clear dot-1644,
    // xóa mật khẩu khi lưu lỗi, render ô nhập. Đổi 1 chỗ về
    // config.fields là field cột-only lọt
    // form/payload -> test phải đỏ.
    expect(client.match(/formFields\(config\.fields\)/g)).toHaveLength(9);
    expect(client).not.toContain('for (const f of config.fields)');
    expect(client).not.toContain('{config.fields.map');
    // dot-1515/dot-1678: codeFields gộp fields+searchFields rồi lọc
    // codeSelector nạp options (không duyệt form/payload/cột).
    expect(client).not.toContain('config.fields.filter');
    expect(client).toContain(
      'const codeFields = [...config.fields, ...(config.searchFields ?? [])]',
    );
    expect(client).toContain('.filter((f) => f.codeSelector)');
  });

  it('không mirror hideEdit/updateAction/formActionParams/pickFormSource', () => {
    for (const banned of ['hideEdit', 'updateAction', 'formActionParams', 'pickFormSource']) {
      expect(client, banned).not.toContain(banned);
    }
  });
});

describe('dot-1343 danh-muc-thuoc jxmc cột-only (như dot-1340 BaseHosp)', () => {
  it('tuple 54 field exact (dot-1626 spm/ycmc/mzcls/zycls/zfbl + cột hideInForm, dot-1635 form-only hideInTable + mzcls/zycls required theo JS gốc): jxmc hideInForm không required, jx Dạng bào chế', () => {
    expect(tuples('danh-muc-thuoc')).toEqual([
      ['ypCode', 'Mã thuốc', false, false, true],
      ['ypmc', 'Tên thuốc', false, false, true],
      ['spm', 'Tên thương mại', true, false, false],
      ['py', 'Mã vần', false, false, true],
      ['jx', 'Dạng bào chế', false, false, true],
      ['bzdw', 'Đơn vị đóng gói', false, false, true],
      ['lsj', 'Giá bán lẻ', false, false, true],
      ['px', 'Thứ tự', false, false, false],
      ['dlCode', 'Nhóm lớn', false, false, true],
      ['sfdlMc', 'Tên nhóm phí', false, true, false],
      ['ypflMc', 'Tên phân loại thuốc', false, true, false],
      ['ypgg', 'Quy cách thuốc', false, false, true],
      ['ycmc', 'Tên nhà sản xuất', false, false, false],
      ['jxmc', 'Tên dạng bào chế', false, true, false],
      ['jldw', 'Đơn vị liều', false, false, true],
      ['jl', 'Hệ số chuyển đổi liều', false, false, true],
      ['ybbz', 'Cờ BHYT', false, false, true],
      ['zfxz', 'Tính chất tự trả', false, false, true],
      ['zfbl', 'Tỷ lệ tự trả', false, false, false],
      ['zycldw', 'Đơn vị nội trú', false, false, true],
      ['zycls', 'Số lượng lẻ nội trú', false, false, true],
      ['mzcldw', 'Đơn vị ngoại trú', false, false, true],
      ['mzcls', 'Số lượng lẻ ngoại trú', false, false, true],
      ['djdw', 'Đơn vị định giá', false, true, false],
      ['ypbzdm', 'Mã đóng gói thuốc', false, true, false],
      ['mzzybz', 'Cờ ngoại trú/nội trú', false, true, false],
      ['cxjje', 'Giá trần BHYT', false, false, false], // dot-1752: form gốc ybdj=cxjje nên vào cả form+cột
      ['ypflCode', 'Phân loại thuốc', true, false, false],
      ['pzwh', 'Số đăng ký', true, false, false],
      ['mrjl', 'Liều dùng mặc định', true, false, false],
      ['mrpc', 'Tần suất mặc định', true, false, false],
      ['mryf', 'Cách dùng mặc định', true, false, false],
      ['gjybdm', 'Mã BHYT quốc gia', true, false, false],
      ['gjybmc', 'Tên BHYT quốc gia', true, false, false],
      ['ybdm', 'Mã BHYT tỉnh', true, false, false],
      ['ybgg', 'Quy cách BHYT', true, false, false],
      ['kcyjz', 'Giá trị cảnh báo tồn kho', true, false, false],
      ['bz', 'Ghi chú', true, false, false],
      ['pfj', 'Giá bán buôn', true, false, false],
      ['zxdw', 'Đơn vị nhỏ nhất', true, false, false],
      ['bzs', 'Hệ số chuyển đổi kho thuốc', true, false, true],
      ['dcxl', 'Giới hạn một lần', true, false, false],
      ['mbxl', 'Giới hạn bệnh mạn tính', true, false, false],
      ['zbbz', 'Hình thức đấu thầu', true, false, false],
      ['yptssx', 'Thuộc tính thuốc', true, false, false],
      ['jzlx', 'Loại ghi sổ khu bệnh', true, false, true],
      ['jybz', 'Cờ thuốc cơ bản', true, false, true],
      ['tsypbz', 'Cờ thuốc đặc biệt', true, false, false],
      ['isSynch', 'Trạng thái đồng bộ BHYT', false, true, false],
      ['zt', 'Trạng thái', false, false, false],
      ['CreatorCode', 'Người tạo', false, true, false],
      ['CreateTime', 'Thời gian tạo', false, true, false],
      ['LastModifierCode', 'Sửa cuối', false, true, false],
      ['LastModifyTime', 'Thời gian sửa cuối', false, true, false],
    ]);
    const src = page('danh-muc-thuoc');
    expect(src).toContain("listAction: 'SysMedicine_GetGridJson'");
    expect(src).toContain("idField: 'ypId'");
    expect(src).toContain("formAction: 'SysMedicine_GetFormJson'");
    expect(src).toContain("submitAction: 'SysMedicine_SubmitForm'");
    // Không hideInTable cho jx (cột mã trống là lỗi SQL backend, dot riêng):
    // bảng giữ cả jx + jxmc, form chỉ loại jxmc, jx vẫn nhập/gửi;
    // hideInTable chỉ spm (dot-1626) + form-only dot-1635.
    expect(parseFields(src).filter((f) => f.hideInTable)).toHaveLength(22);
    const tableNames = tableFields(asBaseFields('danh-muc-thuoc')).map((f) => f.name);
    expect(tableNames).toContain('jx');
    expect(tableNames).toContain('jxmc');
    expect(tableNames).toContain('isSynch');
    expect(tableNames).toContain('CreateTime');
    expect(tableNames).toHaveLength(32);
    const formNames = formFields(asBaseFields('danh-muc-thuoc')).map((f) => f.name);
    expect(formNames).toContain('jx');
    expect(formNames).not.toContain('jxmc');
    expect(formNames).not.toContain('isSynch');
    expect(formNames).not.toContain('CreateTime');
    expect(formNames).toHaveLength(43); // dot-1995: tuple 54 - 11 hideInForm (gồm LastModifierCode dot-1598)
    // Hết trùng nhãn trong config CRUD: đúng 1 field "Dạng bào chế" (jx selector, dot-1515).
    expect(
      parseFields(src)
        .filter((f) => f.label === 'Dạng bào chế')
        .map((f) => f.name),
    ).toEqual(['jx']);
  });
});

describe('dot-1343 quét toàn bộ config BaseWeb', () => {
  it('cấm hideInForm kèm required/hideInTable/createOnly/submitAs/password; bảng không 0 cột', () => {
    const pages = allCrudPages(appDir);
    expect(pages.length).toBeGreaterThanOrEqual(30);
    for (const { rel, src } of pages) {
      const fields = parseFields(src);
      expect(fields.length, rel).toBeGreaterThan(0);
      for (const f of fields) {
        if (f.hideInForm) {
          expect(f.required, `${rel}:${f.name} hideInForm+required`).toBe(false);
          expect(f.hideInTable, `${rel}:${f.name} hideInForm+hideInTable`).toBe(false);
          expect(f.createOnly, `${rel}:${f.name} hideInForm+createOnly`).toBe(false);
          expect(f.submitAs, `${rel}:${f.name} hideInForm+submitAs`).toBe(false);
          expect(f.password, `${rel}:${f.name} hideInForm+password`).toBe(false);
        }
      }
      // Cột suy từ tableFields không được rỗng (trừ config fields rỗng,
      // hiện không có): hideInTable toàn bộ sẽ làm bảng mất cột khai báo.
      const cols = fields.filter((f) => !f.hideInTable && !f.createOnly && !f.password);
      expect(cols.length, `${rel} cột`).toBeGreaterThan(0);
    }
  });

  it('cả 30 trang CRUD dùng hideInForm (dot-1355 tier-2b + dot-1581 cột audit), hideInTable khoa + nhom-thu-phi fjCode + danh-muc-thuoc spm (dot-1626) + danh-muc-thu-phi/danh-muc-thuoc form-only (dot-1635) + chan-doan mxb (dot-1655)', () => {
    const pages = allCrudPages(appDir);
    const withHideInForm = pages
      .filter(({ src }) => parseFields(src).some((f) => f.hideInForm))
      .map(({ rel }) => rel);
    expect(withHideInForm.sort()).toEqual([
      'cau-hinh-toan-cuc/page.tsx',
      'co-so/chi-tiet/page.tsx',
      'co-so/page.tsx',
      'co-so/ung-dung/page.tsx',
      'danh-muc-thu-phi/page.tsx',
      'danh-muc-thuoc/page.tsx',
      'du-lieu-co-ban/cach-dung-thuoc/page.tsx',
      'du-lieu-co-ban/chan-doan/page.tsx',
      'du-lieu-co-ban/chuc-vu/page.tsx',
      'du-lieu-co-ban/chung-hau-dong-y/page.tsx',
      'du-lieu-co-ban/dan-toc/page.tsx',
      'du-lieu-co-ban/dang-bao-che/page.tsx',
      'du-lieu-co-ban/don-vi-thuoc/page.tsx',
      'du-lieu-co-ban/khoa/page.tsx',
      'du-lieu-co-ban/khu-benh/page.tsx',
      'du-lieu-co-ban/ma-loi/page.tsx',
      'du-lieu-co-ban/nhom-thu-phi/page.tsx',
      'du-lieu-co-ban/phan-loai-thuoc/page.tsx',
      'du-lieu-co-ban/phuong-thuc-nhap-xuat/page.tsx',
      'du-lieu-co-ban/phuong-thuc-tra-tien-mat/page.tsx',
      'du-lieu-co-ban/quoc-tich/page.tsx',
      'du-lieu-co-ban/sys-items/page.tsx',
      'du-lieu-co-ban/tinh-chat-benh-nhan/page.tsx',
      'du-lieu-co-ban/vi-tri/page.tsx',
      'phuc-hoi/khoan-thu/page.tsx',
      'phuc-hoi/phan-loai-phi/page.tsx',
      'quan-tri/nguoi-dung/page.tsx',
      'tu-dien/page.tsx',
      'ung-dung/co-so/page.tsx',
      'ung-dung/page.tsx',
    ]);
    const withHideInTable = pages
      .filter(({ src }) => parseFields(src).some((f) => f.hideInTable))
      .map(({ rel }) => rel);
    expect(withHideInTable.sort()).toEqual([
      'danh-muc-thu-phi/page.tsx',
      'danh-muc-thuoc/page.tsx',
      'du-lieu-co-ban/chan-doan/page.tsx',
      'du-lieu-co-ban/khoa/page.tsx',
      'du-lieu-co-ban/nhom-thu-phi/page.tsx',
    ]);
  });
});
