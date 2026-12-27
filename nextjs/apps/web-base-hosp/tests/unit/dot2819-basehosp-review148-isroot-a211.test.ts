import { describe, expect, it, vi } from 'vitest';
import {
  authAllButtonOrgs,
  orgSelectionFromRows,
  saveButtonOrgs,
  type ModuleButtonFetch,
} from '@/app/to-chuc/nut-chuc-nang/module-button';
import { validateStaffPictureFile } from '@/lib/staff-picture-upload';
import { uploadStaffPicture } from '@/app/to-chuc/nhan-vien/staff-picture';
import type { StaffRelationsFetch } from '@/app/to-chuc/nhan-vien/staff-relations';

/**
 * dot-2819 (review148 slice1, A111/A113 IsRoot + A211 ảnh nhân
 * viên). Sau r147 seed ZZFAKE_TOP (1 cơ sở cấp trên) + khoa/
 * chức danh ZZFAKE_ROOT, gated live chờ rebuild RAM; slice này
 * rà soát code còn lệch client↔BFF khiến web-check/user thật
 * preview/panel PASS rồi lưu chắc chắn bị chặn:
 * (1) A211 validateStaffPictureFile (dot-2814 đã cap tên 100)
 * vẫn cho tên chứa '/'/'\\', đệm trắng đầu/cuối, ký tự điều
 * khiển qua preview, trong khi BFF validateStaffPictureUpload
 * + backend Staff_FileUpLoad chặn cả ba lúc lưu.
 * (2) A111 orgIdText client chỉ chặn whitespace/phẩy/'*' nên
 * Id cơ sở chứa zero-width/fullwidth/'&nbsp;' hiện checkbox
 * chọn được, nhưng BFF validateAuthOrganizeWrite
 * (isBadKeyText dot-2662/2706) chặn 400 lúc lưu/AuthAll.
 * (3) uploadStaffPicture gửi POST cả khi fileName/
 * contentType/contentBase64 rỗng (caller lạ) thay vì chặn
 * trước fetch như staffId rỗng.
 * Senior tự approve: gương đúng chuẩn BFF/backend ở client,
 * không chặt hơn (tên có khoảng trắng giữa, Id GUID/cơ sở
 * thật vẫn qua), 0 POST khi chặn.
 */

const PNG_1X1 = new Uint8Array(
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=',
    'base64',
  ),
);

function picture(name: string) {
  return validateStaffPictureFile({
    name,
    type: 'image/png',
    size: PNG_1X1.length,
    bytes: PNG_1X1,
  });
}

function mockModuleFetch() {
  return vi.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ ok: true, data: { result: { message: 'Thao tác thành công.' } } }),
  })) as unknown as ModuleButtonFetch & ReturnType<typeof vi.fn>;
}

describe('dot2819 A211 tên file gương BFF/backend (preview không PASS giả)', () => {
  it('tên chứa đường dẫn/đệm trắng/ký tự điều khiển bị chặn ngay khi chọn', () => {
    for (const name of [
      'thu-muc/ZZFAKE148.png',
      'thu-muc\\ZZFAKE148.png',
      ' ZZFAKE148.png',
      'ZZFAKE148.png ',
      'ZZFAKE148\u0007.png',
    ]) {
      const r = picture(name);
      expect(r.ok, name).toBe(false);
    }
  });

  it('tên hợp lệ như web-check ZZFAKE147.png và khoảng trắng giữa vẫn qua', () => {
    expect(picture('ZZFAKE147.png').ok).toBe(true);
    expect(picture('anh chu ky.png').ok).toBe(true);
  });

  it('uploadStaffPicture thiếu fileName/contentType/base64 chặn trước fetch (0 POST)', async () => {
    const f = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ ok: true }),
    })) as unknown as StaffRelationsFetch & ReturnType<typeof vi.fn>;
    const base = {
      fileName: 'ZZFAKE148.png',
      contentType: 'image/png',
      contentBase64: Buffer.from(PNG_1X1).toString('base64'),
    };
    await expect(
      uploadStaffPicture(f, 'staff-1', '', { ...base, fileName: ' ' }),
    ).rejects.toThrow();
    await expect(
      uploadStaffPicture(f, 'staff-1', '', { ...base, contentType: '' }),
    ).rejects.toThrow();
    await expect(
      uploadStaffPicture(f, 'staff-1', '', { ...base, contentBase64: '' }),
    ).rejects.toThrow();
    expect(f).not.toHaveBeenCalled();
  });
});

describe('dot2819 A111/A113 Id cơ sở gương isBadKeyText BFF', () => {
  const badIds = ['org\u200b-1', 'ｏｒｇ-1', '&nbsp;', 'org\u202e-1'];

  it('orgSelectionFromRows ném khi Id cơ sở chứa ký tự ẩn/fullwidth', () => {
    for (const id of badIds) {
      expect(
        () =>
          orgSelectionFromRows([
            { id, text: 'ZZFAKE Co so', value: 'ZZFAKE_TOP', checkstate: 0 },
          ]),
        id,
      ).toThrow();
    }
  });

  it('save/AuthAll options Id hỏng chặn trước fetch (0 POST)', async () => {
    const f = mockModuleFetch();
    for (const id of badIds) {
      const options = [{ id, name: 'ZZFAKE Co so', code: 'ZZFAKE_TOP' }];
      await expect(saveButtonOrgs(f, 'btn-1', options, [id])).rejects.toThrow();
      await expect(authAllButtonOrgs(f, 'btn-1', true, options)).rejects.toThrow();
      await expect(authAllButtonOrgs(f, 'btn-1', false, options)).rejects.toThrow();
    }
    expect(f).not.toHaveBeenCalled();
  });

  it('Id cơ sở GUID seed ZZFAKE_TOP vẫn nạp + lưu đúng orgList', async () => {
    const topId = '14700000-0000-4000-8000-000000000001';
    const sel = orgSelectionFromRows([
      {
        id: topId,
        text: 'ZZFAKE Co so cap tren demo (khong dung that)',
        value: 'ZZFAKE_TOP',
        checkstate: 1,
      },
    ]);
    expect(sel.options).toHaveLength(1);
    expect(sel.selected).toEqual([topId]);
    const f = mockModuleFetch();
    await saveButtonOrgs(f, 'btn-1', sel.options, sel.selected);
    expect(JSON.parse(String(f.mock.calls[0][1].body))).toEqual({
      action: 'ModuleButton_UpdateAuthOrganizeList',
      keyValue: 'btn-1',
      orgList: [topId],
    });
  });
});
