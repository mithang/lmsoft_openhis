import { describe, expect, it, vi } from 'vitest';

/**
 * dot-2588 review97 slice1 (A373 Consult/Form kế thừa +
 * A403 ModuleButton/Form): Consult gốc không có Form.cshtml
 * (BaseController.Form() View() -> thiếu view; form thật
 * ExpertForm/NormalForm), ModuleButton có Form.cshtml thật
 * (Name/Code required + placeholder, UrlAddress, px, zt Hiệu
 * lực, Description; submit kèm ModuleId query). Defect ở base:
 * - A373 roomsFromRows không đối chiếu ksCode khoa đang chọn
 *   (phòng khoa khác hiện dưới khoa này), trùng zsId, xh âm,
 *   zt lạ vẫn qua; gh chuyên gia chứa dấu phẩy/khoảng trắng
 *   qua parser rồi csv expert tách thành người khác khi tạo;
 *   Code khoa chứa khoảng trắng qua parser nhưng BFF
 *   consult-submit chặn, thao tác chắc chắn lỗi.
 * - A403 validator BFF nhận px âm (UI/parser lưới dot-2586
 *   chặn px<0: ghi thẳng BFF tạo dòng làm lưới/form ném
 *   MALFORMED), khóa entity trùng khác hoa/thường lệch giá
 *   trị + keyValue/id lệch nhau mơ hồ theo thứ tự khóa
 *   (Ent/Key lấy một bên), entity kèm Id/IsOpenToOrg/trường
 *   lạ lọt nguyên tới API; schema row px âm/zt lạ/
 *   IsOpenToOrg sai kiểu (VO bool) vẫn qua BFF.
 * Mock thuần: không upstream, không ghi DB, không login.
 */
import {
  deptsFromRows,
  expertsFromRows,
  fetchRooms,
  roomsFromRows,
  type ConsultFetch,
} from '@/app/he-thong/tu-van/consult';
import { ModuleButtonFormSchema } from '@/lib/base-api';
import {
  validateModuleButtonSubmit,
  validateModuleSubmit,
} from '@/lib/module-submit';

const roomRow = (over: Record<string, unknown> = {}) => ({
  zsId: 'zs1',
  zsCode: 'K01zs1',
  zsmc: 'Khoa Noi Phong kham1',
  ksCode: 'K01',
  ys: null,
  xh: 1,
  CreatorCode: '000000',
  CreateTime: '2026-12-01 08:00:00',
  zt: '1',
  ...over,
});

describe('dot2588 A373 Consult/Form (ExpertForm/NormalForm gốc)', () => {
  it('phòng khám phải thuộc khoa đang chọn; trùng zsId/xh âm/zt lạ -> ném', () => {
    expect(roomsFromRows([roomRow()], 'K01')).toHaveLength(1);
    expect(() => roomsFromRows([roomRow({ ksCode: 'K02' })], 'K01')).toThrow(
      /không đúng định dạng/,
    );
    expect(() => roomsFromRows([roomRow({ ksCode: '' })], 'K01')).toThrow(
      /không đúng định dạng/,
    );
    expect(() => roomsFromRows([roomRow(), roomRow()], 'K01')).toThrow(
      /không đúng định dạng/,
    );
    expect(() => roomsFromRows([roomRow({ xh: -1 })], 'K01')).toThrow(
      /không đúng định dạng/,
    );
    expect(() => roomsFromRows([roomRow({ xh: 2147483648 })], 'K01')).toThrow(
      /không đúng định dạng/,
    );
    expect(() => roomsFromRows([roomRow({ zt: '2' })], 'K01')).toThrow(
      /không đúng định dạng/,
    );
  });

  it('fetchRooms đối chiếu ksCode đã hỏi, không hiện phòng khoa khác', async () => {
    const fn = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, data: [roomRow({ ksCode: 'K02' })] }),
    }));
    await expect(
      fetchRooms(fn as unknown as ConsultFetch, 'K01'),
    ).rejects.toThrow(/không đúng định dạng/);
  });

  it('gh chuyên gia chứa phẩy/khoảng trắng và Code khoa khoảng trắng -> ném', () => {
    const expert = (id: string) => ({
      id,
      value: id,
      text: 'BS Mot',
      checkstate: 1,
    });
    expect(expertsFromRows([expert('BS01')])).toEqual([
      { gh: 'BS01', name: 'BS Mot' },
    ]);
    expect(() => expertsFromRows([expert('BS01,BS02')])).toThrow(
      /không đúng định dạng/,
    );
    expect(() => expertsFromRows([expert('BS 01')])).toThrow(
      /không đúng định dạng/,
    );
    expect(deptsFromRows([{ Code: 'K01', Name: 'Khoa Noi' }])).toEqual([
      { code: 'K01', name: 'Khoa Noi' },
    ]);
    expect(() =>
      deptsFromRows([{ Code: 'K 01', Name: 'Khoa Noi' }]),
    ).toThrow(/không đúng định dạng/);
  });
});

