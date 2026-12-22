import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  csvForSelection,
  fetchRelation,
  fetchStaffOptions,
  needsClearConfirm,
  RELATION_SPECS,
  saveRelation,
  selectionFromRows,
  staffOptionsFromPaged,
  type StaffRelationsFetch,
} from '@/app/to-chuc/nhan-vien/staff-relations';

/**
 * dot-2402 (review vòng 9, A205/A206/A209/A214/A218/A219/A220/A221):
 * quan hệ nhân viên — Vị trí / Khu bệnh / Phòng khám.
 * Gốc Web MVC Staff/Index.cshtml: 3 nút btn_dutys/btn_wards/btn_consult
 * (chưa chọn dòng -> "Vui lòng chọn một bản ghi") mở modal
 * Duties/WardInfo/ConsultInfo?keyValue=Id (consult kèm
 * ksCode=DepartmentCode của dòng). Mỗi modal treeview checkbox:
 * - Duties: /Duty/GetDutyList {staffId} Node id=Duty.Id, text=Name,
 *   value=Code, checkstate=Count Sys_StaffDuty -> POST
 *   /Staff/UpdateStaffDuty?keyValue {dutyList: csv id}.
 * - WardInfo: /Staff/GetWardInfo {staffId} Node id=value=bqCode,
 *   text=bqmc, checkstate=Count Sys_StaffWard (nhân viên sai/
 *   OrganizeId rỗng -> []) -> UpdateStaffWard {wardList: csv bqCode},
 *   rỗng = xóa hết liên kết.
 * - ConsultInfo: /Staff/GetConsultInfo {staffId, ksCode} Node
 *   id=value=zsCode, text=zsmc, checkstate=Count Sys_StaffConsult
 *   -> UpdateStaffConsult {zsCode: csv} (service gốc lưu csv vào 1
 *   dòng Sys_StaffConsult).
 * HOSP.API BaseController Duty_GetDutyList + Staff_GetWardInfo/
 * UpdateStaffWard/GetConsultInfo/UpdateStaffConsult/UpdateStaffDuty
 * và allowlist BFF đã có, nhưng Next chưa có UI caller độc lập
 * (duty chỉ chọn kèm form sửa Staff) — PARTIAL BFF-only.
 * Test mock fetch/fixture thuần — không login, không ghi DB thật.
 */

