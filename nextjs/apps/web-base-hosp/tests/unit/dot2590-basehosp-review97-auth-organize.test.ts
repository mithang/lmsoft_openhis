import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import {
  orgSelectionFromRows,
  saveButtonOrgs,
  type ModuleButtonFetch,
} from '../../src/app/to-chuc/nut-chuc-nang/module-button';
import {
  authOrganizeNodesFromData,
  buildUpdateAuthOrganizePayload,
} from '../../src/app/to-chuc/ung-dung/ApplicationOrganizeAuth';
import { validateAuthOrganizeWrite } from '../../src/lib/auth-organize-submit';

/**
 * dot-2590 review97 slice3 (A014/A111/A113): validator BFF dot-2571
 * đã chặn vắng orgList/alias/audit, nhưng parser UI hai panel
 * Organizes còn yếu hơn validator: id '*' (wildcard AuthAll),
 * id chứa phẩy/khoảng trắng, checkstate quá safe-integer; saveButtonOrgs options rỗng
 * hoặc selected lạ bị bỏ lặng thành [] = xóa sạch ủy quyền;
 * buildUpdateAuthOrganizePayload nhận '*'/phẩy/trùng khác hoa
 * thường; page nut-chuc-nang chỉ đọc cờ isRoot trong session
 * (login trực tiếp thiếu cờ) nên root thật bị hiện "chỉ xem"
 * trong khi BFF enrich và cho ghi — UI IsRoot không trung thực.
 */
const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const node = (over: Record<string, unknown> = {}) => ({
  id: 'org-1',
  text: 'Bệnh viện A',
  value: 'BV01',
  parentId: null,
  showcheck: true,
  hasChildren: false,
  checkstate: 1,
  ...over,
});

describe('dot2590 A111 orgSelectionFromRows fail-closed như A117', () => {
  it('dòng hợp lệ qua; [] thật giữ nguyên', () => {
    expect(orgSelectionFromRows([node()])).toEqual({
      options: [{ id: 'org-1', name: 'Bệnh viện A', code: 'BV01' }],
      selected: ['org-1'],
    });
    expect(orgSelectionFromRows([])).toEqual({ options: [], selected: [] });
  });

  it("id '*'/phẩy/khoảng trắng/số, value sai kiểu, node lệch spec đều ném", () => {
    for (const bad of [
      node({ id: '*' }),
      node({ id: 'org-1,org-2' }),
      node({ id: 'org 1' }),
      node({ id: 123 }),
      node({ text: 5 }),
      node({ value: 5 }),
      node({ parentId: 'org-0' }),
      node({ showcheck: false }),
      node({ hasChildren: true }),
      node({ checkstate: Number.MAX_SAFE_INTEGER + 1 }),
      node({ checkstate: '99999999999999999999' }),
    ]) {
      expect(() => orgSelectionFromRows([bad])).toThrow();
    }
  });

  it('trùng id gộp một option, selected OR checkstate (tiền lệ dot2394)', () => {
    const merged = orgSelectionFromRows([
      node({ checkstate: 0 }),
      node({ checkstate: 2 }),
    ]);
    expect(merged.options).toHaveLength(1);
    expect(merged.selected).toEqual(['org-1']);
  });
});

