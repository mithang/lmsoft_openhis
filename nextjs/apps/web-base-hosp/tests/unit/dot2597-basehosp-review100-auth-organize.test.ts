import { describe, expect, it, vi } from 'vitest';
import {
  authAllButtonOrgs,
  buttonRowsFromPaged,
  moduleOptionsFromRows,
  orgSelectionFromRows,
  saveButtonOrgs,
  submitButton,
  type ModuleButtonFetch,
} from '../../src/app/to-chuc/nut-chuc-nang/module-button';
import {
  applicationOptionsFromData,
  authOrganizeNodesFromData,
  buildAuthAllPayload,
} from '../../src/app/to-chuc/ung-dung/ApplicationOrganizeAuth';
import { validateAuthOrganizeWrite } from '../../src/lib/auth-organize-submit';
import { validateModuleButtonSubmit } from '../../src/lib/module-submit';
import {
  buildDataItems,
  ClientsDataConflictError,
  normalizeMenuRows,
} from '../../src/lib/clients-data';

/**
 * dot-2597 review100 slice1 (A014/A111/A113/A403/A020): '*' là
 * wildcard OrganizeId do AuthAll ghi, không phải Id ứng dụng/nút/
 * menu — nhưng validator BFF auth-organize chỉ chặn '*' ở orgList,
 * keyValue='*' vẫn qua (ModuleButton orgList=[]/AuthCancelAll ở
 * domain xóa theo ItemId không kiểm tra tồn tại); builder AuthAll
 * UI nhận 'a,b'/'a b'/'*' trong khi builder Update đã chặn từ
 * dot-2590; parser options ứng dụng/menu/nút ép id số và nhận
 * '*'/phẩy/khoảng trắng thành bản ghi chọn được rồi lưu mới vỡ;
 * validator form nút nhận ModuleId/keyValue '*'/phẩy (nút mồ côi
 * wildcard); menu A020 nhận id '*'/chứa khoảng trắng và dataItems
 * nhận type trắng thành khóa '' lặng. Nay fail-closed đồng nhất
 * mọi lớp, giữ nguyên id hợp lệ + parentId rỗng orphan + type
 * trailing-space thật của từ điển.
 */
const longId = 'x'.repeat(201);

describe('dot2597 A014/A113 validator: keyValue wildcard/hỏng bị chặn', () => {
  it.each([
    'Application_UpdateAuthOrganizeList',
    'ModuleButton_UpdateAuthOrganizeList',
    'Application_AuthAllOrganize',
    'Application_AuthCancelAllOrganize',
    'ModuleButton_AuthAllOrganize',
    'ModuleButton_AuthCancelAllOrganize',
  ])('%s keyValue=* không qua BFF', (action) => {
    const payload: Record<string, unknown> = { keyValue: '*', orgList: ['org-1'] };
    expect(validateAuthOrganizeWrite(action, payload)).not.toBeNull();
  });

  it('keyValue hợp lệ vẫn qua, orgList [] tường minh ModuleButton giữ nghĩa xóa hết', () => {
    expect(
      validateAuthOrganizeWrite('Application_UpdateAuthOrganizeList', {
        keyValue: 'app-1',
        orgList: ['org-1'],
      }),
    ).toBeNull();
    expect(
      validateAuthOrganizeWrite('ModuleButton_UpdateAuthOrganizeList', {
        keyValue: 'btn-1',
        orgList: [],
      }),
    ).toBeNull();
  });
});

describe('dot2597 A014 UI: builder AuthAll + parser options cùng chuẩn Id', () => {
  it('buildAuthAllPayload chặn */phẩy/khoảng trắng/quá dài như builder Update', () => {
    for (const bad of ['*', 'a,b', 'a b', longId]) {
      expect(buildAuthAllPayload(bad, true)).toBeNull();
      expect(buildAuthAllPayload(bad, false)).toBeNull();
    }
    expect(buildAuthAllPayload(' app-1 ', true)).toEqual({
      action: 'Application_AuthAllOrganize',
      keyValue: 'app-1',
    });
  });

  it('applicationOptionsFromData không chào id */phẩy/số, tên số không thành tên giả', () => {
    const parsed = applicationOptionsFromData({
      rows: [
        { Id: 'app-1', Name: 'HIS' },
        { Id: '*', Name: 'Wildcard' },
        { Id: 'a,b', Name: 'Phẩy' },
        { Id: 123, Name: 'Số' },
        { Id: 'app-2', Name: 42 },
      ],
      total: 5,
    });
    expect(parsed.options).toEqual([
      { id: 'app-1', name: 'HIS' },
      { id: 'app-2', name: 'app-2' },
    ]);
  });

  it('parser node cơ sở chặn id quá 200 (BFF cap dot-2590) thay vì chọn rồi lưu vỡ', () => {
    expect(() =>
      authOrganizeNodesFromData([
        { id: longId, text: 'Cơ sở', value: 'CS', parentId: null, showcheck: true, checkstate: 0, hasChildren: false },
      ]),
    ).toThrow();
  });
});

