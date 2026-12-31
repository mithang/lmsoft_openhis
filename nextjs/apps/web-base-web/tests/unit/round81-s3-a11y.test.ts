import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 81 slice S3 web-base-web — trả tiêu điểm tiền kiểm
 * visibility/inert/aria-hidden lùi về main cho hai component
 * anh em còn sót sau vòng 80 (OrgsClient/SystemAppsClient) và
 * bổ sung collapse + aria-disabled cho OceanConfirmDialog.
 *
 * Quy trình 6 bước: Planning (rà mọi .focus() ngoài Shell;
 * vòng 80 đã phủ BaseCrudClient + nút Xóa từ khóa của
 * ClientsDataPanel/DiagnoseLookup/ChargeFeeBrowse/
 * AppOrgAuthClient, còn sót: OrgsClient/SystemAppsClient —
 * effect thử tải lại focus thẳng nút thử lại/ô tìm/hộp tải,
 * nút Xóa từ khóa tự gỡ focus thẳng ô tìm, đóng chi tiết chỉ
 * kiểm visibility:hidden của nút Xem (thiếu collapse và
 * display:none qua getClientRects) rồi lùi ô tìm không tiền
 * kiểm; OceanConfirmDialog kiểm visibility:hidden nhưng
 * thiếu collapse và nút mở khóa bằng aria-disabled — mẫu khóa
 * của cổng này — nên tiêu điểm trả về nút đang khóa thay vì
 * lùi main như nút disabled gốc) → Review (đối chiếu mẫu tiền
 * kiểm vòng 76–80, guard ghim dòng round20/66/73 — giữ dòng
 * focus bị ghim ở nhánh else, chỉ cập nhật guard onClick Xóa
 * từ khóa round20 theo chuỗi mới, không nới nội dung) →
 * Development (test đỏ trước) → Testing (targeted + hồi quy
 * a11y liên quan + tsc nếu RAM đủ) → Review (diff chỉ 3
 * component + test, không Shell/globals, không style layout
 * thuần của S2) → Publishing (1 commit branch slice, không
 * merge/push).
 *
 * Lỗi thật: đích trả tiêu điểm còn trong DOM nhưng ẩn
 * (visibility hidden/collapse, display:none), trong cây
 * inert/aria-hidden thì focus() lặng lẽ thất bại hoặc đưa
 * tiêu điểm vào cây aria-hidden, tiêu điểm rơi về đầu trang;
 * nút mở hộp thoại đang aria-disabled (đang ghi) nhận lại
 * tiêu điểm dù không thao tác được. Tiền kiểm đích, không
 * dùng được thì lùi main tabIndex -1.
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM: không có NVDA/VoiceOver/Orca) hay
 * web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const orgs = read('src/components/OrgsClient.tsx');
const apps = read('src/components/SystemAppsClient.tsx');
const dialog = read('src/components/OceanConfirmDialog.tsx');

describe('vòng 81 S3 — OrgsClient/SystemAppsClient tiền kiểm đích tiêu điểm', () => {
  it.each([
    ['OrgsClient', orgs],
    ['SystemAppsClient', apps],
  ])('%s: helper tiền kiểm đủ visibility/collapse/display/inert/aria-hidden + lùi main', (_name, src) => {
    expect(src).toContain('function isFocusableTarget(el: HTMLElement | null | undefined)');
    expect(src).toContain(
      "style.visibility === 'hidden' || style.visibility === 'collapse' || style.display === 'none'",
    );
    expect(src).toContain(`el.closest('[inert],[aria-hidden="true"]')`);
    expect(src).toContain(
      `document.querySelector<HTMLElement>('main[tabindex="-1"]')?.focus();`,
    );
  });

  it.each([
    ['OrgsClient', orgs],
    ['SystemAppsClient', apps],
  ])('%s: effect thử tải lại tiền kiểm cả 3 đích, dòng focus ghim cũ ở nhánh else', (_name, src) => {
    expect(src).toContain('if (!isFocusableTarget(retryRef.current)) focusMain();');
    expect(src).toContain('else retryRef.current?.focus();');
    expect(src).toContain('if (!isFocusableTarget(searchRef.current)) focusMain();');
    expect(src).toContain('else searchRef.current?.focus();');
    expect(src).toContain('if (!isFocusableTarget(loadingRef.current)) focusMain();');
    expect(src).toContain('else loadingRef.current?.focus();');
  });

  it.each([
    ['OrgsClient', orgs],
    ['SystemAppsClient', apps],
  ])('%s: Xóa từ khóa tự gỡ thì tiền kiểm ô tìm rồi mới focus, ẩn thì main', (_name, src) => {
    expect(src).toContain(
      "onClick={() => { setQuery(''); if (!isFocusableTarget(searchRef.current)) focusMain(); else searchRef.current?.focus(); }}",
    );
  });

  it.each([
    ['OrgsClient', orgs],
    ['SystemAppsClient', apps],
  ])('%s: đóng chi tiết kiểm collapse + rect rỗng của nút Xem, ô tìm dự phòng cũng tiền kiểm', (_name, src) => {
    expect(src).toContain("getComputedStyle(detailTriggerRef.current).visibility === 'hidden'");
    expect(src).toContain("getComputedStyle(detailTriggerRef.current).visibility === 'collapse'");
    expect(src).toContain('detailTriggerRef.current.getClientRects().length === 0');
    expect(src).toContain(
      'if (!detailTriggerRef.current && !isFocusableTarget(searchRef.current)) focusMain();',
    );
    // Dòng trả tiêu điểm bị guard vòng 20/66 ghim giữ nguyên.
    expect(src).toContain(
      'if (detailTriggerRef.current?.isConnected) detailTriggerRef.current.focus(); else searchRef.current?.focus();',
    );
  });
});

describe('vòng 81 S3 — OceanConfirmDialog trả tiêu điểm đủ collapse + aria-disabled', () => {
  it('nút mở visibility collapse hoặc aria-disabled thì coi như unfocusable, lùi main', () => {
    expect(dialog).toContain("getComputedStyle(opener).visibility === 'hidden'");
    expect(dialog).toContain("getComputedStyle(opener).visibility === 'collapse'");
    expect(dialog).toContain(`opener.getAttribute('aria-disabled') === 'true'`);
    expect(dialog).toContain(`opener.closest('[inert],[aria-hidden="true"]')`);
  });
});
