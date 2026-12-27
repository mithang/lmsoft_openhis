import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  authAllButtonOrgs,
  buttonFormFromRow,
  buttonRowsFromPaged,
  deleteButton,
  fetchButtonOrgs,
  fetchButtons,
  fetchModules,
  moduleOptionsFromRows,
  needsClearAuthConfirm,
  orgListPayload,
  orgSelectionFromRows,
  saveButtonOrgs,
  submitButton,
  validateButtonForm,
  type ModuleButtonFetch,
} from '@/app/to-chuc/nut-chuc-nang/module-button';

/**
 * dot-2400 (review vòng 8A, A106-A113 ModuleButton): gốc Web MVC
 * ModuleButtonController + Views ModuleButton (Index/Form/Organizes):
 * Index nhận moduleId từ query, lưới GetGridJson {moduleId} (SQL
 * a.ModuleId=@moduleId — thiếu moduleId là lưới rỗng), cột
 * Name/UrlAddress/Code/IsOpenToOrg/Description/px/zt/audit, toolbar
 * Tạo/Sửa/Xóa/Ủy quyền cơ sở chỉ IsRoot, chưa chọn dòng ->
 * "Vui lòng chọn một bản ghi". Form: Name/Code bắt buộc, UrlAddress/px/zt
 * checkbox/Description, submit kèm ModuleId=moduleId. Organizes:
 * treeview checkbox /Organize/GetAuthOrganizeList?authType=modulebutton
 * {keyValue=Id nút} -> UpdateAuthOrganizeList {keyValue, orgList csv
 * Id tổ chức} (rỗng = xóa hết ủy quyền), nút Ủy quyền tất cả/Hủy tất
 * cả có modalConfirm. HOSP.API + allowlist BFF đã đủ (authType
 * modulebutton -> ItemType 2); trang Next cũ generic không gửi
 * moduleId (lưới luôn rỗng), form không ModuleId (tạo nút mồ côi),
 * AuthAll bắt nhập tay keyValue, A111/A113 BFF-only.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

function mockFetch(data: unknown, ok = true, status = 200) {
  const fn = vi.fn(async () => ({
    ok,
    status,
    json: async () => (ok ? { ok: true, data } : { ok: false, error: data }),
  }));
  return fn as unknown as ModuleButtonFetch & ReturnType<typeof vi.fn>;
}

const MODULE_ROWS = [
  { id: 'mod-1', text: 'Menu cha', value: 'mod-1', parentId: null },
  { id: 'mod-2', text: 'Menu con', value: 'mod-2', parentId: 'mod-1' },
];

const BUTTON_ROW = {
  Id: 'btn-1',
  ModuleId: 'mod-2',
  Name: 'Thêm mới',
  Code: 'add',
  UrlAddress: '/add',
  Description: 'Nút thêm',
  px: 1,
  zt: '1',
  IsOpenToOrg: true,
  CreatorCode: '000000',
  CreateTime: '2026-01-01T00:00:00',
  LastModifierCode: null,
  LastModifyTime: null,
};

const ORG_ROWS = [
  { id: 'org-1', text: 'Bệnh viện A', value: 'BV01', parentId: null, checkstate: 1 },
  { id: 'org-2', text: 'Bệnh viện B', value: 'BV02', parentId: null, checkstate: 0 },
];

describe('dot2400 moduleOptionsFromRows (Module_GetTreeSelectJson Node)', () => {
  it('giữ id/tên/parentId, tên trống lùi về id, trùng id giữ dòng đầu', () => {
    expect(
      moduleOptionsFromRows([
        ...MODULE_ROWS,
        { id: 'mod-2', text: 'Trùng', value: 'mod-2', parentId: null },
        { id: 'mod-3', text: '  ', value: 'mod-3', parentId: 'mod-1' },
      ]),
    ).toEqual([
      { id: 'mod-1', name: 'Menu cha', parentId: null },
      { id: 'mod-2', name: 'Menu con', parentId: 'mod-1' },
      { id: 'mod-3', name: 'mod-3', parentId: 'mod-1' },
    ]);
  });

  it('fail-closed: không mảng/thiếu id/value lệch id/parentId sai kiểu', () => {
    expect(() => moduleOptionsFromRows(null)).toThrow();
    expect(() => moduleOptionsFromRows([{ text: 'x' }])).toThrow();
    expect(() =>
      moduleOptionsFromRows([{ id: 'a', text: 'x', value: 'b', parentId: null }]),
    ).toThrow();
    expect(() =>
      moduleOptionsFromRows([{ id: 'a', text: 'x', value: 'a', parentId: 5 }]),
    ).toThrow();
  });
});

describe('dot2400 buttonRowsFromPaged (ModuleButton_GetGridJson theo moduleId)', () => {
  it('parse dòng đúng cột gốc, IsOpenToOrg bool/0/1, audit null -> rỗng', () => {
    const out = buttonRowsFromPaged(
      { rows: [BUTTON_ROW, { ...BUTTON_ROW, Id: 'btn-2', IsOpenToOrg: 0, zt: '0' }], total: 1, page: 1, records: 2 },
      'mod-2',
    );
    expect(out).toHaveLength(2);
    expect(out[0]).toMatchObject({
      id: 'btn-1', name: 'Thêm mới', code: 'add', isOpenToOrg: true, zt: '1',
      creatorCode: '000000', lastModifierCode: '',
    });
    expect(out[1].isOpenToOrg).toBe(false);
  });

  it('fail-closed: ModuleId lệch menu đã chọn, trùng Id, records < rows, zt/px hỏng', () => {
    const paged = (rows: unknown[], records = rows.length) => ({ rows, total: 1, page: 1, records });
    expect(() => buttonRowsFromPaged(paged([{ ...BUTTON_ROW, ModuleId: 'mod-9' }]), 'mod-2')).toThrow();
    expect(() => buttonRowsFromPaged(paged([BUTTON_ROW, BUTTON_ROW]), 'mod-2')).toThrow();
    expect(() => buttonRowsFromPaged(paged([BUTTON_ROW], 0), 'mod-2')).toThrow();
    expect(() => buttonRowsFromPaged(paged([{ ...BUTTON_ROW, zt: '2' }]), 'mod-2')).toThrow();
    expect(() => buttonRowsFromPaged(paged([{ ...BUTTON_ROW, px: 'x' }]), 'mod-2')).toThrow();
    expect(() => buttonRowsFromPaged(paged([{ ...BUTTON_ROW, Name: 5 }]), 'mod-2')).toThrow();
    expect(() => buttonRowsFromPaged([], 'mod-2')).toThrow();
  });
});

describe('dot2400 orgSelectionFromRows (Organizes authType=modulebutton)', () => {
  it('id=Id tổ chức, value=Code chỉ hiển thị, checkstate>0 là đã ủy quyền', () => {
    expect(orgSelectionFromRows(ORG_ROWS)).toEqual({
      options: [
        { id: 'org-1', name: 'Bệnh viện A', code: 'BV01' },
        { id: 'org-2', name: 'Bệnh viện B', code: 'BV02' },
      ],
      selected: ['org-1'],
    });
  });

  it('fail-closed: thiếu id/tên, checkstate hỏng, trùng id lệch checkstate gộp OR', () => {
    expect(() => orgSelectionFromRows([{ text: 'x', checkstate: 0 }])).toThrow();
    expect(() => orgSelectionFromRows([{ id: 'o1', text: '', checkstate: 0 }])).toThrow();
    expect(() => orgSelectionFromRows([{ id: 'o1', text: 'x', checkstate: true }])).toThrow();
    expect(() => orgSelectionFromRows([{ id: 'o1', text: 'x', checkstate: 0.5 }])).toThrow();
    const merged = orgSelectionFromRows([
      { id: 'o1', text: 'A', value: 'A1', checkstate: 0 },
      { id: 'o1', text: 'A', value: 'A1', checkstate: 2 },
    ]);
    expect(merged.options).toHaveLength(1);
    expect(merged.selected).toEqual(['o1']);
  });

  it('orgListPayload theo thứ tự hiển thị, bỏ lạ/trùng; rỗng = xóa hết có xác nhận', () => {
    const { options } = orgSelectionFromRows(ORG_ROWS);
    expect(orgListPayload(options, ['org-2', 'org-1', 'org-2', 'la'])).toEqual(['org-1', 'org-2']);
    expect(orgListPayload(options, [])).toEqual([]);
    expect(needsClearAuthConfirm(['org-1'], [])).toBe(true);
    expect(needsClearAuthConfirm([], [])).toBe(false);
    expect(needsClearAuthConfirm(['org-1'], ['org-2'])).toBe(false);
  });
});

describe('dot2400 form nút (Form.cshtml)', () => {
  it('validate Name/Code bắt buộc, px nguyên không âm nếu nhập', () => {
    const base = { name: 'Thêm', code: 'add', urlAddress: '', px: '', zt: true, description: '' };
    expect(validateButtonForm(base)).toBeNull();
    expect(validateButtonForm({ ...base, name: ' ' })).toContain('tên');
    expect(validateButtonForm({ ...base, code: '' })).toContain('mã');
    expect(validateButtonForm({ ...base, px: '-1' })).toContain('Thứ tự');
    expect(validateButtonForm({ ...base, px: '1.5' })).toContain('Thứ tự');
    expect(validateButtonForm({ ...base, px: '3' })).toBeNull();
  });

  it('buttonFormFromRow: Id/ModuleId phải khớp dòng đã chọn, zt 1 -> checkbox', () => {
    expect(buttonFormFromRow(BUTTON_ROW, 'mod-2', 'btn-1')).toEqual({
      name: 'Thêm mới', code: 'add', urlAddress: '/add', px: '1', zt: true, description: 'Nút thêm',
    });
    expect(() => buttonFormFromRow(BUTTON_ROW, 'mod-9', 'btn-1')).toThrow();
    expect(() => buttonFormFromRow(BUTTON_ROW, 'mod-2', 'btn-9')).toThrow();
    expect(() => buttonFormFromRow(null, 'mod-2', 'btn-1')).toThrow();
  });
});

describe('dot2400 gọi BFF đúng contract gốc', () => {
  it('fetchModules gửi justTop=false (lấy cả menu con), fetchButtons bắt buộc moduleId', async () => {
    const f1 = mockFetch(MODULE_ROWS);
    await fetchModules(f1);
    expect(String(f1.mock.calls[0][0])).toContain('action=Module_GetTreeSelectJson');
    expect(String(f1.mock.calls[0][0])).toContain('justTop=false');

    const f2 = mockFetch({ rows: [BUTTON_ROW], total: 1, page: 1, records: 1 });
    await fetchButtons(f2, 'mod-2');
    expect(String(f2.mock.calls[0][0])).toContain('action=ModuleButton_GetGridJson');
    expect(String(f2.mock.calls[0][0])).toContain('moduleId=mod-2');
    await expect(fetchButtons(mockFetch([]), ' ')).rejects.toThrow('Vui lòng chọn một bản ghi');
  });

  it('fetchButtonOrgs gửi authType=modulebutton + keyValue=Id nút', async () => {
    const f = mockFetch(ORG_ROWS);
    await fetchButtonOrgs(f, 'btn-1');
    const url = String(f.mock.calls[0][0]);
    expect(url).toContain('action=Organize_GetAuthOrganizeList');
    expect(url).toContain('authType=modulebutton');
    expect(url).toContain('keyValue=btn-1');
    expect(url).not.toContain('appid');
  });

  it('submit kèm ModuleId + zt true/false như form gốc; sửa kèm keyValue', async () => {
    const f = mockFetch({ result: { message: 'Thao tác thành công.' } });
    const values = { name: 'Thêm', code: 'add', urlAddress: '/a', px: '2', zt: false, description: '' };
    await submitButton(f, 'mod-2', null, values);
    // dot-2441 (review 40): Ent<T> HOSP.API chỉ đọc req.entity —
    // payload phẳng cũ lưu nút luôn Fail upstream; nay bọc entity.
    expect(JSON.parse(String(f.mock.calls[0][1].body))).toEqual({
      action: 'ModuleButton_SubmitForm',
      entity: {
        ModuleId: 'mod-2', Name: 'Thêm', Code: 'add',
        UrlAddress: '/a', px: 2, zt: 'false', Description: '',
      },
    });
    await submitButton(f, 'mod-2', 'btn-1', values);
    expect(JSON.parse(String(f.mock.calls[1][1].body))).toMatchObject({ keyValue: 'btn-1', entity: { ModuleId: 'mod-2' } });
    await expect(submitButton(mockFetch({}), 'mod-2', null, values)).rejects.toThrow('chưa xác nhận');
    await expect(submitButton(mockFetch({ message: 'x' }), '', null, values)).rejects.toThrow('Vui lòng chọn một bản ghi');
  });

  it('saveButtonOrgs gửi orgList Id tổ chức (rỗng = xóa hết), authAll/delete đúng action+keyValue', async () => {
    const f = mockFetch({ result: { message: 'Thao tác thành công.' } });
    const { options } = orgSelectionFromRows(ORG_ROWS);
    await saveButtonOrgs(f, 'btn-1', options, ['org-2']);
    expect(JSON.parse(String(f.mock.calls[0][1].body))).toEqual({
      action: 'ModuleButton_UpdateAuthOrganizeList', keyValue: 'btn-1', orgList: ['org-2'],
    });
    await saveButtonOrgs(f, 'btn-1', options, []);
    expect(JSON.parse(String(f.mock.calls[1][1].body)).orgList).toEqual([]);
    await authAllButtonOrgs(f, 'btn-1', true, options);
    expect(JSON.parse(String(f.mock.calls[2][1].body))).toEqual({
      action: 'ModuleButton_AuthAllOrganize', keyValue: 'btn-1',
    });
    await authAllButtonOrgs(f, 'btn-1', false, options);
    expect(JSON.parse(String(f.mock.calls[3][1].body)).action).toBe('ModuleButton_AuthCancelAllOrganize');
    await deleteButton(f, 'btn-1');
    expect(JSON.parse(String(f.mock.calls[4][1].body))).toEqual({
      action: 'ModuleButton_DeleteForm', keyValue: 'btn-1',
    });
  });

  it('lỗi BFF ném nguyên văn, không biến thành rỗng/thành công giả', async () => {
    await expect(fetchModules(mockFetch('Lỗi gốc', false, 502))).rejects.toThrow('Lỗi gốc');
  });
});

describe('dot2400 trang nut-chuc-nang không còn generic sai nghiệp vụ', () => {
  it('page dùng ModuleButtonClient + isRoot, không BaseCrudClient/promptField nhập tay', () => {
    const page = read('src/app/to-chuc/nut-chuc-nang/page.tsx');
    expect(page).toContain('ModuleButtonClient');
    expect(page).toContain('isRoot');
    expect(page).not.toContain('BaseCrudClient');
    expect(page).not.toContain('promptField');
    const client = read('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx');
    for (const label of ['Ủy quyền cơ sở', 'Ủy quyền tất cả', 'Hủy tất cả', 'Mở cho cơ sở', 'Vui lòng chọn một bản ghi']) {
      expect(client).toContain(label);
    }
  });
});
