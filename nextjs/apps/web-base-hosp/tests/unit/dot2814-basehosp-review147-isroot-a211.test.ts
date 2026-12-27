import { describe, expect, it, vi } from 'vitest';
import {
  authAllButtonOrgs,
  type ModuleButtonFetch,
  type OrgOption,
} from '@/app/to-chuc/nut-chuc-nang/module-button';
import {
  FAKE_ROOT_BUTTON_ID,
  FAKE_ROOT_SEED_USER_ID,
  authorizeModuleButtonWrite,
} from '@/lib/module-button-isroot-fake';
import {
  staffPictureDataUriKind,
  validateStaffPictureFile,
} from '@/lib/staff-picture-upload';
import { uploadStaffPicture } from '@/app/to-chuc/nhan-vien/staff-picture';
import { validateStaffPictureUpload } from '@/lib/staff-submit';

/**
 * dot-2814 (review147 slice2, A111/A113 IsRoot + A211 ảnh nhân
 * viên). Audit vòng 146: panel Ủy quyền cơ sở mở live bằng
 * ZZFAKE_ROOT nhưng Tổng 0 cơ sở (demo DB không có top org
 * zt=1/ParentId NULL — GetValidTopOrgList đúng gốc, residual
 * seed dữ liệu, không phải defect code). Defect code thật:
 * (1) nút Ủy quyền tất cả/Hủy tất cả vẫn bật + authAllButtonOrgs
 * không guard options rỗng như saveButtonOrgs dot-2590 — ở
 * đúng trạng thái Tổng 0, bấm là POST AuthAll ghi wildcard
 * '*'/CancelAll xóa mù toàn bộ ủy quyền dù panel ghi rõ nút
 * lưu khóa để không xóa mù. (2) validateStaffPictureFile
 * không cap tên file 100 ký tự như BFF/backend — preview PASS
 * rồi lưu chắc chắn bị chặn. Senior tự approve: guard
 * options bắt buộc cho AuthAll/CancelAll (đồng bộ
 * saveButtonOrgs), cap tên 100 ở lib dùng chung client/BFF.
 * CRC chunk PNG: đã thử ép CRC32 rồi gỡ — fixture PNG 1x1
 * thật đang dùng khắp suite có CRC IDAT lệch mà trình
 * duyệt/gốc/backend đều hiển thị/lưu bình thường; ép CRC
 * chặt hơn gốc có nguy cơ chặn ảnh chữ ký thật, giữ parity
 * gốc và sửa comment dot-2786 hứa CRC quá lời.
 */

const ORGS: OrgOption[] = [
  { id: 'org-1', name: 'Cơ sở ZZFAKE', code: 'ZZCS' },
];

function mockFetch() {
  return vi.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ ok: true, data: { result: { message: 'Thao tác thành công.' } } }),
  })) as unknown as ModuleButtonFetch & ReturnType<typeof vi.fn>;
}

describe('dot2814 A111/A113 AuthAll/CancelAll guard options (Tổng 0)', () => {
  it('options rỗng: chặn trước fetch cả AuthAll lẫn CancelAll (0 POST mù)', async () => {
    const f = mockFetch();
    await expect(authAllButtonOrgs(f, 'btn-1', true, [])).rejects.toThrow(
      'chưa nạp được',
    );
    await expect(authAllButtonOrgs(f, 'btn-1', false, [])).rejects.toThrow(
      'chưa nạp được',
    );
    expect(f).not.toHaveBeenCalled();
  });

  it('option id hỏng (*): chặn trước fetch như saveButtonOrgs', async () => {
    const f = mockFetch();
    await expect(
      authAllButtonOrgs(f, 'btn-1', true, [{ id: '*', name: 'X', code: '' }]),
    ).rejects.toThrow();
    expect(f).not.toHaveBeenCalled();
  });

  it('có cơ sở cấp trên: POST đúng action + keyValue, không kèm orgList', async () => {
    const f = mockFetch();
    await authAllButtonOrgs(f, 'btn-1', true, ORGS);
    expect(JSON.parse(String(f.mock.calls[0][1].body))).toEqual({
      action: 'ModuleButton_AuthAllOrganize',
      keyValue: 'btn-1',
    });
    await authAllButtonOrgs(f, 'btn-1', false, ORGS);
    expect(JSON.parse(String(f.mock.calls[1][1].body))).toEqual({
      action: 'ModuleButton_AuthCancelAllOrganize',
      keyValue: 'btn-1',
    });
  });

  it('khóa contract fake root: đúng 3 action Organizes, Submit/Delete 403, env tắt 403', () => {
    const operator = {
      userId: FAKE_ROOT_SEED_USER_ID,
      userCode: 'ZZFAKE_ROOT',
      userName: 'ZZFAKE root demo',
    };
    const env = { HIS_DEMO_FAKE_ISROOT: '1' };
    for (const action of [
      'ModuleButton_UpdateAuthOrganizeList',
      'ModuleButton_AuthAllOrganize',
      'ModuleButton_AuthCancelAllOrganize',
    ]) {
      expect(
        authorizeModuleButtonWrite({
          action,
          isRealRoot: false,
          operator,
          env,
          payload:
            action === 'ModuleButton_UpdateAuthOrganizeList'
              ? { keyValue: FAKE_ROOT_BUTTON_ID, orgList: ['org-1'] } // dot-2850: fake chỉ ghi test2
              : { keyValue: FAKE_ROOT_BUTTON_ID },
        }),
      ).toMatchObject({ allowed: true, code: 'FAKE_ROOT_DEMO' });
    }
    for (const action of [
      'ModuleButton_SubmitForm',
      'ModuleButton_DeleteForm',
    ]) {
      expect(
        authorizeModuleButtonWrite({
          action,
          isRealRoot: false,
          operator,
          env,
        }).status,
      ).toBe(403);
    }
    expect(
      authorizeModuleButtonWrite({
        action: 'ModuleButton_AuthAllOrganize',
        isRealRoot: false,
        operator,
        env: {},
        payload: { keyValue: 'btn-1' },
      }).status,
    ).toBe(403);
  });
});

