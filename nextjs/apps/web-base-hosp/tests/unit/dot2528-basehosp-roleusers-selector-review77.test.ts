import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

/**
 * dot-2528 review vòng 77 slice 1: nối UserSelectorDialog
 * (dot-2522, A348) vào RoleUsersPanel đúng gốc Role/Index
 * btn_users -> /User/Selector?from=rolerelatioinuser&
 * callbackType=json&keyValue=roleId&isShowEmpty=true&
 * isContansChildOrg=false (không single = chọn nhiều),
 * userStaffTreeCallback POST submitRoleUser
 * {userList:[{First:UserId,Second:OrganizeId}]} và chỉ đóng
 * modal khi lưu thành công. Trước slice này panel tự dựng cây
 * inline trùng selector, dialog dùng chung chưa có trang gọi
 * nghiệp vụ thật. Callback json được validate fail-closed
 * trước khi ghi: không phải mảng, phần tử hỏng, UserId/
 * OrganizeId trắng, OrganizeId khác tổ chức vai trò (domain
 * gốc chặn), người dùng ngoài cây đã nạp, trùng lặp đều
 * không gửi POST — domain xóa hết rồi chèn lại nên lưu mù
 * từ dữ liệu hỏng sẽ xóa gán thật.
 */
import {
  roleUserListFromCheckedUsers,
  saveRoleUsersFromCheckedUsers,
  type RoleUserOption,
} from '@/lib/role-users';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

const options: RoleUserOption[] = [
  {
    key: 'org-1\u0000user-1',
    userId: 'user-1',
    orgId: 'org-1',
    name: 'Nguyễn Văn An',
    code: 'NV01',
    group: 'Bệnh viện > Khoa Nội',
  },
  {
    key: 'org-1\u0000user-2',
    userId: 'user-2',
    orgId: 'org-1',
    name: 'Trần Thị Bình',
    code: 'NV02',
    group: 'Bệnh viện > Khoa Nội',
  },
];

const checked = (userId: string, orgId = 'org-1') => ({
  name: 'x',
  code: '',
  userId,
  orgId,
});

describe('dot2528 callback json -> userList fail-closed', () => {
  it('đúng First/Second gốc, thứ tự cây đã nạp, rỗng = xóa hết', () => {
    expect(
      roleUserListFromCheckedUsers([checked('user-2'), checked('user-1')], options, 'org-1'),
    ).toEqual([
      { First: 'user-1', Second: 'org-1' },
      { First: 'user-2', Second: 'org-1' },
    ]);
    expect(roleUserListFromCheckedUsers([], options, 'org-1')).toEqual([]);
  });

  it('dữ liệu hỏng/khác cơ sở/ngoài cây/trùng đều ném lỗi, không tạo userList', () => {
    const bad: unknown[] = [
      'user-1,user-2', // csv không phải callbackType=json
      null,
      [null],
      [{ userId: 'user-1' }],
      [checked('  ')],
      [checked('user-1', ' ')],
      [checked('user-1', 'org-khac')],
      [checked('user-la')],
      [checked('user-1'), checked('user-1')],
    ];
    for (const value of bad) {
      expect(() => roleUserListFromCheckedUsers(value, options, 'org-1')).toThrow();
    }
    // Vai trò hệ thống/thiếu tổ chức cũng khóa ở tầng validate.
    expect(() => roleUserListFromCheckedUsers([], options, '*')).toThrow();
    expect(() => roleUserListFromCheckedUsers([], options, ' ')).toThrow();
    // Cây chưa nạp (options rỗng) mà callback có người = ngoài cây.
    expect(() => roleUserListFromCheckedUsers([checked('user-1')], [], 'org-1')).toThrow();
  });

  it('save chỉ POST Role_SubmitRoleUser sau validate, lỗi validate = 0 POST', async () => {
    const fetchFn = vi.fn(async (input: string, init?: { body?: string }) => {
      void input;
      void init;
      return {
        ok: true,
        status: 200,
        json: async () => ({ ok: true, data: {} }),
      };
    });
    const sent = await saveRoleUsersFromCheckedUsers(
      fetchFn,
      'role-9',
      'org-1',
      options,
      [checked('user-2')],
    );
    expect(sent).toEqual([{ First: 'user-2', Second: 'org-1' }]);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    const body = JSON.parse(fetchFn.mock.calls[0][1]?.body ?? '{}') as Record<
      string,
      unknown
    >;
    expect(body).toEqual({
      action: 'Role_SubmitRoleUser',
      roleId: 'role-9',
      userList: [{ First: 'user-2', Second: 'org-1' }],
    });

    fetchFn.mockClear();
    await expect(
      saveRoleUsersFromCheckedUsers(fetchFn, 'role-9', 'org-1', options, [
        checked('user-1', 'org-khac'),
      ]),
    ).rejects.toThrow();
    await expect(
      saveRoleUsersFromCheckedUsers(fetchFn, '  ', 'org-1', options, []),
    ).rejects.toThrow(/chọn một bản ghi/);
    expect(fetchFn).not.toHaveBeenCalled();
  });
});

describe('dot2528 RoleUsersPanel nối UserSelectorDialog đúng gốc', () => {
  it('panel mở dialog multi/callback json/from/keyValue, lưu từ onConfirm', () => {
    const panel = read('src/app/to-chuc/vai-tro/RoleUsersPanel.tsx');
    expect(panel).toContain('UserSelectorDialog');
    expect(panel).toContain('single={false}');
    expect(panel).toContain('callbackType="json"');
    expect(panel).toContain('from="rolerelatioinuser"');
    expect(panel).toContain('keyValue={roleId}');
    expect(panel).toContain('isShowEmpty');
    expect(panel).toContain('isContansChildOrg={false}');
    expect(panel).toContain('saveRoleUsersFromCheckedUsers');
    expect(panel).toContain('needsClearRoleUsersConfirm');
    expect(panel).toContain('window.confirm');
    // Không còn cây checkbox inline trùng selector.
    expect(panel).not.toContain('type="checkbox"');
  });

  it('dialog chỉ đóng khi trang gọi lưu xong, lỗi lưu hiện trong dialog', () => {
    const dialog = read('src/app/to-chuc/nguoi-dung/UserSelectorDialog.tsx');
    expect(dialog).toContain('closeOnConfirm');
    expect(dialog).toContain('confirming');
    expect(dialog).toContain('externalError');
    const panel = read('src/app/to-chuc/vai-tro/RoleUsersPanel.tsx');
    expect(panel).toContain('closeOnConfirm={false}');
    expect(panel).toContain('confirming={saving}');
    expect(panel).toContain('externalError={saveError}');
  });
});
