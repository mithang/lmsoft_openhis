import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  deptOptionsFromRows,
  fetchDepartments,
  fetchDeptWards,
  needsClearConfirm,
  saveDeptWards,
  wardListCsv,
  wardSelectionFromRows,
  type DeptWardFetch,
} from '@/app/to-chuc/khoa-phong/dept-ward';

/**
 * dot-2392 (review vòng 3, A058/A060/A062): quan hệ khoa–khu bệnh.
 * Gốc Web MVC: Department/Index btn_wards (chọn 1 dòng khoa, chưa chọn
 * -> "Vui lòng chọn một bản ghi") mở modal WardInfo?keyValue=Id;
 * WardInfo.cshtml treeview checkbox nạp /Department/GetWardInfo
 * {departmentId} (Node id=value=bqCode, text=bqmc,
 * checkstate=Count quan hệ Sys_DepartmentWardRelation), submit POST
 * /Department/UpdateDeptWard?keyValue=Id {wardList:
 * String(getCheckedNodes())} — csv bqCode, rỗng = xóa hết liên kết.
 * HOSP.API BaseController Department_GetWardInfo/UpdateDeptWard +
 * allowlist BFF đã có nhưng Next chưa có UI caller (PARTIAL BFF-only).
 * Test mock fetch/fixture thuần — không login, không ghi DB thật.
 */

const wardRow = (code: string, name: string, checkstate: unknown) => ({
  id: code,
  text: name,
  value: code,
  parentId: null,
  isexpand: true,
  complete: true,
  showcheck: true,
  checkstate,
  hasChildren: false,
});

function mockFetch(body: unknown, ok = true, status = 200) {
  const fn = vi.fn(async () => ({
    ok,
    status,
    json: async () => body,
  }));
  return fn as unknown as DeptWardFetch & ReturnType<typeof vi.fn>;
}

describe('dot-2392 wardSelectionFromRows (A058 GetWardInfo)', () => {
  it('checkstate>0 là đang liên kết, giữ thứ tự gốc, tên = text', () => {
    const out = wardSelectionFromRows([
      wardRow('BQ01', 'Khu A', 1),
      wardRow('BQ02', 'Khu B', 0),
      wardRow('BQ03', 'Khu C', 2),
    ]);
    expect(out.options).toEqual([
      { code: 'BQ01', name: 'Khu A' },
      { code: 'BQ02', name: 'Khu B' },
      { code: 'BQ03', name: 'Khu C' },
    ]);
    expect(out.selected).toEqual(['BQ01', 'BQ03']);
  });

  it('trùng mã: 1 option, selected OR checkstate mọi dòng trùng', () => {
    const out = wardSelectionFromRows([
      wardRow('BQ01', 'Khu A', 0),
      wardRow(' BQ01 ', 'Khu A (trùng)', 1),
    ]);
    expect(out.options).toEqual([{ code: 'BQ01', name: 'Khu A' }]);
    expect(out.selected).toEqual(['BQ01']);
  });

  it('mảng rỗng hợp lệ (khoa không tồn tại / tổ chức chưa có khu như gốc trả [])', () => {
    expect(wardSelectionFromRows([])).toEqual({ options: [], selected: [] });
  });

  it('fail-closed: data hỏng không thành rỗng giả (lưu rỗng sẽ xóa hết liên kết)', () => {
    for (const bad of [
      null,
      undefined,
      {},
      'BQ01',
      [null],
      [{ text: 'Khu A', checkstate: 1 }],
      [{ id: 'BQ01', checkstate: 1 }],
      [{ id: '  ', text: 'Khu A', checkstate: 0 }],
      [wardRow('BQ01', 'Khu A', 'x')],
      [wardRow('BQ01', 'Khu A', -1)],
      [wardRow('BQ01', 'Khu A', 0.5)],
      [wardRow('BQ01', 'Khu A', true)],
      [{ ...wardRow('BQ01', 'Khu A', 1), value: 'BQ99' }],
    ]) {
      expect(() => wardSelectionFromRows(bad)).toThrow();
    }
  });
});

