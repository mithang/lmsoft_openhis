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

/** Trích đoạn fields: [...] cân bằng ngoặc (bỏ qua searchFields/options lồng). */
function fieldsSegment(src: string): string {
  const start = src.indexOf('fields: [');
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
  hideInTable: boolean;
  hideInForm: boolean;
  required: boolean;
  createOnly: boolean;
  submitAs: boolean;
  password: boolean;
}

function parseFields(src: string): ParsedField[] {
  const seg = fieldsSegment(src);
  const starts = [...seg.matchAll(/\{ name: '([^']+)'/g)];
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

const tuples = (rel: string) =>
  parseFields(page(rel)).map((f) => [f.name, f.hideInTable, f.hideInForm, f.required]);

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
      ['ismx', false, true, false],
      ['isty', false, true, false],
      ['parentId', false, true, false],
      ['HospitalCode', true, false, true],
      ['SystemCode', true, false, false],
      ['ReportType', true, false, true],
      ['SystemName', true, false, true],
      ['px', true, false, true],
    ]);
    const src = page('he-thong/bao-cao');
    expect(parseFields(src).map((f) => f.name)).not.toContain('Name');
    expect(src).not.toContain('hideEdit');
    // Wiring sau fields: dot-1449 sửa rowAction ReportStopOrON theo
    // backend/gốc (ReportId=ismx + ReportStatus 0/1), phần còn lại giữ nguyên.
    expect(src).toContain(
      "formAction: 'ReportManagement_GetReportMXData', submitAction: 'ReportManagement_SubmitFormMain', deleteAction: 'ReportManagement_ReportDelMain', rowActions: [{ label: 'Bật/tắt báo cáo', action: 'ReportManagement_ReportStopOrON', params: { ReportId: 'ismx' }, promptField: { name: 'ReportStatus', label: 'Trạng thái báo cáo mới (1 = bật, 0 = vô hiệu; chỉ dòng chi tiết ismx khác 0)', allowedValues: ['0', '1'] } }]",
    );
  });

  it('uy-quyen-thuoc: rel_lxname/rel_name cột-only, rel_value required giữ nguyên', () => {
    expect(tuples('thanh-toan/uy-quyen-thuoc')).toEqual([
      ['qxCode', false, false, true],
      ['qxmc', false, false, false],
      ['rel_lxcode', false, false, true],
      ['rel_lxname', false, true, false],
      ['rel_value', false, false, true],
      ['rel_name', false, true, false],
      ['zt', false, false, false],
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
      'he-thong/tu-van': ['zsId', 'zsCode', 'zsmc', 'ksCode', 'ys', 'py', 'xh', 'zt', 'px'],
      // ReortListVO + TreeRow
      'he-thong/bao-cao': [
        'Id', 'parentId', 'ReportName', 'ismx', 'isty', 'ReportCode',
        'id', 'isLeaf', 'expanded', 'hasChildren',
      ],
      // SysMedicineAuthorityVO : Entity
      'thanh-toan/uy-quyen-thuoc': [
        'qxId', 'qxCode', 'qxmc', 'rel_lxcode', 'rel_value', 'zt',
        'rel_lxname', 'rel_name',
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
  it('57 config: không hideInForm+required/hideInTable/createOnly/submitAs/password, không bảng 0 cột', () => {
    const pages = allCrudPages(appDir);
    expect(pages.length).toBeGreaterThanOrEqual(57);
    for (const { rel, src } of pages) {
      const fields = parseFields(src);
      for (const f of fields) {
        if (f.hideInForm) {
          expect(f.required, `${rel}:${f.name} hideInForm+required`).toBe(false);
          expect(f.hideInTable, `${rel}:${f.name} hideInForm+hideInTable`).toBe(false);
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

  it('hideEdit chỉ tu-van, updateAction/formActionParams chỉ du-an trong dot B', () => {
    const pages = allCrudPages(appDir);
    expect(pages.filter((p) => p.src.includes('hideEdit: true')).map((p) => p.rel)).toEqual([
      'he-thong/tu-van/page.tsx',
    ]);
    expect(pages.filter((p) => p.src.includes('updateAction:')).map((p) => p.rel)).toEqual([
      'to-chuc/du-an/page.tsx',
    ]);
    expect(pages.filter((p) => p.src.includes('formActionParams:')).map((p) => p.rel)).toEqual([
      'to-chuc/du-an/page.tsx',
    ]);
  });
});
