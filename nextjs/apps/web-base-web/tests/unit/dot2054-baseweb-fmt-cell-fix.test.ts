import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cellDisplayValue, identityText, normalizeRows } from '@/components/BaseCrudClient';
import { errorText } from '@/lib/identity-text';
import { catalogCellText } from '@/lib/catalog-cell-text';
import { derivedColumnValue, rowAllowEdit } from '@/lib/derived-column';
import { editInitialValue } from '@/lib/edit-initial-value';
import { extractCatalogRows } from '@/lib/drug-dictionary';
import { parseHeldRoles } from '@/lib/user-roles';
import { fmtDetail } from '@/components/DetailGroups';

const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf8');

// dot-2054 (verify51 partial, mẫu dot-2053 Base HOSP): fmt/
// cellDisplayValue web-base-web guard bool/object/mảng/Infinity/
// NaN -> '' hoặc '—' cho identity/id/keyValue/param/form, chặn
// xóa/ghi khi id rác; cell hết [object Object]/true/Infinity,
// chuỗi trắng -> '—'. Bool nhãn true/false (Locked/AllowEdit)
// + checkbox form + Có/Không ô thường giữ nguyên.
describe('dot-2054 identityText/fmt nền identity', () => {
  it('chỉ chuỗi trim + số hữu hạn; rác -> rỗng', () => {
    expect(identityText(' A ')).toBe('A');
    expect(identityText(15)).toBe('15');
    expect(identityText(0)).toBe('0');
    for (const v of [true, false, { a: 1 }, ['1'], [], Infinity, -Infinity, NaN, null, undefined, '   '])
      expect(identityText(v)).toBe('');
  });
  it('errorText chỉ chuỗi thật', () => {
    expect(errorText(' Lỗi thật ', 'Dự phòng')).toBe('Lỗi thật');
    for (const v of [{ a: 1 }, ['x'], true, Infinity, '   ', null, undefined])
      expect(errorText(v, 'Dự phòng')).toBe('Dự phòng');
  });
});

describe('dot-2054 cellDisplayValue', () => {
  const isSynch = { name: 'isSynch', valueLabels: { '0': 'Chưa', '1': 'Đã', '2': 'Thiếu mã' } };
  const locked = { name: 'Locked', valueLabels: { true: 'Đã khóa', false: 'Chưa khóa' } };
  const upload = { name: 'UploadYB', valueLabels: { '1': 'Đã tải', '0': 'Chưa tải', '': 'Chưa tải' } };
  const dj = { name: 'dj', displayDecimals: 2 };

  it('valueLabels: mảng/object/bool/không hữu hạn không khớp nhãn giả', () => {
    expect(cellDisplayValue(isSynch, '1')).toBe('Đã');
    expect(cellDisplayValue(isSynch, ['1'])).toBe('—');
    expect(cellDisplayValue(isSynch, { a: 1 })).toBe('—');
    expect(cellDisplayValue(isSynch, true)).toBe('—');
    expect(cellDisplayValue(isSynch, Infinity)).toBe('—');
    expect(cellDisplayValue(isSynch, NaN)).toBe('—');
    expect(cellDisplayValue(isSynch, 'Infinity')).toBe('—');
    expect(cellDisplayValue(isSynch, '   ')).toBe('—');
    // Nhãn '' chỉ cho null/rỗng thật, không cho rác.
    expect(cellDisplayValue(upload, null)).toBe('Chưa tải');
    expect(cellDisplayValue(upload, '')).toBe('Chưa tải');
    expect(cellDisplayValue(upload, { a: 1 })).toBe('—');
    expect(cellDisplayValue(upload, true)).toBe('—');
    // Bool khai nhãn true/false giữ nguyên.
    expect(cellDisplayValue(locked, true)).toBe('Đã khóa');
    expect(cellDisplayValue(locked, false)).toBe('Chưa khóa');
    expect(cellDisplayValue(locked, ['true'])).toBe('—');
  });

  it('displayDecimals: mảng/bool/object/không hữu hạn -> —, số thật giữ', () => {
    expect(cellDisplayValue(dj, 1500)).toBe('1,500.00');
    expect(cellDisplayValue(dj, '0.5')).toBe('0.50');
    expect(cellDisplayValue(dj, null)).toBe('0.00');
    expect(cellDisplayValue(dj, '   ')).toBe('0.00');
    expect(cellDisplayValue(dj, 'abc')).toBe('abc');
    for (const v of [['1500'], true, false, { a: 1 }, Infinity, NaN, 'Infinity', '-Infinity', 'NaN'])
      expect(cellDisplayValue(dj, v)).toBe('—');
  });

  it('zt + ô thường: hết [object Object]/true/Infinity/trắng', () => {
    expect(cellDisplayValue({ name: 'zt' }, '1')).toBe('Đang dùng (1)');
    expect(cellDisplayValue({ name: 'zt' }, ['1'])).toBe('—');
    expect(cellDisplayValue({ name: 'zt' }, true)).toBe('—');
    expect(cellDisplayValue({ name: 'zt' }, '9')).toBe('9');
    expect(cellDisplayValue({ name: 'ypmc' }, ' Paracetamol ')).toBe('Paracetamol');
    expect(cellDisplayValue({ name: 'ypmc' }, '   ')).toBe('—');
    expect(cellDisplayValue({ name: 'ypmc' }, { a: 1 })).toBe('—');
    expect(cellDisplayValue({ name: 'ypmc' }, ['x'])).toBe('—');
    expect(cellDisplayValue({ name: 'ypmc' }, Infinity)).toBe('—');
    expect(cellDisplayValue({ name: 'ypmc' }, 'Infinity')).toBe('—');
    // Bool ô thường không khai nhãn giữ Có/Không, không 'true' thô.
    expect(cellDisplayValue({ name: 'flag' }, true)).toBe('Có');
    expect(cellDisplayValue({ name: 'flag' }, false)).toBe('Không');
  });
});

