import { describe, expect, it } from 'vitest';
import {
  BaseApiMenuRowsSchema,
  BaseApiOperatorModelSchema,
} from '@/lib/baseapi';

/**
 * Vòng 63 S4 web-base-web — typed fail-closed hai họ còn lỏng
 * trong src/lib/baseapi.ts chưa xử lý vòng 54–62. Quy trình 6
 * bước: Planning (rà residual: BaseApiMenuRowsSchema dot-2337
 * chỉ typed từng dòng, trùng id menu vẫn qua thành tổng menu
 * giả ở trang chủ/connection-status rồi /api/menu mới dedupe
 * lặng; BaseApiOperatorModelSchema vòng 61 khai token/
 * access_token chuỗi nullable + passthrough nên secret
 * non-null lọt nguyên văn vào object BFF) → Review (spec .NET
 * trực tiếp: SysConfigDmnService.GetMenuList overload tổ chức
 * nhánh vai trò list.AddRange(dbModules) nên trùng id giống hệt
 * là thật khi vai trò phiên và vai trò DB cùng mở một module,
 * nhưng Sys_Module Id là khóa chính nên trùng id khác nội dung
 * là lệch spec/mơ hồ; SysUserVDmnService.BuildLoginStatusOpr
 * dựng OperatorModel không bao giờ gán token/access_token hay
 * mật khẩu/secret nên non-null là lệch spec) → Development
 * (menu: trùng id giống hệt gộp còn một như cây lựa chọn vòng
 * 50, trùng id khác nội dung kể cả khác hoa-thường/khoảng
 * trắng bao fail, mảng thưa có lỗ fail tường minh, null rỗng
 * thật -> [], []/px 0/null thật giữ; operator: token/
 * access_token và mọi khóa secret biến thể hoa-thường chỉ
 * null/thiếu, non-null fail thay lọt passthrough, null thật
 * giữ nguyên) → Testing (test này đỏ trước, xanh sau + test cũ
 * khóa trực tiếp + tsc phạm vi) → Review (không login/build
 * nặng, tiếng Việt có dấu) → Publishing (commit nhánh riêng,
 * không merge/push; parent tích hợp).
 */

const menu = {
  id: 'm1',
  organizeId: null,
  parentId: null,
  name: 'Quản lý hệ thống',
  enName: null,
  code: 'SYS',
  appId: 'BASE.BASE',
  icon: null,
  urlAddress: '/sys',
  target: null,
  px: 0,
  description: null,
  zt: '1',
};

const operator = {
  userId: 'u1',
  staffId: null,
  userCode: '000000',
  rygh: null,
  userName: null,
  departmentCode: null,
  yfbmCodeList: null,
  roleIdList: [],
  roleCodeList: null,
  isHospAdministrator: false,
  isAdministrator: false,
  isRoot: false,
  loginIPAddress: '',
  loginIPAddressName: null,
  loginTime: '2026-12-31T12:26:20',
  organizeId: null,
  topOrganizeId: 'top-1',
  appId: 'BASE.BASE',
  departmentName: null,
  needChooseOrgFlag: false,
  mustChangePassword: false,
};

describe('vòng 63 S4 menu trùng id typed fail-closed', () => {
  it('null/[] rỗng thật, px 0/null thật và dòng thật giữ nguyên', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([menu])).toEqual([menu]);
    expect(
      BaseApiMenuRowsSchema.parse([{ ...menu, px: null, zt: '0' }]),
    ).toEqual([{ ...menu, px: null, zt: '0' }]);
  });

  it('trùng id giống hệt (AddRange thật) gộp còn một, không nhân tổng giả', () => {
    expect(BaseApiMenuRowsSchema.parse([menu, { ...menu }])).toEqual([menu]);
    expect(
      BaseApiMenuRowsSchema.parse([menu, { ...menu, id: 'm2' }, { ...menu }]),
    ).toEqual([menu, { ...menu, id: 'm2' }]);
  });

  it('trùng id khác nội dung fail-closed kể cả khác hoa-thường/khoảng trắng bao', () => {
    for (const dup of [
      { ...menu, name: 'Menu khác' },
      { ...menu, id: ' M1 ', name: 'Menu khác' },
      { ...menu, id: 'M1' },
      { ...menu, px: 1 },
      { ...menu, zt: '0' },
      { ...menu, extraVendor: 'x' },
    ]) {
      expect(
        BaseApiMenuRowsSchema.safeParse([menu, dup]).success,
        JSON.stringify(dup),
      ).toBe(false);
    }
  });

  it('mảng thưa có lỗ fail tường minh', () => {
    const sparse: unknown[] = [];
    sparse[1] = menu;
    expect(BaseApiMenuRowsSchema.safeParse(sparse).success).toBe(false);
  });
});

describe('vòng 63 S4 operator secret typed fail-closed', () => {
  it('operator thật, token/access_token null/thiếu và null tổng giữ nguyên', () => {
    expect(BaseApiOperatorModelSchema.parse(operator)).toEqual(operator);
    expect(
      BaseApiOperatorModelSchema.parse({
        ...operator,
        token: null,
        access_token: null,
      }),
    ).toEqual({ ...operator, token: null, access_token: null });
    expect(BaseApiOperatorModelSchema.parse(null)).toBeNull();
  });

  it('token/access_token non-null fail thay lọt vào object BFF', () => {
    for (const bad of [
      { ...operator, token: 'tok-that' },
      { ...operator, access_token: 'tok-that' },
      { ...operator, Token: 'tok-that' },
      { ...operator, AccessToken: 'tok-that' },
      { ...operator, token: '' },
      { ...operator, token: 0 },
    ]) {
      expect(
        BaseApiOperatorModelSchema.safeParse(bad).success,
        JSON.stringify(bad),
      ).toBe(false);
    }
  });

  it('khóa secret passthrough non-null fail mọi biến thể hoa-thường', () => {
    for (const bad of [
      { ...operator, userPassword: 'mat-khau' },
      { ...operator, UserPassword: 'mat-khau' },
      { ...operator, userSecretkey: 'secret' },
      { ...operator, UserSecretKey: 'secret' },
      { ...operator, password: 'mat-khau' },
      { ...operator, secretkey: 'secret' },
    ]) {
      expect(
        BaseApiOperatorModelSchema.safeParse(bad).success,
        JSON.stringify(bad),
      ).toBe(false);
    }
    expect(
      BaseApiOperatorModelSchema.parse({
        ...operator,
        userPassword: null,
        userSecretkey: null,
      }),
    ).toEqual({ ...operator, userPassword: null, userSecretkey: null });
  });
});