describe('dot2597 A111/A403 module-button parser + caller', () => {
  it('moduleOptionsFromRows chặn id */phẩy/số và parentId hỏng', () => {
    for (const row of [
      { id: '*', text: 'Menu', value: '*', parentId: null },
      { id: 'a,b', text: 'Menu', value: 'a,b', parentId: null },
      { id: 7, text: 'Menu', value: 7, parentId: null },
      { id: 'm1', text: 'Menu', value: 'm1', parentId: '*' },
      { id: longId, text: 'Menu', value: longId, parentId: null },
    ]) {
      expect(() => moduleOptionsFromRows([row])).toThrow();
    }
    expect(
      moduleOptionsFromRows([{ id: 'm1', text: 'Menu', value: 'm1', parentId: null }]),
    ).toEqual([{ id: 'm1', name: 'Menu', parentId: null }]);
  });

  it('buttonRowsFromPaged chặn Id nút */số (không sửa/xóa/ủy quyền nhầm wildcard)', () => {
    const paged = (id: unknown) => ({
      rows: [{ Id: id, ModuleId: 'm1', Name: 'Nút', Code: 'btn', zt: '1' }],
      total: 1,
      page: 1,
      records: 1,
    });
    expect(() => buttonRowsFromPaged(paged('*'), 'm1')).toThrow();
    expect(() => buttonRowsFromPaged(paged(9), 'm1')).toThrow();
    expect(buttonRowsFromPaged(paged('btn-1'), 'm1')[0].id).toBe('btn-1');
  });

  it('orgSelectionFromRows chặn id cơ sở quá 200 như cap BFF', () => {
    expect(() =>
      orgSelectionFromRows([
        { id: longId, text: 'Cơ sở', value: 'CS', parentId: null, showcheck: true, checkstate: 1, hasChildren: false },
      ]),
    ).toThrow();
  });

  it('caller ghi chặn keyValue/moduleId hỏng trước fetch (0 POST)', async () => {
    const fetchFn = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, data: { message: 'ok' } }),
    })) as unknown as ModuleButtonFetch;
    await expect(authAllButtonOrgs(fetchFn, '*', false, [{ id: 'org-1', name: 'CS', code: '' }])).rejects.toThrow();
    await expect(
      saveButtonOrgs(fetchFn, 'a,b', [{ id: 'org-1', name: 'CS', code: '' }], []),
    ).rejects.toThrow();
    await expect(
      submitButton(fetchFn, '*', null, {
        name: 'Nút', code: 'btn', urlAddress: '', px: '', zt: true, description: '',
      }),
    ).rejects.toThrow();
    expect(fetchFn).not.toHaveBeenCalled();
  });
});

describe('dot2597 A403 validator form nút: ModuleId/keyValue chuẩn Id', () => {
  const create = (moduleId: string) => ({
    entity: { ModuleId: moduleId, Name: 'Nút', Code: 'btn', zt: 'true' },
  });
  it('ModuleId */phẩy/khoảng trắng/quá dài bị chặn, hợp lệ qua', () => {
    for (const bad of ['*', 'a,b', 'a b', longId]) {
      expect(validateModuleButtonSubmit(create(bad))).not.toBeNull();
    }
    expect(validateModuleButtonSubmit(create('m1'))).toBeNull();
  });

  it('keyValue sửa */phẩy bị chặn', () => {
    for (const bad of ['*', 'a,b']) {
      expect(
        validateModuleButtonSubmit({ keyValue: bad, entity: { Name: 'Nút' } }),
      ).not.toBeNull();
    }
    expect(
      validateModuleButtonSubmit({ keyValue: 'btn-1', entity: { Name: 'Nút' } }),
    ).toBeNull();
  });
});

describe('dot2597 A020 clients-data: id menu + khóa từ điển fail-closed', () => {
  const row = (over: Record<string, unknown>) => ({
    id: 'm1', organizeId: null, parentId: null, name: 'Menu', enName: null,
    code: null, appId: null, icon: null, urlAddress: null, target: null,
    px: 1, description: null, zt: '1', ...over,
  });

  it('id menu */phẩy/khoảng trắng/quá dài và parentId hỏng ném conflict', () => {
    for (const over of [
      { id: '*' }, { id: 'a,b' }, { id: 'a b' }, { id: ' m1 ' },
      { id: longId }, { parentId: '*' }, { parentId: 'a,b' },
    ]) {
      expect(() => normalizeMenuRows([row(over)] as never)).toThrow(
        ClientsDataConflictError,
      );
    }
  });

  it('parentId rỗng vẫn orphan như gốc, id hợp lệ giữ nguyên', () => {
    const rows = normalizeMenuRows([
      row({ id: 'root' }),
      row({ id: 'orphan', parentId: '', px: 2 }),
    ] as never);
    expect(rows.map((r) => r.id)).toEqual(['root', 'orphan']);
  });

  it('dataItems type/code trắng ném conflict, type trailing-space thật giữ nguyên', () => {
    expect(() => buildDataItems([{ type: '  ', items: [] }])).toThrow(
      ClientsDataConflictError,
    );
    expect(() =>
      buildDataItems([{ type: 'T', items: [{ name: 'Mục', code: ' ', zt: '1' }] }]),
    ).toThrow(ClientsDataConflictError);
    expect(
      buildDataItems([
        { type: 'YB_DLBM ', items: [{ name: 'Mục', code: '001', zt: '1' }] },
      ]),
    ).toEqual({ 'YB_DLBM ': { '001': 'Mục' } });
  });
});