describe('dot-2054 normalizeRows/extractCatalogRows/heldRoles', () => {
  it('normalizeRows fail-closed (dot-2173), không lọc/fallback lặng', () => {
    // dot-2173 (partial-fix126): mẫu lọc-dòng/fallback-total
    // dot-2054/2107 thành validator fail-closed như usersPageState
    // dot-2169 — dòng rác/records hỏng/thiếu/records < dòng thật
    // là null -> lỗi tường minh, không thiếu/rỗng/tổng giả.
    expect(normalizeRows([{ Id: '1' }, null, 'x', 5, ['y']])).toBeNull();
    expect(normalizeRows({ rows: [{ Id: '1' }, null], records: 1 })).toBeNull();
    expect(normalizeRows({ rows: [{ Id: '1' }], records: 'abc' })).toBeNull();
    expect(normalizeRows({ rows: [{ Id: '1' }], records: true })).toBeNull();
    expect(normalizeRows({ rows: [{ Id: '1' }], records: '25' })).toBeNull();
    expect(normalizeRows({ rows: [{ Id: '1' }, { Id: '2' }], records: 1 })).toBeNull();
    expect(normalizeRows({ rows: [{ Id: '1' }], records: 25, total: 2, page: 1 })).toEqual({
      rows: [{ Id: '1' }],
      total: 25,
    });
    expect(normalizeRows(null)).toEqual({ rows: [], total: 0 });
    expect(normalizeRows([])).toEqual({ rows: [], total: 0 });
  });
  it('catalog rows + checkstate rác không thành đã gán', () => {
    // dot-2175 (partial-fix128): lọc lặng dot-2054 thành fail-closed
    // như normalizeRows dot-2173 — dòng rác là null, không thiếu giả.
    expect(extractCatalogRows({ data: [{ a: 1 }, null, 'x'] })).toBeNull();
    expect(extractCatalogRows({ data: { rows: [{ a: 1 }, ['x']] } })).toBeNull();
    const rows = [
      { id: '3', text: 'C', checkstate: 1 },
      { id: '4', text: 'D', checkstate: '2' },
    ];
    expect(parseHeldRoles(rows, rows.length)?.map((r) => r.id)).toEqual(['3', '4']); // dot-2159 fail-closed signature
    // Vòng 46 S4: checkstate rác (true/[1]/Infinity) hỏng cả
    // payload -> null, không còn bị nuốt thành "không giữ".
    for (const bad of [true, [1], Infinity]) {
      expect(parseHeldRoles([{ id: '1', text: 'A', checkstate: bad }], 1)).toBeNull();
    }
  });
});

