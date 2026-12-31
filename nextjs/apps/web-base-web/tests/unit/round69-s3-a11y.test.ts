import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 69 slice S3 web-base-web — a11y AppOrgAuthClient +
 * BaseDot160Tools, bốn họ lỗi thật còn lại sau vòng 62
 * (GrayText khi khóa) và vòng 64–68 (Highlight ở các tệp khác):
 *
 * 1. Cả hai tệp chưa từng có Highlight: mọi viền tiêu điểm
 *    màu tác giả #003087 (nút/ô nhập/ô chọn/ô tích/vùng cuộn,
 *    nhãn focus-within) thiếu bản forced-colors nên chế độ
 *    tương phản cao của Windows thay màu tác giả làm viền
 *    mất dấu hệ thống. Nay ép Highlight đủ như vòng 64–68.
 *
 * 2. Bốn đích tiêu điểm chương trình tabIndex={-1} của
 *    AppOrgAuthClient (hộp lỗi ×2, thông báo, dòng đếm) chỉ
 *    có focus:outline-none + viền focus-visible: ghi/tải lại
 *    bằng chuột rồi mã đưa tiêu điểm tới đó thì trình duyệt
 *    không coi là focus-visible nên tiêu điểm nhảy đi vô
 *    hình. Nay thêm ring focus: thật (giữ focus:outline-none
 *    như hộp thoại ocean) kèm viền Highlight ép ở
 *    forced-colors, nơi bóng ring bị gỡ. Hai nút Ủy quyền
 *    tất cả/Hủy tất cả cũng nhận lại tiêu điểm chương trình
 *    từ hộp thoại xác nhận khi hủy/đang ghi nên cùng bổ sung.
 *
 * 3. Nhãn ô tích đã chọn của BaseDot160Tools (cột xuất,
 *    ghi từ khóa lọc) chỉ phân biệt trạng thái đã tích bằng
 *    viền/nền màu tác giả — forced-colors ép hai màu đó về
 *    màu hệ thống của nhãn chưa tích. Nay thêm viền
 *    Highlight quanh nhãn đã tích như BaseCrudClient, chữ
 *    đậm và dấu tích gốc vẫn giữ.
 *
 * 4. Đổi ứng dụng bị cướp tiêu điểm bởi ý định chờ cũ: bấm
 *    tải lại cơ sở/trạng thái (pendingFocusRef =
 *    'orgs-result') rồi đổi ứng dụng trước khi tải xong thì
 *    lần tải của ứng dụng mới vẫn kéo tiêu điểm khỏi ô chọn
 *    về dòng đếm, trái ý định vòng 27 "đổi ứng dụng không
 *    cướp tiêu điểm". Nay switchApp xóa ý định chờ.
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM: không có NVDA/VoiceOver/Orca) hay
 * web-checker live của controller.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const count = (src: string, needle: string) => src.split(needle).length - 1;

const appOrg = read('src/components/AppOrgAuthClient.tsx');
const dot160 = read('src/components/BaseDot160Tools.tsx');
const all: Array<[string, string]> = [
  ['AppOrgAuthClient', appOrg],
  ['BaseDot160Tools', dot160],
];