describe('dot-2392 deptOptionsFromRows (chọn khoa như btn_wards gốc)', () => {
  // dot-2425 (review vòng 25) đổi nguồn sang lưới gốc
  // Department_GetTreeGridJson (gồm khoa zt='0', nhãn kèm mã) thay
  // GetTreeSelectJson chỉ khoa hiệu lực — chi tiết ở test dot2425.
  it('rows TreeRow Id/Name/Code/zt của GetTreeGridJson, dedupe', () => {
    expect(
      deptOptionsFromRows({
        rows: [
          { Id: 'dept-1', Name: 'Khoa Nội', Code: 'KN01', zt: '1', id: 'dept-1' },
          { Id: 'dept-2', Name: 'Khoa Ngoại', Code: 'KNG01', zt: '1', id: 'dept-2' },
          { Id: 'dept-1', Name: 'Khoa Nội trùng', Code: 'KN99', zt: '1', id: 'dept-1' },
        ],
        total: 3,
        page: 1,
        records: 3,
      }),
    ).toEqual([
      { id: 'dept-1', name: 'Khoa Nội (KN01)' },
      { id: 'dept-2', name: 'Khoa Ngoại (KNG01)' },
    ]);
  });

  it('thiếu tên vẫn chọn được theo Id (dòng gốc tên trống vẫn có Id), data hỏng thì ném', () => {
    expect(
      deptOptionsFromRows({
        rows: [{ Id: 'dept-9', Name: '', Code: '', zt: '1', id: 'dept-9' }],
        total: 1,
        page: 1,
        records: 1,
      }),
    ).toEqual([{ id: 'dept-9', name: 'dept-9' }]);
    expect(() => deptOptionsFromRows(null)).toThrow();
    expect(() =>
      deptOptionsFromRows({
        rows: [{ Name: 'Khoa Nội' }],
        total: 1,
        page: 1,
        records: 1,
      }),
    ).toThrow();
  });
});

describe('dot-2392 wardListCsv + needsClearConfirm (A060 UpdateDeptWard)', () => {
  const options = [
    { code: 'BQ01', name: 'Khu A' },
    { code: 'BQ02', name: 'Khu B' },
    { code: 'BQ03', name: 'Khu C' },
  ];

  it('csv theo thứ tự option như getCheckedNodes quét DOM, bỏ mã lạ/trùng', () => {
    expect(wardListCsv(options, ['BQ03', 'BQ01', 'BQ03', 'XX'])).toBe('BQ01,BQ03');
    expect(wardListCsv(options, [])).toBe('');
  });

  it('xác nhận khi bỏ hết liên kết đang có, không hỏi khi chưa từng có', () => {
    expect(needsClearConfirm(['BQ01'], [])).toBe(true);
    expect(needsClearConfirm([], [])).toBe(false);
    expect(needsClearConfirm(['BQ01'], ['BQ02'])).toBe(false);
  });
});