const buttonPayload = (over: Record<string, unknown> = {}) => ({
  entity: {
    ModuleId: 'mod-1',
    Name: 'Them',
    Code: 'add',
    UrlAddress: '',
    px: 1,
    zt: 'true',
    Description: '',
    ...over,
  },
});

describe('dot2588 A403 ModuleButton/Form (Form.cshtml gốc)', () => {
  it('validator BFF chặn px âm như UI/parser lưới; px 0 hợp lệ', () => {
    expect(validateModuleButtonSubmit(buttonPayload({ px: 0 }))).toBeNull();
    expect(validateModuleButtonSubmit(buttonPayload({ px: -1 }))).toMatch(
      /Thứ tự/,
    );
    expect(validateModuleButtonSubmit(buttonPayload({ px: '-1' }))).toMatch(
      /Thứ tự/,
    );
    // Menu (Module) giữ nguyên int32, không đổi phạm vi slice này.
    expect(
      validateModuleSubmit({
        entity: { Name: 'Menu', Target: 'iframe', px: -1 },
      }),
    ).toBeNull();
  });

  it('khóa trùng khác hoa/thường lệch giá trị + keyValue/id lệch -> chặn', () => {
    expect(
      validateModuleButtonSubmit({
        entity: {
          ModuleId: 'mod-1',
          Name: 'Them',
          name: 'Xoa',
          Code: 'add',
        },
      }),
    ).toMatch(/Tên/);
    expect(
      validateModuleButtonSubmit({
        keyValue: 'btn-1',
        id: 'btn-2',
        entity: { ModuleId: 'mod-1', Name: 'Them', Code: 'add' },
      }),
    ).toMatch(/không hợp lệ/);
    expect(
      validateModuleButtonSubmit({
        entity: {
          ModuleId: 'mod-1',
          Name: 'Them',
          Code: 'add',
          px: 1,
          PX: 2,
        },
      }),
    ).toMatch(/Thứ tự/);
    expect(
      validateModuleButtonSubmit({
        entity: {
          ModuleId: 'mod-1',
          Name: 'Them',
          Code: 'add',
          zt: 'true',
          ZT: 'false',
        },
      }),
    ).toMatch(/Hiệu lực/);
  });

  it('entity chỉ giữ trường form gốc, cắt Id/IsOpenToOrg/trường lạ', () => {
    const payload = buttonPayload({
      Id: 'btn-gia',
      IsOpenToOrg: true,
      CreatorCode: 'gia-mao',
      Foo: 'bar',
    }) as { entity: Record<string, unknown> };
    expect(validateModuleButtonSubmit(payload)).toBeNull();
    expect(Object.keys(payload.entity).sort()).toEqual(
      ['Code', 'Description', 'ModuleId', 'Name', 'UrlAddress', 'px', 'zt'].sort(),
    );
  });

  it('schema row chặn px âm/zt lạ/IsOpenToOrg sai kiểu, dòng thật qua', () => {
    const row = {
      Id: 'btn-1',
      ModuleId: 'mod-1',
      Name: 'Them',
      Code: 'add',
      UrlAddress: null,
      Description: null,
      CreatorCode: '000000',
      CreateTime: '2026-12-01T08:00:00',
      LastModifyTime: null,
      LastModifierCode: null,
      zt: '1',
      px: 0,
      IsOpenToOrg: true,
    };
    expect(ModuleButtonFormSchema.safeParse(row).success).toBe(true);
    expect(
      ModuleButtonFormSchema.safeParse({ ...row, px: -1 }).success,
    ).toBe(false);
    expect(
      ModuleButtonFormSchema.safeParse({ ...row, zt: '2' }).success,
    ).toBe(false);
    expect(
      ModuleButtonFormSchema.safeParse({ ...row, IsOpenToOrg: 'yes' }).success,
    ).toBe(false);
  });
});