describe('dot2590 A113 saveButtonOrgs không xóa ủy quyền mù', () => {
  const okFetch = () =>
    vi.fn<ModuleButtonFetch>(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, data: { result: { message: 'Thao tác thành công.' } } }),
    }));

  it('options rỗng (chưa nạp/không cơ sở) không POST [] xóa sạch', async () => {
    const fetchFn = okFetch();
    await expect(saveButtonOrgs(fetchFn, 'btn-1', [], [])).rejects.toThrow();
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('selected lạ ngoài options không bị bỏ lặng thành tập con/rỗng', async () => {
    const fetchFn = okFetch();
    const options = [{ id: 'org-1', name: 'A', code: 'BV01' }];
    await expect(
      saveButtonOrgs(fetchFn, 'btn-1', options, ['org-la']),
    ).rejects.toThrow();
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('[] tường minh với options đã nạp vẫn là xóa hết như gốc', async () => {
    const fetchFn = okFetch();
    const options = [{ id: 'org-1', name: 'A', code: 'BV01' }];
    await expect(saveButtonOrgs(fetchFn, 'btn-1', options, [])).resolves.toContain(
      'thành công',
    );
    const body = JSON.parse(String(fetchFn.mock.calls[0][1]?.body));
    expect(body).toEqual({
      action: 'ModuleButton_UpdateAuthOrganizeList',
      keyValue: 'btn-1',
      orgList: [],
    });
  });
});

describe('dot2590 A014 parser + payload fail-closed', () => {
  it("node id '*'/phẩy/khoảng trắng/số ném", () => {
    for (const bad of [
      node({ id: '*' }),
      node({ id: 'org-1,org-2' }),
      node({ id: 'org 1' }),
      node({ id: 123 }),
    ]) {
      expect(() => authOrganizeNodesFromData([bad])).toThrow();
    }
    expect(authOrganizeNodesFromData([node()])[0].checked).toBe(true);
  });

  it("payload nhận '*'/phẩy/khoảng trắng/khóa hỏng -> null; trùng khác hoa thường dedupe", () => {
    expect(buildUpdateAuthOrganizePayload('app-1', ['*'])).toBeNull();
    expect(buildUpdateAuthOrganizePayload('app-1', ['org-1,org-2'])).toBeNull();
    expect(buildUpdateAuthOrganizePayload('app-1', ['org 1'])).toBeNull();
    expect(buildUpdateAuthOrganizePayload('app 1', ['org-1'])).toBeNull();
    expect(buildUpdateAuthOrganizePayload('*', ['org-1'])).toBeNull();
    expect(
      buildUpdateAuthOrganizePayload('app-1', ['ORG-1', 'org-1', 'org-2']),
    ).toEqual({ keyValue: 'app-1', orgList: ['ORG-1', 'org-2'] });
  });
});

describe('dot2590 validator BFF: vắng list/alias/audit + cap', () => {
  it('vắng orgList chặn (không xóa lặng); [] tường minh ModuleButton qua', () => {
    expect(
      validateAuthOrganizeWrite('ModuleButton_UpdateAuthOrganizeList', {
        keyValue: 'btn-1',
      }),
    ).not.toBeNull();
    expect(
      validateAuthOrganizeWrite('ModuleButton_UpdateAuthOrganizeList', {
        keyValue: 'btn-1',
        orgList: [],
      }),
    ).toBeNull();
    expect(
      validateAuthOrganizeWrite('Application_UpdateAuthOrganizeList', {
        keyValue: 'app-1',
        orgList: [],
      }),
    ).not.toBeNull();
  });

  it('alias lệch chặn; audit/identity/entity bị cắt khỏi payload', () => {
    expect(
      validateAuthOrganizeWrite('ModuleButton_UpdateAuthOrganizeList', {
        keyValue: 'btn-1',
        id: 'btn-2',
        orgList: ['org-1'],
      }),
    ).not.toBeNull();
    const p: Record<string, unknown> = {
      keyValue: 'btn-1',
      orgList: ['org-1'],
      CreatorCode: 'gia-mao',
      CreateTime: '2020-01-01',
      ItemType: 1,
      ItemId: 'btn-khac',
      zt: '0',
      entity: { Id: 'btn-khac' },
      scopeOrganizeId: 'org-khac',
      isRoot: true,
    };
    expect(
      validateAuthOrganizeWrite('ModuleButton_UpdateAuthOrganizeList', p),
    ).toBeNull();
    expect(p).toEqual({ keyValue: 'btn-1', orgList: ['org-1'] });
  });

  it('keyValue quá dài / orgList csv quá nhiều phần tử chặn fail-closed', () => {
    expect(
      validateAuthOrganizeWrite('Application_UpdateAuthOrganizeList', {
        keyValue: 'a'.repeat(201),
        orgList: ['org-1'],
      }),
    ).not.toBeNull();
    const csv = Array.from({ length: 1001 }, (_, i) => `org-${i}`).join(',');
    expect(
      validateAuthOrganizeWrite('ModuleButton_UpdateAuthOrganizeList', {
        keyValue: 'btn-1',
        orgList: csv,
      }),
    ).not.toBeNull();
  });
});

describe('dot2590 UI IsRoot trung thực với BFF gate', () => {
  it('page enrich quyền như BFF (resolveRootAuthority), lỗi -> chưa xác minh, không khẳng định chỉ xem', () => {
    const page = read('src/app/to-chuc/nut-chuc-nang/page.tsx');
    expect(page).toContain('resolveRootAuthority');
    expect(page).toContain('authorityUnknown');
    expect(page).not.toContain('operator.isRoot === true');
    const client = read('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx');
    expect(client).toContain('authorityUnknown');
    expect(client).toContain('Chưa xác minh được quyền quản trị gốc');
  });
});
