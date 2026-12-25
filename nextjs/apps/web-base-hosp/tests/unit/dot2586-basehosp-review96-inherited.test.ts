import { describe, expect, it, vi } from 'vitest';

/**
 * dot-2586 review96 slice2 (A373 Consult/Form + A403
 * ModuleButton/Form + A423 Project/Index + A424 Project/Form):
 * đối chiếu gốc .NET — Consult không có Form.cshtml (form thật là
 * ExpertForm/NormalForm), ModuleButton có Form.cshtml thật
 * (Name/Code required + placeholder nguyên văn, UrlAddress, px,
 * zt Hiệu lực, Description), Project không có .cshtml nào
 * (Index/Form kế thừa + ProjectType* đều thiếu view, trang Next
 * dựng theo ProjectController). Defect còn lại ở base:
 * - A373 expertsFromRows trùng gh khác tên giữ tên đầu lặng lẽ
 *   (tick tạo phòng chuyên gia cho người hiển thị sai tên);
 *   initInfoFromRow ksCode rỗng tự điền khoa đang mở, che dữ
 *   liệu InitConsultInfo lẫn (gốc luôn echo ksCode).
 * - A403 px entity int? + form validator nguyên không âm nhưng
 *   row px thập phân/âm/quá int32 vẫn qua lưới/form, lưu nguyên
 *   trạng chắc chắn bị validator chặn; validateButtonForm nhận
 *   px quá int32 gửi entity chắc chắn hỏng deserialize.
 * - A423 projectsFromTree Ex1 p/c lệch parentId vẫn qua (gốc
 *   p=sjkmdm rỗng, c=con có cha) làm isRoot/lọc gốc sai;
 *   rootsFromSjdm trùng kmdm khác tên giữ dòng đầu lặng lẽ.
 * - A424 insertProjectMx gửi xmdm lạ/0/âm/quá int32 chờ BFF
 *   400 (updateProjectMx đã ép dot-2584, insert chưa);
 *   candidatesFromRows sfxmcode/sfxmCode lệch nhau chọn lặng
 *   dạng đầu (id hai casing lệch đã ném từ trước).
 * Mock fetch thuần: không upstream, không ghi DB, không login.
 */
import {
  expertsFromRows,
  initInfoFromRow,
} from '@/app/he-thong/tu-van/consult';
import {
  buttonFormFromRow,
  buttonRowsFromPaged,
  validateButtonForm,
} from '@/app/to-chuc/nut-chuc-nang/module-button';
import {
  candidatesFromRows,
  insertProjectMx,
  projectsFromTree,
  rootsFromSjdm,
  type ProjectMxFetch,
} from '@/app/to-chuc/du-an/project-mx';

describe('dot2586 A373 Consult/Form (ExpertForm/NormalForm gốc)', () => {
  it('trùng gh cùng tên gộp 1, khác tên là dữ liệu hỏng -> ném', () => {
    expect(
      expertsFromRows([
        { id: 'BS01', value: 'BS01', text: 'Nguyen Van A', checkstate: 2 },
        { id: 'BS01', value: 'BS01', text: 'Nguyen Van A', checkstate: 2 },
      ]),
    ).toEqual([{ gh: 'BS01', name: 'Nguyen Van A' }]);
    expect(() =>
      expertsFromRows([
        { id: 'BS01', value: 'BS01', text: 'Nguyen Van A', checkstate: 2 },
        { id: 'BS01', value: 'BS01', text: 'Tran Van B', checkstate: 2 },
      ]),
    ).toThrow();
  });

  it('InitConsultInfo ksCode phải echo đúng khoa đang mở, rỗng -> ném', () => {
    const row = { orgId: 'org1', orgName: 'BV', ksCode: 'K01', ksmc: 'Khoa Noi' };
    expect(initInfoFromRow(row, 'K01')).toEqual(row);
    expect(() => initInfoFromRow({ ...row, ksCode: '' }, 'K01')).toThrow();
    expect(() => initInfoFromRow({ ...row, ksCode: null }, 'K01')).toThrow();
    expect(() => initInfoFromRow({ ...row, ksCode: 'K02' }, 'K01')).toThrow();
  });
});

