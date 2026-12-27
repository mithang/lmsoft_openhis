import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { userSelectorKeyAction } from '../../src/app/to-chuc/nguoi-dung/UserSelectorTree';

/**
 * dot-2937 (review165 slice4, dialog UserSelector + tree keyboard/aria).
 * Planning/audit tại base 4144ac0a8: dialog đã cứng qua
 * dot-2569/2578/2628/2680/2896/2905/2915/2930 — aria-modal +
 * labelledby/describedby useId, focus trap hai đầu + kéo focus lọt
 * ngoài về trong, trả focus nút mở, Escape nuốt khi confirming/xóa
 * từ khóa trước/IME, nền inert khôi phục trước trả focus, nút mở
 * hai nơi aria-haspopup/expanded — audit PASS, không sửa lại.
 * Defect thật còn lại (Review — senior tự approve): cây chọn người
 * dùng ở cả dialog lẫn panel chỉ đi bằng Tab qua từng checkbox
 * (cơ sở lớn hàng trăm người dùng), trong khi cây quyền cùng lớp
 * checkbox-tree đã có Arrow/Home/End từ dot-2916 (review162) kèm
 * gợi ý phím nhìn thấy. Vá đúng mẫu đó: helper thuần
 * userSelectorKeyAction (Down/Up kẹp hai đầu, Home/End đầu/cuối,
 * focus ở vùng cuộn dialog thì Down/Home vào checkbox đầu, End
 * checkbox cuối), handler trên vùng cây dialog + ul panel, bỏ qua
 * tổ hợp phím tắt/IME, không cướp Space/Tab/Escape/Left/Right.
 * Không giả role=tree/treeitem và không thêm aria-expanded vào
 * dòng cây: UserSelector không có nút thu/mở nhánh (isExpand là
 * tùy chọn backend, mọi dòng luôn hiện) nên aria-expanded trên
 * dòng sẽ là khai báo sai; aria-expanded chỉ ở nút mở dialog.
 * Residual: checkbox chưa mang ngữ cảnh khoa/cơ sở cha trong tên
 * (đọc theo thứ tự danh sách vẫn có dòng cha trước), nút mở bị gỡ
 * khỏi DOM thì không suy đoán đích trả focus, live
 * desktop/mobile + screen-reader thật (web-checker), X-21 PARTIAL.
 * Publishing: parent merge/push.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const dialog = read('src/app/to-chuc/nguoi-dung/UserSelectorDialog.tsx');
const tree = read('src/app/to-chuc/nguoi-dung/UserSelectorTree.tsx');
const rolePanel = read('src/app/to-chuc/vai-tro/RoleUsersPanel.tsx');

describe('dot2937 audit: dialog trap/return/Escape/labelledby đã cứng giữ nguyên', () => {
  it('aria-modal/labelledby/describedby, trap, trả focus, Escape, inert giữ nguyên', () => {
    expect(dialog).toContain('aria-modal="true"');
    expect(dialog).toContain('aria-labelledby={titleId}');
    expect(dialog).toContain('aria-describedby={descriptionId}');
    expect(dialog).toContain('dialogRef.current.contains(document.activeElement)');
    expect(dialog).toContain('previouslyFocused.isConnected');
    expect(dialog).toContain("e.key === 'Escape' && confirming");
    expect(dialog).toContain('e.target === searchRef.current && searchRef.current?.value');
    expect(dialog).toContain('e.isComposing || e.keyCode === 229');
    const restoreIdx = dialog.indexOf('el.inert = wasInert;');
    const focusIdx = dialog.indexOf('previouslyFocused.focus();');
    expect(restoreIdx).toBeGreaterThan(-1);
    expect(focusIdx).toBeGreaterThan(restoreIdx);
  });

  it('aria-expanded chỉ ở nút mở dialog hai nơi, không giả tree/treeitem', () => {
    expect(tree.match(/aria-expanded=/g)).toHaveLength(1);
    expect(tree).toContain('aria-haspopup="dialog"');
    expect(tree).toContain('aria-expanded={dialogOpen}');
    expect(rolePanel).toContain('aria-haspopup="dialog"');
    expect(rolePanel).toContain('aria-expanded={dialogOpen}');
    expect(dialog).not.toContain('aria-expanded=');
    expect(dialog).not.toContain('role="tree"');
    expect(tree).not.toContain('role="tree"');
    expect(dialog).not.toContain('role="treeitem"');
    expect(tree).not.toContain('role="treeitem"');
  });
});

describe('dot2937 defect: cây UserSelector thiếu Arrow/Home/End như PermissionTree dot-2916', () => {
  it('Down/Up di chuyển giữa checkbox đang hiện, kẹp hai đầu không vòng', () => {
    expect(userSelectorKeyAction(5, 0, 'ArrowDown')).toBe(1);
    expect(userSelectorKeyAction(5, 4, 'ArrowDown')).toBe(4);
    expect(userSelectorKeyAction(5, 3, 'ArrowUp')).toBe(2);
    expect(userSelectorKeyAction(5, 0, 'ArrowUp')).toBe(0);
  });

  it('Home/End tới checkbox đầu/cuối', () => {
    expect(userSelectorKeyAction(5, 3, 'Home')).toBe(0);
    expect(userSelectorKeyAction(5, 1, 'End')).toBe(4);
  });

  it('focus ở vùng cuộn dialog (chưa vào checkbox): Down/Home vào đầu, End vào cuối, Up không cướp', () => {
    expect(userSelectorKeyAction(5, -1, 'ArrowDown')).toBe(0);
    expect(userSelectorKeyAction(5, -1, 'Home')).toBe(0);
    expect(userSelectorKeyAction(5, -1, 'End')).toBe(4);
    expect(userSelectorKeyAction(5, -1, 'ArrowUp')).toBeNull();
  });

  it('phím khác/cây rỗng/index ngoài khoảng không cướp phím', () => {
    for (const key of ['ArrowLeft', 'ArrowRight', ' ', 'Tab', 'Escape', 'Enter', 'a']) {
      expect(userSelectorKeyAction(5, 2, key)).toBeNull();
    }
    expect(userSelectorKeyAction(0, -1, 'ArrowDown')).toBeNull();
    expect(userSelectorKeyAction(0, 0, 'Home')).toBeNull();
    expect(userSelectorKeyAction(5, 5, 'ArrowDown')).toBeNull();
  });

  it('handler gắn vùng cây dialog + ul panel, lọc phím tắt/IME, giữ checkbox/Escape cũ', () => {
    expect(dialog).toContain('onKeyDown={onTreeKeyDown}');
    expect(tree).toContain('onKeyDown={onTreeKeyDown}');
    for (const src of [dialog, tree]) {
      expect(src).toContain('userSelectorKeyAction(');
      expect(src).toContain('e.ctrlKey || e.metaKey || e.altKey');
      expect(src).toContain('e.nativeEvent.isComposing');
      expect(src).toContain('e.preventDefault()');
    }
    expect(dialog).toContain("querySelectorAll<HTMLInputElement>('input[data-user-selector-check]')");
    expect(tree).toContain("querySelectorAll<HTMLInputElement>('input[data-user-tree-check]')");
    // Gợi ý phím nhìn thấy ở cả hai bề mặt như PermissionTree.
    expect(dialog).toContain('Dùng phím mũi tên lên/xuống, Home/End để di chuyển giữa người dùng.');
    expect(tree).toContain('Dùng phím mũi tên lên/xuống, Home/End để di chuyển giữa người dùng.');
  });
});
