import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

// dot-1329 (BaseHosp shape dot B, FE-only): hideInTable (form-only) /
// hideInForm (cột-only) tách cột bảng khỏi form+payload trong BaseCrudClient,
// áp 4 trang du-an/tu-van/bao-cao/uy-quyen-thuoc theo basehosp-dotb-spec.md
// (W196). Bao-cao chỉ phần cột — wiring giữ nguyên từng chữ chờ dot C;
// hideEdit chỉ tu-van; du-an nối Project_UpdateMl kèm preload
// Project_GetMlByKmdm + chốt không mở form sửa trống khi preload lỗi/rỗng.
// dot-1456: quét config toàn app gồm cả component (ItemsDataByType của
// dot-1441) và khóa exact 57 config, sửa đếm thiếu 56<57 tiền tồn tại.
// dot-1477: +4 config tab thư viện chung = exact 61 config / 58 file.
// dot-1994: +1 config phau thuat chan-doan (SysDiagnosis_SurgeryGetGridJson)
// cung file = exact 62 config / 58 file; tu-van +2 cot audit entity that.
// dot-1534: ngoại lệ hide-both hẹp duy nhất bao-cao ismx/isty/parentId
// (xem HIDE_BOTH_EXCEPTIONS) — invariant toàn cục không nới.
vi.mock('@his-next/i18n', () => ({
  fieldLabel: (k: string) => k,
  formatCellValue: (v: unknown) => String(v ?? ''),
  friendlyErrorMessage: (e: unknown, fallback: string) =>
    e instanceof Error && e.message ? e.message : fallback,
}));

import {
  formFields,
  pickFormSource,
  tableFields,
  type BaseField,
} from '@/components/BaseCrudClient';

const srcDir = join(dirname(fileURLToPath(import.meta.url)), '../../src');
const appDir = join(srcDir, 'app');
const page = (rel: string) => readFileSync(join(appDir, rel, 'page.tsx'), 'utf8');
const client = readFileSync(join(srcDir, 'components/BaseCrudClient.tsx'), 'utf8');

/** Trích mọi đoạn fields: [...] cân bằng ngoặc (bỏ qua searchFields/options lồng).
 * dot-1456: một file có thể chứa config ngoài page (component), mỗi mảng
 * fields: là một config — đếm theo mảng, không đếm theo file/page. */