describe('dot2586 A403 ModuleButton/Form (Form.cshtml gốc)', () => {
  const row = {
    Id: 'btn-1',
    ModuleId: 'mod-1',
    Name: 'Them',
    Code: 'add',
    UrlAddress: '',
    Description: '',
    px: 1,
    zt: '1',
    IsOpenToOrg: false,
    CreatorCode: '',
    CreateTime: '',
    LastModifierCode: '',
    LastModifyTime: '',
  };
  const paged = (px: unknown) => ({
    rows: [{ ...row, px }],
    total: 1,
    page: 1,
    records: 1,
  });

  it('row px phải nguyên không âm trong int32 như entity int? + validator form', () => {
    expect(buttonRowsFromPaged(paged(0), 'mod-1')[0].px).toBe(0);
    expect(buttonRowsFromPaged(paged(null), 'mod-1')[0].px).toBeNull();
    for (const px of [1.5, -1, 2147483648]) {
      expect(() => buttonRowsFromPaged(paged(px), 'mod-1')).toThrow();
      expect(() => buttonFormFromRow({ ...row, px }, 'mod-1', 'btn-1')).toThrow();
    }
  });

  it('validateButtonForm chặn px quá int32, giữ nguyên văn required gốc', () => {
    const base = {
      name: 'Them',
      code: 'add',
      urlAddress: '',
      px: '',
      zt: true,
      description: '',
    };
    expect(validateButtonForm({ ...base, px: '2147483647' })).toBeNull();
    expect(validateButtonForm({ ...base, px: '2147483648' })).toContain('Thứ tự');
    expect(validateButtonForm({ ...base, px: '99999999999999999999' })).toContain(
      'Thứ tự',
    );
  });
});

describe('dot2586 A423 Project/Index (cây TreeViewdata + getsjdm)', () => {
  const node = (id: string, parentId: unknown, ex1: unknown) => ({
    id,
    value: id,
    text: `${id}_Ten ${id}`,
    parentId,
    Ex1: ex1,
  });

  it('Ex1 p phải không cha, c phải có cha như producer gốc', () => {
    expect(projectsFromTree([node('GM01', null, 'p'), node('GM02', 'GM01', 'c')])).toHaveLength(2);
    expect(() => projectsFromTree([node('GM01', 'GM00', 'p')])).toThrow();
    expect(() => projectsFromTree([node('GM02', null, 'c')])).toThrow();
    expect(() => projectsFromTree([node('GM02', '', 'c')])).toThrow();
  });

  it('rootsFromSjdm trùng kmdm cùng tên gộp 1, khác tên -> ném', () => {
    expect(
      rootsFromSjdm([
        { Id: 'GM01', Name: 'Goi 1' },
        { Id: 'GM01', Name: 'Goi 1' },
      ]),
    ).toEqual([{ kmdm: 'GM01', name: 'Goi 1' }]);
    expect(() =>
      rootsFromSjdm([
        { Id: 'GM01', Name: 'Goi 1' },
        { Id: 'GM01', Name: 'Goi khac' },
      ]),
    ).toThrow();
  });
});

describe('dot2586 A424 Project/Form (InsertProjectMx + ứng viên)', () => {
  it('insertProjectMx ép xmdm id nguyên dương int32 trước khi gọi BFF', async () => {
    const fetchFn = vi.fn<ProjectMxFetch>(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, data: { message: 'ok' } }),
    }));
    for (const xmdm of ['abc', '0', '-1', '1.5', '2147483648', '']) {
      await expect(insertProjectMx(fetchFn, 'GM01', xmdm)).rejects.toThrow();
    }
    expect(fetchFn).not.toHaveBeenCalled();
    await insertProjectMx(fetchFn, 'GM01', ' 0201 ');
    expect(fetchFn).toHaveBeenCalledTimes(1);
    const body = JSON.parse(String(fetchFn.mock.calls[0][1]?.body)) as Record<
      string,
      unknown
    >;
    expect(body).toEqual({
      action: 'Project_InsertProjectMx',
      kmdm: 'GM01',
      xmdm: '201',
    });
  });

  it('candidates sfxmcode/sfxmCode lệch nhau là hỏng -> ném', () => {
    expect(
      candidatesFromRows(
        [{ sfxmid: 201, sfxmcode: 'XM01', sfxmCode: 'XM01', sfxmmc: 'Sieu am' }],
        new Set(),
      ),
    ).toEqual([{ xmdm: '201', code: 'XM01', name: 'Sieu am' }]);
    expect(() =>
      candidatesFromRows(
        [{ sfxmid: 201, sfxmcode: 'XM01', sfxmCode: 'XM99', sfxmmc: 'Sieu am' }],
        new Set(),
      ),
    ).toThrow();
  });
});
