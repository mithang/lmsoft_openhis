import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 26 slice S4 web-base-web — a11y họ panel chọn/cây chọn
 * trong BaseCrudClient (loại từ điển, cây cấp cha, danh sách chọn
 * theo mã, panel checkbox liên hệ): các đường khôi phục/đóng
 * chưa qua rà a11y các vòng trước (vòng 21 mới nhãn dòng + panel
 * tới được bằng bàn phím, vòng 22 nhãn ủy quyền).
 * Defect thật: bốn nút "Tải lại…" tự gỡ khỏi DOM ngay khi bấm
 * (trạng thái chuyển loading nên khối lỗi unmount) và đóng panel
 * liên hệ bằng Hủy/Lưu cũng gỡ nút đang giữ tiêu điểm — tiêu
 * điểm bàn phím rơi về body, người dùng trình đọc màn hình mất
 * vị trí. Hai nút cùng chữ "Tải lại danh sách chọn" (selector mã
 * và panel liên hệ) còn không phân biệt được trong danh sách nút.
 * Quy trình sáu bước ghi ở docs/round26-s4-a11y.md. Chưa kiểm
 * trình đọc màn hình thật: VM không có NVDA/VoiceOver.
 */

const appRoot = join(__dirname, '..', '..');
const src = readFileSync(join(appRoot, 'src/components/BaseCrudClient.tsx'), 'utf8');

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 26 S4: tải lại cây/danh sách chọn giữ tiêu điểm', () => {
  it('cây loại từ điển: ý định chờ, xong về ô chọn/dòng rỗng, lỗi lại về nút tải lại', () => {
    expect(src).toContain('pendingTreeFocusRef.current = true; void loadTree();');
    expect(src).toContain('ref={treeRetryRef}');
    expect(src).toContain('ref={typeSelectRef}');
    expect(src).toContain('ref={treeEmptyRef}');
    expect(src).toContain("if (treeState === 'error') treeRetryRef.current?.focus();");
    expect(src).toContain('else if (treeOptions.length > 0) typeSelectRef.current?.focus();');
    expect(src).toContain('else treeEmptyRef.current?.focus();');
    expect(src).toContain('aria-label={`Tải lại cây loại từ điển — ${config.title}`}');
  });

  it('cây cấp cha: xong về trường cấp cha trong biểu mẫu hoặc nút Thêm mới/bảng', () => {
    expect(src).toContain('pendingParentFocusRef.current = true; void loadParentTree();');
    expect(src).toContain('ref={parentRetryRef}');
    expect(src).toContain("if (parentState === 'error') { parentRetryRef.current?.focus(); return; }");
    expect(src).toContain("config.fields.find((f) => f.parentTree)");
    expect(src).toContain('aria-label={`Tải lại cây cấp cha — ${config.title}`}');
  });

  it('danh sách chọn theo mã: chờ mọi selector xong, còn lỗi về nút tải lại', () => {
    expect(src).toContain('pendingCodeFocusRef.current = true; void loadCodeSelectors();');
    expect(src).toContain('ref={codeRetryRef}');
    expect(src).toContain("states.includes('loading')");
    expect(src).toContain("if (states.includes('error')) { codeRetryRef.current?.focus(); return; }");
    expect(src).toContain("config.fields.find((f) => f.codeSelector)");
    // Nhãn nêu đúng trường đang lỗi, phân biệt với nút cùng chữ của panel liên hệ.
    expect(src).toContain('aria-label={`Tải lại danh sách chọn ${codeFields');
  });

  it('điểm lùi Thêm mới/bảng dùng chung, không tiêu điểm vào nút đang vô hiệu', () => {
    expect(src).toContain('ref={addButtonRef}');
    expect(src).toContain('ref={tableRegionRef}');
    // Vòng 34 S3: nút Thêm mới aria-disabled thay disabled gốc, điểm lùi đọc aria-disabled.
    expect(src).toContain("if (add && add.getAttribute('aria-disabled') !== 'true') { add.focus(); return; }");
    expect(src).toContain('tableRegionRef.current?.focus();');
  });
});

