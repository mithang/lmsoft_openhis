import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * dot-3365 slice 4/6 web-base-web vòng 4: hai lời gọi xác nhận của
 * trình duyệt còn lại ở bảng BaseCrud (hành động dòng/toolbar có
 * `confirm` + xóa bản ghi, khóa ở dot-3359) chuyển sang
 * OceanConfirmDialog. Hủy/Esc/bấm nền = không POST như cũ; xác nhận
 * mới chạy tiếp đúng luồng cũ (checkSelector/prompt/POST giữ nguyên
 * thứ tự). Hộp thoại đang mở khóa đồng bộ, không mở hộp thứ hai.
 */
const read = (path: string) => readFileSync(path, 'utf8');

describe('dot-3365 không còn xác nhận trình duyệt trong components', () => {
  it('mọi file src/components không còn lời gọi window.confirm', () => {
    const files = readdirSync('src/components').filter((f) =>
      /\.(ts|tsx)$/.test(f),
    );
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      expect(read(`src/components/${f}`), f).not.toContain('window.confirm(');
    }
  });
});

describe('dot-3365 BaseCrudClient qua OceanConfirmDialog', () => {
  const src = read('src/components/BaseCrudClient.tsx');

  it('hành động có confirm mở hộp thoại ocean, xác nhận mới chạy tiếp', () => {
    expect(src).toContain(
      'async function runAction(a: BaseRowAction, row?: Row, confirmed = false)',
    );
    expect(src).toContain("setPendingConfirm({ kind: 'action', action: a, row })");
    expect(src).toContain('void runAction(pending.action, pending.row, true)');
    // Nhãn/nội dung lấy nguyên từ config, tiếng Việt có dấu sẵn.
    expect(src).toContain('title: pendingConfirm.action.label');
    expect(src).toContain('message: pendingConfirm.action.confirm ?? ');
    expect(src).toContain('confirmLabel: pendingConfirm.action.label');
  });

  it('xóa bản ghi: hộp thoại nguy hiểm, nguyên câu cảnh báo cũ', () => {
    expect(src).toContain('async function deleteRow(row: Row, confirmed = false)');
    expect(src).toContain("setPendingConfirm({ kind: 'delete', row })");
    expect(src).toContain('void deleteRow(pending.row, true)');
    expect(src).toContain("title: 'Xác nhận xóa bản ghi'");
    expect(src).toContain(
      "message: 'Xóa bản ghi này? Thao tác này ghi thật vào hệ thống.'",
    );
    expect(src).toContain("confirmLabel: 'Xóa bản ghi'");
    expect(src).toContain('danger: true');
    // Payload xóa giữ nguyên.
    expect(src).toContain(
      'bffPost(config.deleteAction, { keyValue: id, entity: { [idField]: id } })',
    );
  });

  it('hủy đóng hộp thoại không POST; đang mở không mở hộp thứ hai', () => {
    expect(src).toContain('const pendingConfirmRef = useRef(false)');
    expect(src).toContain('if (!confirmed && pendingConfirmRef.current) return;');
    const cancel = src.slice(src.indexOf('onCancel={() => {', src.indexOf('pendingConfirm?.kind')));
    expect(cancel).toContain('pendingConfirmRef.current = false;');
    expect(cancel).toContain('setPendingConfirm(null);');
    expect(cancel.slice(0, cancel.indexOf('onConfirm'))).not.toContain('bffPost');
  });

  it('thứ tự cũ giữ nguyên: thiếu mã chặn trước, xác nhận trước panel/prompt/POST', () => {
    const confirmAt = src.indexOf("setPendingConfirm({ kind: 'action'");
    expect(confirmAt).toBeGreaterThan(src.indexOf('Bản ghi thiếu mã để thực hiện thao tác'));
    expect(confirmAt).toBeLessThan(src.indexOf('if (a.checkSelector)'));
    expect(confirmAt).toBeLessThan(src.indexOf('window.prompt'));
    const deleteConfirmAt = src.indexOf("setPendingConfirm({ kind: 'delete'");
    expect(deleteConfirmAt).toBeGreaterThan(
      src.indexOf('Không xác định được bản ghi để xóa'),
    );
    expect(deleteConfirmAt).toBeLessThan(src.indexOf('bffPost(config.deleteAction'));
  });
});

describe('dot-3365 OceanConfirmDialog a11y dùng chung', () => {
  const src = read('src/components/OceanConfirmDialog.tsx');

  it('alertdialog aria, Esc hủy, Tab trap, focus nút Hủy + trả focus, nút 44px', () => {
    expect(src).toContain('role="alertdialog"');
    expect(src).toContain('aria-modal="true"');
    expect(src).toContain('aria-labelledby={titleId}');
    expect(src).toContain('aria-describedby={messageId}');
    expect(src).toContain("e.key === 'Escape'");
    expect(src).toContain('trapFocusIndex(current, buttons.length, e.shiftKey)');
    expect(src).toContain('cancelRef.current?.focus()');
    expect(src).toContain('opener.focus()');
    expect(src.match(/min-h-\[44px\]/g)?.length).toBeGreaterThanOrEqual(2);
    expect(src).toContain("'Hủy bỏ'");
  });
});