function fieldsSegments(src: string): string[] {
  const starts = [...src.matchAll(/(?<![A-Za-z])fields: \[/g)].map((m) => m.index);
  return starts.map((start) => {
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
  });
}

interface ParsedField {
  name: string;
  hideInTable: boolean;
  hideInForm: boolean;
  required: boolean;
  createOnly: boolean;
  submitAs: boolean;
  password: boolean;
}

function parseFieldSegment(seg: string): ParsedField[] {
  // \s* sau {: field nhiều dòng trong component (ItemId của ItemsDataByType,
  // dot-1441) vẫn phải được đếm, không gộp vào field trước.
  const starts = [...seg.matchAll(/\{\s*name: '([^']+)'/g)];
  return starts.map((m, i) => {
    const chunk = seg.slice(m.index, starts[i + 1]?.index ?? seg.length);
    return {
      name: m[1],
      hideInTable: /hideInTable: true/.test(chunk),
      hideInForm: /hideInForm: true/.test(chunk),
      required: /required: true/.test(chunk),
      createOnly: /createOnly: true/.test(chunk),
      submitAs: /submitAs:/.test(chunk),
      password: /type: 'password'/.test(chunk),
    };
  });
}

function parseFields(src: string): ParsedField[] {
  const segs = fieldsSegments(src);
  expect(segs.length).toBeGreaterThanOrEqual(1);
  return parseFieldSegment(segs[0]);
}

const tuples = (rel: string) =>
  parseFields(page(rel)).map((f) => [f.name, f.hideInTable, f.hideInForm, f.required]);

/** Mọi file chứa config BaseCrud thật: page inline config lẫn component
 * render <BaseCrudClient> với config dựng trong component (dot-1441 chuyển
 * config tu-dien sang ItemsDataByType nên quét chỉ page.tsx đếm thiếu 1:
 * 56 thay vì 57 — dot-1456). Trừ chính BaseCrudClient.tsx (định nghĩa
 * type/helper, không phải config). Config import từ nơi khác mà file
 * render không có mảng fields: sẽ làm tổng dưới đây lệch -> đỏ để cập
 * nhật cách quét có chủ đích, không lọt im lặng. */
function crudSourceFiles(): { rel: string; src: string }[] {
  const walk = (
    dir: string,
    prefix: string,
    accept: (name: string) => boolean,
  ): { rel: string; src: string }[] => {
    const out: { rel: string; src: string }[] = [];
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const rel = prefix ? `${prefix}/${e.name}` : e.name;
      if (e.isDirectory()) out.push(...walk(join(dir, e.name), rel, accept));
      else if (accept(e.name)) {
        const src = readFileSync(join(dir, e.name), 'utf8');
        // dot-1477: thu-vien-chung render <CommonLibraryTabs> voi config
        // yp inline truyen prop — van phai quet de config yp khong thoat
        // cac cam duoi day (4 config tab con lai o CommonLibraryTabs).
        if (src.includes('<BaseCrudClient') || src.includes('<CommonLibraryTabs')) {
          out.push({ rel, src });
        }
      }
    }
    return out;
  };
  return [
    ...walk(appDir, '', (name) => name === 'page.tsx'),
    ...walk(
      join(srcDir, 'components'),
      'components',
      (name) => name.endsWith('.tsx') && name !== 'BaseCrudClient.tsx',
    ),
  ];
}

/** dot-1534: ngoại lệ tường minh DUY NHẤT cho invariant
 * hideInForm ⇒ hideInTable=false, đúng 3 field nội bộ bao-cao.
 * Bằng chứng gốc/payload: list ReortListVO mang parentId/ismx/isty chỉ
 * để dựng cây + formatter Index.cshtml (ismx hidden:true, parentId/isty
 * không có cột hiện, chỉ đọc trong formatter/rowAction Bật/Vô hiệu);
 * Form/MianForm gốc không có 3 field này và VO ghi ReortMXListVO
 * (SubmitFormMain) cũng không có — bỏ hideInForm (chỉ hideInTable) sẽ
 * đưa chúng vào formFields: hiện ô nhập mã nội bộ trong form + lọt
 * payload entity, trái gốc. Giữ hide-both: tableFields/formFields đều
 * loại, rowAction/showWhen đọc thẳng row nên không ảnh hưởng.
 * Thêm field hide-both khác, đổi tên/xóa 1 trong 3, hay hiện lại 1
 * trong 3 ở bảng/form đều làm exact-set dưới đây đỏ để rà soát lại. */
const HIDE_BOTH_EXCEPTIONS = [
  'he-thong/bao-cao/page.tsx:ismx',
  'he-thong/bao-cao/page.tsx:isty',
  'he-thong/bao-cao/page.tsx:parentId',
] as const;

/** Mọi field ẩn cả bảng lẫn form, khóa dạng `rel:name`, đã sắp xếp. */
function hideBothKeys(
  configs: { rel: string; fields: ParsedField[] }[],
): string[] {
  return configs
    .flatMap(({ rel, fields }) =>
      fields
        .filter((f) => f.hideInForm && f.hideInTable)
        .map((f) => `${rel}:${f.name}`),
    )
    .sort();
}

/** Một entry cho mỗi config thật (mỗi mảng fields: trong file nguồn CRUD). */
function allCrudConfigs(): { rel: string; src: string; fields: ParsedField[] }[] {
  return crudSourceFiles().flatMap(({ rel, src }) =>
    fieldsSegments(src).map((seg) => ({ rel, src, fields: parseFieldSegment(seg) })),
  );
}

describe('dot-1329 helper thuần tableFields/formFields/pickFormSource', () => {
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

  it('formFields loại hideInForm, giữ hideInTable+required và createOnly', () => {
    expect(formFields(fields).map((f) => f.name)).toEqual([
      'formOnly',
      'both',
      'pw',
      'createOnlyText',
    ]);
  });

  it('pickFormSource: object->object, mảng->[0], rỗng/null/không-object->null', () => {
    expect(pickFormSource({ kmdm: 'A', zt: 1 })).toEqual({ kmdm: 'A', zt: 1 });
    expect(pickFormSource([{ kmdm: 'A' }, { kmdm: 'B' }])).toEqual({ kmdm: 'A' });
    expect(pickFormSource([])).toBeNull();
    expect(pickFormSource([null])).toBeNull();
    expect(pickFormSource([{}])).toBeNull();
    expect(pickFormSource({})).toBeNull();
    expect(pickFormSource(null)).toBeNull();
    expect(pickFormSource('x')).toBeNull();
    expect(pickFormSource(undefined)).toBeNull();
  });
});

describe('dot-1329 cấu trúc BaseCrudClient', () => {
  it('cột duyệt tableFields; openAdd/openEdit/submit/xóa-mật-khẩu/render duyệt formFields', () => {
    expect(client).toContain('tableFields(config.fields)');
    // 5 chỗ duyệt form: openAdd, openEdit init, submitForm validate+payload,
    // xóa mật khẩu khi lưu lỗi, render ô nhập. Đổi 1 chỗ về config.fields
    // là field cột-only lọt form/payload -> test này phải đỏ.
    expect(client.match(/formFields\(config\.fields\)/g)).toHaveLength(5);
    expect(client).not.toContain('for (const f of config.fields)');
    expect(client).not.toContain('{config.fields.map');
    expect(client).not.toContain('config.fields.filter');
  });

  it('hideEdit ẩn nút Sửa + không để cột Thao tác rỗng, Thêm mới giữ nguyên', () => {
    expect(client).toContain(
      'const hasRowButtons = Boolean((config.submitAction && !config.hideEdit) || config.deleteAction',
    );
    expect(client).toContain('{config.submitAction && !config.hideEdit ? (');
    expect(client).toMatch(/\{config\.submitAction \? \([\s\S]{0,200}Thêm mới/);
  });

  it('preload sửa: formActionParams map từ dòng, unwrap [0], lỗi/rỗng + updateAction thì không mở form', () => {
    expect(client).toContain('config.formActionParams');
    expect(client).toContain('Object.entries(config.formActionParams)');
    expect(client).toContain('const picked = pickFormSource(data)');
    expect(client).toMatch(/if \(!picked\) \{[\s\S]{0,300}setForm\(null\)[\s\S]{0,300}return;/);
    expect(client).toMatch(
      /catch \(e\) \{[\s\S]{0,200}if \(config\.updateAction\) \{[\s\S]{0,400}setForm\(null\)[\s\S]{0,400}return;/,
    );
    expect(client).toContain(
      'const action = editingId ? (config.updateAction ?? config.submitAction) : config.submitAction;',
    );
    // Config cũ không khai updateAction giữ hành vi preload cũ (object mới thay src).
    expect(client).toContain(
      "} else if (data && typeof data === 'object' && !Array.isArray(data)) {",
    );
  });

  it('allowlist sẵn Project_UpdateMl (ghi) + Project_GetMlByKmdm (đọc rows), không cần backend', () => {
    const actions = readFileSync(join(srcDir, 'lib/base-actions.ts'), 'utf8');
    expect(actions).toContain("'Project_UpdateMl': 'ack'");
    expect(actions).toContain("'Project_GetMlByKmdm': 'rows'");
  });
});

describe('dot-1329 bốn trang đích đúng bảng spec §4', () => {
  it('du-an: cột Node text/value/parentId/Ex1, 7 param form-only, update+preload thật', () => {
    expect(tuples('to-chuc/du-an')).toEqual([
      ['text', false, true, false],
      ['value', false, true, false],
      ['parentId', false, true, false],
      ['Ex1', false, true, false],
      ['kmmc', true, false, true],
      ['kmdm', true, false, true],
      ['sjkmdm', true, false, false],
      ['xmlx', true, false, false],
      ['gmlbz', true, false, false],
      ['sl', true, false, false],
      ['zt', true, false, false],
    ]);
    const src = page('to-chuc/du-an');
    expect(src).toContain("listAction: 'Project_TreeViewdata'");
    expect(src).toContain("idField: 'id'");
    expect(src).toContain("formAction: 'Project_GetMlByKmdm'");
    expect(src).toContain("formActionParams: { kmdm: 'id' }");
    expect(src).toContain("submitAction: 'Project_InsertMl'");
    expect(src).toContain("updateAction: 'Project_UpdateMl'");
    expect(src).toContain('flatSubmit: true');
    expect(src).toContain('hideKeyword: true');
    // Không tự thêm xóa cây trong dot B, không hideEdit (sửa thật qua UpdateMl).
    expect(src).not.toContain('Project_DeleteMl');
    expect(src).not.toContain('hideEdit');
  });

  it('tu-van: zssl form-only required, hideEdit (tạo-only), cột còn lại thuộc entity', () => {
    expect(tuples('he-thong/tu-van')).toEqual([
      ['zsCode', false, false, false],
      ['zsmc', false, false, false],
      ['ksCode', false, false, true],
      ['ys', false, false, false],
      ['py', false, false, false],
      ['xh', false, false, false],
      ['zssl', true, false, true],
      ['zt', false, false, false],
      // dot-1994: audit cot-only, SysConsultEntity co CreatorCode/CreateTime that.
      ['CreateTime', false, true, false],
      ['CreatorCode', false, true, false],
    ]);
    const src = page('he-thong/tu-van');
    expect(src).toContain("submitAction: 'Consult_CreateNormalConsult'");
    expect(src).toContain('hideEdit: true');
    expect(src).toContain("idField: 'zsId'");
    expect(src).toContain('flatSubmit: true');
    expect(src).toContain("searchFields: [{ name: 'ksCode', label: 'Mã khoa' }]");
  });

  it('bao-cao: chỉ phần cột, bỏ Name required ma, wiring dot C giữ nguyên từng chữ', () => {
    expect(tuples('he-thong/bao-cao')).toEqual([
      ['ReportName', false, false, true],
      ['ReportCode', false, false, false],
      ['ismx', true, true, false],
      ['isty', true, true, false],
      ['parentId', true, true, false],
      ['HospitalCode', true, false, true],
      ['SystemCode', true, false, false],
      ['ReportType', true, false, true],
      ['SystemName', true, false, true],
      ['px', true, false, true],
    ]);
    const src = page('he-thong/bao-cao');
    expect(parseFields(src).map((f) => f.name)).not.toContain('Name');
    expect(src).not.toContain('hideEdit');
    // Wiring sau fields: dot-1494 bỏ prompt dot-1449, 2 nút Bật/Vô hiệu
    // cố định ReportStatus '=1'/'=0' + showWhen dòng chi tiết đúng gốc
    // Index.cshtml; note BLOCKED chạy báo cáo (thiếu ReportUrl).
    expect(src).toContain(
      "formAction: 'ReportManagement_GetReportMXData', submitAction: 'ReportManagement_SubmitFormMain', deleteAction: 'ReportManagement_ReportDelMain', note: 'Chạy/thiết kế báo cáo chưa mở ở cổng mới:",
    );
    expect(src).toContain(
      "rowActions: [{ label: 'Bật báo cáo', action: 'ReportManagement_ReportStopOrON', params: { ReportId: 'ismx', ReportStatus: '=1' }, showWhen: [{ field: 'ismx', notEquals: '0' }, { field: 'ismx', notEquals: '' }, { field: 'parentId', notEquals: '' }, { field: 'isty', equals: '0' }] }, { label: 'Vô hiệu báo cáo', action: 'ReportManagement_ReportStopOrON', params: { ReportId: 'ismx', ReportStatus: '=0' }, showWhen: [{ field: 'ismx', notEquals: '0' }, { field: 'ismx', notEquals: '' }, { field: 'parentId', notEquals: '' }, { field: 'isty', notEquals: '0' }] }]",
    );
    expect(src).not.toContain('promptField');
  });

  it('uy-quyen-thuoc: rel_*name/rel_value cột-only, 3 field dieu kien dot-1726', () => {
    // dot-1726: ypsxCode/sfdlCode/kssCode hideInTable+required dieu
    // kien theo rel_lxcode, rel_value hideInForm; audit dot-1677
    // (tuples cu thieu 4 audit, fix-forward exact day du 14 field).
    expect(tuples('thanh-toan/uy-quyen-thuoc')).toEqual([
      ['qxCode', false, false, true],
      ['qxmc', false, false, false],
      ['rel_lxcode', false, false, true],
      ['rel_lxname', false, true, false],
      ['ypsxCode', true, false, true],
      ['sfdlCode', true, false, true],
      ['kssCode', true, false, true],
      ['rel_value', false, true, false],
      ['rel_name', false, true, false],
      ['zt', false, false, false],
      ['CreatorCode', false, true, false],
      ['CreateTime', false, true, false],
      ['LastModifierCode', false, true, false],
      ['LastModifyTime', false, true, false],
    ]);
    const src = page('thanh-toan/uy-quyen-thuoc');
    expect(src).toContain("idField: 'qxId'");
    expect(src).toContain("formAction: 'SysMedicineAuthority_GetFormJson'");
    expect(src).toContain("submitAction: 'SysMedicineAuthority_SubmitForm'");
    expect(src).not.toContain('hideEdit');
  });

  it('field không hideInTable của 4 trang đều thuộc list-type thật', () => {
    const listTypes: Record<string, string[]> = {
      // Node Project_TreeViewdata
      'to-chuc/du-an': ['id', 'text', 'value', 'parentId', 'Ex1', 'Code', 'Ex3'],
      // SysConsultEntity
      'he-thong/tu-van': ['zsId', 'zsCode', 'zsmc', 'ksCode', 'ys', 'py', 'xh', 'zt', 'px', 'CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime'],
      // ReortListVO + TreeRow
      'he-thong/bao-cao': [
        'Id', 'parentId', 'ReportName', 'ismx', 'isty', 'ReportCode',
        'id', 'isLeaf', 'expanded', 'hasChildren',
      ],
      // SysMedicineAuthorityVO : Entity
      'thanh-toan/uy-quyen-thuoc': [
        'qxId', 'qxCode', 'qxmc', 'rel_lxcode', 'rel_value', 'zt',
        'rel_lxname', 'rel_name',
        // dot-1994: audit Entity cot-only (tuples tren da khoa).
        'CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime',
      ],
    };
    for (const [rel, keys] of Object.entries(listTypes)) {
      for (const f of parseFields(page(rel))) {
        if (!f.hideInTable) expect(keys, `${rel}:${f.name}`).toContain(f.name);
      }
    }
  });
});

describe('dot-1329 cấm cấu hình toàn app', () => {
  it('62 config: không hideInForm+required/createOnly/submitAs/password, hide-both chỉ đúng 3 ngoại lệ bao-cao, không bảng 0 cột', () => {
    const configs = allCrudConfigs();
    // dot-1456: khóa exact tổng config thật = 56 page inline + 1 config
    // tu-dien trong components/ItemsDataByType.tsx (dot-1441). Thiếu/thừa
    // 1 config đều đỏ; thêm config mới phải nâng số này có chủ đích kèm
    // rà soát cấm cấu hình dưới đây, không hạ ngưỡng cho xanh.
    // dot-1477: +4 config tab thu vien chung (sfdl/hc/sfxm/yzpc) trong
    // components/CommonLibraryTabs.tsx = 61 config / 58 file (config yp
    // van inline o page thu-vien-chung, quet qua <CommonLibraryTabs>).
    expect(configs.length).toBe(62); // dot-1994: +config phau thuat chan-doan
    expect(crudSourceFiles().length).toBe(58);
    // Config tu-dien phải nằm trong tập quét và đủ 8 field (dot-1803
    // thêm AllowEdit cột-only "Cho phép sửa" như lưới ItemsData gốc
    // sau Code; Name/Code/ItemId required, ParentId/Description/px/zt).
    const tuDien = configs.filter((c) => c.rel === 'components/ItemsDataByType.tsx');
    expect(tuDien).toHaveLength(1);
    expect(
      tuDien[0].fields.map((f) => [f.name, f.hideInTable, f.hideInForm, f.required]),
    ).toEqual([
      ['Name', false, false, true],
      ['Code', false, false, true],
      ['AllowEdit', false, true, false],
      ['ItemId', false, false, true],
      ['ParentId', false, false, false],
      ['Description', false, false, false],
      ['px', false, false, false],
      ['zt', false, false, false],
    ]);
    // dot-1534: exact-set hide-both toàn app = đúng 3 ngoại lệ bao-cao.
    // Field khác ẩn cả hai (dù ở trang nào) -> thừa key -> đỏ; ngoại lệ
    // stale (field bị xóa/đổi tên/hiện lại) -> thiếu key -> đỏ.
    expect(hideBothKeys(configs)).toEqual([...HIDE_BOTH_EXCEPTIONS]);
    for (const { rel, fields } of configs) {
      for (const f of fields) {
        if (f.hideInForm) {
          expect(f.required, `${rel}:${f.name} hideInForm+required`).toBe(false);
          // Invariant gốc giữ nguyên ngoài ngoại lệ: hideInForm thì
          // không hideInTable; 3 field ngoại lệ bắt buộc vẫn hide-both.
          expect(
            f.hideInTable,
            `${rel}:${f.name} hideInForm+hideInTable`,
          ).toBe(
            (HIDE_BOTH_EXCEPTIONS as readonly string[]).includes(
              `${rel}:${f.name}`,
            ),
          );
          expect(f.createOnly, `${rel}:${f.name} hideInForm+createOnly`).toBe(false);
          expect(f.submitAs, `${rel}:${f.name} hideInForm+submitAs`).toBe(false);
          expect(f.password, `${rel}:${f.name} hideInForm+password`).toBe(false);
        }
      }
      if (fields.length) {
        expect(
          fields.every((f) => f.hideInTable),
          `${rel} mọi field hideInTable (bảng 0 cột)`,
        ).toBe(false);
      }
    }
  });

  it('dot-1534 discriminating: field khác ẩn cả hai không lọt exact-set ngoại lệ', () => {
    const field = (name: string): ParsedField => ({
      name,
      hideInTable: true,
      hideInForm: true,
      required: false,
      createOnly: false,
      submitAs: false,
      password: false,
    });
    // Đúng 3 ngoại lệ bao-cao thì khớp exact-set.
    expect(
      hideBothKeys([
        {
          rel: 'he-thong/bao-cao/page.tsx',
          fields: [field('ismx'), field('isty'), field('parentId')],
        },
      ]),
    ).toEqual([...HIDE_BOTH_EXCEPTIONS]);
    // Field khác ẩn cả hai — kể cả thêm ngay trong bao-cao hay trang
    // khác — đều cho key ngoài exact-set nên invariant trên phải đỏ.
    expect(
      hideBothKeys([
        {
          rel: 'he-thong/bao-cao/page.tsx',
          fields: [
            field('ismx'),
            field('isty'),
            field('parentId'),
            field('ReportCode'),
          ],
        },
      ]),
    ).not.toEqual([...HIDE_BOTH_EXCEPTIONS]);
    expect(
      hideBothKeys([{ rel: 'he-thong/tu-van/page.tsx', fields: [field('zsCode')] }]),
    ).toEqual(['he-thong/tu-van/page.tsx:zsCode']);
    expect(
      hideBothKeys([{ rel: 'he-thong/tu-van/page.tsx', fields: [field('zsCode')] }]),
    ).not.toEqual([...HIDE_BOTH_EXCEPTIONS]);
  });

  it('hideEdit chỉ tu-van, updateAction/formActionParams chỉ du-an trong dot B', () => {
    // dot-1456: quét cả component config (ItemsDataByType) như page, để
    // config chuyển vào component không thoát các cấm này.
    const configs = allCrudConfigs();
    expect(configs.filter((p) => p.src.includes('hideEdit: true')).map((p) => p.rel)).toEqual([
      'he-thong/tu-van/page.tsx',
    ]);
    expect(configs.filter((p) => p.src.includes('updateAction:')).map((p) => p.rel)).toEqual([
      'to-chuc/du-an/page.tsx',
    ]);
    expect(configs.filter((p) => p.src.includes('formActionParams:')).map((p) => p.rel)).toEqual([
      'to-chuc/du-an/page.tsx',
    ]);
  });
});