const nodeRow = (
  id: string,
  text: string,
  value: string,
  checkstate: unknown,
) => ({
  id,
  text,
  value,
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
  return fn as unknown as StaffRelationsFetch & ReturnType<typeof vi.fn>;
}

describe('dot-2402 selectionFromRows (Node gốc 3 modal)', () => {
  it('ward/consult: id=value=mã, checkstate>0 đang liên kết, giữ thứ tự', () => {
    const out = selectionFromRows(
      [nodeRow('BQ01', 'Khu A', 'BQ01', 1), nodeRow('BQ02', 'Khu B', 'BQ02', 0)],
      'ward',
    );
    expect(out.options).toEqual([
      { code: 'BQ01', name: 'Khu A', sub: '' },
      { code: 'BQ02', name: 'Khu B', sub: '' },
    ]);
    expect(out.selected).toEqual(['BQ01']);
  });

  it('duty: id=Duty.Id gửi đi, value=Code chỉ hiển thị phụ (không lệch id)', () => {
    const out = selectionFromRows(
      [nodeRow('guid-1', 'Bác sĩ', 'BS', 2), nodeRow('guid-2', 'Điều dưỡng', 'DD', 0)],
      'duty',
    );
    expect(out.options).toEqual([
      { code: 'guid-1', name: 'Bác sĩ', sub: 'BS' },
      { code: 'guid-2', name: 'Điều dưỡng', sub: 'DD' },
    ]);
    expect(out.selected).toEqual(['guid-1']);
  });

  it('trùng mã gộp 1 option, selected OR checkstate mọi dòng trùng', () => {
    const out = selectionFromRows(
      [nodeRow('ZS01', 'Phòng khám 1', 'ZS01', 0), nodeRow(' ZS01 ', 'Trùng', 'ZS01', '1')],
      'consult',
    );
    expect(out.options).toEqual([{ code: 'ZS01', name: 'Phòng khám 1', sub: '' }]);
    expect(out.selected).toEqual(['ZS01']);
  });

  it('mảng rỗng hợp lệ như gốc (nhân viên sai / chưa có dữ liệu hiệu lực)', () => {
    expect(selectionFromRows([], 'ward')).toEqual({ options: [], selected: [] });
  });

  it('fail-closed: data hỏng không thành rỗng giả (lưu rỗng xóa liên kết thật)', () => {
    for (const bad of [
      null,
      {},
      'x',
      [null],
      [nodeRow('', 'Khu A', '', 0)],
      [nodeRow('BQ01', '', 'BQ01', 0)],
      [nodeRow('BQ01', 'Khu A', 'BQ02', 0)], // ward value lệch id
      [nodeRow('BQ01', 'Khu A', 'BQ01', -1)],
      [nodeRow('BQ01', 'Khu A', 'BQ01', 0.5)],
      [nodeRow('BQ01', 'Khu A', 'BQ01', '1e0')],
      [nodeRow('BQ01', 'Khu A', 'BQ01', true)],
      [{ id: 'BQ01', text: 'Khu A', value: 'BQ01' }], // thiếu checkstate
    ]) {
      expect(() => selectionFromRows(bad, 'ward')).toThrow(/không đúng định dạng/);
    }
  });
});

describe('dot-2402 staffOptionsFromPaged (Staff_GetGridJson)', () => {
  it('Id/gh/Name/DepartmentCode, trùng Id giữ dòng đầu, records=tổng bản ghi (dot-2408: total=tổng trang)', () => {
    const out = staffOptionsFromPaged({
      rows: [
        { Id: 's1', gh: '0001', Name: 'Nguyễn Văn A', DepartmentCode: 'K01', DepartmentName: 'Khoa Nội' },
        { Id: 's1', gh: '0001', Name: 'Trùng', DepartmentCode: 'K02' },
        { Id: 's2', gh: '0002', Name: '', DepartmentCode: null },
      ],
      total: 1,
      page: 1,
      records: 7,
    });
    expect(out.records).toBe(7);
    expect(out.options).toEqual([
      { id: 's1', gh: '0001', name: 'Nguyễn Văn A', departmentCode: 'K01', departmentName: 'Khoa Nội' },
      { id: 's2', gh: '0002', name: '0002', departmentCode: '', departmentName: '' },
    ]);
  });

  it('fail-closed: paged hỏng / dòng thiếu Id / records-total-page hỏng', () => {
    for (const bad of [
      null,
      [],
      { rows: 'x', total: 0, page: 1, records: 0 },
      { rows: [{ Name: 'Không Id' }], total: 1, page: 1, records: 1 },
      { rows: [], total: -1, page: 1, records: 0 },
      { rows: [], total: 1.5, page: 1, records: 0 },
      { rows: [{ Id: 's1' }], total: 0, page: 1, records: 1 },
      { rows: [{ Id: 's1' }], total: 1, page: 1, records: 0 },
    ]) {
      expect(() => staffOptionsFromPaged(bad)).toThrow(/không đúng định dạng/);
    }
  });
});

describe('dot-2402 csv + clear-confirm', () => {
  it('csv theo thứ tự hiển thị, bỏ mã lạ/trùng, rỗng = "" xóa hết như gốc', () => {
    const options = [
      { code: 'A', name: 'a', sub: '' },
      { code: 'B', name: 'b', sub: '' },
      { code: 'C', name: 'c', sub: '' },
    ];
    expect(csvForSelection(options, ['C', 'A', 'A', 'X', ' '])).toBe('A,C');
    expect(csvForSelection(options, [])).toBe('');
  });

  it('bỏ hết liên kết đang có mới hỏi xác nhận', () => {
    expect(needsClearConfirm(['A'], [])).toBe(true);
    expect(needsClearConfirm([], [])).toBe(false);
    expect(needsClearConfirm(['A'], ['B'])).toBe(false);
  });
});

describe('dot-2402 fetch/save đúng contract gốc qua BFF /api/base', () => {
  it('spec 3 quan hệ đúng action/field gốc', () => {
    expect(RELATION_SPECS.duty).toMatchObject({
      readAction: 'Duty_GetDutyList',
      writeAction: 'Staff_UpdateStaffDuty',
      listField: 'dutyList',
    });
    expect(RELATION_SPECS.ward).toMatchObject({
      readAction: 'Staff_GetWardInfo',
      writeAction: 'Staff_UpdateStaffWard',
      listField: 'wardList',
    });
    expect(RELATION_SPECS.consult).toMatchObject({
      readAction: 'Staff_GetConsultInfo',
      writeAction: 'Staff_UpdateStaffConsult',
      listField: 'zsCode',
    });
  });

  it('fetchStaffOptions: Staff_GetGridJson page=1 rows=500 + keyword khi có', async () => {
    const fn = mockFetch({
      ok: true,
      data: { rows: [], total: 0, page: 1, records: 0 },
    });
    await fetchStaffOptions(fn, '  nguyễn ');
    expect(String(fn.mock.calls[0][0])).toContain('action=Staff_GetGridJson');
    expect(String(fn.mock.calls[0][0])).toContain('page=1');
    expect(String(fn.mock.calls[0][0])).toContain('rows=500');
    expect(String(fn.mock.calls[0][0])).toContain('keyword=nguy');
  });

  it('fetchRelation consult gửi staffId + ksCode=DepartmentCode như btn_consult', async () => {
    const fn = mockFetch({
      ok: true,
      data: [nodeRow('ZS01', 'Phòng khám 1', 'ZS01', 1)],
    });
    const out = await fetchRelation(fn, 'consult', {
      id: 's1',
      departmentCode: 'K01',
    });
    const url = String(fn.mock.calls[0][0]);
    expect(url).toContain('action=Staff_GetConsultInfo');
    expect(url).toContain('staffId=s1');
    expect(url).toContain('ksCode=K01');
    expect(out.selected).toEqual(['ZS01']);
  });

  it('fetchRelation duty/ward chỉ staffId, không ksCode', async () => {
    for (const kind of ['duty', 'ward'] as const) {
      const fn = mockFetch({ ok: true, data: [] });
      await fetchRelation(fn, kind, { id: 's1', departmentCode: 'K01' });
      const url = String(fn.mock.calls[0][0]);
      expect(url).toContain(`action=${RELATION_SPECS[kind].readAction}`);
      expect(url).toContain('staffId=s1');
      expect(url).not.toContain('ksCode');
    }
  });

  it('saveRelation POST keyValue + csv đúng field từng quan hệ, rỗng gửi ""', async () => {
    const options = [
      { code: 'BQ01', name: 'Khu A', sub: '' },
      { code: 'BQ02', name: 'Khu B', sub: '' },
    ];
    const fn = mockFetch({ ok: true, data: { message: 'Thao tác thành công.' } });
    const csv = await saveRelation(fn, 'ward', 's1', options, ['BQ02']);
    expect(csv).toBe('BQ02');
    const init = fn.mock.calls[0][1] as { method: string; body: string };
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({
      action: 'Staff_UpdateStaffWard',
      keyValue: 's1',
      wardList: 'BQ02',
    });

    const fn2 = mockFetch({ ok: true, data: {} });
    await saveRelation(fn2, 'consult', 's1', options, []);
    expect(JSON.parse((fn2.mock.calls[0][1] as { body: string }).body)).toEqual({
      action: 'Staff_UpdateStaffConsult',
      keyValue: 's1',
      zsCode: '',
    });
  });

  it('chưa chọn nhân viên: không gọi fetch, lỗi đúng message gốc', async () => {
    const fn = mockFetch({ ok: true, data: [] });
    await expect(
      fetchRelation(fn, 'ward', { id: ' ', departmentCode: '' }),
    ).rejects.toThrow('Vui lòng chọn một bản ghi');
    await expect(saveRelation(fn, 'duty', '', [], [])).rejects.toThrow(
      'Vui lòng chọn một bản ghi',
    );
    expect(fn).not.toHaveBeenCalled();
  });

  it('lỗi BFF ném nguyên văn, không nuốt thành rỗng/thành công giả', async () => {
    const fn = mockFetch(
      { ok: false, error: 'Thao tác thất bại,Thông tin nhân viên không đúng' },
      false,
      400,
    );
    await expect(
      fetchRelation(fn, 'ward', { id: 's1', departmentCode: '' }),
    ).rejects.toThrow('Thao tác thất bại,Thông tin nhân viên không đúng');
  });
});

describe('dot-2402 trang nhan-vien gắn panel quan hệ, config CRUD cũ giữ nguyên', () => {
  const appDir = join(process.cwd(), 'src');
  const page = readFileSync(join(appDir, 'app/to-chuc/nhan-vien/page.tsx'), 'utf8');
  const client = readFileSync(
    join(appDir, 'app/to-chuc/nhan-vien/StaffRelationsClient.tsx'),
    'utf8',
  );

  it('page render StaffRelationsClient, giữ listAction/form/submit gốc', () => {
    expect(page).toContain('<StaffRelationsClient />');
    expect(page).toContain("listAction: 'Staff_GetGridJson'");
    expect(page).toContain("formAction: 'Staff_GetFormJson'");
    expect(page).toContain("submitAction: 'Staff_SubmitForm'");
    expect(page).toContain('staffDutyList: true');
  });

  it('client đủ 3 mục gốc + khóa lưu khi rỗng/chưa nạp + xác nhận xóa hết', () => {
    for (const label of ['Vị trí nhân viên', 'Thông tin khu bệnh', 'Thông tin phòng khám']) {
      expect(client).toContain(label);
    }
    expect(client).toContain('needsClearConfirm');
    expect(client).toContain('options.length > 0');
    expect(client).toContain('Vui lòng chọn một bản ghi');
  });
});