describe('dot-2392 fetch/save qua BFF /api/base (mock, không DB thật)', () => {
  it('fetchDepartments gọi Department_GetTreeGridJson như lưới gốc (dot-2425)', async () => {
    const fn = mockFetch({
      ok: true,
      data: {
        rows: [{ Id: 'dept-1', Name: 'Khoa Nội', Code: 'KN01', zt: '1', id: 'dept-1' }],
        total: 1,
        page: 1,
        records: 1,
      },
    });
    await expect(fetchDepartments(fn)).resolves.toEqual([
      { id: 'dept-1', name: 'Khoa Nội (KN01)' },
    ]);
    const url = String(fn.mock.calls[0][0]);
    expect(url).toContain('action=Department_GetTreeGridJson');
  });

  it('fetchDeptWards gọi Department_GetWardInfo với departmentId của khoa đã chọn', async () => {
    const fn = mockFetch({
      ok: true,
      data: [wardRow('BQ01', 'Khu A', 1), wardRow('BQ02', 'Khu B', 0)],
    });
    await expect(fetchDeptWards(fn, 'dept-1')).resolves.toEqual({
      options: [
        { code: 'BQ01', name: 'Khu A' },
        { code: 'BQ02', name: 'Khu B' },
      ],
      selected: ['BQ01'],
    });
    const url = String(fn.mock.calls[0][0]);
    expect(url).toContain('action=Department_GetWardInfo');
    expect(url).toContain('departmentId=dept-1');
  });

  it('fetchDeptWards: BFF lỗi / data không phải mảng -> ném, không rỗng giả', async () => {
    await expect(
      fetchDeptWards(mockFetch({ ok: false, error: 'Lỗi upstream' }, false, 502), 'dept-1'),
    ).rejects.toThrow('Lỗi upstream');
    await expect(
      fetchDeptWards(mockFetch({ ok: true, data: null }), 'dept-1'),
    ).rejects.toThrow();
    const fn = mockFetch({ ok: true, data: [] });
    await expect(fetchDeptWards(fn, '  ')).rejects.toThrow();
    expect(fn).not.toHaveBeenCalled();
  });

  it('saveDeptWards POST Department_UpdateDeptWard {keyValue, wardList csv}', async () => {
    const fn = mockFetch({ ok: true, data: 'Thao tác thành công.' });
    const options = [
      { code: 'BQ01', name: 'Khu A' },
      { code: 'BQ02', name: 'Khu B' },
      { code: 'BQ03', name: 'Khu C' },
    ];
    await expect(saveDeptWards(fn, 'dept-1', options, ['BQ03', 'BQ01'])).resolves.toBe(
      'BQ01,BQ03',
    );
    expect(fn.mock.calls[0][0]).toBe('/api/base');
    const init = fn.mock.calls[0][1] as { method: string; body: string };
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({
      action: 'Department_UpdateDeptWard',
      keyValue: 'dept-1',
      wardList: 'BQ01,BQ03',
    });
  });

  it('saveDeptWards bỏ chọn hết gửi wardList rỗng (xóa hết như gốc), lỗi BFF thì ném', async () => {
    const fn = mockFetch({ ok: true, data: 'Thao tác thành công.' });
    await expect(
      saveDeptWards(fn, 'dept-1', [{ code: 'BQ01', name: 'Khu A' }], []),
    ).resolves.toBe('');
    const init = fn.mock.calls[0][1] as { body: string };
    expect(JSON.parse(init.body).wardList).toBe('');

    await expect(
      saveDeptWards(
        mockFetch({ ok: false, error: 'Thao tác thất bại,Thông tin khoa không đúng' }, false, 502),
        'dept-x',
        [],
        [],
      ),
    ).rejects.toThrow('Thông tin khoa không đúng');

    const fn2 = mockFetch({ ok: true, data: null });
    await expect(saveDeptWards(fn2, '', [], [])).rejects.toThrow();
    expect(fn2).not.toHaveBeenCalled();
  });
});

describe('dot-2392 nối UI thật vào /to-chuc/khoa-phong (A062 WardInfo)', () => {
  const appRoot = join(__dirname, '..', '..');
  const page = readFileSync(
    join(appRoot, 'src/app/to-chuc/khoa-phong/page.tsx'),
    'utf8',
  );
  const client = readFileSync(
    join(appRoot, 'src/app/to-chuc/khoa-phong/DeptWardClient.tsx'),
    'utf8',
  );

  it('page render DeptWardClient, client có form chọn khoa + checkbox khu + lưu', () => {
    expect(page).toContain('DeptWardClient');
    expect(client).toContain('Thông tin khu bệnh');
    expect(client).toContain('fetchDeptWards');
    expect(client).toContain('saveDeptWards');
    expect(client).toContain('type="checkbox"');
  });
});