describe('dot-2054 form/derived/catalog/detail', () => {
  it('editInitialValue bool chỉ checkbox/zt/select true-false', () => {
    expect(editInitialValue({ name: 'mxb', type: 'checkbox' }, false)).toBe('false');
    expect(editInitialValue({ name: 'zt' }, true)).toBe('1');
    expect(editInitialValue({ name: 'zt' }, false)).toBe('0');
    expect(
      editInitialValue({ name: 'Gender', type: 'select', options: [{ value: 'true' }, { value: 'false' }] }, true),
    ).toBe('true');
    expect(editInitialValue({ name: 'Name' }, true)).toBe('');
    expect(editInitialValue({ name: 'dj', type: 'number' }, false)).toBe('');
    expect(editInitialValue({ name: 'sfdlCode', type: 'select', options: [{ value: '13' }] }, true)).toBe('');
  });
  it('AllowEdit/OrganizeId rác không mở Sửa giả', () => {
    const spec = { sourceField: 'OrganizeId', kind: 'allowEditByOrganizeId' as const };
    expect(derivedColumnValue(spec, { OrganizeId: 'org1' })).toBe(true);
    for (const v of [{ a: 1 }, ['org1'], true, Infinity, ' * ', '   '])
      expect(derivedColumnValue(spec, { OrganizeId: v })).toBe(false);
    const fields = [{ name: 'AllowEdit', hideInForm: true }];
    expect(rowAllowEdit(fields, { AllowEdit: true })).toBe(true);
    expect(rowAllowEdit(fields, { AllowEdit: ' true ' })).toBe(true);
    expect(rowAllowEdit(fields, { AllowEdit: ['true'] })).toBe(false);
    expect(rowAllowEdit(fields, { AllowEdit: { a: 1 } })).toBe(false);
  });
  it('catalogCellText/fmtDetail hết JSON/Infinity/trắng', () => {
    expect(catalogCellText({ a: 1 }, undefined)).toBe('—');
    expect(catalogCellText(['1'], undefined)).toBe('—');
    expect(catalogCellText(Infinity, undefined)).toBe('—');
    expect(catalogCellText(true, undefined, { '1': 'Đang dùng' })).toBe('—');
    expect(catalogCellText(true, undefined, { true: 'Đã khóa' })).toBe('Đã khóa');
    expect(catalogCellText(' Tên ', undefined)).toBe('Tên');
    expect(fmtDetail({ a: 1 })).toBe('—');
    expect(fmtDetail('   ')).toBe('—');
    expect(fmtDetail(Infinity, 'dj')).toBe('—');
    expect(fmtDetail(true)).toBe('Có');
    expect(fmtDetail(' 04 ')).toBe('04');
  });
});

describe('dot-2054 wire chặn ghi id rác + fmt các browse', () => {
  it('BaseCrud: fmt identity, xóa/sửa/action chặn id/param rỗng', () => {
    const s = read('src/components/BaseCrudClient.tsx');
    expect(s).toContain("return identityText(v) || '—';");
    expect(s).not.toContain("if (typeof v === 'boolean') return v ? 'Có' : 'Không';\n  if (typeof v === 'object') return JSON.stringify(v);");
    expect(s).toContain('Không xác định được bản ghi để xóa');
    expect(s).toContain('Không xác định được bản ghi để sửa');
    expect(s).toContain('Bản ghi thiếu mã để thực hiện thao tác');
    // Guard xóa đứng trước confirm/POST keyValue.
    expect(s.indexOf('Không xác định được bản ghi để xóa')).toBeLessThan(
      s.indexOf("{ keyValue: id, entity: { [idField]: id } }"),
    );
  });
  it('ServerPaged/ChargeFee fmt identity, không JSON/Có làm mã', () => {
    for (const f of ['src/components/ServerPagedBrowse.tsx', 'src/components/ChargeFeeBrowse.tsx']) {
      const s = read(f);
      expect(s).toContain("return identityText(v) || '—';");
      expect(s).not.toContain('JSON.stringify(v)');
    }
  });
  it('không còn error thô body/json.error ?? trong src', () => {
    for (const f of [
      'src/app/du-lieu-co-ban/CatalogClient.tsx',
      'src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx',
      'src/app/quan-tri/nguoi-dung/UsersClient.tsx',
      'src/components/DiagnoseLookup.tsx',
      'src/components/LoginForm.tsx',
      'src/components/OrgsClient.tsx',
      'src/components/SystemAppsClient.tsx',
    ]) {
      const s = read(f);
      expect(s).not.toContain('body?.error ??');
      expect(s).not.toContain('json.error ??');
      expect(s).toContain('errorText(');
    }
  });
});