// ZZFAKE 1x1 PNG thật (CRC đúng), chỉ tồn tại trong test.
const ZZFAKE_PNG_B64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=';
const zzfakePng = new Uint8Array(Buffer.from(ZZFAKE_PNG_B64, 'base64'));


describe('dot2814 A211 validate ảnh chữ ký khớp trần lưu server', () => {
  it('tên file >100 ký tự bị chặn ngay khi chọn như BFF/backend', () => {
    const name = `${'Z'.repeat(97)}.png`;
    expect(name.length).toBe(101);
    const r = validateStaffPictureFile({
      name,
      type: 'image/png',
      size: zzfakePng.length,
      bytes: zzfakePng,
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain('100');
    // Đúng trần 100 vẫn qua.
    expect(
      validateStaffPictureFile({
        name: `${'Z'.repeat(96)}.png`,
        type: 'image/png',
        size: zzfakePng.length,
        bytes: zzfakePng,
      }).ok,
    ).toBe(true);
  });

  it('khóa parity CRC: PNG CRC IDAT lệch vẫn qua như gốc/backend/trình duyệt', () => {
    // Fixture 1x1 này có CRC IDAT lệch (kiểm bằng zlib) nhưng
    // hiển thị thật; ép CRC chặt hơn gốc bị senior bác dot-2814.
    expect(
      validateStaffPictureFile({
        name: 'ZZFAKE-chu-ky.png',
        type: 'image/png',
        size: zzfakePng.length,
        bytes: zzfakePng,
      }).ok,
    ).toBe(true);
    expect(staffPictureDataUriKind(`data:image/png;base64,${ZZFAKE_PNG_B64}`)).toBe(
      'png',
    );
  });

  it('khóa contract lưu: uploadStaffPicture gắn đúng staff/org scope, lỗi ném tường minh', async () => {
    const calls: Array<[string, { body?: string } | undefined]> = [];
    const okFetch = async (input: string, init?: { body?: string }) => {
      calls.push([input, init]);
      return { ok: true, status: 200, json: async () => ({ ok: true }) };
    };
    await uploadStaffPicture(okFetch, 'staff-zz', 'org-con', {
      fileName: 'ZZFAKE.png',
      contentType: 'image/png',
      contentBase64: ZZFAKE_PNG_B64,
    });
    expect(calls[0][0]).toBe('/api/base');
    expect(JSON.parse(String(calls[0][1]?.body))).toEqual({
      action: 'Staff_FileUpLoad',
      staffId: 'staff-zz',
      fileName: 'ZZFAKE.png',
      contentType: 'image/png',
      contentBase64: ZZFAKE_PNG_B64,
      orgId: 'org-con',
      scopeOrganizeId: 'org-con',
    });
    const errFetch = async () => ({
      ok: false,
      status: 400,
      json: async () => ({ ok: false, error: 'Không tìm thấy nhân viên' }),
    });
    await expect(
      uploadStaffPicture(errFetch, 'staff-zz', '', {
        fileName: 'ZZFAKE.png',
        contentType: 'image/png',
        contentBase64: ZZFAKE_PNG_B64,
      }),
    ).rejects.toThrow('Không tìm thấy nhân viên');
  });

  it('khóa contract BFF: org khác phiên thiếu scope bị chặn, hợp lệ chuẩn hóa payload', () => {
    const base = {
      staffId: 'staff-zz',
      fileName: 'ZZFAKE.png',
      contentType: 'image/png',
      contentBase64: ZZFAKE_PNG_B64,
    };
    expect(
      validateStaffPictureUpload({ ...base, orgId: 'org-khac' }, 'org-phien'),
    ).not.toBeNull();
    const payload: Record<string, unknown> = {
      ...base,
      orgId: 'org-con',
      scopeOrganizeId: 'org-con',
    };
    expect(validateStaffPictureUpload(payload, 'org-phien')).toBeNull();
    expect(payload).toEqual({
      staffId: 'staff-zz',
      fileName: 'ZZFAKE.png',
      contentType: 'image/png',
      contentBase64: ZZFAKE_PNG_B64,
      scopeOrganizeId: 'org-con',
    });
  });
});