/** Mọi dòng khai viền tiêu điểm màu tác giả phải kèm Highlight. */
function focusOutlineLinesWithoutHighlight(src: string): string[] {
  return src
    .split('\n')
    .filter(
      (line) =>
        /focus(?:-visible|-within)?:outline-(?:\[#003087\]|red-700)/.test(line) &&
        !line.includes('forced-colors:'),
    )
    .map((line) => line.trim().slice(0, 120));
}

const PROGRAMMATIC_FOCUS_CLS =
  'focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]';

describe('vòng 69 S3 — viền tiêu điểm có Highlight ở forced-colors', () => {
  it('không dòng viền tiêu điểm nào thiếu Highlight trong hai tệp', () => {
    for (const [name, src] of all) {
      expect(focusOutlineLinesWithoutHighlight(src), name).toEqual([]);
    }
  });

  it('AppOrgAuthClient ép Highlight đủ 15 viền focus-visible và 1 nhãn focus-within', () => {
    expect(count(appOrg, 'focus-visible:forced-colors:outline-[Highlight]')).toBe(15);
    expect(count(appOrg, 'focus-within:forced-colors:outline-[Highlight]')).toBe(1);
    // GrayText khi khóa của vòng 62 không bị gỡ theo.
    expect(count(appOrg, 'aria-disabled:forced-colors:text-[GrayText]')).toBe(6);
    expect(count(appOrg, 'aria-disabled:forced-colors:border-[GrayText]')).toBe(5);
  });

  it('BaseDot160Tools ép Highlight đủ 7 viền focus-visible và 2 nhãn focus-within', () => {
    expect(count(dot160, 'focus-visible:forced-colors:outline-[Highlight]')).toBe(7);
    expect(count(dot160, 'focus-within:forced-colors:outline-[Highlight]')).toBe(2);
    expect(count(dot160, 'aria-disabled:forced-colors:text-[GrayText]')).toBe(2);
    expect(count(dot160, 'read-only:forced-colors:text-[GrayText]')).toBe(2);
  });
});

describe('vòng 69 S3 — đích tiêu điểm chương trình thấy được cả khi bấm chuột', () => {
  it('bốn đích tabIndex -1 của AppOrgAuthClient có ring focus: và viền Highlight ép', () => {
    expect(count(appOrg, 'tabIndex={-1}')).toBe(4);
    expect(count(appOrg, PROGRAMMATIC_FOCUS_CLS)).toBe(6);
    expect(appOrg).toContain('ref={errorRef} tabIndex={-1}');
    expect(appOrg).toContain('ref={noticeRef} tabIndex={-1}');
    expect(appOrg).toContain('ref={countRef} tabIndex={-1}');
  });

  it('hai nút mở hộp thoại xác nhận nhận lại tiêu điểm thấy được khi hủy/đang ghi', () => {
    expect(appOrg).toContain('data-testid="app-org-auth-all"');
    expect(appOrg).toContain('data-testid="app-org-auth-cancel-all"');
    // 4 đích chương trình + 2 nút này = 6 lớp chương trình;
    // nút Lưu không qua hộp thoại nên không thêm ring focus:.
    expect(
      count(
        appOrg,
        `${PROGRAMMATIC_FOCUS_CLS} focus-visible:forced-colors:outline-[Highlight]`,
      ),
    ).toBe(6);
  });

  it('đổi ứng dụng xóa ý định tiêu điểm chờ, không bị lần tải cũ cướp tiêu điểm', () => {
    expect(appOrg).toContain(
      'function switchApp(id: string) {\n    // Vòng 69 S3 a11y',
    );
    expect(appOrg).toContain('pendingFocusRef.current = null;\n    setAppId(id);');
  });
});

describe('vòng 69 S3 — trạng thái đã tích còn dấu ở forced-colors', () => {
  it('hai nhãn ô tích BaseDot160Tools có viền Highlight khi đã tích', () => {
    expect(
      count(
        dot160,
        'has-[:checked]:forced-colors:outline-2 has-[:checked]:forced-colors:outline has-[:checked]:forced-colors:-outline-offset-2 has-[:checked]:forced-colors:outline-[Highlight]',
      ),
    ).toBe(2);
    // Trạng thái tích vẫn khớp dữ liệu thật, không aria-pressed/expanded giả.
    expect(dot160).toContain('checked={chosen.includes(c.Name)}');
    expect(dot160).toContain('checked={isContainFilter}');
    expect(appOrg).toContain('checked={checked.has(org.id)}');
    for (const [name, src] of all) {
      expect(src, name).not.toMatch(/aria-(?:pressed|expanded)=/);
    }
  });
});

describe('vòng 69 S3 — đích chạm 44px, live không bọc nút, chữ có dấu', () => {
  it('nút/ô nhập/nhãn giữ min 44px, không tabIndex dương', () => {
    for (const [name, src] of all) {
      expect(count(src, 'min-h-[44px]'), name).toBeGreaterThanOrEqual(8);
      expect(src, name).not.toMatch(/tabIndex=\{[1-9]/);
      expect(src, name).not.toMatch(/role="(?:alert|status)"[^>]*>\s*<button/);
    }
  });

  it('không tệp nào chứa chữ Hán và có chú thích tiếng Việt có dấu của vòng này', () => {
    for (const [name, src] of all) {
      expect(src, name).not.toMatch(/[぀-ヿ㐀-鿿]/);
      expect(src, name).toContain('Vòng 69 S3 a11y');
    }
  });
});
