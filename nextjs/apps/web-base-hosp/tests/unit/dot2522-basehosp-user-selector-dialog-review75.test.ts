import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2522 review vòng 75 slice 1 (A348 User/Selector residual):
 * Selector.cshtml gốc là modal cho trang gọi ($.modalOpen từ
 * Role/Index btn_users callbackType=json&from=rolerelatioinuser&
 * keyValue=roleId&isShowEmpty=true&isContansChildOrg=false, và
 * Role/Users btn_add /User/Selector trần): submitForm kiểm
 * single=true mà số tích != 1 -> "Chọn tối đa một bản ghi",
 * callbackType=json trả mảng object nút cho
 * userStaffTreeCallback, còn lại trả csv UserId. Next trước đây
 * chỉ có panel tra cứu inline trên /to-chuc/nguoi-dung, chưa có
 * modal dùng chung nhận single/callbackType/from/keyValue và
 * trả kết quả cho trang gọi qua callback. Slice này thêm
 * UserSelectorDialog (aria-modal, Esc/nền đóng, lọc theo
 * tên/mã giữ nút cha, tích sẵn checkstate, lỗi single giữ modal
 * mở) + nối nút mở modal trên panel với tùy chọn single/
 * callbackType; không ghi DB từ modal.
 */
import {
  buildUserSelectorQuery,
  selectorNodeKey,
  selectorSubmitPayload,
  userSelectorTreeFromData,
} from '@/app/to-chuc/nguoi-dung/UserSelectorTree';
import { filterSelectorNodes } from '@/app/to-chuc/nguoi-dung/UserSelectorDialog';

const treeData = [
  {
    id: 'org-1', text: 'Bệnh viện', value: 'BV', parentId: null, Code: '', Ex3: '',
    showcheck: false, checkstate: 0, hasChildren: true, isexpand: true,
  },
  {
    id: 'dept-1', text: 'Khoa Nội', value: 'KN', parentId: 'org-1', Code: '', Ex3: '',
    showcheck: false, checkstate: 0, hasChildren: true, isexpand: true,
  },
  {
    id: 'staff-1', text: 'Nguyễn Văn An', value: 'user-1', parentId: 'dept-1',
    Code: 'NV01', Ex3: 'org-1', showcheck: true, checkstate: 1,
    hasChildren: false, isexpand: false,
  },
  {
    id: 'staff-2', text: 'Trần Thị Bình', value: 'user-2', parentId: 'dept-1',
    Code: 'NV02', Ex3: 'org-1', showcheck: true, checkstate: 0,
    hasChildren: false, isexpand: false,
  },
];

describe('dot2522 UserSelectorDialog A348', () => {
  it('query modal mang from/keyValue của trang gọi (Role/Index gốc)', () => {
    const qs = new URLSearchParams(
      buildUserSelectorQuery({
        isShowEmpty: true,
        isExpand: true,
        isContansChildOrg: false,
        from: 'rolerelatioinuser',
        keyValue: 'role-9',
      }),
    );
    expect(qs.get('action')).toBe('User_GetSysUserSelectorTree');
    expect(qs.get('from')).toBe('rolerelatioinuser');
    expect(qs.get('keyValue')).toBe('role-9');
    expect(qs.get('isShowEmpty')).toBe('true');
    expect(qs.get('isContansChildOrg')).toBe('false');
    // Không khai from/keyValue thì không gửi (Role/Users gốc trần).
    const bare = new URLSearchParams(
      buildUserSelectorQuery({ isShowEmpty: false, isExpand: true, isContansChildOrg: true }),
    );
    expect(bare.has('from')).toBe(false);
    expect(bare.has('keyValue')).toBe(false);
  });

  it('single/callbackType đúng submitForm gốc qua payload modal dùng', () => {
    const nodes = userSelectorTreeFromData(treeData);
    const one = new Set([selectorNodeKey(nodes[2])]);
    const two = new Set([selectorNodeKey(nodes[2]), selectorNodeKey(nodes[3])]);
    expect(selectorSubmitPayload(nodes, new Set(), { single: true })).toEqual({
      ok: false,
      error: 'Chọn tối đa một bản ghi',
    });
    expect(selectorSubmitPayload(nodes, two, { single: true }).ok).toBe(false);
    const json = selectorSubmitPayload(nodes, one, { single: true, callbackType: 'json' });
    expect(json.ok && json.value).toEqual([
      { name: 'Nguyễn Văn An', code: 'NV01', userId: 'user-1', orgId: 'org-1' },
    ]);
    expect(selectorSubmitPayload(nodes, two, {})).toEqual({ ok: true, value: 'user-1,user-2' });
  });

  it('lọc theo tên/mã giữ nút cha cơ sở/khoa, bỏ nhánh không khớp', () => {
    const nodes = userSelectorTreeFromData(treeData);
    expect(filterSelectorNodes(nodes, '').map((n) => n.id)).toEqual([
      'org-1', 'dept-1', 'staff-1', 'staff-2',
    ]);
    expect(filterSelectorNodes(nodes, 'bình').map((n) => n.id)).toEqual([
      'org-1', 'dept-1', 'staff-2',
    ]);
    expect(filterSelectorNodes(nodes, 'nv01').map((n) => n.id)).toEqual([
      'org-1', 'dept-1', 'staff-1',
    ]);
    expect(filterSelectorNodes(nodes, 'không-có')).toEqual([]);
  });

  it('modal dùng chung: aria-modal, Esc đóng, callback trang gọi, panel nối nút mở', () => {
    const dialog = readFileSync(
      join(process.cwd(), 'src/app/to-chuc/nguoi-dung/UserSelectorDialog.tsx'),
      'utf8',
    );
    expect(dialog).toContain('role="dialog"');
    expect(dialog).toContain('aria-modal="true"');
    expect(dialog).toContain("'Escape'");
    expect(dialog).toContain('onConfirm');
    expect(dialog).toContain('onClose');
    expect(dialog).toContain('selectorSubmitPayload');
    expect(dialog).toContain('checkstate');
    expect(dialog).not.toContain('method: \'POST\'');
    const panel = readFileSync(
      join(process.cwd(), 'src/app/to-chuc/nguoi-dung/UserSelectorTree.tsx'),
      'utf8',
    );
    expect(panel).toContain('UserSelectorDialog');
    expect(panel).toContain('Mở hộp chọn người dùng');
  });
});