describe('vòng 26 S4: panel liên hệ tải lại/đóng giữ tiêu điểm', () => {
  it('tải lại danh sách liên hệ: xong về tiêu đề panel, lỗi lại về nút tải lại có ngữ cảnh', () => {
    expect(src).toContain('pendingCheckFocusRef.current = true;');
    expect(src).toContain('void loadCheckPanel(checkPanel.action, checkPanel.payload, checkPanel.title);');
    expect(src).toContain('ref={checkRetryRef}');
    expect(src).toContain('ref={checkHeadingRef}');
    expect(src).toContain("if (checkState === 'error') checkRetryRef.current?.focus();");
    expect(src).toContain('else checkHeadingRef.current?.focus();');
    expect(src).toContain(
      'aria-label={`Tải lại danh sách chọn ${checkPanel.action.checkSelector.label.toLowerCase()}',
    );
  });

  it('mở panel ghi nút mở, Hủy trả tiêu điểm về nút mở còn trong DOM', () => {
    expect(src).toContain('checkOpenerRef.current =');
    expect(src).toContain('active instanceof HTMLElement && active !== document.body');
    expect(src).toContain('if (opener?.isConnected) opener.focus();');
    expect(src).toContain('else tableRegionRef.current?.focus();');
  });

  it('Lưu thành công đóng panel rồi về dòng thông báo, lưu lỗi về tiêu đề panel', () => {
    expect(src).toContain('(noticeRef.current ?? tableRegionRef.current)?.focus();');
    expect(src).toContain('ref={noticeRef}');
    // Nhánh catch của saveCheckPanel giữ panel và đưa tiêu điểm về tiêu đề.
    const save = src.slice(src.indexOf('async function saveCheckPanel()'));
    expect(save).toContain('checkHeadingRef.current?.focus();');
  });
});

describe('vòng 26 S4: không đổi nghiệp vụ/API, đích chạm và tương phản', () => {
  it('action API giữ nguyên, không POST/GET mới', () => {
    for (const action of [
      "bffGet('ItemsType_GetTreeJson', {})",
      'bffGet(field.parentTree.action, field.parentTree.params ?? {})',
      'bffGet(spec.action, spec.params ?? {})',
      'bffGet(spec.action, payload)',
      'bffPost(checkPanel.action.action, {',
    ]) {
      expect(src, action).toContain(action);
    }
    expect((src.match(/bffPost\(/g) ?? []).length).toBe(5);
    expect((src.match(/bffGet\(/g) ?? []).length).toBe(7);
  });

  it('nhãn tiếng Việt có dấu giữ nguyên, không chữ Hán, không tabIndex dương', () => {
    for (const label of [
      'Tải lại cây loại từ điển',
      'Tải lại cây cấp cha',
      'Tải lại danh sách chọn',
      'Lưu liên hệ',
      'Hủy chọn liên hệ',
    ]) {
      expect(src, label).toContain(label);
    }
    expect(src).not.toMatch(/[㐀-鿿]/);
    expect(src).not.toMatch(/tabIndex=\{[1-9]/);
  });

  it('nút 44px + focus-visible ocean, điểm tiêu điểm chương trình có viền ocean', () => {
    expect(src).toContain('min-h-[44px] min-w-[44px]');
    expect(src).toContain(
      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]',
    );
    // Tiêu đề panel/dòng rỗng/dòng thông báo nhận tiêu điểm chương trình (tabIndex -1).
    expect((src.match(/tabIndex=\{-1\}/g) ?? []).length).toBeGreaterThanOrEqual(3);
  });

  it('chữ ocean/đỏ đạt AA 4,5:1, outline tiêu điểm đạt 3:1', () => {
    expect(contrast('#0a4d73', '#ffffff')).toBeGreaterThanOrEqual(4.5); // nút phụ
    expect(contrast('#0a4d73', '#edf5fa')).toBeGreaterThanOrEqual(4.5); // nút phụ hover
    expect(contrast('#073b5c', '#edf5fa')).toBeGreaterThanOrEqual(4.5); // deep/tint
    expect(contrast('#991b1b', '#fef2f2')).toBeGreaterThanOrEqual(4.5); // red-800/red-50
    expect(contrast('#0a5c8c', '#ffffff')).toBeGreaterThanOrEqual(3); // outline focus
    expect(contrast('#5f8dab', '#ffffff')).toBeGreaterThanOrEqual(3); // viền nút phụ
  });
});
